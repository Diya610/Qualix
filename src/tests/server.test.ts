import { test } from "node:test";
import { strictEqual, match, ok } from "node:assert";
import { writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApi } from "../server.js";

test("API validates input, blocks concurrency, streams the result and redacts keys", async () => {
    const env = (globalThis as any).process.env;
    env.FAKE_API_KEY = "super-secret-value";
    const worker = join(mkdtempSync(join(tmpdir(), "q-")), "worker.cjs");
    writeFileSync(worker, `console.log("key " + process.env.FAKE_API_KEY);
        setTimeout(() => process.send({ report: "All good", result: "passed" }, () => process.exit(0)), 300);`);

    const server = createApi(worker);
    await new Promise<void>(done => server.listen(0, "127.0.0.1", done));
    const base = `http://127.0.0.1:${(server.address() as any).port}/api/tests`;
    const post = (body: object) => fetch(base, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const good = { url: "https://example.com", objective: "inspect" };

    strictEqual((await post({ url: "file:///etc/passwd", objective: "x" })).status, 400);
    const first = await post(good);
    strictEqual(first.status, 202);
    strictEqual((await post(good)).status, 409);

    const { id } = await first.json() as { id: string };
    const stream = await (await fetch(`${base}/${id}/events`)).text();
    match(stream, /"status":"passed","report":"All good"/);
    ok(!stream.includes("super-secret-value"));
    server.close();
});
