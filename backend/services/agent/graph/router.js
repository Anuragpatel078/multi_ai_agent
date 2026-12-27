import { getModel } from "../config/llmModel.js"

const normalizeAgent=(agent)=>{
    const name=agent.trim().toLowerCase()
    if (name==="image" || name==="imagegen") return "imageGen"
    return ["chat","search","coding","pdf","ppt"].includes(name) ? name : "chat"
}

export const router=async(state)=>{

    if(state.file?.mimetype==="application/pdf"){
        return { ...state, agent:"pdfRag" }
    }
    if(state.file?.mimetype?.startsWith("image/")){
        return { ...state, agent:"imageAnalyzer" }
    }
    if(state.agent && state.agent!=="auto"){
        return {
            ...state,
            agent:normalizeAgent(state.agent)
        }
    }

    const llm= await getModel("router")
    const prompt=`you are an agent router.
    Available agenets:
    -chat
    -search
    -coding
    -pdf
    -ppt
    imageGen

    Rules:
    chat:
    General converstaion,
    explanations,
    learning,
    questions.

    search:
    Current event,
    latest information,
    news,
    recent development,
    internet lookup.

    coding:
    generate code,
    debug code,
    build projects,
    architecture,
    api design.

    ppt:
    Questions about generate ppts or ppt context.

    pdf:
    Questions about generate Pdfs or document context.

    imageGen:
    Generate image,
    create image

    return only one word:
    chat
    search
    coding
    pdf
    imageGen
    ppt

    User query:
    ${state.prompt}
    `

const response=await llm.invoke(prompt)
return {
    ...state,
    agent:normalizeAgent(response.content)
}

}
