import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import { fork } from "node:child_process";
import { randomUUID } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import "./env.js";

type Status = "running" | "passed" | "failed" | "error";
type Test = { status: Status; report: string; logs: string[]; clients: Set<ServerResponse> };

const WORKER = fileURLToPath(new URL("./worker.js", import.meta.url));
const TIMEOUT_MS = 5 * 60_000;

// Never let a configured secret reach the browser.
function redact(text: string): string {
    for (const [key, value] of Object.entries(process.env)) {
        if (/KEY|TOKEN|SECRET|PASS/i.test(key) && value && value.length >= 8) {
            text = text.replaceAll(value, "[redacted]");
        }
    }
    return text;
}

const sse = (res: ServerResponse, data: object) => res.write(`data: ${JSON.stringify(data)}\n\n`);

function json(res: ServerResponse, code: number, body: object): void {
    res.writeHead(code, { "Content-Type": "application/json" }).end(JSON.stringify(body));
}

async function readBody(req: IncomingMessage): Promise<any> {
    let body = "";
    for await (const chunk of req) {
        body += chunk;
        if (body.length > 10_000) throw new Error("Body too large");
    }
    return JSON.parse(body);
}

export function createApi(worker = WORKER) {
    const tests = new Map<string, Test>();
    let busy = false;

    function start(id: string, objective: string): void {
        const test: Test = { status: "running", report: "", logs: [], clients: new Set() };
        tests.set(id, test);
        busy = true;

        const log = (line: string) => {
            const clean = redact(line);
            test.logs.push(clean);
            if (test.logs.length > 500) test.logs.shift();
            test.clients.forEach(res => sse(res, { type: "log", line: clean }));
        };

        // Fixed script, no shell: user input only travels in an environment variable.
        const child = fork(worker, [], {
            cwd: process.cwd(),
            env: { ...process.env, OBJECTIVE: objective },
            stdio: ["ignore", "pipe", "pipe", "ipc"],
        });

        for (const stream of [child.stdout!, child.stderr!]) {
            let rest = "";
            stream.setEncoding("utf8").on("data", (chunk: string) => {
                const lines = (rest + chunk).split("\n");
                rest = lines.pop() ?? "";
                lines.filter(l => l.trim()).forEach(log);
            });
            stream.on("end", () => { if (rest.trim()) log(rest); });
        }

        let outcome: any;
        child.on("message", message => { outcome = message; });
        child.on("error", error => log(error.message));
        const timer = setTimeout(() => { log("Run timed out."); child.kill(); }, TIMEOUT_MS);

        child.on("close", () => {
            clearTimeout(timer);
            busy = false;
            const { report, result, error } = outcome ?? {};
            test.status = report && (result === "passed" || result === "failed") ? result : "error";
            test.report = redact(report || error || "The agent ended without a report. Check the log.");
            test.clients.forEach(res => { sse(res, { type: "end", status: test.status, report: test.report }); res.end(); });
            test.clients.clear();
        });
    }

    return createServer(async (req, res) => {
        // Local use only: blocks DNS rebinding. No CORS headers are sent on purpose.
        const allowedOrigin = process.env.FRONTEND_URL;
        const origin = req.headers.origin;
        
        if (origin && allowedOrigin && origin !== allowedOrigin) {
            return json(res, 403, { error: "Forbidden origin" });
        }
        
        if (req.method === "OPTIONS") {
            res.writeHead(204, {
                "Access-Control-Allow-Origin": allowedOrigin ?? "*",
                "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
                "Access-Control-Allow-Headers": "Content-Type, X-Access-Token",
            });
            return res.end();
        }
        
        if (origin && allowedOrigin) {
            res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
        }
        if (req.method === "POST" && req.url === "/api/tests") {
            // Requiring JSON stops other websites from posting here without a CORS preflight.
            if (!req.headers["content-type"]?.startsWith("application/json")) return json(res, 415, { error: "Send JSON" });
            const expected = process.env.ACCESS_TOKEN;
        if (!expected || req.headers["x-access-token"] !== expected) {
            return json(res, 401, { error: "Wrong or missing access code." });
        }
            let url: URL, objective: string;
            try {
                const body = await readBody(req);
                url = new URL(body.url);
                objective = String(body.objective ?? "").trim();
                if (!/^https?:$/.test(url.protocol) || !objective || objective.length > 1000) throw new Error();
            } catch {
                return json(res, 400, { error: "Enter an http(s) URL and an objective of up to 1000 characters." });
            }
            if (busy) return json(res, 409, { error: "A test is already running. Wait for it to finish." });
            const id = randomUUID();
            start(id, `Open ${url.href} . ${objective}`);
            return json(res, 202, { id });
        }

        const match = req.method === "GET" && req.url?.match(/^\/api\/tests\/([\w-]+)\/events$/);
        const test = match ? tests.get(match[1]!) : undefined;
        if (!test) return json(res, 404, { error: "Not found" });

        res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" });
        test.logs.forEach(line => sse(res, { type: "log", line }));
        if (test.status !== "running") {
            sse(res, { type: "end", status: test.status, report: test.report });
            return void res.end();
        }
        test.clients.add(res);
        req.on("close", () => test.clients.delete(res));
    });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const port = Number(process.env.PORT || process.env.API_PORT) || 3001;
    createApi().listen(port, "0.0.0.0", () => {
        console.log(`Qualix API listening on port ${port}`);
    });
}
