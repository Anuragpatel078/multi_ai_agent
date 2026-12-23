import axios from "axios"
import { graph } from "../graph/graph.js"
import { addMessage } from "../config/memory.js"
export const agent=async (req,res)=>{
    try{

        const {prompt,conversationId,agent}=req.body

       

        if(typeof prompt !== "string" || !prompt.trim() || !conversationId){
            return res.status(400).json({message:"A prompt and conversationId are required"})
        }
        const result=await graph.invoke({
            prompt,conversationId,agent
        })
        const response=result.aiResponse
        if(typeof response!=="string" || !response.trim()){
            throw new Error("Agent returned an empty response")
        }
        await axios.post(`${process.env.CHAT_SERVICE}/save-message`,{
            conversationId,role:"user",content:prompt
        })
        await axios.post(`${process.env.CHAT_SERVICE}/save-message`,{
            conversationId,role:"assistant",content:response,images:result?.images,artifacts:result?.artifacts
        })
        await addMessage(conversationId,"user",prompt)
        await addMessage(conversationId,"assistant",response)
        return res.status(200).json({
              answer:result.aiResponse,
            images:result.images,
            artifacts:result.artifacts

        }
          
            )


    }catch(error){
        return res.status(500).json({message:`agent error ${error}`})

    }
}