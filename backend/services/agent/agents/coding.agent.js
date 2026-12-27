import { getModel } from "../config/llmModel.js"

const getText = ({content}) => Array.isArray(content)
    ? content.map(part => typeof part === "string" ? part : part?.text || "").join("")
    : String(content || "")

// Keep source code verbatim. JSON escaping can corrupt quotes and newlines in JS.
function readFiles(text) {
    const blocks = [...text.matchAll(/^<<<FILE:[ \t]*([^>\r\n]+)>>>[ \t]*\r?\n([\s\S]*?)\r?\n<<<END_FILE>>>[ \t]*$/gm)]
    if (blocks.length) {
        if (blocks.length !== text.match(/^<<<FILE:/gm).length) return []
        return blocks.map(([, name, content]) => ({ name: name.trim(), content }))
    }

    // Some responses still use the original files JSON format.
    try {
        const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)
        // Only remove trailing commas outside quoted file content.
        const data = JSON.parse(json.replace(/"(?:[^"\\]|\\.)*"|,\s*(?=[}\]])/gs, token =>
            token.startsWith(",") ? "" : token.replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/\t/g, "\\t")
        ))
        if (Array.isArray(data.files)) return data.files
        return Object.entries(data).map(([name, content]) => ({ name, content }))
    } catch {
        return []
    }
}

export const codingAgent = async (state) => {
    const intentLlm=await getModel("intent")
    const llm=await getModel("coding")
    const intentRes=await intentLlm.invoke(`
          You are an intent classifier.

Return ONLY one of these values.

CODE_GENERATION
CODE_REVIEW
CODE_EXPLANATION
DEBUGGING
OPTIMIZATION
CONVERSION
DOCUMENTATION

User Request:
${state.prompt}
    `)
    const intent=getText(intentRes).trim().toUpperCase()
    if (intent === "CODE_GENERATION") {
        const prompt= `
You are CortexAI Coding Agent.

Generate the requested project.

Default stack:
- HTML
- CSS
- JavaScript

Use React / Next.js / Vue ONLY if explicitly requested.

Rules:

- Responsive
- Modern UI
- CSS Variables
- Flexbox/Grid
- Smooth Scroll
- Hover Effects
- Beautiful spacing
- Single page unless user asks otherwise.
- For plain web projects, link style.css and script.js from index.html using relative paths.
- Run the script after the page is ready. Use in-memory state in the sandboxed preview.
- Make the requested controls functional, including add, remove and total for shopping carts.
- Keep the implementation concise. Finish every file and avoid duplicating code between files.

IMAGES
=========================

Use real direct images.unsplash.com URLs. Choose photos with known, exact Unsplash photo IDs. Never invent IDs or use placeholders. If an image fails, hide it with an onerror handler and preserve the layout.
For food menus only, prefer these photo IDs where relevant:
pizza photo-1513104890138-7c749659a591, salad photo-1512621776951-a57141f2eefd,
burger photo-1550547660-d9450f859349, sushi photo-1553621042-f6e147245754,
cake photo-1578985545062-69928b1d9587, fries photo-1573080496219-bb080dd4f877.

Return one block per file, using these exact marker lines with the filename:
<<<FILE: index.html>>>
<!doctype html>
...complete file contents...
<<<END_FILE>>>
<<<FILE: style.css>>>
...complete file contents...
<<<END_FILE>>>
<<<FILE: script.js>>>
...complete file contents...
<<<END_FILE>>>

Use the correct filenames and extensions for the requested stack. Include only the files needed.
Use raw source code with normal quotes and line breaks. Do not wrap it in JSON or Markdown.
Do not include any explanations, placeholders or text outside the blocks.

User Request:
${state.prompt}
`
        for (let attempt = 0; attempt < 2; attempt++) {
            const request = attempt === 0 ? prompt : prompt + "\nReturn a smaller complete project. Use the exact file markers."
            const res = await llm.invoke(request, { max_completion_tokens: 8192, reasoning_effort: "low" })
            if (res.response_metadata?.finish_reason === "length") continue

            const files = readFiles(getText(res))
            if (!files.length || !files.every(file =>
                typeof file?.name === "string" && file.name.trim() &&
                typeof file.content === "string" && file.content.trim()
            )) continue

            return {
                ...state,
                billable: true,
                aiResponse: "Code generated successfully.",
                artifacts: [{ id: Date.now(), type: "project", files, title: state.prompt }]
            }
        }
        return {
            ...state,
            aiResponse: "The project was incomplete. Try a smaller request so I can finish all the files.",
            artifacts: []
        }
    }
    const res = await llm.invoke(`
     The user's request is:

${intent}

Return Markdown only.

Never generate project files.

Use headings like:

# Overview

## Explanation

## Problems

## Improvements

## Best Practices

## Optimized Code (if needed)

User Request:

${state.prompt}

`)
    return { ...state, billable: true, aiResponse: getText(res), artifacts: [] }
}
