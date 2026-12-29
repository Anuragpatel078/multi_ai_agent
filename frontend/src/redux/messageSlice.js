import { createSlice } from '@reduxjs/toolkit'

const messageSlice=createSlice({
    name:'message',
    initialState:{
        messages:[],
        artifacts:[],
        rateLimit:null,
        isLoading:false,
        loadingConversationId:null
    },
    reducers:{
         setMessages:(state,action)=>{
            state.messages=action.payload
            state.artifacts=action.payload.findLast(msg=>msg.artifacts?.length)?.artifacts || []
        },
        addMessage:(state,action)=>{
            state.messages.push(action.payload)
        },
        setArtifacts:(state,action)=>{
            state.artifacts=action.payload
        },
        startLoading:(state,action)=>{
            state.rateLimit=null
            state.isLoading=true
            state.loadingConversationId=action.payload
        },
        setRateLimit:(state,action)=>{
            state.rateLimit={...action.payload, conversationId:state.loadingConversationId}
        },
        stopLoading:(state)=>{
            state.isLoading=false
            state.loadingConversationId=null
        }
    }
})
export const {setMessages, addMessage, setArtifacts, startLoading, stopLoading, setRateLimit}=messageSlice.actions
export default messageSlice.reducer
