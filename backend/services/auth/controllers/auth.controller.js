import { getAuth } from "firebase-admin/auth";
import {app} from '../config/firebase.js'
import User from "../models/user.model.js";
import crypto from "crypto"
import redis from "../../../shared/redis.js";

export const login=async(req,res)=>{
    try{
        const {token}=req.body
        const decoded= await getAuth(app).verifyIdToken(token)
        let user=await User.findOne({
            firebaseUid:decoded.uid
        })
        if(!user){
            user=await User.create({
                firebaseUid:decoded.uid,
                name:decoded.name,
                email:decoded.email,
                avatar:decoded.picture

            })
        }
        const sessionId=crypto.randomUUID()
        await redis.set(`user-session-${user._id}`,
            sessionId
        ,"EX",7*24*60*60)
        await redis.set(`session-${sessionId}`,JSON.stringify({
            userId:user._id,
            name:user.name,
            email:user.email,
            avatar:user.avatar,
            plan:user.plan,
            credits:user.credits,
            totalCredits:user.totalCredits,
            planExpiresAt:user.planExpiresAt
        }),"EX",7*24*60*60)


        res.cookie("session",sessionId,{
            httpOnly:true,
            secure:false,
            sameSite:"strict",
            maxAge:7*24*60*60*1000
        })
        return res.status(200).json(user)
    }catch(error){
        return res.status(500).json({message:`login error ${error}`})
        
    }
}


export const logout=async(req,res)=>{
    try{
        const sessionId=req.cookies?.session
        if(sessionId) await redis.del(`session-${sessionId}`)
        res.clearCookie("session")
        return res.status(200).json({message:"logout successful"})
    }catch(error){
        return res.status(500).json({message:`logout error ${error}`})
    }

}

const refreshSession = async (user, sessionId) => {
    sessionId = sessionId || await redis.get(`user-session-${user._id}`)
    if (!sessionId) return
    const key = `session-${sessionId}`
    const session = JSON.parse(await redis.get(key))
    if ((session?.userId ?? session?.userid) !== String(user._id)) return
    await redis.set(key, JSON.stringify({
        ...session,
        plan: user.plan,
        credits: user.credits,
        totalCredits: user.totalCredits,
        planExpiresAt: user.planExpiresAt
    }), "XX", "KEEPTTL")
}

const balance = { $ifNull: ["$credits", 100] }
const total = { $ifNull: ["$totalCredits", 100] }

export const updateUserPayment=async(req,res)=>{
    try{
        const {userId,orderId,plan,credits}=req.body || {}
        if(!userId || !orderId || !Number.isSafeInteger(credits) || credits <= 0) {
            return res.status(400).json({message:"Invalid payment details"})
        }
        const user=await User.findOneAndUpdate(
            {_id:userId,creditedOrders:{$ne:orderId}},
            [{ $set: {
                plan: { $literal: plan },
                planExpiresAt: new Date(Date.now()+30*24*60*60*1000),
                credits: { $add: [balance, credits] },
                totalCredits: { $add: [total, credits] },
                creditedOrders: { $concatArrays: [{ $ifNull: ["$creditedOrders", []] }, { $literal: [orderId] }] }
            } }],
            {returnDocument:"after", updatePipeline:true}
        ) || await User.findById(userId)
        if(!user) return res.status(404).json({message:"User not found"})

        await refreshSession(user, req.body.sessionId)

        return res.status(200).json(user)
    }catch(error){
        return res.status(500).json({message:`update user payment error ${error}`})
    }
}

const COST = { chat: 1, search: 1, image: 2, imageAnalyzer: 2, coding: 3, pdf: 3, pdfRag: 3, ppt: 3, imageGen: 3 }

export const deductCredits = async (req, res) => {
    try {
        const { userId, agent, sessionId } = req.body || {}
        if (!userId || !Object.hasOwn(COST, agent)) {
            return res.status(400).json({ message: "Invalid user or agent" })
        }
        const cost = COST[agent]
        const user = await User.findOneAndUpdate(
            { _id: userId, $expr: { $gte: [balance, cost] } },
            [{ $set: { credits: { $subtract: [balance, cost] }, totalCredits: total } }],
            { returnDocument: "after", updatePipeline: true }
        )
        if (!user) {
            if (!await User.exists({ _id: userId })) return res.status(404).json({ message: "User not found" })
            return res.status(402).json({ message: "Insufficient credits" })
        }
        await refreshSession(user, sessionId)
        return res.status(200).json({ credits: user.credits })
    } catch {
        return res.status(500).json({ message: "Unable to deduct credits" })
    }
}


