import "dotenv/config"
import { ChatGroq } from "@langchain/groq"
import { ChatGoogleGenerativeAI } from "@langchain/google-genai"
import { ChatOpenRouter } from "@langchain/openrouter"

const groq = new ChatGroq({
    model: "openai/gpt-oss-120b",
    temperature: 0,
    maxTokens: undefined,
    maxRetries: 2,
})

export const gemini = (process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY) ? new ChatGoogleGenerativeAI({
    model: "gemini-2.5-pro",
    temperature: 0,
    maxRetries: 2,
}) : null

export const openRouter = process.env.OPENROUTER_API_KEY ? new ChatOpenRouter({
    model:"deepseek/deepseek-chat",
    temperature:0,
    maxTokens:2500
}) : null
export const getModel=async (agent)=>{
    switch (agent){
        case "chat":
            return groq;
        case "search":
            return groq;
        case "coding":
            return groq;
        case "imageAnalyzer":
            return gemini;
        default:
            return groq;

    }

}
