import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

const HOTSPOT_INFO = {
  'fpv-camera': {
    title: 'FPV Камера',
    text: '4K, задержка < 30мс, поворот 360°',
  },
  'gun': {
    title: 'Прицел',
    text: 'Лазерный дальномер, стабилизация башни',
  },
  'antenna': {
    title: '5G Модуль',
    text: 'Двойной канал связи, автопереключение',
  },
  'drive': {
    title: 'Привод',
    text: 'Электрогусеницы, 20 км/ч, разворот на месте',
  },
}

let sceneInitialized = false

export function initTankScene() {
  if (sceneInitialized) return
  sceneInitialized = true

  const canvas = document.getElementById('tank-canvas')
  if (!canvas) return

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.0
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(0x050a0e, 0.03)

  // ── Environment map for PBR materials (prevents black metal on mobile) ──
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100)
  camera.position.set(4.2, 3.1, 6)
  camera.lookAt(0, 0.5, 0)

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
  scene.add(new THREE.AmbientLight(0x2a313b, 1.5))

  const keyLight = new THREE.DirectionalLight(0xe8edf3, 1.9)
  keyLight.position.set(6, 10, 6)
  keyLight.castShadow = true
  keyLight.shadow.mapSize.width = 1024
  keyLight.shadow.mapSize.height = 1024
  keyLight.shadow.camera.near = 0.5
  keyLight.shadow.camera.far = 30
  keyLight.shadow.camera.left = -8
  keyLight.shadow.camera.right = 8
  keyLight.shadow.camera.top = 8
  keyLight.shadow.camera.bottom = -8
  scene.add(keyLight)

  const fillLight = new THREE.DirectionalLight(0x95a5b8, 0.85)
  fillLight.position.set(-6, 4, -4)
  scene.add(fillLight)

  const rimLight = new THREE.DirectionalLight(0x9fb0c3, 0.55)
  rimLight.position.set(0, -2, -8)
  scene.add(rimLight)

  const spot = new THREE.SpotLight(0xffffff, 2, 20, Math.PI / 6, 0.3)
  spot.position.set(0, 8, 0)
  spot.target.position.set(0, 0, 0)
  scene.add(spot)
  scene.add(spot.target)

  // ── Ground ──
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshStandardMaterial({ color: 0x0b1217, roughness: 0.95, metalness: 0.08 })
  )
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)

  const grid = new THREE.GridHelper(24, 32, 0x5e6d7e, 0x1d2733)
  grid.material.opacity = 0.35
  grid.material.transparent = true
  scene.add(grid)

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x7f8ea1, side: THREE.DoubleSide, transparent: true, opacity: 0.2,
  })
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.4, 64), ringMat)
  ring.rotation.x = -Math.PI / 2
  ring.position.y = 0.01
  scene.add(ring)

  // ── Particles ──
  const pCount = 200
  const pGeo = new THREE.BufferGeometry()
  const pos = new Float32Array(pCount * 3)
  for (let i = 0; i < pCount; i++) {
    pos[i*3]   = (Math.random() - 0.5) * 14
    pos[i*3+1] = Math.random() * 7
    pos[i*3+2] = (Math.random() - 0.5) * 14
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({
    color: 0x93a6ba, size: 0.03, transparent: true, opacity: 0.32,
  }))
  scene.add(particles)

  // ── Loader UI ──
  const wrapper = document.getElementById('tank-canvas-wrapper')
  let loadingEl = null
  if (wrapper) {
    loadingEl = document.createElement('div')
    loadingEl.className = 'tank-loader'
    loadingEl.innerHTML = `
      <div class="tank-loader-spinner"></div>
      <div class="tank-loader-text">ЗАГРУЗКА МОДЕЛИ</div>
    `
    wrapper.appendChild(loadingEl)
  }

  // ── Load GLTF ──
  const tankGroup = new THREE.Group()
  scene.add(tankGroup)

  const loader = new GLTFLoader()
  loader.load(
    '/models/new-tank.glb',
    (gltf) => {
      const model = gltf.scene

      const box = new THREE.Box3().setFromObject(model)
      const size = box.getSize(new THREE.Vector3())
      const center = box.getCenter(new THREE.Vector3())
      const maxDim = Math.max(size.x, size.y, size.z)
      const scale = 4.7 / maxDim
      model.scale.setScalar(scale)
      model.position.x = -center.x * scale
      model.position.z = -center.z * scale
      model.position.y = -box.min.y * scale

      model.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true
          child.receiveShadow = true
          if (child.material) {
            const mats = Array.isArray(child.material) ? child.material : [child.material]
            mats.forEach((mat) => {
              mat.envMapIntensity = 1.4
              if (mat.metalness !== undefined) {
                // Avoid forcing high metalness on mobile (causes black look without strong env)
                mat.metalness = Math.min(mat.metalness ?? 0.5, 0.85)
                mat.roughness = Math.max(Math.min(mat.roughness ?? 0.5, 0.75), 0.35)
              }
              mat.needsUpdate = true
            })
          }
        }
      })

      tankGroup.add(model)
      loadingEl?.remove()
    },
    (progress) => {
      if (loadingEl && progress.total) {
        const pct = Math.round((progress.loaded / progress.total) * 100)
        const txt = loadingEl.querySelector('.tank-loader-text')
        if (txt) txt.textContent = `ЗАГРУЗКА ${pct}%`
      }
    },
    (error) => {
      console.error('Tank load error:', error)
      if (loadingEl) {
        loadingEl.innerHTML = '<div class="tank-loader-text" style="color:#FF4400">ОШИБКА ЗАГРУЗКИ МОДЕЛИ</div>'
      }
    }
  )

  // ── Orbit controls (drag) ──
  let targetRotY = 0
  let currentRotY = 0
  let isDragging = false
  let prevX = 0

  canvas.addEventListener('mousedown', (e) => { isDragging = true; prevX = e.clientX; canvas.style.cursor = 'grabbing' })
  canvas.addEventListener('mousemove', (e) => {
    if (!isDragging) return
    targetRotY += (e.clientX - prevX) * 0.01
    prevX = e.clientX
  })
  const endDrag = () => { isDragging = false; canvas.style.cursor = 'grab' }
  canvas.addEventListener('mouseup', endDrag)
  canvas.addEventListener('mouseleave', endDrag)
  canvas.style.cursor = 'grab'

  canvas.addEventListener('touchstart', (e) => { isDragging = true; prevX = e.touches[0].clientX }, { passive: true })
  canvas.addEventListener('touchmove', (e) => {
    if (!isDragging) return
    targetRotY += (e.touches[0].clientX - prevX) * 0.01
    prevX = e.touches[0].clientX
  }, { passive: true })
  canvas.addEventListener('touchend', () => { isDragging = false })

  // ── Hotspot popups ──
  const popup = document.getElementById('hotspot-popup')
  const popupContent = document.getElementById('hotspot-popup-content')
  document.querySelectorAll('.hotspot').forEach(el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation()
      const info = HOTSPOT_INFO[el.dataset.info]
      if (!info || !popup || !popupContent) return
      popupContent.innerHTML = `
        <strong class="font-orbitron text-accent text-sm block mb-1">${info.title}</strong>
        <p class="text-xs text-muted">${info.text}</p>
      `
      popup.classList.remove('hidden')
      popup.style.left = el.style.left
      popup.style.top = (parseInt(el.style.top) + 8) + '%'
    })
  })
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.hotspot') && popup) popup.classList.add('hidden')
  })

  // ── Animation ──
  const clock = new THREE.Clock()
  let autoRotate = true
  function animate() {
    requestAnimationFrame(animate)
    const t = clock.getElapsedTime()
    if (!isDragging && autoRotate) targetRotY += 0.004
    currentRotY += (targetRotY - currentRotY) * 0.05
    tankGroup.rotation.y = currentRotY
    tankGroup.position.y = Math.sin(t * 0.8) * 0.04
    ringMat.opacity = 0.18 + Math.sin(t * 1.5) * 0.08
    particles.rotation.y = t * 0.04
    renderer.render(scene, camera)
  }
  animate()

  const observer = new IntersectionObserver((entries) => {
    autoRotate = entries[0].isIntersecting
  })
  observer.observe(canvas)
}
