import { useSelector } from 'react-redux'
import { useDispatch } from 'react-redux'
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

  useEffect(() => {
    let cancelled = false

    if (!selectedConversation?._id) {
      dispatch(setMessages([]))
      return
    }

    dispatch(setMessages([]))

    getMessages(selectedConversation._id)
      .then(messages => {
        if (!cancelled) {
          dispatch(setMessages(messages))
        }
      })
      .catch(error => {
        console.error('Unable to load messages', error)
      })

    return () => {
      cancelled = true
    }
  }, [dispatch, selectedConversation?._id])



  return (
    <div className='flex-1 min-w-0 flex flex-col'>
     <Nav />
     <MessageList />
     <ChatInput />
    </div>
  )
}

export default ChatArea