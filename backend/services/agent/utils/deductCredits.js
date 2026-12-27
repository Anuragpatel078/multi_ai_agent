import axios from "axios"

export const deductCredits = async (userId, agent, sessionId) => {
    const { data } = await axios.post(`${process.env.AUTH_SERVICE}/deduct-credits`, {
        userId,
        agent,
        sessionId
    })
    return data
}
