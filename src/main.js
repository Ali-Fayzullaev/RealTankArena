import './style.css'
import Swiper from 'swiper'
import { Navigation, Pagination, Autoplay } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/navigation'
import 'swiper/css/pagination'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { initTankScene } from './three/tankScene.js'
import { initArenaScene } from './three/arenaScene.js'
import { initBgTankScene } from './three/bgTankScene.js'

gsap.registerPlugin(ScrollTrigger)

// ═══════════════════════════════════════
// NAVBAR scroll effect
// ═══════════════════════════════════════
const navbar = document.getElementById('navbar')
window.addEventListener('scroll', () => {
  if (window.scrollY > 40) {
    navbar?.classList.add('scrolled')
  } else {
    navbar?.classList.remove('scrolled')
  }
}, { passive: true })

// ═══════════════════════════════════════
// HERO animations (entrance)
// ═══════════════════════════════════════
function initHero() {
  // Force-play hero video on mobile (iOS Safari sometimes ignores autoplay)
  const heroVideo = document.getElementById('hero-video')
  if (heroVideo) {
    heroVideo.muted = true
    heroVideo.setAttribute('muted', '')
    heroVideo.setAttribute('playsinline', '')
    const tryPlay = () => {
      const p = heroVideo.play()
      if (p && typeof p.catch === 'function') p.catch(() => {})
    }
    tryPlay()
    document.addEventListener('touchstart', tryPlay, { once: true, passive: true })
    document.addEventListener('click', tryPlay, { once: true })
    heroVideo.addEventListener('loadeddata', tryPlay)
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) tryPlay()
    })
  }

  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })

  tl.to('#hero-tag',   { opacity: 1, y: 0, duration: 0.8, delay: 0.3 })
    .to('#hero-title', { opacity: 1, y: 0, duration: 1.0 }, '-=0.4')
    .to('#hero-sub',   { opacity: 1, y: 0, duration: 0.8 }, '-=0.6')
    .to('#hero-cta',   { opacity: 1, y: 0, duration: 0.7 }, '-=0.5')
    .to('#hero-stats', { opacity: 1, y: 0, duration: 0.7 }, '-=0.4')

  // Parallax on scroll
  gsap.to('#hero-title', {
    yPercent: -20,
    ease: 'none',
    scrollTrigger: {
      trigger: '#hero',
      start: 'top top',
      end: 'bottom top',
      scrub: true,
    },
  })

  gsap.to('#hero-video', {
    scale: 1.1,
    ease: 'none',
    scrollTrigger: {
      trigger: '#hero',
      start: 'top top',
      end: 'bottom top',
      scrub: true,
    },
  })
}

// ═══════════════════════════════════════
// HOW IT WORKS — scroll reveal
// ═══════════════════════════════════════
function initHowItWorks() {
  const cards = document.querySelectorAll('.how-card')

  cards.forEach((card, i) => {
    ScrollTrigger.create({
      trigger: card,
      start: 'top 85%',
      onEnter: () => {
        setTimeout(() => card.classList.add('visible'), i * 150)
      },
    })
  })

  // Flow diagram animation
  const lines = ['#flow-line-1', '#flow-line-2', '#flow-line-3']
  lines.forEach((sel, i) => {
    ScrollTrigger.create({
      trigger: '#flow-diagram',
      start: 'top 80%',
      onEnter: () => {
        setTimeout(() => document.querySelector(sel)?.classList.add('animated'), i * 400 + 300)
      },
    })
  })
}

// ═══════════════════════════════════════
// TECHNOLOGY — reveal & hotspots
// ═══════════════════════════════════════
function initTechnology() {
  const specCards = document.querySelectorAll('.tech-spec-card')
  specCards.forEach((card, i) => {
    ScrollTrigger.create({
      trigger: '#tech',
      start: 'top 70%',
      onEnter: () => {
        setTimeout(() => card.classList.add('visible'), i * 150 + 200)
      },
    })
  })

  // Init Three.js
  ScrollTrigger.create({
    trigger: '#tech',
    start: 'top 90%',
    once: true,
    onEnter: () => initTankScene(),
  })
}

// ═══════════════════════════════════════
// ARENA — reveal, 3D scene, live timer
// ═══════════════════════════════════════
function initArena() {
  // Reveal features
  const features = document.querySelectorAll('.arena-feature')
  features.forEach((el, i) => {
    ScrollTrigger.create({
      trigger: '#arena',
      start: 'top 70%',
      onEnter: () => setTimeout(() => el.classList.add('visible'), i * 120 + 200),
    })
  })

  // Init 3D arena
  ScrollTrigger.create({
    trigger: '#arena',
    start: 'top 90%',
    once: true,
    onEnter: () => initArenaScene(),
  })

  // Fake live match timer
  const timer = document.getElementById('arena-timer')
  if (timer) {
    let secs = 5 * 60 + 42
    setInterval(() => {
      secs++
      const m = String(Math.floor(secs / 60)).padStart(2, '0')
      const s = String(secs % 60).padStart(2, '0')
      timer.textContent = `${m}:${s}`
    }, 1000)
  }
}

// ═══════════════════════════════════════
// MARKET — counter animation
// ═══════════════════════════════════════
function initMarket() {
  const statCards = document.querySelectorAll('.market-stat-card')
  statCards.forEach((card, i) => {
    ScrollTrigger.create({
      trigger: card,
      start: 'top 85%',
      onEnter: () => {
        setTimeout(() => card.classList.add('visible'), i * 100)
      },
    })
  })

  const counters = document.querySelectorAll('.counter')
  counters.forEach(el => {
    const target = parseFloat(el.dataset.target)
    const suffix = el.dataset.suffix || ''
    const isFloat = el.dataset.float === 'true'

    ScrollTrigger.create({
      trigger: el,
      start: 'top 85%',
      once: true,
      onEnter: () => {
        gsap.to({ val: 0 }, {
          val: target,
          duration: 2,
          ease: 'power2.out',
          onUpdate() {
            const v = isFloat ? this.targets()[0].val.toFixed(1) : Math.floor(this.targets()[0].val)
            el.textContent = v + suffix
          },
          onComplete() {
            el.textContent = target + suffix
          },
        })
      },
    })
  })

  const whyCards = document.querySelectorAll('.why-card')
  whyCards.forEach((card, i) => {
    ScrollTrigger.create({
      trigger: card,
      start: 'top 85%',
      onEnter: () => setTimeout(() => card.classList.add('visible'), i * 150),
    })
  })
}

// ═══════════════════════════════════════
// ROADMAP animation
// ═══════════════════════════════════════
function initRoadmap() {
  const items = document.querySelectorAll('.roadmap-item')
  items.forEach((item, i) => {
    ScrollTrigger.create({
      trigger: item,
      start: 'top 85%',
      onEnter: () => {
        setTimeout(() => item.classList.add('visible'), i * 150)
      },
    })
  })

  // Line fill animation
  ScrollTrigger.create({
    trigger: '#roadmap-timeline',
    start: 'top 70%',
    onEnter: () => {
      const fill = document.getElementById('roadmap-line-fill')
      if (fill) fill.style.width = '60%'
    },
  })
}

// ═══════════════════════════════════════
// INVESTMENT cards
// ═══════════════════════════════════════
function initInvest() {
  const cards = document.querySelectorAll('.invest-card')
  cards.forEach((card, i) => {
    ScrollTrigger.create({
      trigger: card,
      start: 'top 85%',
      onEnter: () => setTimeout(() => card.classList.add('visible'), i * 200),
    })
  })
}

// ═══════════════════════════════════════
// TEAM cards
// ═══════════════════════════════════════
function initTeam() {
  const cards = document.querySelectorAll('.team-card')
  cards.forEach((card, i) => {
    ScrollTrigger.create({
      trigger: card,
      start: 'top 85%',
      onEnter: () => setTimeout(() => card.classList.add('visible'), i * 150),
    })
  })
}

// ═══════════════════════════════════════
// SWIPER — Product showcase
// ═══════════════════════════════════════
function initSwiper() {
  const el = document.querySelector('.showcase-swiper')
  if (!el) return
  new Swiper('.showcase-swiper', {
    modules: [Navigation, Pagination, Autoplay],
    loop: true,
    autoplay: { delay: 4000, disableOnInteraction: false },
    pagination: { el: '.swiper-pagination', clickable: true },
    navigation: { nextEl: '.swiper-button-next', prevEl: '.swiper-button-prev' },
    effect: 'slide',
  })
}

// ═══════════════════════════════════════
// CONTACT form
// ═══════════════════════════════════════
function initContactForm() {
  const form = document.getElementById('contact-form')
  const btnText = document.getElementById('form-btn-text')
  const success = document.getElementById('form-success')

  form?.addEventListener('submit', (e) => {
    e.preventDefault()

    // Basic validation
    const name  = form.elements['name']?.value.trim()
    const email = form.elements['email']?.value.trim()

    if (!name || !email) {
      // Highlight empty fields
      if (!name)  form.elements['name']?.classList.add('border-danger')
      if (!email) form.elements['email']?.classList.add('border-danger')
      return
    }

    // Simulate submit (replace with actual backend/EmailJS/Formspree)
    if (btnText) btnText.textContent = 'Отправка...'

    setTimeout(() => {
      form.reset()
      if (btnText) btnText.textContent = 'Отправить заявку'
      success?.classList.remove('hidden')
      setTimeout(() => success?.classList.add('hidden'), 5000)
    }, 1200)
  })

  // Remove error highlight on input
  form?.querySelectorAll('.form-input').forEach(input => {
    input.addEventListener('input', () => input.classList.remove('border-danger'))
  })
}

// ═══════════════════════════════════════
// SECTION HEADER reveal
// ═══════════════════════════════════════
function initSectionHeaders() {
  document.querySelectorAll('.section-header').forEach(el => {
    gsap.fromTo(el,
      { opacity: 0, y: 30 },
      {
        opacity: 1, y: 0, duration: 0.8, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 85%' },
      }
    )
  })
}

// ═══════════════════════════════════════
// LAPTOP SCROLL ANIMATION
// ═══════════════════════════════════════
function initLaptopReveal() {
  const laptop = document.getElementById('showcase-laptop')
  if (!laptop) return
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        laptop.classList.add('in-view')
        observer.disconnect()
      }
    })
  }, { threshold: 0.15 })
  observer.observe(laptop)
}

// ═══════════════════════════════════════
// STICKY MOBILE CTA
// ═══════════════════════════════════════
function initStickyCTA() {
  const cta = document.getElementById('sticky-cta')
  if (!cta) return
  const hero = document.getElementById('hero')
  const contact = document.getElementById('contact')
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      // show after hero scrolled out, hide when contact is visible
      if (e.target === hero && !e.isIntersecting) cta.classList.add('visible')
      if (e.target === hero && e.isIntersecting) cta.classList.remove('visible')
      if (e.target === contact && e.isIntersecting) cta.classList.remove('visible')
      if (e.target === contact && !e.isIntersecting) cta.classList.add('visible')
    })
  }, { threshold: 0.1 })
  if (hero) observer.observe(hero)
  if (contact) observer.observe(contact)
}

// ═══════════════════════════════════════
// INIT ALL
// ═══════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  initHero()
  initHowItWorks()
  initArena()
  initTechnology()
  initMarket()
  initRoadmap()
  initInvest()
  initTeam()
  initSwiper()
  initContactForm()
  initSectionHeaders()
  initLaptopReveal()
  initStickyCTA()
  initBgTankScene()
})
