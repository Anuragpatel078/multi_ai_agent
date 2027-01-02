import { initializeApp } from "firebase-admin/app"

// verifyIdToken checks Firebase's public signing keys against the web app's project.
export const app = initializeApp({
    projectId: process.env.FIREBASE_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT || "codeverse-671ed"
})
