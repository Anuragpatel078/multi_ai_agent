import express from "express"
import "dotenv/config"
import cookieParser from "cookie-parser"
import connectDB from "./config/db.js";
import router from "./routes/billing.route.js"

const port=process.env.PORT

const app=express()
app.use(express.json())
app.use(cookieParser())

app.use("/",router)
app.get("/",(req,res)=>{
    res.json({message:"hello from billing"})
})

const start=async()=>{
    await connectDB()
    app.listen(port,()=>{
        console.log(`billing started at ${port}`)
    })
}

start().catch(error=>{
    console.error("billing service failed to start:",error)
    process.exitCode=1
})
