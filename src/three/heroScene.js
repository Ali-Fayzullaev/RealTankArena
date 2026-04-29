import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

/**
 * Cinematic hero scene:
 *  - Dark arena floor with neon grid + concentric rings
 *  - Central tank model (tank.gltf) with dramatic lighting
 *  - Orbiting laser scan beams
 *  - Dust particles and rising smoke
 *  - Slow cinematic camera orbit
 */
let initialized = false

export function initHeroScene() {
  if (initialized) return
  initialized = true

  const canvas = document.getElementById('hero-canvas')
  if (!canvas) return

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.4
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(0x030608, 0.045)

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200)
  camera.position.set(8, 4.5, 10)
  camera.lookAt(0, 0.8, 0)

  function resize() {
    const w = window.innerWidth
    const h = window.innerHeight
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize)

  // ── Lighting ────────────────────────────
  scene.add(new THREE.AmbientLight(0x1a2a3a, 1.4))

  const key = new THREE.DirectionalLight(0x00ff88, 3)
  key.position.set(6, 12, 4)
  key.castShadow = true
  key.shadow.mapSize.width = 2048
  key.shadow.mapSize.height = 2048
  key.shadow.camera.near = 0.5
  key.shadow.camera.far = 40
  key.shadow.camera.left = -10
  key.shadow.camera.right = 10
  key.shadow.camera.top = 10
  key.shadow.camera.bottom = -10
  key.shadow.bias = -0.0005
  scene.add(key)

  const fill = new THREE.DirectionalLight(0xff4400, 1.6)
  fill.position.set(-8, 5, -6)
  scene.add(fill)

  const rim = new THREE.DirectionalLight(0x00ccff, 1.1)
  rim.position.set(0, 3, -10)
  scene.add(rim)

  // Overhead spotlight on center
  const spot = new THREE.SpotLight(0x00ff88, 3, 30, Math.PI / 7, 0.4, 1.2)
  spot.position.set(0, 14, 0)
  spot.target.position.set(0, 0, 0)
  scene.add(spot, spot.target)

  // ── Floor (arena) ───────────────────────
  const floorGeo = new THREE.PlaneGeometry(80, 80, 1, 1)
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x040808,
    roughness: 0.85,
    metalness: 0.35,
  })
  const floor = new THREE.Mesh(floorGeo, floorMat)
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)

  // Glowing grid
  const grid = new THREE.GridHelper(80, 60, 0x00ff88, 0x0a2218)
  grid.material.opacity = 0.45
  grid.material.transparent = true
  grid.position.y = 0.005
  scene.add(grid)

  // Concentric neon rings
  const rings = []
  for (let i = 0; i < 4; i++) {
    const r1 = 3 + i * 2.5
    const r2 = r1 + 0.06
    const rMat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0x00ff88 : 0x00ccff,
      side: THREE.DoubleSide, transparent: true, opacity: 0.22 - i * 0.04,
    })
    const mesh = new THREE.Mesh(new THREE.RingGeometry(r1, r2, 96), rMat)
    mesh.rotation.x = -Math.PI / 2
    mesh.position.y = 0.01
    rings.push({ mesh, mat: rMat, phase: i * 0.7 })
    scene.add(mesh)
  }

  // ── Tank model ──────────────────────────
  const tankGroup = new THREE.Group()
  scene.add(tankGroup)

  const loader = new GLTFLoader()
  loader.load('/models/t-90.glb', (gltf) => {
    const model = gltf.scene
    const box = new THREE.Box3().setFromObject(model)
    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    const maxDim = Math.max(size.x, size.y, size.z)
    const scale = 4 / maxDim
    model.scale.setScalar(scale)
    model.position.x = -center.x * scale
    model.position.z = -center.z * scale
    model.position.y = -box.min.y * scale

    model.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = true
        c.receiveShadow = true
        if (c.material) {
          c.material.envMapIntensity = 1.4
          if (c.material.metalness !== undefined) {
            c.material.metalness = Math.max(c.material.metalness, 0.5)
            c.material.roughness = Math.min(c.material.roughness ?? 0.5, 0.65)
          }
        }
      }
    })
    tankGroup.add(model)
  })

  // ── Rotating radar scan beam ────────────
  const scanGeo = new THREE.CircleGeometry(6, 32, 0, Math.PI / 4)
  const scanMat = new THREE.MeshBasicMaterial({
    color: 0x00ff88, transparent: true, opacity: 0.15, side: THREE.DoubleSide,
  })
  const scan = new THREE.Mesh(scanGeo, scanMat)
  scan.rotation.x = -Math.PI / 2
  scan.position.y = 0.02
  scene.add(scan)

  // ── Floating particles (dust + sparks) ──
  const dustCount = 400
  const dustGeo = new THREE.BufferGeometry()
  const dustPos = new Float32Array(dustCount * 3)
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3]     = (Math.random() - 0.5) * 30
    dustPos[i * 3 + 1] = Math.random() * 10
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 30
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3))
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    color: 0x00ff88, size: 0.04, transparent: true, opacity: 0.45, sizeAttenuation: true,
  }))
  scene.add(dust)

  const sparkCount = 80
  const sparkGeo = new THREE.BufferGeometry()
  const sparkPos = new Float32Array(sparkCount * 3)
  const sparkVel = new Float32Array(sparkCount)
  for (let i = 0; i < sparkCount; i++) {
    sparkPos[i * 3]     = (Math.random() - 0.5) * 12
    sparkPos[i * 3 + 1] = Math.random() * 8
    sparkPos[i * 3 + 2] = (Math.random() - 0.5) * 12
    sparkVel[i] = 0.003 + Math.random() * 0.008
  }
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3))
  const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({
    color: 0xff6622, size: 0.08, transparent: true, opacity: 0.8, sizeAttenuation: true,
  }))
  scene.add(sparks)

  // ── Mouse parallax ──────────────────────
  let mouseX = 0, mouseY = 0
  window.addEventListener('mousemove', (e) => {
    mouseX = (e.clientX / window.innerWidth - 0.5) * 2
    mouseY = (e.clientY / window.innerHeight - 0.5) * 2
  })

  // ── Animation loop ──────────────────────
  const clock = new THREE.Clock()
  let running = true

  function animate() {
    if (!running) return
    requestAnimationFrame(animate)
    const t = clock.getElapsedTime()

    // Tank slowly rotates + floats
    tankGroup.rotation.y = t * 0.15
    tankGroup.position.y = Math.sin(t * 0.8) * 0.05

    // Rings pulse
    rings.forEach(({ mat, phase }, i) => {
      mat.opacity = (0.22 - i * 0.04) + Math.sin(t * 1.5 + phase) * 0.08
    })

    // Radar scan rotates
    scan.rotation.z = -t * 1.2

    // Dust drift
    dust.rotation.y = t * 0.03

    // Sparks rise & reset
    const sp = sparks.geometry.attributes.position
    for (let i = 0; i < sparkCount; i++) {
      sp.array[i * 3 + 1] += sparkVel[i]
      if (sp.array[i * 3 + 1] > 8) {
        sp.array[i * 3 + 1] = 0
        sp.array[i * 3]     = (Math.random() - 0.5) * 12
        sp.array[i * 3 + 2] = (Math.random() - 0.5) * 12
      }
    }
    sp.needsUpdate = true

    // Cinematic camera orbit + mouse parallax
    const camAngle = t * 0.06
    const camRadius = 11
    camera.position.x = Math.cos(camAngle) * camRadius + mouseX * 0.8
    camera.position.z = Math.sin(camAngle) * camRadius
    camera.position.y = 4.5 + mouseY * 0.4
    camera.lookAt(0, 0.8, 0)

    renderer.render(scene, camera)
  }
  animate()

  // Pause when hero out of view
  const hero = document.getElementById('hero')
  if (hero) {
    const io = new IntersectionObserver((entries) => {
      const wasRunning = running
      running = entries[0].isIntersecting
      if (running && !wasRunning) animate()
    })
    io.observe(hero)
  }
}
