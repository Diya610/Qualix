
import * as dotenv from "dotenv";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { tool } from "@langchain/core/tools";
import { z } from "zod";

dotenv.config({ path: ".env.local" });

const apiKey = process.env.GOOGLE_API_KEY;

if (!apiKey) {
    throw new Error("GOOGLE_API_KEY is missing. Check .env.local");
}

const llm = new ChatGoogleGenerativeAI({
    apiKey: apiKey,
    model: process.env.LLM_MODEL || "gemini-helium",
    temperature: 0,
});

const demoTool = tool(
    async ({ target }) => `Successfully inspected: ${target}`,
    {
        name: "inspect_target",
        description: "Inspect a target website.",
        schema: z.object({
            target: z.string(),
        }),
    }
);

async function main() {
    console.log("Testing Gemini tool calling...");

    const response = await llm.bindTools([demoTool]).invoke(
        "Use the inspect_target tool to inspect https://example.com. Do not answer without calling the tool."
    );

    console.log("Tool calls:", response.tool_calls);

    if (response.tool_calls?.some(call => call.name === "inspect_target")) {
        console.log("SUCCESS: Gemini tool calling works!");
    } else {
        console.log("Tool call was not returned. Check the response.");
        console.log("Full response:", response.content);
    }
}

main().catch(error => {
    console.error("Tool test failed:", error.message);
    process.exitCode = 1;
});
