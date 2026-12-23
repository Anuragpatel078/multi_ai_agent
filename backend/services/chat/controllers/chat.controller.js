import Message from "../models/message.model.js"
import Conversation from "../models/conversaton.model.js"
export const createConversation=async(req,res)=>{
    try{
        const userId=req.headers["x-user-id"]
        if(!userId){
            return res.status(401).json({message:"A user session is required"})
        }
        const conversation =await Conversation.create({
            userId:userId
        })
        return res.status(200).json(conversation)
    }
    catch(error){
        return res.status(500).json({message:`create conversation error ${error}`})

    }
}

export const getConversation=async(req,res)=>{
    try{
        const userId=req.headers["x-user-id"]
        if(!userId){
            return res.status(401).json({message:"A user session is required"})
        }
        const conversation =await Conversation.find({
            userId:userId
        }).sort({updatedAt:-1})
        return res.status(200).json(conversation)
    }
    catch(error){
        return res.status(500).json({message:`get conversation error ${error}`})

    }
}
export const updateConversation=async(req,res)=>{
    try{
        const {id,title}=req.body
        const userId=req.headers["x-user-id"]
        if(!userId){
            return res.status(401).json({message:"A user session is required"})
        }
        if(!id || typeof title!=="string" || !title.trim()){
            return res.status(400).json({message:"A conversation id and title are required"})
        }

        const conversation=await Conversation.findOneAndUpdate(
            {_id:id,userId},
            {title:title.trim()},
            {returnDocument:"after",runValidators:true}
        )
        if(!conversation){
            return res.status(404).json({message:"Conversation not found"})
        }
        return res.status(200).json(conversation)
    }
    catch(error){
        return res.status(500).json({message:`update conversation error ${error}`})

    }
}

export const saveMessage=async(req,res)=>{
    try{
        const {conversationId,role,content,images,artifacts}=req.body
        if(!conversationId || !["user","assistant"].includes(role) || typeof content!=="string"){
            return res.status(400).json({message:"A conversationId, valid role, and string content are required"})
        }
        const conversation=await Conversation.findById(conversationId)
        if(!conversation){
            return res.status(404).json({message:"Conversation not found"})
        }

        const message=await Message.create({
            conversationId,
            content,
            role,
            images,
            artifacts
        })
        conversation.updatedAt=new Date()
        await conversation.save()
        return res.status(200).json(message)

    }catch(error){
         return res.status(500).json({message:`save message error ${error}`})

    }
}
export const getMessages=async(req,res)=>{
    try{
        
        const messages=await Message.find({
            conversationId:req.params.conversationId
        }).sort({createdAt:1})
        return res.status(200).json(messages)

    }catch(error){
         return res.status(500).json({message:`get message error ${error}`})

    }
}
