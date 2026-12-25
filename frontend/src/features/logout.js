import api  from "../../utils/axios"

async function logout () {
  await api.get("/api/auth/logout")
}

export default logout
