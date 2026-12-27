import { PLANS } from "../config/Plans.js"
import Payment from "../models/payment.model.js"
import razorpay from "../config/razorpay.js"
import crypto from "crypto"
import axios from "axios"

export const createOrder=async(req,res)=>{
    try{
        const {plan}=req.body || {}
        const userId=req.headers["x-user-id"]
        if(!userId) return res.status(401).json({message:"unauthorized"})
        const selectedPlan=typeof plan==="string" && Object.hasOwn(PLANS,plan) && PLANS[plan]

        if(!selectedPlan){
            return res.status(404).json({message:"plan not found"})
        }
        const order=await razorpay.orders.create({
            amount:selectedPlan.amount*100,
            currency:"INR",
            receipt:`receipt-${Date.now()}`,
    })
    await Payment.create({
        userId,
        orderId:order.id,
        amount:selectedPlan.amount,
        credits:selectedPlan.credits,
        plan:selectedPlan.id,
        currency:order.currency,
        status:"created"
    })
    return res.status(200).json({order,plan:selectedPlan
    })
    }catch(error){
        console.error(error)
        return res.status(500).json({message:`create order error ${error}`})  
    }
}

export const verifyPayment=async(req,res)=>{
    try{
        const {razorpay_order_id,razorpay_payment_id,razorpay_signature}=req.body || {}
        const userId=req.headers["x-user-id"]
        if(!userId) return res.status(401).json({message:"unauthorized"})

        const generated_signature=crypto
        .createHmac("sha256",process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest("hex")

        if(generated_signature!==razorpay_signature){
            return res.status(400).json({message:"payment verification failed"})
        }

        const payment=await Payment.findOne({orderId:razorpay_order_id,userId})
        if(!payment){
            return res.status(404).json({message:"payment not found"})
        }
        await axios.post(`${process.env.AUTH_SERVICE}/update-plan`,{
            userId:payment.userId,
            sessionId:req.cookies?.session,
            orderId:payment.orderId,
            plan:payment.plan,
            credits:payment.credits,
        })
        payment.status="paid"
        payment.paymentId=razorpay_payment_id
        await payment.save()
        return res.status(200).json({message:"payment verified successfully"})
    }catch(error){
        console.error(error.message)
        return res.status(500).json({message:`verify payment error ${error}`})  
    }
}
