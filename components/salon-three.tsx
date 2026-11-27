'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'

/**
 * Scroll-reactive Three.js 3D particle wave & bokeh shimmer backdrop.
 * Creates flowing 3D depth and luxury atmosphere on scroll without solid objects
 * obstructing text or photography.
 */
export function SalonThreeBackdrop() {
  const mountRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = mountRef.current
    if (!container) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let width = container.clientWidth || window.innerWidth
    let height = container.clientHeight || window.innerHeight

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 100)
    camera.position.set(0, 0, 11)

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      })
    } catch {
      return
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(width, height)
    container.appendChild(renderer.domElement)

    // Soft radial sprite texture for glowing rose-gold & lavender bokeh
    const spriteCanvas = document.createElement('canvas')
    spriteCanvas.width = 64
    spriteCanvas.height = 64
    const ctx = spriteCanvas.getContext('2d')
    if (ctx) {
      const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
      grad.addColorStop(0, 'rgba(213, 43, 131, 0.72)')
      grad.addColorStop(0.38, 'rgba(244, 168, 205, 0.38)')
      grad.addColorStop(1, 'rgba(244, 168, 205, 0)')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, 64, 64)
    }
    const particleTex = new THREE.CanvasTexture(spriteCanvas)

    // 1. Flowing 3D silk wave grid of points
    const cols = 38
    const rows = 18
    const waveCount = cols * rows
    const wavePositions = new Float32Array(waveCount * 3)
    const waveBase = new Float32Array(waveCount * 2)

    let idx = 0
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const x = (i / (cols - 1) - 0.5) * 24
        const z = (j / (rows - 1) - 0.5) * 10 - 2
        waveBase[idx * 2] = x
        waveBase[idx * 2 + 1] = z
        wavePositions[idx * 3] = x
        wavePositions[idx * 3 + 1] = -2.4
        wavePositions[idx * 3 + 2] = z
        idx++
      }
    }

    const waveGeo = new THREE.BufferGeometry()
    waveGeo.setAttribute('position', new THREE.BufferAttribute(wavePositions, 3))
    const waveMat = new THREE.PointsMaterial({
      size: 0.14,
      map: particleTex,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
    const wavePoints = new THREE.Points(waveGeo, waveMat)
    scene.add(wavePoints)

    // 2. Ambient rising rose-quartz dust particles
    const count = 150
    const positions = new Float32Array(count * 3)
    const speeds = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 22
      positions[i * 3 + 1] = (Math.random() - 0.5) * 16
      positions[i * 3 + 2] = (Math.random() - 0.5) * 9 - 1
      speeds[i] = 0.2 + Math.random() * 0.45
    }

    const particlesGeo = new THREE.BufferGeometry()
    particlesGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    const particlesMat = new THREE.PointsMaterial({
      size: 0.24,
      map: particleTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
    const particles = new THREE.Points(particlesGeo, particlesMat)
    scene.add(particles)

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
    let scrollTarget = 0
    let scrollSmooth = 0

    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2
      pointer.ty = -(e.clientY / window.innerHeight - 0.5) * 2
    }

    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      scrollTarget = Math.min(1, Math.max(0, window.scrollY / maxScroll))
    }

    const onResize = () => {
      if (!container) return
      width = container.clientWidth || window.innerWidth
      height = container.clientHeight || window.innerHeight
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height)
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    onScroll()

    const clock = new THREE.Clock()
    let rafId = 0

    const animate = () => {
      rafId = requestAnimationFrame(animate)
      const t = clock.getElapsedTime()

      pointer.x += (pointer.tx - pointer.x) * 0.05
      pointer.y += (pointer.ty - pointer.y) * 0.05
      scrollSmooth += (scrollTarget - scrollSmooth) * 0.07

      // Scroll & pointer 3D camera glide
      camera.position.x = pointer.x * 0.55
      camera.position.y = pointer.y * 0.35 - scrollSmooth * 1.3
      camera.position.z = 11 - Math.sin(scrollSmooth * Math.PI) * 1.4
      camera.lookAt(0, -scrollSmooth * 0.8, -1)

      // Animate 3D silk wave vertices
      const wavePosAttr = waveGeo.getAttribute('position') as THREE.BufferAttribute
      for (let i = 0; i < waveCount; i++) {
        const bx = waveBase[i * 2]
        const bz = waveBase[i * 2 + 1]
        const wy =
          Math.sin(bx * 0.42 + t * 1.15 + scrollSmooth * 5.5) * 0.55 +
          Math.cos(bz * 0.65 + t * 0.9) * 0.35 -
          2.1
        wavePosAttr.setY(i, wy)
      }
      wavePosAttr.needsUpdate = true
      wavePoints.rotation.y = pointer.x * 0.08 + scrollSmooth * 0.45
      wavePoints.rotation.x = 0.22 + pointer.y * 0.05

      // Animate rising bokeh dust
      const posAttr = particlesGeo.getAttribute('position') as THREE.BufferAttribute
      for (let i = 0; i < count; i++) {
        let py = posAttr.getY(i) + speeds[i] * 0.007
        if (py > 8) py = -8
        posAttr.setY(i, py)
      }
      posAttr.needsUpdate = true
      particles.rotation.y = t * 0.03 + scrollSmooth * 0.85

      renderer.render(scene, camera)
    }

    animate()

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      waveGeo.dispose()
      waveMat.dispose()
      particlesGeo.dispose()
      particlesMat.dispose()
      particleTex.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  return <div ref={mountRef} className="three-backdrop" aria-hidden="true" />
}

/**
 * Interactive 3D Three.js centerpiece for dark-plum/heroic feature sections
 * (CTA section, Auth visual, Success screen).
 */
export function CtaThreeOrb({ variant = 'cta' }: { variant?: 'cta' | 'auth' | 'success' }) {
  const mountRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = mountRef.current
    if (!container) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let width = container.clientWidth || 600
    let height = container.clientHeight || 460

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 50)
    camera.position.set(0, 0, variant === 'success' ? 7.5 : 8.5)

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' })
    } catch {
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(width, height)
    container.appendChild(renderer.domElement)

    const light1 = new THREE.PointLight(0xf4a8cd, 4, 20)
    light1.position.set(4, 3, 5)
    scene.add(light1)

    const light2 = new THREE.PointLight(0xd52b83, 3.5, 20)
    light2.position.set(-4, -3, 4)
    scene.add(light2)

    scene.add(new THREE.AmbientLight(0xffffff, 0.8))

    const group = new THREE.Group()
    scene.add(group)

    const coreGeo = new THREE.IcosahedronGeometry(variant === 'success' ? 1.4 : 1.9, 1)
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: variant === 'success' ? 0xd52b83 : 0xf4a8cd,
      wireframe: true,
      transparent: true,
      opacity: variant === 'success' ? 0.25 : 0.28,
    })
    const coreMesh = new THREE.Mesh(coreGeo, coreMat)
    group.add(coreMesh)

    const ringGeo = new THREE.TorusGeometry(variant === 'success' ? 2.1 : 2.75, 0.025, 16, 100)
    const ringMat = new THREE.MeshStandardMaterial({
      color: variant === 'success' ? 0xd52b83 : 0xf4a8cd,
      roughness: 0.2,
      metalness: 0.7,
      transparent: true,
      opacity: variant === 'success' ? 0.32 : 0.45,
    })
    const ringA = new THREE.Mesh(ringGeo, ringMat)
    ringA.rotation.x = Math.PI * 0.35
    group.add(ringA)

    const ringB = new THREE.Mesh(ringGeo, ringMat)
    ringB.rotation.y = Math.PI * 0.4
    ringB.scale.setScalar(1.18)
    group.add(ringB)

    const starCount = 90
    const starPos = new Float32Array(starCount * 3)
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 12
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 8
      starPos[i * 3 + 2] = (Math.random() - 0.5) * 6
    }
    const starGeo = new THREE.BufferGeometry()
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3))
    const starMat = new THREE.PointsMaterial({
      color: variant === 'success' ? 0xd52b83 : 0xf9cde2,
      size: 0.06,
      transparent: true,
      opacity: 0.7,
    })
    const stars = new THREE.Points(starGeo, starMat)
    scene.add(stars)

    if (variant === 'cta') {
      group.position.set(2.4, 0.2, -0.5)
    }

    const pointer = { x: 0, y: 0 }
    const onMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth - 0.5) * 2
      pointer.y = -(e.clientY / window.innerHeight - 0.5) * 2
    }
    const onResize = () => {
      if (!container) return
      width = container.clientWidth || 600
      height = container.clientHeight || 460
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('resize', onResize)

    const clock = new THREE.Clock()
    let rafId = 0

    const animate = () => {
      rafId = requestAnimationFrame(animate)
      const t = clock.getElapsedTime()

      coreMesh.rotation.y = t * 0.24 + pointer.x * 0.35
      coreMesh.rotation.x = t * 0.16 + pointer.y * 0.25
      ringA.rotation.z = t * 0.3
      ringB.rotation.z = -t * 0.22
      stars.rotation.y = t * 0.04

      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('resize', onResize)
      coreGeo.dispose()
      coreMat.dispose()
      ringGeo.dispose()
      ringMat.dispose()
      starGeo.dispose()
      starMat.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [variant])

  return <div ref={mountRef} className="cta-three-canvas" aria-hidden="true" />
}
