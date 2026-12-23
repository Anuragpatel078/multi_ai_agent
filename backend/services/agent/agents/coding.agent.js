import { getModel } from "../config/llmModel.js"

export const codingAgent=async (state)=>{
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
    const intentText=typeof intentRes.content==="string"
        ? intentRes.content
        : Array.isArray(intentRes.content)
            ? intentRes.content.map(part=>typeof part==="string" ? part : part?.text || "").join("")
            : String(intentRes.content || "")
    const intent=intentText.trim().toUpperCase()
    if(intent=="CODE_GENERATION"){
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

Return ONLY valid JSON.

Schema:

{
  "files": [
    {
      "name": "index.html",
      "content": "..."
    },
    {
      "name": "style.css",
      "content": "..."
    },
    {
      "name": "script.js",
      "content": "..."
    }
  ]
}
  Rules:

- Output must start with {
- Output must end with }
- No markdown
- No explanation
- No extra text
- No \`\`\`
- Never mention intent

User Request:
${state.prompt}
`
const res=await llm.invoke(prompt)
const generatedText=typeof res.content==="string"
    ? res.content
    : Array.isArray(res.content)
        ? res.content.map(part=>typeof part==="string" ? part : part?.text || "").join("")
        : String(res.content || "")
let data
try {
    const jsonText=generatedText.trim().replace(/^```(?:json)?\s*/i,"").replace(/\s*```$/,"")
    data=JSON.parse(jsonText)
} catch {
    throw new Error("Coding agent returned invalid JSON")
}
return {
    ...state,
    aiResponse:"code Generated successfully",
    artifacts:[
        {
            id:Date.now(),
            type:"project",
            files:data.files || [],
            title:state.prompt

        }
    ]
}
}
const res=await llm.invoke(`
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
const data=typeof res.content==="string"
    ? res.content
    : Array.isArray(res.content)
        ? res.content.map(part=>typeof part==="string" ? part : part?.text || "").join("")
        : String(res.content || "")
return {
    ...state,
    aiResponse:data,
    artifacts:[]
}
}