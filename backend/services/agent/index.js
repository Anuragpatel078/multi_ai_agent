import express from "express"
import cookieParser from "cookie-parser"
import dotenv from "dotenv"
import connectDB from "./config/db.js";

dotenv.config();

const port=process.env.PORT

const app=express()
app.use(cookieParser())
app.use(express.json())

app.get("/",(req,res)=>{
    res.json({message:"hello from agent"})
})

const start=async()=>{
    await connectDB()
    const {default:router}=await import("./routes/agent.route.js")
    app.use("/",router)
    app.use((err,req,res,next)=>{
        if (res.headersSent) return next(err)
        if (err.status === 400) return res.status(400).json({ message: "Invalid request" })
        if (err.status === 413) return res.status(413).json({ message: "Request too large" })
        console.error("Agent service error:", err.name, err.code)
        return res.status(500).json({ message: "Internal server error" })
    })
    app.listen(port,()=>{
        console.log(`agent started at ${port}`)
    })
}

start().catch(error=>{
    console.error("agent service failed to start:",error)
    process.exitCode=1
})
