import { getModel } from "../config/llmModel.js";
import axios from "axios"
import { setTimeout as wait } from "node:timers/promises"
import { uploadToS3 } from "../utils/uploadToS3.js";
import { getFromS3 } from "../utils/getFromS3.js";

const isRateLimited = (error) => {
    const status = error.response?.status || error.status
    return status === 429 || (status === 402 && error.response?.data?.includes?.("FREE_LIMIT"))
}

const fetchImage = async (url) => {
    const options = { responseType: "arraybuffer", timeout: 90000 }
    for (let attempt = 0; ; attempt++) {
        try {
            return await axios.get(url, options)
        } catch (error) {
            const retryAfter = Number(error.response?.headers?.["retry-after"])
            const retryable = isRateLimited(error) || error.response?.status === 503
            if (attempt >= 2 || !retryable || !(retryAfter > 0 && retryAfter <= 60)) throw error
            await wait((retryAfter + 1) * 1000)
        }
    }
}

export const imageGenAgent=async (state)=>{
    let stage = "prompt"
    try {
        const llm = await getModel("image")
        const res = await llm.invoke(`

      You are an elite AI image prompt engineer.

    Convert the user request into a highly detailed image generation prompt.

    Requirements:

    - Cinematic lighting
    - Professional composition
    - Ultra realistic
    - High detail
    - Beautiful color palette
    - Sharp focus
    - 8K quality
    - Photorealistic
    - Depth of field
    - Professional photography
    - Stunning visuals

    Return only the image prompt.

    User Request:
    ${state.prompt}
        `)
        const prompt = res.content.trim()
        const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}`
        stage = "Pollinations"
        const { data, headers } = await fetchImage(imageUrl)
        const contentType = headers["content-type"]?.split(";")[0]
        const extension = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[contentType]
        if (!extension || !data.length || headers["x-error-type"]) {
            throw new Error("Invalid image response")
        }

        let downloadUrl
        try {
            const filename = `image-${Date.now()}.${extension}`
            await uploadToS3(filename, Buffer.from(data), contentType)
            downloadUrl = await getFromS3(filename)
        } catch (error) {
            console.error("Image storage failed:", error.name, error.$metadata?.httpStatusCode)
            // Re-fetching the prompt URL can trigger another generation or rate limit.
            return {
                ...state,
                billable: true,
                images: [`data:${contentType};base64,${Buffer.from(data).toString("base64")}`],
                aiResponse: "Image generated. The S3 download link is unavailable."
            }
        }

        return {
            ...state,
            billable: true,
            aiResponse: `![Generated Image](${downloadUrl})

📥 [Download Image](${downloadUrl})

⌛ Link expires in 10 minutes.`
        }
    } catch (error) {
        const status = error.response?.status || error.status
        console.error(`Image generation failed at ${stage}:`, status, error.code || error.name)
        return {
            ...state,
            aiResponse: isRateLimited(error)
                ? "Image generation is rate limited. Please try again in a minute."
                : "❌ Failed to generate image"
        }
    }
};
