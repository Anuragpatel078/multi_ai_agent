import { readFile } from "node:fs/promises"
import { randomUUID } from "node:crypto"
import { PDFParse } from "pdf-parse"
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters"
import { vectorStore } from "../config/vectorDb.js"
import { getModel } from "../config/llmModel.js"
import { SystemMessage, HumanMessage } from "@langchain/core/messages"

export const pdfRagAgent = async (state) => {
    const collectionName = `pdf-${randomUUID()}`
    let store
    try {
        const pdf = new PDFParse({ data: await readFile(state.file.path) })
        const { text } = await pdf.getText({ pageJoiner: "" }).finally(() => pdf.destroy())
        if (!text.trim()) return { ...state, aiResponse: "No readable text found in this PDF." }
        const splitter = new RecursiveCharacterTextSplitter({ chunkSize: 1000, chunkOverlap: 200 })
        const docs = await splitter.createDocuments([text])
        store = await vectorStore(docs, collectionName)
        const relevantDocs = await store.similaritySearch(state.prompt, 5)
        const context = relevantDocs.map(doc => doc.pageContent).join("\n\n")
        const llm = await getModel("pdfRag")
        const messages = [
            new SystemMessage(`You are AgentAI PDF Assistant.

Rules:

- Answer ONLY from the uploaded PDF.

- Never make up information.

- If the answer is not present in the PDF, reply:

"I couldn't find this information in the uploaded PDF."

- Use Markdown formatting.`),
            new HumanMessage(`Context: ${context}\nQuestion: ${state.prompt}`)
        ]
        const response = await llm.invoke(messages)
        return { ...state, billable: true, aiResponse: response.content }
    } catch (error) {
        console.error("PDF analysis failed:", error.name, error.status || error.code)
        return { ...state, aiResponse: "Failed to analyze the PDF." }
    } finally {
        if (store) await store.client.deleteCollection(collectionName).catch(error => {
            console.error("PDF collection cleanup failed:", error.name)
        })
    }
}
