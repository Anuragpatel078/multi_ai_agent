import assert from "node:assert/strict"
import test from "node:test"
import { getMessages, saveMessage, updateConversation } from "../services/chat/controllers/chat.controller.js"
import Conversation from "../services/chat/models/conversaton.model.js"
import Message from "../services/chat/models/message.model.js"

const id = "000000000000000000000111"

function request(userId, conversationId = id) {
    return {
        headers: { "x-user-id": userId },
        params: { conversationId },
        body: { id: conversationId, conversationId, role: "user", content: "Hello", title: "Test" }
    }
}

function response() {
    return {
        status(code) { this.code = code; return this },
        json(data) { return { code: this.code, data } }
    }
}

test("message and title operations require a session and a valid conversation ID", async () => {
    for (const handler of [getMessages, saveMessage, updateConversation]) {
        assert.equal((await handler(request(), response())).code, 401)
        assert.equal((await handler(request("owner", "invalid"), response())).code, 400)
    }
})

test("another user's conversation is unavailable for reading, writing and renaming", async t => {
    const matches = query => query._id === id && query.userId === "owner"
    for (const method of ["exists", "findOne", "findOneAndUpdate"]) {
        t.mock.method(Conversation, method, async query => {
            assert.deepEqual(query, { _id: id, userId: "other" })
            return matches(query) ? { _id: id } : null
        })
    }
    const read = t.mock.method(Message, "find", () => ({ sort: async () => [] }))
    const write = t.mock.method(Message, "create", async () => ({}))
    for (const handler of [getMessages, saveMessage, updateConversation]) {
        assert.equal((await handler(request("other"), response())).code, 404)
    }
    assert.equal(read.mock.callCount(), 0)
    assert.equal(write.mock.callCount(), 0)
})

test("the conversation owner can save and reload messages", async t => {
    const saved = []
    const conversation = { _id: id, userId: "owner", save: async () => {} }
    t.mock.method(Conversation, "findOne", async () => conversation)
    t.mock.method(Conversation, "exists", async () => ({ _id: id }))
    t.mock.method(Message, "create", async row => {
        saved.push(row)
        return row
    })
    t.mock.method(Message, "find", ({ conversationId }) => ({
        sort: async () => saved.filter(row => row.conversationId === conversationId)
    }))

    assert.equal((await saveMessage(request("owner"), response())).code, 200)
    const result = await getMessages(request("owner"), response())
    assert.equal(result.code, 200)
    assert.deepEqual(result.data.map(row => row.content), ["Hello"])
})
