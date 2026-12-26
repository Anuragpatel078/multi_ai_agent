import redis from "../../shared/redis.js"

const protect=async(req,res,next)=>{
    try{
        const sessionId=req.cookies?.session
        if(!sessionId){
            return res.status(401).json({message:"unauthorized"})
        }
        const session=await redis.get(`session-${sessionId}`)
        if(!session){
            return res.status(401).json({message:"session expired"})
        }
        req.user=JSON.parse(session)
        if(!req.user?.userId && !req.user?.userid){
            return res.status(401).json({message:"invalid session"})
        }
        next()
    }
    catch{
        return res.status(500).json({message:"internal server error"})
    }
}
export default protect
