import axios from "axios"
import { unlink } from "node:fs/promises"
import { isObjectIdOrHexString } from "mongoose"
import { graph } from "../graph/graph.js"
import { getMemory, saveMemory } from "../config/memory.js"
import { deductCredits } from "../utils/deductCredits.js"

export const agent = async (req, res) => {
    const file = req.file
    try {
        const userId = req.headers["x-user-id"]
        if (!userId) {
            return res.status(401).json({ message: "A user session is required" })
        }

        const { prompt, conversationId, agent: selectedAgent } = req.body || {}
        if (typeof prompt !== "string" || !prompt.trim() || !isObjectIdOrHexString(conversationId)) {
            return res.status(400).json({ message: "A prompt and valid conversationId are required" })
        }
        if (selectedAgent != null && typeof selectedAgent !== "string") {
            return res.status(400).json({ message: "Invalid agent" })
        }

        const history = await getMemory(conversationId, userId)
        const result = await graph.invoke({ userId, prompt, conversationId, file, agent: selectedAgent, history })
        const { aiResponse, images, artifacts } = result
        if (typeof aiResponse !== "string" || !aiResponse.trim()) {
            throw new Error("Agent returned an empty response")
        }

        const balance = result.billable
            ? await deductCredits(userId, result.agent, req.cookies?.session)
            : null
        const userMessage = { role: "user", content: prompt }
        const reply = { role: "assistant", content: aiResponse }
        const url = `${process.env.CHAT_SERVICE}/save-message`
        const options = { headers: { "x-user-id": userId } }
        await axios.post(url, { conversationId, ...userMessage }, options)
        await axios.post(url, { conversationId, ...reply, images, artifacts }, options)
        await saveMemory(conversationId, userId, [...history, userMessage, reply])

        return res.status(200).json({ answer: aiResponse, images, artifacts, credits: balance?.credits })
    } catch (error) {
        if (error.status === 429 && error.data?.remainingTime) {
            res.set("Retry-After", String(error.data.remainingTime))
            return res.status(429).json(error.data)
        }
        if (error.response?.status === 402) {
            return res.status(402).json({ message: "Insufficient credits" })
        }
        if (error.response?.status === 404) {
            return res.status(404).json({ message: "Conversation not found" })
        }
        console.error("Agent request failed:", error.name, error.code || error.status)
        return res.status(500).json({ message: "Unable to process the message" })
    } finally {
        if (file?.path) await unlink(file.path).catch(error => console.error("Upload cleanup failed:", error.code))
    }
}
