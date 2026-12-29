import {Annotation} from "@langchain/langgraph"
export const agentState=Annotation.Root({
    userId:Annotation(),
    prompt:Annotation(),
    aiResponse:Annotation(),
    agent:Annotation(),
    conversationId:Annotation(),
    history:Annotation(),
    searchResults:Annotation(),
    images:Annotation(),
    artifacts:Annotation(),
    billable:Annotation(),
    file:Annotation(),
});
