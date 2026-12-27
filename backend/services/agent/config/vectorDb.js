import { QdrantVectorStore } from "@langchain/qdrant"

export const vectorStore = async (docs, collectionName) => {
    const { embeddings } = await import("./embeddings.js")
    return QdrantVectorStore.fromDocuments(docs, embeddings, {
        url: process.env.QDRANT_URL,
        apiKey: process.env.QDRANT_API_KEY,
        collectionName
    })
}
