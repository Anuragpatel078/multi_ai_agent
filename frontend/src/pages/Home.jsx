import { signInWithPopup } from 'firebase/auth'
import { useState } from 'react'
import api from '../../utils/axios.js'
import { auth, googleProvider } from '../../utils/firebase'
import { FcGoogle } from "react-icons/fc";
import { useDispatch, useSelector } from 'react-redux'
import { setUserdata } from '../redux/userSlice'
import ChatArea from '../components/ChatArea.jsx';
import Artifact from '../components/Artifact.jsx';
import SideBar from '../components/SideBar.jsx';


const Home = () => {

   const {userData}=useSelector(state=>state.user)
   const dispatch=useDispatch()
    const [loginError, setLoginError] = useState('')
    const googleLogin = async () => {
        setLoginError('')
        try {
            const { user } = await signInWithPopup(auth, googleProvider)
            const token = await user.getIdToken()
            const { data } = await api.post("/api/auth/login", { token })
            dispatch(setUserdata(data))
        } catch (error) {
            if (error.code !== 'auth/popup-closed-by-user') {
                setLoginError('Unable to sign in with Google. Please try again.')
            }
        }
    }
    return (
        <div className='h-screen flex min-w-0 bg-[#0d0f14] text-white overflow-hidden'>

        <SideBar/>
        <ChatArea/>
        <Artifact/>
            {!userData && <div className='fixed inset-0 z-50 flex items-center justify-center'>
                <div className='w-[340px] bg-[#13151c] border border-white/[0.08] rounded-2xl p-7 flex flex-col gap-5'>
                    <div className='flex flex-col gap-1'>
                        <h2 className='text-[17px] font-semibold text-slate-100 tracking-tight'>Welcome to agentverse</h2>
                        <p className='text-[13px] text-slate-500'>please login to continue using the app.</p>
                    </div>
                    <button className=' w-full flex items-center justify-center gap-3 py-[11px] rounded-xl text-sm font-medium text-black/90 bg-white hover:bg-gray-200 transition-all duration-150 cursor-pointer' onClick={googleLogin}>
                        <FcGoogle size={15} />
                        continue with google

                    </button>
                    {loginError && <p role="alert" className="text-xs text-red-400">{loginError}</p>}
                </div>
            </div>}
            
        </div>
    )
}

export default Home
