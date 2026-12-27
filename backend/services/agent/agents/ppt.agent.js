import { getModel } from "../config/llmModel.js"
import { generatePpt } from "../utils/generatePpt.js"
import { getFromS3 } from "../utils/getFromS3.js"
import { uploadToS3 } from "../utils/uploadToS3.js"

const presentationFormat = {
    type: "json_schema",
    json_schema: {
        name: "presentation",
        strict: true,
        schema: {
            type: "object",
            additionalProperties: false,
            required: ["title", "subtitle", "slides"],
            properties: {
                title: { type: "string" },
                subtitle: { type: "string" },
                slides: {
                    type: "array", minItems: 6, maxItems: 6,
                    items: {
                        type: "object",
                        additionalProperties: false,
                        required: ["title", "points"],
                        properties: {
                            title: { type: "string" },
                            points: { type: "array", minItems: 4, maxItems: 6, items: { type: "string" } }
                        }
                    }
                }
            }
        }
    }
}

const hasText = value => typeof value === "string" && value.trim().length > 0

export const pptAgent = async (state) => {
    try {
        const llm = await getModel("ppt")
        const prompt = `You are a professional presentation designer.
Return a JSON presentation with a title, subtitle and exactly 6 content slides.
Each slide needs a short title and 4-6 concise points. Use plain text without bullet symbols or Markdown.
The cover and thank-you slides are added separately.

Topic:
${state.prompt}`

        const res = await llm.invoke(prompt, {
            response_format: presentationFormat,
            max_completion_tokens: 4096
        })
        const text = typeof res.content === "string" ? res.content : res.text
        const data = JSON.parse(text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, ""))
        if (!hasText(data?.title) || !Array.isArray(data.slides) || data.slides.length !== 6 ||
            !data.slides.every(slide => hasText(slide?.title) && Array.isArray(slide.points) &&
                slide.points.length >= 4 && slide.points.length <= 6 && slide.points.every(hasText))) {
            throw new Error("Invalid presentation content")
        }

        const ppt = await generatePpt(data)
        const buffer = await ppt.write({ outputType: "nodebuffer" })
        const filename = `ppt-${Date.now()}.pptx`
        await uploadToS3(filename, buffer, "application/vnd.openxmlformats-officedocument.presentationml.presentation")
        const downloadUrl = await getFromS3(filename, 24 * 60 * 60)

        return {
            ...state,
            billable: true,
            aiResponse: `# ✅ Presentation Generated

**${data.title}**

📥 [Download PPT](${downloadUrl})

_Link expires in 24 hours._`
        }
    } catch (error) {
        console.error("Presentation generation failed:", error.name, error.code || error.status || error.$metadata?.httpStatusCode)
        return {
            ...state,
            aiResponse: "Failed to generate the presentation. Please try again."
        }
    }
}
