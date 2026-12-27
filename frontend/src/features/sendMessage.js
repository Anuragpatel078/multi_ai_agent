import api from '../../utils/axios'


async function sendMessage (payload){
  const body = payload.file ? new FormData() : payload
  if (payload.file) {
    for (const [key, value] of Object.entries(payload)) body.append(key, value)
  }
  const {data}=await api.post("/api/agent/chat", body)
  return data
}

export default sendMessage
