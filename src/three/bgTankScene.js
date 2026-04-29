import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

let bgInitialized = false

export function initBgTankScene() {
  if (bgInitialized) return
  bgInitialized = true

  const canvas = document.getElementById('bg-tank-canvas')
  if (!canvas) return

  // ── Renderer (transparent background) ──
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.72
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.setClearColor(0x000000, 0)

  const scene = new THREE.Scene()

  // Environment map so PBR metal doesn't render black on mobile
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture

  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 200)
  camera.position.set(7, 3, 9)
  camera.lookAt(0, 0.5, 0)

  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight, false)
    camera.aspect = window.innerWidth / window.innerHeight
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize, { passive: true })

  // ── Subtle fog ──
  scene.fog = new THREE.FogExp2(0x050a0e, 0.022)

  // ── Lights — moody, dim ──
  scene.add(new THREE.AmbientLight(0x1c222b, 1.85))

  const keyLight = new THREE.DirectionalLight(0xe9eef5, 1.25)
  keyLight.position.set(8, 6, 4)
  scene.add(keyLight)

  const fillLight = new THREE.DirectionalLight(0x93a0b3, 0.55)
  fillLight.position.set(-6, 3, -5)
  scene.add(fillLight)

  const rimLight = new THREE.DirectionalLight(0xa8b4c6, 0.35)
  rimLight.position.set(0, -3, -10)
  scene.add(rimLight)

  // ── Particles — floating dust ──
  const pCount = 300
  const pGeo = new THREE.BufferGeometry()
  const pPos = new Float32Array(pCount * 3)
  for (let i = 0; i < pCount; i++) {
    pPos[i * 3]     = (Math.random() - 0.5) * 30
    pPos[i * 3 + 1] = Math.random() * 12
    pPos[i * 3 + 2] = (Math.random() - 0.5) * 30
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3))
  const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({
    color: 0x9db2c7,
    size: 0.04,
    transparent: true,
    opacity: 0.16,
  }))
  scene.add(particles)

  // ── Load new-tank.glb ──
  const tankGroup = new THREE.Group()
  scene.add(tankGroup)

  const loader = new GLTFLoader()
  loader.load('/models/new-tank.glb', (gltf) => {
    const model = gltf.scene

    // Slightly larger silhouette for a premium cinematic background
    const box = new THREE.Box3().setFromObject(model)
    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    const maxDim = Math.max(size.x, size.y, size.z)
    const scale = 10.1 / maxDim

    model.scale.setScalar(scale)
    model.position.x = -center.x * scale
    model.position.z = -center.z * scale
    model.position.y = -box.min.y * scale

    model.traverse((child) => {
      if (child.isMesh) {
        // Make materials slightly transparent to feel like a background element
        if (child.material) {
          const mats = Array.isArray(child.material) ? child.material : [child.material]
          mats.forEach((mat) => {
            mat.transparent = true
            mat.opacity = 0.82
            if (mat.metalness !== undefined) {
              mat.metalness = Math.max(mat.metalness, 0.5)
              mat.roughness = Math.min(mat.roughness ?? 0.5, 0.65)
            }
          })
        }
      }
    })

    tankGroup.add(model)
  })

  // ── Hero visibility toggle ──
  const hero = document.getElementById('hero')
  if (hero) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          canvas.classList.remove('active')
        } else {
          canvas.classList.add('active')
        }
      })
    }, { threshold: 0.15 })
    observer.observe(hero)
  }

  // ── Scroll-driven + drag rotation ──
  let scrollY = 0
  window.addEventListener('scroll', () => { scrollY = window.scrollY }, { passive: true })

  let isDragging = false
  let lastX = 0
  let targetRotY = 0
  let currentRotY = 0

  canvas.addEventListener('pointerdown', (e) => {
    if (!canvas.classList.contains('active')) return
    isDragging = true
    lastX = e.clientX
    canvas.classList.add('dragging')
    canvas.setPointerCapture(e.pointerId)
  })

  canvas.addEventListener('pointermove', (e) => {
    if (!isDragging) return
    const dx = e.clientX - lastX
    lastX = e.clientX
    targetRotY += dx * 0.01
    e.preventDefault()
  })

  const finishDrag = (e) => {
    if (!isDragging) return
    isDragging = false
    canvas.classList.remove('dragging')
    if (canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId)
    }
  }

  canvas.addEventListener('pointerup', finishDrag)
  canvas.addEventListener('pointercancel', finishDrag)

  // ── Render loop ──
  let rafId
  let time = 0
  function animate() {
    rafId = requestAnimationFrame(animate)
    time += 0.005

    // Base cinematic movement + user control with smooth damping
    const baseRotation = time * 0.11 + scrollY * 0.00025
    currentRotY += (targetRotY - currentRotY) * 0.08
    tankGroup.rotation.y = baseRotation + currentRotY

    // Subtle camera bob
    camera.position.y = 3 + Math.sin(time * 0.4) * 0.15
    camera.lookAt(0, 0.5, 0)

    // Particles drift
    particles.rotation.y = time * 0.02

    renderer.render(scene, camera)
  }
  animate()

  // Cleanup on page unload
  window.addEventListener('beforeunload', () => {
    cancelAnimationFrame(rafId)
    renderer.dispose()
  })
}
