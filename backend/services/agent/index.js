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
    app.listen(port,()=>{
        console.log(`agent started at ${port}`)
    })
}

start().catch(error=>{
    console.error("agent service failed to start:",error)
    process.exitCode=1
})
