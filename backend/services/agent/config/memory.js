import redis from '../../../shared/redis.js'
import { getMessages } from '../utils/getMessages.js'

export const getMemory=async (conversationId)=>{
    const key=`messages-v2-${conversationId}`
    const cached=await redis.get(key)
    if(cached){
        return JSON.parse(cached)
    }
    const messages=await getMessages(conversationId)
        await redis.set(key,JSON.stringify(messages),"EX",24*60*60)

        return messages
}

export const addMessage=async(conversationId,role,content)=>{
    const key=`messages-v2-${conversationId}`
    const rawmessages=await redis.get(key)
    const messages=rawmessages?JSON.parse(rawmessages):[]
    messages.push({role,content})

    if(messages.length>20){
        messages.shift()
    }
    await redis.set(key,JSON.stringify(messages),"EX",24*60*60)


}