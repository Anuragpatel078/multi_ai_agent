import redis from "../../../shared/redis.js"

const limits = {
    chat: 20,
    coding: 5,
    imageGen: 5,
    pdf: 5,
    ppt: 5,
    search: 15,
    imageAnalyzer: 5,
    pdfRag: 5
}

// Increment and set the first expiry atomically. Retries never extend the window.
const countRequest = `
    local count = redis.call('INCR', KEYS[1])
    local ttl = redis.call('PTTL', KEYS[1])
    if ttl < 0 then
        redis.call('EXPIRE', KEYS[1], 60)
        ttl = 60000
    end
    return {count, ttl}
`

export const checkAgentLimit = async (userId, agent) => {
    if (!userId || !Object.hasOwn(limits, agent)) throw new Error("Invalid user or agent")
    const limit = limits[agent]
    const [count, ttl] = await redis.eval(countRequest, 1, `rate:${userId}:${agent}`)
    if (count > limit) {
        const remainingTime = Math.max(1, Math.ceil(ttl / 1000))
        const retryAfter = `${remainingTime}s`
        const message = `You have reached the ${agent} limit (${limit} requests/minute). Try again in ${retryAfter}.`
        const error = new Error(message)
        error.status = 429
        error.data = { success: false, agent, limit, remainingTime, retryAfter, message }
        throw error
    }
    return { remaining: limit - count, limit }
}
