import { test } from "node:test";
import { strictEqual, match, ok } from "node:assert";
import { StateGraph, START, END } from "@langchain/langgraph";
import { AgentStateDef } from "../types.js";
import type { AgentState } from "../types.js";
import { decideNode } from "../nodes/decideNode.js";
import { executeNode } from "../nodes/executeNode.js";

const observation = {
    url: "https://example.com/", title: "Example Domain",
    visibleText: "This domain is for use in examples.", domAst: "[]", observedAt: "",
};

const state = (over: Partial<AgentState>): AgentState => ({
    objective: "Inspect https://example.com", currentUrl: observation.url, domAst: "[]",
    observation, lastToolCall: null, actionHistory: [], completedDomains: [],
    domainStatus: {}, noToolCallStreak: 0, isFinished: false, tasks: "",
    networkLog: "", consoleLogs: "", uiSignals: "",
    realtimeNetworkAlerts: "", realtimeConsoleAlerts: "", report: "", result: "", ...over,
});

const done = (report: string) => ({ name: "done", args: { report, reasoning: "r" } });

test("observation reaches the model prompt", async () => {
    let prompt = "";
    const llm = { invoke: async (m: any) => { prompt = m[0].content; return { tool_calls: [] }; } };
    await decideNode(state({}), llm);
    match(prompt, /Title: Example Domain/);
    match(prompt, /for use in examples/);
});

test("done without a report is rejected", async () => {
    const out = await executeNode(state({ lastToolCall: done("") }));
    strictEqual(out.isFinished, false);
});

test("report must quote the observed title", async () => {
    const out = await executeNode(state({ lastToolCall: done("Looks fine.") }));
    strictEqual(out.isFinished, false);
});

test("grounded report is accepted", async () => {
    const out = await executeNode(state({ lastToolCall: done("Title: Example Domain. A placeholder page.") }));
    strictEqual(out.isFinished, true);
});

test("third rejection stops the run", async () => {
    const actionHistory = ["Completion blocked: a", "Completion blocked: b"];
    const out = await executeNode(state({ lastToolCall: done(""), actionHistory }));
    strictEqual(out.isFinished, true);
});

test("a text-only reply does not replay the previous tool or end the run", async () => {
    let calls = 0, executed: unknown = "unset";
    const llm = {
        invoke: async () => ++calls === 1
            ? { tool_calls: [{ name: "wait", args: { seconds: 0 } }] }
            : { tool_calls: [] },
    };
    const app = new StateGraph(AgentStateDef)
        .addNode("decide", s => decideNode(s, llm))
        .addNode("execute", s => { executed = s.lastToolCall; return executeNode(s); })
        .addEdge(START, "decide")
        .addEdge("decide", "execute")
        .addConditionalEdges("execute", s => s.isFinished ? END : "decide")
        .compile();
    const end = await app.invoke(state({}), { recursionLimit: 20 });
    strictEqual(executed, null);
    strictEqual(calls, 4);
    ok(end.isFinished);
});

test("read-only mode sends the short prompt and ignores checklists", async () => {
    let prompt = "";
    const llm = {
        invoke: async (m: any) => {
            prompt = m[0].content;
            return { tool_calls: [{ name: "goto", args: { progress: "- [ ] x" } }] };
        },
    };
    (globalThis as any).process.env.QUALIX_READONLY = "true";
    try {
        const out = await decideNode(state({}), llm);
        match(prompt, /Read-only task/);
        ok(!prompt.includes("Operational rules"));
        strictEqual(out.tasks, undefined);
    } finally {
        delete (globalThis as any).process.env.QUALIX_READONLY;
    }
});
