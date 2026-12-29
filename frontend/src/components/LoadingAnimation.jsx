import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

const labels = ['Thinking', 'Analyzing', 'Processing', 'Generating', 'Calculating']

export default function LoadingAnimation() {
  const [labelIndex, setLabelIndex] = useState(0)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    if (reduceMotion) return
    const interval = setInterval(() => {
      setLabelIndex(index => (index + 1) % labels.length)
    }, 1800)
    return () => clearInterval(interval)
  }, [reduceMotion])

  const label = labels[labelIndex]
  return (
    <div role="status" className="flex items-center gap-3 py-1 text-[13px] font-medium tracking-wide text-slate-400">
      <span className="sr-only">Generating response</span>
      <div aria-hidden="true" className="relative flex size-9 shrink-0 items-center justify-center">
        {!reduceMotion && [0, 0.45, 0.9].map(delay => (
          <motion.div
            key={delay}
            className="absolute inset-0 rounded-full border border-cyan-400/40"
            initial={{ scale: 0.3, opacity: 0.8 }}
            animate={{ scale: 1.2, opacity: 0 }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut', delay }}
          />
        ))}
        <motion.div
          className="size-2.5 rounded-full bg-linear-to-br from-cyan-300 to-violet-400 shadow-[0_0_14px_rgba(125,211,252,0.55)]"
          animate={reduceMotion ? undefined : { scale: [1, 1.25, 1] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>
      <div aria-hidden="true" className="overflow-hidden">
        {reduceMotion ? label : (
          <AnimatePresence mode="wait">
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            >
              {label.split('').map((letter, index) => (
                <motion.span
                  key={index}
                  animate={{ opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut', delay: index * 0.07 }}
                >
                  {letter}
                </motion.span>
              ))}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  )
}
