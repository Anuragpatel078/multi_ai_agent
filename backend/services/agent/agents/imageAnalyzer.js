import { getModel } from "../config/llmModel.js"
import { readFile } from "node:fs/promises"
import { HumanMessage, SystemMessage } from "@langchain/core/messages"

export const imageAnalyzerAgent = async (state) => {
    try {
        const llm = await getModel("imageAnalyzer")
        const imageBase64 = await readFile(state.file.path, "base64")
        const messages = [
            new SystemMessage(`You are CortexAI image analyzer Agent.

Rules:

- Analyze only the uploaded image.
- Answer the user's question accurately.
- If text exists in the image, extract it.
- If charts or tables exist, explain them.
- If something is unclear, say so.
- Use Markdown when helpful.
- Do not hallucinate.`),
            new HumanMessage({
                content: [
                    { type: "text", text: state.prompt },
                    {
                        type: "image_url",
                        image_url: { url: `data:${state.file.mimetype};base64,${imageBase64}` }
                    }
                ]
            })
        ]
        const response = await llm.invoke(messages)
        const text = typeof response.content === "string" ? response.content : response.text
        return { ...state, billable: true, aiResponse: text }
    } catch (error) {
        console.error("Image analysis failed:", error.name, error.status || error.code)
        return { ...state, aiResponse: "Failed to analyze the image." }
    }
}
