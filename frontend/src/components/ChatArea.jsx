import { useSelector } from 'react-redux'
import React from 'react'
import Nav from './Nav'
import MessageList from './MessageList'
import ChatInput from './ChatInput'
import { useEffect } from 'react'
import getMessages from '../features/getMessages'
import { useDispatch } from 'react-redux'
import { setMessages } from '../redux/messageSlice'

const ChatArea = () => {
  const activeConversationId = useSelector(state => state.conversation.activeConversationId)
  const activeConversation = useSelector(state =>
    state.conversation.conversations.find(conversation => conversation._id === activeConversationId)
  )
  const {selectedConversation}=useSelector(state=>state.conversation)
  const dispatch=useDispatch()
  useEffect(()=>{
    const getMesg=async()=>{
      if(selectedConversation){
     const data = await getMessages(selectedConversation?._id)
     dispatch(setMessages(data))

    }
  }
  getMesg()

  },[selectedConversation])



  return (
    <div className='flex-1 flex flex-col'>
     <Nav />
     <MessageList />
     <ChatInput />
    </div>
  )
}

export default ChatArea