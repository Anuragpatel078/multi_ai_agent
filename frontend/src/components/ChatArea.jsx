import { useDispatch, useSelector, useStore } from 'react-redux'
import { useEffect } from 'react'
import Nav from './Nav'
import MessageList from './MessageList'
import ChatInput from './ChatInput'
import getMessages from '../features/getMessages'
import { setMessages } from '../redux/messageSlice'

const ChatArea = () => {
  const { selectedConversation } = useSelector(
    state => state.conversation
  )
  const dispatch = useDispatch()
  const store = useStore()
  const conversationId = selectedConversation?._id

  useEffect(() => {
    let cancelled = false
    dispatch(setMessages([]))
    if (!conversationId) return

    getMessages(conversationId)
      .then(messages => {
        // A send may already have refreshed this conversation while the first load was pending.
        if (!cancelled && store.getState().message.messages.length === 0) {
          dispatch(setMessages(messages))
        }
      })
      .catch(error => {
        if (!cancelled) console.error('Unable to load messages', error)
      })

    return () => {
      cancelled = true
    }
  }, [dispatch, store, conversationId])

  return (
    <div className='flex-1 min-w-0 flex flex-col'>
     <Nav />
     <MessageList />
     <ChatInput />
    </div>
  )
}

export default ChatArea
