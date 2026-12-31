
import { StateGraph, START, END } from "@langchain/langgraph";
import { chromium } from "playwright";
import type { Browser, BrowserContext, Page } from "playwright";
import { pathToFileURL } from "node:url";
import "./env.js";

import { getLLM } from "./modelController.js";
import { AgentStateDef } from "./types.js";
import type { LLM_PROVIDERS } from "./types.js";
import { allTools } from "./tools/tools.js";
import { setPageInstance } from "./locators.js";
import { startNetworkCapture } from "./networkCapture.js";
import { startConsoleCapture } from "./consoleCapture.js";
import { startUiSignalCapture } from "./uiSignalCapture.js";
import { logSessionTokenSummary } from "./tokens.js";
import { decideNode } from "./nodes/decideNode.js";
import { executeNode } from "./nodes/executeNode.js";
import { setPageForNodes } from "./nodes/nodeUtil.js";
import { observeNode } from "./nodes/observeNode.js";

// ==========================================
// QUALIX CONFIGURATION
// ==========================================

const OBJECTIVE =
    process.env.OBJECTIVE ||
    "Open https://example.com, inspect the page title and visible content, and report what you find. Do not click links, submit forms, or send emails.";

const RECURSION_LIMIT = Number(process.env.RECURSION_LIMIT) || 100;

const HEADLESS =
    (process.env.HEADLESS || "false").toLowerCase() === "true";

const LLM_PROVIDER =
    (process.env.LLM || "ollama").toLowerCase() as LLM_PROVIDERS;

const LLM_MODEL = process.env.LLM_MODEL || undefined;
const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || undefined;
const OLLAMA_API_KEY = process.env.OLLAMA_API_KEY || undefined;
const LMSTUDIO_BASE_URL = process.env.LMSTUDIO_BASE_URL || undefined;

// ==========================================
// LLM INITIALIZATION
// ==========================================

const llmOptions = {
    ...(LLM_MODEL ? { model: LLM_MODEL } : {}),
    ...(OLLAMA_BASE_URL ? { ollamaBaseUrl: OLLAMA_BASE_URL } : {}),
    ...(OLLAMA_API_KEY ? { ollamaApiKey: OLLAMA_API_KEY } : {}),
    ...(LMSTUDIO_BASE_URL ? { lmstudioBaseUrl: LMSTUDIO_BASE_URL } : {}),
};

const baseLlm = getLLM(LLM_PROVIDER, llmOptions);

if (typeof baseLlm.bindTools !== "function") {
    throw new Error(
        "Selected provider does not support native tool calling."
    );
}

// Read-only runs get only the tools they need.
const tools = process.env.QUALIX_READONLY === "true"
    ? allTools.filter(t => ["goto", "done"].includes(t.name))
    : allTools;

const llmWithTools = baseLlm.bindTools(tools);

// ==========================================
// LANGGRAPH WORKFLOW
// ==========================================

const workflow = new StateGraph(AgentStateDef)
    .addNode("observe", observeNode)
    .addNode("decide", (state) => decideNode(state, llmWithTools))
    .addNode("execute", executeNode)
    .addEdge(START, "observe")
    .addEdge("observe", "decide")
    .addEdge("decide", "execute")
    .addConditionalEdges("execute", (state) =>
        state.isFinished ? END : "observe"
    );

const app = workflow.compile();

// ==========================================
// BROWSER DIAGNOSTICS
// ==========================================

function monitorBrowser(
    browser: Browser,
    context: BrowserContext,
    page: Page
): void {
    page.on("close", () => {
        console.error("[DEBUG] Playwright page was closed.");
    });

    context.on("close", () => {
        console.error("[DEBUG] Playwright context was closed.");
    });

    browser.on("disconnected", () => {
        console.error("[DEBUG] Playwright browser disconnected.");
    });

    console.log("[DEBUG] Browser, context and page created.");
}

// ==========================================
// AGENT EXECUTION
// ==========================================

export async function runAgent(objective: string = OBJECTIVE) {
    let browser: Browser | undefined;

    try {
        console.log("Qualix agent is starting...");
        console.log(
            `[LLM] provider=${LLM_PROVIDER} model=${LLM_MODEL || "default"}`
        );
        console.log(`[Objective] ${objective}`);

        browser = await chromium.launch({
            headless: HEADLESS,
        });

        const context = await browser.newContext();
        const page: Page = await context.newPage();

        monitorBrowser(browser, context, page);

        setPageInstance(page);
        setPageForNodes(page);

        startNetworkCapture(page);
        startConsoleCapture(page);
        await startUiSignalCapture(page);

        await page.goto("about:blank");

        const initialState = {
            objective,
            currentUrl: "",
            domAst: "",
            lastToolCall: null,
            actionHistory: [],
            completedDomains: [],
            domainStatus: {},
            noToolCallStreak: 0,
            isFinished: false,
            tasks: "",
            consoleLogs: "",
            networkLog: "",
            uiSignals: "",
            realtimeNetworkAlerts: "",
            realtimeConsoleAlerts: "",
            observation: null,
        };

        console.log(
            `[DEBUG] Starting workflow. Page closed: ${page.isClosed()}`
        );

        const final = await app.invoke(initialState, {
            recursionLimit: RECURSION_LIMIT,
        });

        console.log("Qualix agent finished.");

        return {
            report: final.report,
            result: final.result,
        };

    } finally {
        logSessionTokenSummary();

        if (browser) {
            console.log("[DEBUG] Closing browser after agent execution.");

            if (browser.isConnected()) {
                await browser.close();
            }

            console.log("Browser closed.");
        }
    }
}

// ==========================================
// DIRECT EXECUTION
// ==========================================

function isDirectRun(): boolean {
    const entryPath = process.argv[1];

    if (!entryPath) return false;

    return import.meta.url === pathToFileURL(entryPath).href;
}

if (isDirectRun()) {
    runAgent().catch((error) => {
        console.error("Qualix execution failed:", error);
        process.exitCode = 1;
    });
}
