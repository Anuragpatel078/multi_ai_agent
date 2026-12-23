import { getModel } from "../config/llmModel.js"

export const router=async(state)=>{

    if(state.agent && state.agent!=="auto"){
        return {
    ...state,
    agent:state.agent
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
const agent=response.content
    .trim()
    .toLowerCase()
return {
    ...state,
    agent:agent === "image" ? "imageGen" : agent
}

}