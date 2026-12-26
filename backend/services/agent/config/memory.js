import redis from "../../../shared/redis.js"
import { getMessages } from "../utils/getMessages.js"

const memoryKey = (conversationId, userId) => `messages-v3:${userId}:${conversationId}`
const recentMessages = messages => messages.slice(-20).map(({ role, content }) => ({ role, content }))

export const getMemory = async (conversationId, userId) => {
    try {
        const cached = await redis.get(memoryKey(conversationId, userId))
        if (cached) return recentMessages(JSON.parse(cached))
    } catch {
        console.warn("Unable to read cached messages. Loading conversation history.")
    }

    return recentMessages(await getMessages(conversationId, userId))
}

export const saveMemory = async (conversationId, userId, messages) => {
    try {
        const value = JSON.stringify(recentMessages(messages))
        await redis.set(memoryKey(conversationId, userId), value, "EX", 24 * 60 * 60)
    } catch {
        // The chat service has already saved both messages.
        console.warn("Unable to update cached messages.")
    }
}
