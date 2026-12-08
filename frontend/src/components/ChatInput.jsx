import { Paperclip,Mic,Send} from 'lucide-react'
import { useState } from 'react'
import sendMessage from '../features/sendMessage'
import { useDispatch, useSelector } from 'react-redux'
import getMessages from '../features/getMessages'
import { setMessages } from '../redux/messageSlice'
import {
    addConversation,
    setConvTitle,
    setSelectedConversation
} from '../redux/conversationSlice'
import { createConversation } from '../features/createConversation'
import { updateConversation } from '../features/updateConversation'

const ChatInput = () => {
    const [value,setValue] = useState("")
    const [isSending,setIsSending] = useState(false)
    const [error,setError] = useState("")
    const {selectedConversation}=useSelector(state=>state.conversation)
    const dispatch=useDispatch()

    const handlesendMessage=async(event)=>{
        event.preventDefault()
        const prompt=value.trim()
        if(!prompt || isSending) return

        setIsSending(true)
        setError("")

        try {
            let conversation=selectedConversation
            if(!conversation?._id){
                conversation=await createConversation()
                if(!conversation?._id){
                    throw new Error("The server did not return a conversation.")
                }
                dispatch(addConversation(conversation))
                dispatch(setSelectedConversation(conversation))
                dispatch(setMessages([]))
            }

            const conversationId=conversation._id
            const payload={prompt,conversationId}
            const response=await sendMessage(payload)
            console.log("Assistant response:",response)
            setValue("")

            if(conversation.title==="New Chat"){
                const title=prompt.length>50 ? `${prompt.slice(0,47).trimEnd()}...` : prompt
                try {
                    await updateConversation({id:conversationId,title})
                    dispatch(setConvTitle({conversationId,title}))
                } catch (titleError) {
                    console.error("Unable to update conversation title:",titleError)
                    setError("Message sent, but the conversation title could not be saved.")
                }
            }

            try {
                const messages=await getMessages(conversationId)
                dispatch(setMessages(messages))
            } catch (refreshError) {
                console.error("Unable to refresh messages:",refreshError)
                setError("Your message was sent, but the conversation could not be refreshed.")
            }
        } catch (sendError) {
            console.error("Unable to send message:",sendError)
            setError("Unable to send your message. Please try again.")
        } finally {
            setIsSending(false)
        }
    }
  return (
    <div className='w-full overflow-hidden px-3 md:px-5 py-4 border-t border-white/[0.06] bg-[#0d0f14]'>
        <form onSubmit={handlesendMessage} className='flex flex-col gap-2 bg-white/[0.03] border border-white/[0.07] rounded-2xl px-4 pt-3.5 pb-3'>
        <textarea placeholder='Ask Anything...' onChange={(e)=>setValue(e.target.value)} value={value} onKeyDown={(event)=>{if(event.key==="Enter" && !event.shiftKey){event.preventDefault(); event.currentTarget.form?.requestSubmit()}}} className='w-full bg-transparent outline-none resize-none text-[14px] text-slate-200 placeholder:text-slate-600 leading-relaxed [scrollbar-width:none] [&::-webkit-scrollbar]:hidden disabled:opacity-50' rows={3} disabled={isSending}/>

         <div  className='flex items-center justify-between'>
            <div className='flex items-center gap-1'>
                <button type="button" className='flex items-center justify-center w-8 h-8 rounded-lg text-slate-600 hover:text-salte-400 hover:bg-white/[0.05] border border-transparent hover:border-white/[0.06] transition-all duration-150 bg-transparent cursor-pointer'>
                    <Paperclip size={16}  />
                </button>
                <button type="button" className='flex items-center justify-center w-8 h-8 rounded-lg text-slate-600 hover:text-salte-400 hover:bg-white/[0.05] border border-transparent hover:border-white/[0.06] transition-all duration-150 bg-transparent cursor-pointer'>
                    <Mic size={16}  />

                </button>

            </div>
            <button type="submit" disabled={value.trim().length===0 || isSending}
            className={`flex items-center justify-center w-8 h-8 rounded-lg border-none cursor-pointer transition-all duration-150 ${value.trim()?"bg-linear-to-br from-indigo-500 to-violet-700 hover:opacity-90 text-white"
                :"bg-white/[0.05] text-slate-600 cursor-not-allowed"}`}>
                <Send size={15 } />
            </button>

         </div>
        {error && <p role="alert" className="text-xs text-red-400">{error}</p>}
        </form>
    </div>
  )
}

export default ChatInput