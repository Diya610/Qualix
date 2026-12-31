
import * as dotenv from "dotenv";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

dotenv.config({ path: ".env.local" });

const apiKey = process.env.GOOGLE_API_KEY;
const model = process.env.LLM_MODEL || "gemini-helium";

if (!apiKey) {
    throw new Error("GOOGLE_API_KEY is missing. Check .env.local");
}

const llm = new ChatGoogleGenerativeAI({
    apiKey,
    model,
    temperature: 0,
});

async function main() {
    console.log("Connecting to Gemini...");
    console.log(`Model: ${model}`);

    const response = await llm.invoke(
        "Reply with exactly: Qualix Gemini connection successful."
    );

    console.log("Response:", response.content);
}

main().catch((error) => {
    console.error("Connection failed:", error.message);
    process.exitCode = 1;
});
