import { getModel } from "../config/llmModel.js"
import { getMemory } from "../config/memory.js"
import {
    SystemMessage,
    HumanMessage,
    AIMessage
} from "@langchain/core/messages";

export const chatAgent=async (state)=>{
   try{ const llm=await getModel("chat")
    const history=await getMemory(state.conversationId)

    const searchContext=state.searchResults?`
    web Search Results:
    ${JSON.stringify(state.searchResults)}
    Answer the user using only the above search results`
    :""

    const systemprompt=`you are agentVerse,an intelligent ai assistant.
    ${searchContext}

    If searchContext exits:

    - use search Results to answer.
    -Do not mention internal tools.

    Rules:

    -for simple questions,greatings, and short queries,respond naturally in plain text.
    -for techincal,educational,coding ,or detailed topics,use clean Markdown.

formatting:

- use # for titles and ## for sections.
-leave a blank line after headings.
-use bullet points for lists.
-use numbered lists for steps.
-use fenced code blocks with language tags for code.
-keep paragraphs short and readable.
-never write headings and content on the same line.
-never generate larger walls of text.
`

    const messages=[
        new SystemMessage(systemprompt),
    ]
    history.forEach((msg)=>{
        if(msg.role==="user"){
            messages.push(new HumanMessage(msg.content))
        }
        if(msg.role==="assistant"){
            messages.push(new AIMessage(msg.content))
        }
    });
    messages.push(new HumanMessage(state.prompt))

    const response = await llm.invoke(messages)
    return {
        ...state,
        aiResponse:response.content
    }

   }
   catch{
    return {
        ...state,
        aiResponse:"❌ Failed to generate Response"
    }
   }
}
