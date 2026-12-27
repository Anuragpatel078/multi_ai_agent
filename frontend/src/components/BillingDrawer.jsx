import { AnimatePresence, motion } from "motion/react"
import { X, Crown } from "lucide-react"
import { useDispatch, useSelector } from 'react-redux'
import { createOrder } from '../features/createOrder'
import { verifyPayment } from '../features/verifyPayment'
import getCurrentUser from '../features/getCurrentUser'
import { setUserdata } from '../redux/userSlice'

function BillingDrawer({ open, onClose }) {

    const { userData } = useSelector(state => state.user)
    const dispatch = useDispatch()
    const plan = userData?.plan ?? "free"
    const totalCredits = userData?.totalCredits ?? 100
    const credits = userData?.credits ?? (plan === "free" ? totalCredits : 0)

    const handleUpgrade = async (plan) => {
        try{
            const { order } = await createOrder(plan)
            const options = {
                key: import.meta.env.VITE_RAZORPAY_KEY_ID,
                amount: order.amount,
                currency: order.currency,
                name: "AgentAI",
                description: `${plan} plan`,
                order_id: order.id,
                handler: async (response) => {
                    try {
                        await verifyPayment(response)
                        dispatch(setUserdata(await getCurrentUser()))
                    } catch (error) {
                        console.error(error)
                    }
                },
                theme: { color: "#4F46E5" }
            }
            const razorpay = new window.Razorpay(options)
            razorpay.open()
        }catch(error){
            console.error(error)
        }
    }
    return (
        <AnimatePresence>
            {open && <>
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: .5 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="fixed inset-0 bg-black z-40"
                />
                <motion.div
                    initial={{ x: "100%" }}
                    animate={{ x: 0 }}
                    exit={{ x: "100%" }}
                    transition={{ duration: 0.25 }}
                    className="fixed right-0 top-0 z-50 h-screen w-full max-w-[380px] bg-[#0f1117] border-l border-white/10 shadow-2xl flex flex-col">

                    <div className="flex shrink-0 items-center justify-between p-5 border-b border-white/10">
                        <div>
                            <div className="text-white text-lg font-semibold">
                                Billing
                            </div>
                            <div className="text-slate-400 text-sm">
                                Plans & Credits
                            </div>
                        </div>
                        <button onClick={onClose} className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center">
                            <X size={18} className="text-slate-300" />
                        </button>
                    </div>

                    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
                        <div className='rounded-xl bg-white/[0.04] border border-white/10 p-4'>
                            <div className='flex justify-between items-center'>
                                <div>
                                    <p className='text-sm text-slate-400'>
                                        Current plan
                                    </p>
                                    <h3 className='text-white font-bold text-xl'>{plan}</h3>
                                </div>
                                <Crown className="text-yellow-400" />
                            </div>

                            <div className='mt-5'>
                                <div className='flex justify-between text-xs text-slate-400 mb-2'>
                                    <span>Credits</span>
                                    <span>{credits} / {totalCredits}</span>
                                </div>
                                <div className='h-2 rounded-full bg-white/10 overflow-hidden'>
                                    <div
                                        className="h-full bg-indigo-500 transition-all duration-300"
                                        style={{ width: `${totalCredits > 0 ? credits / totalCredits * 100 : 0}%` }}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="rounded-xl border border-white/10 p-4">
                            <h3 className="text-white font-semibold">Starter Plan</h3>
                            <p className="text-indigo-400 text-2xl font-bold mt-2">₹199</p>
                            <p className="text-slate-400 mt-1 text-sm">500 Credits</p>
                            <button className="mt-4 w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700" onClick={() => handleUpgrade("starter")}>
                                Upgrade
                            </button>
                        </div>

                        <div className="rounded-xl border border-white/10 p-4">
                            <h3 className="text-white font-semibold">Pro Plan</h3>
                            <p className="text-indigo-400 text-2xl font-bold mt-2">₹499</p>
                            <p className="text-slate-400 mt-1 text-sm">1000 Credits</p>
                            <button className="mt-4 w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700" onClick={() => handleUpgrade("pro")}>
                                Upgrade
                            </button>
                        </div>
                    </div>
                </motion.div>
            </>}
        </AnimatePresence>
    )
}

export default BillingDrawer
