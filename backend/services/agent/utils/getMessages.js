import axios from "axios"

export const getMessages=async(conversationId,userId)=>{
    const {data}=await axios.get(`${process.env.CHAT_SERVICE}/get-messages/${conversationId}`, {
        headers: { "x-user-id": userId }
    })
    return data
}
