'use client'

import { useState, type ReactNode } from 'react'
import { motion, useMotionTemplate, useMotionValue, useScroll, useSpring } from 'motion/react'

/**
 * Top scroll-progress ribbon driven by Motion.js useScroll + useSpring.
 */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  })

  return (
    <motion.div
      className="scroll-progress-bar"
      style={{ scaleX, transformOrigin: '0% 50%' }}
      aria-hidden="true"
    />
  )
}

/**
 * Interactive 3D perspective tilt wrapper using Motion.js springs.
 * Adds smooth rotateX / rotateY depth and a subtle specular sheen on pointer move.
 */
export function Tilt3DCard({
  children,
  className = '',
  intensity = 10,
}: {
  children: ReactNode
  className?: string
  intensity?: number
}) {
  const [hovered, setHovered] = useState(false)
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const sheenX = useMotionValue(50)
  const sheenY = useMotionValue(50)

  const rotateX = useSpring(rawX, { stiffness: 220, damping: 22 })
  const rotateY = useSpring(rawY, { stiffness: 220, damping: 22 })
  const sheenBg = useMotionTemplate`radial-gradient(circle at ${sheenX}% ${sheenY}%, rgba(255,255,255,0.34), rgba(244,168,205,0.08) 45%, transparent 72%)`

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return
    const rect = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    rawX.set((0.5 - py) * intensity)
    rawY.set((px - 0.5) * intensity)
    sheenX.set(px * 100)
    sheenY.set(py * 100)
  }

  const handleLeave = () => {
    setHovered(false)
    rawX.set(0)
    rawY.set(0)
  }

  return (
    <motion.div
      className={`tilt-3d-wrap ${className}`}
      style={{
        rotateX,
        rotateY,
        transformPerspective: 1000,
        transformStyle: 'preserve-3d',
      }}
      onPointerEnter={() => setHovered(true)}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
    >
      {children}
      <motion.span
        className="tilt-3d-sheen"
        aria-hidden="true"
        style={{ background: sheenBg }}
        animate={{ opacity: hovered ? 1 : 0 }}
        transition={{ duration: 0.25 }}
      />
    </motion.div>
  )
}

