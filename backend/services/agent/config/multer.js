import multer from "multer";

export default multer({
    dest: "temp",
    limits: { fileSize: 20 * 1024 * 1024 },
    fileFilter(req, file, cb) {
        if (file.mimetype === "application/pdf" || file.mimetype.startsWith("image/")) {
            return cb(null, true)
        }
        cb(new multer.MulterError("LIMIT_UNEXPECTED_FILE", file.fieldname))
    }
})
