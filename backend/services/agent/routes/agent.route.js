import express from "express"
import { agent } from "../contollers/agent.controller.js"
import upload from "../config/multer.js"

const router=express.Router()

router.post("/chat", upload.single("file"), agent, (error, req, res, next) => {
    if (error.code === "LIMIT_FILE_SIZE") return res.status(413).json({ message: "File exceeds 20 MB" })
    if (error.name === "MulterError") return res.status(400).json({ message: "Upload one PDF or image" })
    next(error)
})

export default router
