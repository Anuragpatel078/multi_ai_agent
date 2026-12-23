import { PanelRightClose } from "lucide-react"

const Artifact = () => {
  return (
    <div className='hidden lg:flex h-full border-l border-white/[0.06] flex-col
    overflow-hidden shrink-0 w-[200px]'>
      <div className='flex flex-col h-full bg-[#0d0f14]'>
        <button className='flex items-center justify-center w-7 h-7 rounded-lg text-slate-500 
        hover:text-slate-200 hover:bg-whote/[0.05] transition-colors duration-150 bg-transparent 
        border-none cursor-pointer shrink-0'>
          <PanelRightClose size={16}></PanelRightClose>
        </button>

        </div>
      </div>
  )
}

export default Artifact