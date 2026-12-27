import { getModel } from "../config/llmModel.js"
import { generatepdf } from "../utils/generatePdf.js"
import { getFromS3 } from "../utils/getFromS3.js"
import { uploadToS3 } from "../utils/uploadToS3.js"

const documentFormat = {
    type: "json_schema",
    json_schema: {
        name: "pdf_document",
        strict: true,
        schema: {
            type: "object",
            additionalProperties: false,
            required: ["title", "subtitle", "sections"],
            properties: {
                title: { type: "string" },
                subtitle: { type: "string" },
                sections: {
                    type: "array", minItems: 4, maxItems: 8,
                    items: {
                        type: "object",
                        additionalProperties: false,
                        required: ["heading", "points"],
                        properties: {
                            heading: { type: "string" },
                            points: { type: "array", minItems: 3, maxItems: 6, items: { type: "string" } }
                        }
                    }
                }
            }
        }
    }
}

export const pdfAgent = async (state) => {
    try {
        const llm = await getModel("pdf")
        const prompt = `You are an expert document writer.
Return a JSON document with a title, subtitle and a single array of 4-8 sections.
Each section needs a heading and 3-6 concise points. Use plain text without Markdown or bullet symbols.

Topic:
${state.prompt}`

        const res = await llm.invoke(prompt, {
            response_format: documentFormat,
            max_completion_tokens: 4096
        })
        const text = typeof res.content === "string" ? res.content : res.text
        const data = JSON.parse(text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, ""))
        if (typeof data?.title !== "string" || !data.title.trim() ||
            !Array.isArray(data.sections) || !data.sections.length ||
            !data.sections.every(section => typeof section?.heading === "string" &&
                Array.isArray(section.points) && section.points.length &&
                section.points.every(point => typeof point === "string"))) {
            throw new Error("Invalid PDF content")
        }

        const pdfBuffer = await generatepdf(data)
        const filename = `pdf-${Date.now()}.pdf`
        await uploadToS3(filename, pdfBuffer, "application/pdf")
        const downloadUrl = await getFromS3(filename)

        return {
            ...state,
            billable: true,
            aiResponse: `# PDF Generated

**${data.title}**

📥 [Download PDF](${downloadUrl})

⌛ _Link expires in 10 minutes._`
        }
    } catch (error) {
        console.error("PDF generation failed:", error.name, error.code || error.status || error.$metadata?.httpStatusCode)
        return {
            ...state,
            aiResponse: "Failed to generate the PDF. Please try again."
        }
    }
}
