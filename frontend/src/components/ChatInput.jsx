import { Paperclip, Mic, MicOff, Send, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import sendMessage from '../features/sendMessage'
import { useDispatch, useSelector, useStore } from 'react-redux'
import getMessages from '../features/getMessages'
import { setMessages, setRateLimit, startLoading, stopLoading } from '../redux/messageSlice'
import { setUserdata } from '../redux/userSlice'
import {
    addConversation,
    setConvTitle,
    setSelectedConversation
} from '../redux/conversationSlice'
import { createConversation } from '../features/createConversation'
import { updateConversation } from '../features/updateConversation'
import Artifact from './Artifact'
import { Zap,MessageSquare,Code2,FileText,Presentation,ImageIcon,Globe } from 'lucide-react'

const ChatInput = () => {
    const [value,setValue] = useState("")
    const [selectedAgent,setSelectedAgent] = useState("auto")
    const isSending = useSelector(state => state.message.isLoading)
    const [error,setError] = useState("")
    const {selectedConversation}=useSelector(state=>state.conversation)
    const [selectedFile,setSelectedFile]=useState(null)
    const [listening,setListening]=useState(false)
    const recognitionRef=useRef(null)
    const fileRef = useRef(null)
    const previewRef = useRef(null)
    const dispatch=useDispatch()
    const store=useStore()

    useEffect(() => {
        return () => recognitionRef.current?.abort()
    }, [])

    const cancelDictation = () => {
        const recognition = recognitionRef.current
        if (!recognition) return
        // Ignore pending speech results once the draft is edited or sent.
        recognition.onresult = recognition.onerror = recognition.onend = null
        recognitionRef.current = null
        setListening(false)
        recognition.abort()
    }

    const toggleMic = () => {
        if (recognitionRef.current) {
            recognitionRef.current.stop()
            return
        }

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
        if (!SpeechRecognition) {
            setError("Speech recognition is not supported in this browser.")
            return
        }

        setError("")
        try {
            const recognition = new SpeechRecognition()
            recognition.lang = "en-US"
            recognition.interimResults = true
            recognition.continuous = true
            recognition.onresult = event => {
                // Each event includes earlier phrases and the latest interim text.
                const transcript = Array.from(event.results, result => result[0].transcript.trim()).join(" ")
                setValue([value.trimEnd(), transcript].filter(Boolean).join(" "))
            }
            recognition.onend = () => {
                recognitionRef.current = null
                setListening(false)
            }
            recognition.onerror = event => {
                if (event.error === "aborted") return
                setError(event.error === "not-allowed"
                    ? "Allow microphone access to use voice input."
                    : "Speech recognition failed. Please try again.")
            }
            recognition.start()
            recognitionRef.current = recognition
            setListening(true)
        } catch {
            setError("Unable to start voice input. Please check your microphone.")
        }
    }

    useEffect(() => {
        if (!selectedFile || !previewRef.current) return
        const url = URL.createObjectURL(selectedFile)
        previewRef.current.src = url
        return () => URL.revokeObjectURL(url)
    }, [selectedFile])

    const clearFile = () => {
        setSelectedFile(null)
        if (fileRef.current) fileRef.current.value = ""
    }

    const handlesendMessage=async(event)=>{
        event.preventDefault()
        const prompt=value.trim()
        if(!prompt || isSending) return

        cancelDictation()
        dispatch(startLoading(selectedConversation?._id))
        setError("")

        try {
            let conversation=selectedConversation
            if(!conversation?._id){
                conversation=await createConversation()
                if(!conversation?._id){
                    throw new Error("The server did not return a conversation.")
                }
                dispatch(addConversation(conversation))
                dispatch(startLoading(conversation._id))
                dispatch(setSelectedConversation(conversation))
                dispatch(setMessages([]))
            }

            const conversationId=conversation._id
            const payload = { prompt, conversationId, agent: selectedAgent.toLowerCase() }
            if (selectedFile) payload.file = selectedFile

            const user = store.getState().user.userData
            const { credits } = await sendMessage(payload)
            if (credits != null && user && user === store.getState().user.userData) {
                dispatch(setUserdata({ ...user, credits }))
            }
            setValue("")
            clearFile()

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
                if(store.getState().conversation.selectedConversation?._id===conversationId){
                    dispatch(setMessages(messages))
                }
            } catch (refreshError) {
                console.error("Unable to refresh messages:",refreshError)
                setError("Your message was sent, but the conversation could not be refreshed.")
            }
        } catch (sendError) {
            const { status, data } = sendError.response ?? {}
            if (status === 429) {
                dispatch(setRateLimit({ prompt, message: data?.message || "Too many requests. Please try again shortly." }))
                return
            }
            console.error("Unable to send message:",sendError)
            if (selectedFile && (status === 400 || status === 413)) {
                clearFile()
                setError(data?.message || "Unable to upload this file.")
            } else {
                setError(status === 402 ? "Insufficient credits." : "Unable to send your message. Please try again.")
            }
        } finally {
            dispatch(stopLoading())
        }
    }
   const agents=[
    {id:"auto",
    icon:Zap,
    label:"Auto"
    },
    {
        id:"chat",
        icon:MessageSquare,
        label:"Chat"
    },
    {
        id:"coding",
        icon:Code2,
        label:"Coding"
    },
    {
        id:"pdf",
        icon:FileText,
        label:"PDF"
    },
    {
        id:"ppt",
        icon:Presentation,
        label:"PPT"
    },{
        id:"image",
        icon:ImageIcon,
        label:"Image"
    },
    {
        id:"search",
        icon:Globe,
        label:"Search"
    }
   ]




  return (
    <div className='w-full overflow-hidden px-3 md:px-5 py-4 border-t border-white/[0.06] bg-[#0d0f14]'>
        <form onSubmit={handlesendMessage} className='flex flex-col gap-2 bg-white/[0.03] border border-white/[0.07] rounded-2xl px-4 pt-3.5 pb-3'>
        <div className='flex w-full lg:w-[80%] gap-2 lg:pr-2 flex-wrap'>
            {agents.map((agent)=>{
                const isActive=selectedAgent===agent.id
                const Icon=agent.icon
                return(
                    <button
                        key={agent.id}
                        type="button"
                        onClick={()=>setSelectedAgent(agent.id)}
                        className={`flex-shrink-0 cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium border transition-all ${
                            isActive
                                ? "bg-gradient-to-r from-indigo-500 to-violet-600 text-white border-transparent shadow-[0_1px_8px_rgba(99,102,241,.35)]"
                                : "bg-white/[0.03] text-slate-400 border-white/[0.06] hover:bg-white/[0.07]"
                        }`}
                    >
                        <Icon size={14} className={
                            isActive?
                            "text-white"
                            :"text-slate-500"
                        }/>
                        {agent.label}
                    </button>
                )


            })}
            </div>


            {selectedFile && (
                <div className="inline-flex max-w-full self-start items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2">
                    {selectedFile.type.startsWith("image/") ? (
                        <img ref={previewRef} alt="Selected" className="w-10 h-10 shrink-0 object-cover rounded-xl" />
                    ) : (
                        <FileText size={16} className="shrink-0 text-red-400" />
                    )}
                    <div className="min-w-0">
                        <p className="truncate text-sm text-white">{selectedFile.name}</p>
                        <p className="text-xs text-slate-400">{Math.ceil(selectedFile.size / 1024)} KB</p>
                    </div>
                    <button type="button" aria-label="Remove attachment" disabled={isSending} className="ml-2" onClick={clearFile}>
                        <X size={14} className="text-slate-500 hover:text-white" />
                    </button>
                </div>
            )}
        <div className="flex items-start gap-2">
            <textarea placeholder='Ask Anything...' onChange={event => {
                cancelDictation()
                setValue(event.target.value)
            }} value={value} onKeyDown={(event)=>{if(event.key==="Enter" && !event.shiftKey){event.preventDefault(); event.currentTarget.form?.requestSubmit()}}} className='min-w-0 flex-1 bg-transparent outline-none resize-none text-[14px] text-slate-200 placeholder:text-slate-600 leading-relaxed [scrollbar-width:none] [&::-webkit-scrollbar]:hidden disabled:opacity-50' rows={3} disabled={isSending}/>
            <Artifact mobile />
        </div>

         <div  className='flex items-center justify-between'>
            <div className='flex items-center gap-1'>

                <input type="file" accept=".pdf,image/*" hidden ref={fileRef}
                    onChange={e => setSelectedFile(e.target.files[0] ?? null)} />
                <button type="button" disabled={isSending} className='flex items-center justify-center w-8 h-8 rounded-lg text-slate-600 hover:text-slate-400 hover:bg-white/[0.05] border border-transparent hover:border-white/[0.06] transition-all duration-150 bg-transparent cursor-pointer' onClick={()=>fileRef.current?.click()}>
                    <Paperclip size={16}  />
                </button>
                <button onClick={toggleMic} type="button" disabled={isSending}
                    aria-label={listening ? "Stop voice input" : "Start voice input"}
                    className={`flex items-center justify-center w-8 h-8 rounded-lg transition-all duration-150 cursor-pointer ${listening?"bg-red-500 text-white":"bg-transparent text-slate-600 hover:bg-white/[0.05]"}`}>
                   {listening?<Mic size={16}/>:<MicOff size={16}/>}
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
