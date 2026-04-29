import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

/**
 * Battle Arena scene — top-down tactical view
 *  - Large arena with walls and obstacles
 *  - 4 tanks (same model) moving along patrol paths
 *  - Tactical HUD rings, targeting reticles
 *  - Orbiting camera
 *
 * If /models/arena.gltf exists, it will be loaded as environment.
 * Otherwise a procedural arena is built.
 */
let initialized = false

export function initArenaScene() {
  if (initialized) return
  initialized = true

  const canvas = document.getElementById('arena-canvas')
  if (!canvas) return

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.3
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(0x030608, 0.025)

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200)
  camera.position.set(0, 18, 20)
  camera.lookAt(0, 0, 0)

  function resize() {
    const w = canvas.parentElement.clientWidth
    const h = canvas.parentElement.clientHeight
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize)

  // ── Lights ──
  scene.add(new THREE.AmbientLight(0x1a2a3a, 1.5))

  const sun = new THREE.DirectionalLight(0x00ff88, 2.5)
  sun.position.set(10, 20, 8)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.camera.left = -15
  sun.shadow.camera.right = 15
  sun.shadow.camera.top = 15
  sun.shadow.camera.bottom = -15
  sun.shadow.camera.near = 0.5
  sun.shadow.camera.far = 60
  scene.add(sun)

  const fill = new THREE.DirectionalLight(0xff4400, 1.0)
  fill.position.set(-10, 8, -5)
  scene.add(fill)

  // ── Arena floor ──
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshStandardMaterial({ color: 0x050a0a, roughness: 0.9, metalness: 0.3 })
  )
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)

  const grid = new THREE.GridHelper(40, 40, 0x00ff88, 0x0a2218)
  grid.material.opacity = 0.5
  grid.material.transparent = true
  grid.position.y = 0.005
  scene.add(grid)

  // Arena boundary walls (short)
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x0a1118, roughness: 0.8, metalness: 0.5 })
  const wallH = 1.5
  const wallT = 0.3
  const wallL = 40
  const wallGeo = new THREE.BoxGeometry(wallL, wallH, wallT)
  const walls = [
    { pos: [0, wallH/2, -wallL/2], rot: 0 },
    { pos: [0, wallH/2,  wallL/2], rot: 0 },
    { pos: [-wallL/2, wallH/2, 0], rot: Math.PI/2 },
    { pos: [ wallL/2, wallH/2, 0], rot: Math.PI/2 },
  ]
  walls.forEach(({ pos, rot }) => {
    const w = new THREE.Mesh(wallGeo, wallMat)
    w.position.set(...pos)
    w.rotation.y = rot
    w.castShadow = true
    w.receiveShadow = true
    scene.add(w)
  })

  // Neon accent strip along top of walls
  const stripMat = new THREE.MeshBasicMaterial({ color: 0x00ff88, transparent: true, opacity: 0.7 })
  walls.forEach(({ pos, rot }) => {
    const s = new THREE.Mesh(new THREE.BoxGeometry(wallL, 0.05, 0.05), stripMat)
    s.position.set(pos[0], wallH + 0.03, pos[2])
    s.rotation.y = rot
    scene.add(s)
  })

  // Obstacles (crates / barriers) scattered in arena
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x1a2428, roughness: 0.85, metalness: 0.4 })
  const crates = [
    [ 5, 0.7, -4, 1.4],
    [-6, 0.6,  3, 1.2],
    [ 8, 0.5,  8, 1.0],
    [-9, 0.7, -8, 1.4],
    [ 2, 0.6,  10, 1.2],
    [-3, 0.5, -11, 1.0],
    [ 11, 0.6, -2, 1.2],
    [-11, 0.5,  6, 1.0],
  ]
  crates.forEach(([x, y, z, s]) => {
    const c = new THREE.Mesh(new THREE.BoxGeometry(s, y*2, s), crateMat)
    c.position.set(x, y, z)
    c.castShadow = true
    c.receiveShadow = true
    scene.add(c)
    // Accent edge on top
    const edge = new THREE.Mesh(
      new THREE.BoxGeometry(s * 1.05, 0.03, s * 1.05),
      new THREE.MeshBasicMaterial({ color: 0x00ff88, transparent: true, opacity: 0.5 })
    )
    edge.position.set(x, y*2 + 0.01, z)
    scene.add(edge)
  })

  // Center plaza ring
  const plazaRing = new THREE.Mesh(
    new THREE.RingGeometry(2.8, 3.0, 64),
    new THREE.MeshBasicMaterial({ color: 0x00ff88, side: THREE.DoubleSide, transparent: true, opacity: 0.4 })
  )
  plazaRing.rotation.x = -Math.PI / 2
  plazaRing.position.y = 0.015
  scene.add(plazaRing)

  // ── Tanks (4 instances of same model) ──
  const tanks = []
  const tankConfigs = [
    { color: 0x00ff88, path: [[ 10, -10], [ 10,  10], [-10,  10], [-10, -10]], speed: 0.4, offset: 0 },
    { color: 0xff4400, path: [[-10,  10], [-10, -10], [ 10, -10], [ 10,  10]], speed: 0.35, offset: 0 },
    { color: 0x00ccff, path: [[  6,   0], [  0,  -6], [ -6,   0], [  0,   6]], speed: 0.5, offset: 0 },
    { color: 0xffcc00, path: [[ -6,   0], [  0,   6], [  6,   0], [  0,  -6]], speed: 0.45, offset: 0 },
  ]

  const loader = new GLTFLoader()
  loader.load('/models/tiger.glb', (gltf) => {
    const template = gltf.scene
    const box = new THREE.Box3().setFromObject(template)
    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    const maxDim = Math.max(size.x, size.y, size.z)
    const scale = 1.8 / maxDim

    tankConfigs.forEach((cfg) => {
      const model = template.clone(true)
      model.scale.setScalar(scale)

      // Tint accent parts with team color
      model.traverse((c) => {
        if (c.isMesh) {
          c.castShadow = true
          c.receiveShadow = true
          if (c.material) {
            c.material = c.material.clone()
            c.material.envMapIntensity = 1.2
          }
        }
      })

      const tankObj = new THREE.Group()
      model.position.x = -center.x * scale
      model.position.z = -center.z * scale
      model.position.y = -box.min.y * scale
      tankObj.add(model)

      // Team marker ring under tank
      const markerMat = new THREE.MeshBasicMaterial({
        color: cfg.color, side: THREE.DoubleSide, transparent: true, opacity: 0.6,
      })
      const marker = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 32), markerMat)
      marker.rotation.x = -Math.PI / 2
      marker.position.y = 0.02
      tankObj.add(marker)

      // Status pillar above tank
      const pillarMat = new THREE.MeshBasicMaterial({ color: cfg.color, transparent: true, opacity: 0.5 })
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3, 6), pillarMat)
      pillar.position.y = 2.5
      tankObj.add(pillar)

      scene.add(tankObj)
      tanks.push({ obj: tankObj, cfg, markerMat, pillarMat, currentSeg: 0, t: Math.random() })
    })
  })

  // ── Animation ──
  const clock = new THREE.Clock()
  let running = true

  function animate() {
    if (!running) return
    requestAnimationFrame(animate)
    const delta = clock.getDelta()
    const time = clock.getElapsedTime()

    // Tanks patrol
    tanks.forEach((tank) => {
      const path = tank.cfg.path
      tank.t += delta * tank.cfg.speed * 0.3
      if (tank.t >= 1) {
        tank.t = 0
        tank.currentSeg = (tank.currentSeg + 1) % path.length
      }
      const nextSeg = (tank.currentSeg + 1) % path.length
      const [x1, z1] = path[tank.currentSeg]
      const [x2, z2] = path[nextSeg]
      const x = x1 + (x2 - x1) * tank.t
      const z = z1 + (z2 - z1) * tank.t
      tank.obj.position.x = x
      tank.obj.position.z = z
      // Face direction of movement
      const targetRot = Math.atan2(x2 - x1, z2 - z1)
      tank.obj.rotation.y += (targetRot - tank.obj.rotation.y) * 0.08
      // Pulse pillar
      tank.pillarMat.opacity = 0.4 + Math.sin(time * 3 + tank.t * 10) * 0.3
    })

    // Plaza ring pulse
    plazaRing.material.opacity = 0.35 + Math.sin(time * 2) * 0.15

    // Slow orbiting camera
    const camR = 22
    const camA = time * 0.08
    camera.position.x = Math.cos(camA) * camR
    camera.position.z = Math.sin(camA) * camR
    camera.position.y = 16 + Math.sin(time * 0.3) * 1.5
    camera.lookAt(0, 0, 0)

    renderer.render(scene, camera)
  }
  animate()

  const section = document.getElementById('arena')
  if (section) {
    const io = new IntersectionObserver((entries) => {
      const wasRunning = running
      running = entries[0].isIntersecting
      if (running && !wasRunning) animate()
    })
    io.observe(section)
  }
}
