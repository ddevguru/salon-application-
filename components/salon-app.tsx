'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  Heart,
  Home,
  Camera,
  Menu,
  Plus,
  Scissors,
  Sparkles,
  Star,
  UserRound,
  X,
  LayoutDashboard,
} from 'lucide-react'
import {
  money,
  reviews,
  services as defaultServices,
  staff as defaultStaff,
} from './salon-data'
import {
  api,
  getToken,
  setToken,
  type ApiUser,
  type AppointmentItem,
  type ServiceItem,
  type StaffItem,
} from '@/lib/api'
import { CtaThreeOrb, SalonThreeBackdrop } from './salon-three'
import { ScrollProgressBar, Tilt3DCard } from './salon-motion'

gsap.registerPlugin(ScrollTrigger)

type User = ApiUser
type Appointment = AppointmentItem
const KEYS = { user: 'glow_user' }
const photos = {
  hero: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=1800&q=90',
  about: 'https://images.unsplash.com/photo-1600334129128-685c5582fd35?auto=format&fit=crop&w=1200&q=85',
}

export default function SalonApp() {
  const [route, setRoute] = useState('/')
  const [user, setUser] = useState<User | null>(null)
  const [services, setServices] = useState<ServiceItem[]>(defaultServices)
  const [staff, setStaff] = useState<StaffItem[]>(defaultStaff)
  const [menuOpen, setMenuOpen] = useState(false)
  const [profile, setProfile] = useState<StaffItem | null>(null)
  const [toast, setToast] = useState('')
  const [navScrolled, setNavScrolled] = useState(false)
  const [pageMountKey, setPageMountKey] = useState(0)
  const mainRef = useRef<HTMLDivElement>(null)

  const refreshCatalog = useCallback(() => {
    api.services().then(setServices).catch(() => {})
    api.staff().then(setStaff).catch(() => {})
  }, [])

  const go = useCallback((to: string) => {
    const requested = to.startsWith('/booking') || to.startsWith('/dashboard')
    const currentUser = typeof window !== 'undefined' ? localStorage.getItem(KEYS.user) : null
    if (requested && !currentUser) to = `/login?next=${encodeURIComponent(to)}`
    history.pushState({}, '', to)
    setRoute(location.pathname)
    setMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  useEffect(() => {
    const sync = () => {
      setRoute(location.pathname)
      setUser(JSON.parse(localStorage.getItem(KEYS.user) || 'null'))
    }
    sync()
    refreshCatalog()
    if (getToken()) {
      api
        .me()
        .then(({ user: freshUser }) => {
          localStorage.setItem(KEYS.user, JSON.stringify(freshUser))
          setUser(freshUser)
        })
        .catch(() => {})
    }
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [refreshCatalog])

  useEffect(() => {
    const onScroll = () => setNavScrolled(window.scrollY > 40)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (route.startsWith('/booking') || route.startsWith('/dashboard')) {
      if (!localStorage.getItem(KEYS.user)) go(`/login?next=${encodeURIComponent(location.pathname)}`)
    }
  }, [route, go])

  // Master GSAP + ScrollTrigger choreography for every section & page
  useEffect(() => {
    if (!mainRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let context: gsap.Context | undefined
    const timer = window.setTimeout(() => {
      if (!mainRef.current) return
      context = gsap.context(() => {
        // 1. Masked heading & [data-reveal] 3D scroll reveals
        gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((element) => {
          gsap.fromTo(
            element,
            { y: 42, opacity: 0, rotateX: 10, transformPerspective: 1000 },
            {
              y: 0,
              opacity: 1,
              rotateX: 0,
              duration: 0.85,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
              scrollTrigger: { trigger: element, start: 'top 86%', once: true },
            }
          )
        })

        gsap.utils.toArray<HTMLElement>('.section-heading h2, .editorial-copy h2, .about-story h2').forEach((heading) => {
          gsap.fromTo(
            heading,
            { clipPath: 'inset(0% 0% 100% 0%)', y: 36, opacity: 0.2 },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              y: 0,
              opacity: 1,
              duration: 0.95,
              ease: 'power3.out',
              clearProps: 'clipPath,transform',
              scrollTrigger: { trigger: heading, start: 'top 86%', once: true },
            }
          )
        })

        // 2. Hero section mount + scroll-scrubbed 3D parallax
        if (document.querySelector('.hero-section')) {
          const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } })
          heroTl
            .fromTo(
              '.hero-copy .eyebrow, .hero-copy h1, .hero-copy > p, .hero-buttons, .hero-proof',
              { y: 28, opacity: 0, rotateX: 10, transformPerspective: 900 },
              { y: 0, opacity: 1, rotateX: 0, duration: 0.85, stagger: 0.09, clearProps: 'transform' }
            )
            .fromTo(
              '.hero-visual',
              { scale: 0.9, opacity: 0, rotateY: -8, transformPerspective: 1200 },
              { scale: 1, opacity: 1, rotateY: 0, duration: 1.05, clearProps: 'transform' },
              '-=0.65'
            )

          gsap.to('.hero-image-note', {
            y: -10,
            duration: 2.6,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
          })

          gsap.to('.orbit-one', {
            rotation: 360,
            duration: 38,
            repeat: -1,
            ease: 'none',
          })
          gsap.to('.orbit-two', {
            rotation: -360,
            duration: 48,
            repeat: -1,
            ease: 'none',
          })

          gsap.to('.hero-visual', {
            y: -52,
            rotateX: 6,
            transformPerspective: 1200,
            ease: 'none',
            scrollTrigger: {
              trigger: '.hero-section',
              start: 'top top',
              end: 'bottom top',
              scrub: 1,
            },
          })

          gsap.to('.hero-copy', {
            y: -26,
            ease: 'none',
            scrollTrigger: {
              trigger: '.hero-section',
              start: 'top top',
              end: 'bottom top',
              scrub: 1,
            },
          })
        }

        // 3. Intro strip horizontal scrub & spinning flower
        if (document.querySelector('.intro-strip')) {
          gsap.fromTo(
            '.intro-strip-inner',
            { x: -55 },
            {
              x: 55,
              ease: 'none',
              scrollTrigger: {
                trigger: '.intro-strip',
                start: 'top bottom',
                end: 'bottom top',
                scrub: 1,
              },
            }
          )
          gsap.to('.intro-flower', {
            rotation: 280,
            ease: 'none',
            scrollTrigger: {
              trigger: '.intro-strip',
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.6,
            },
          })
        }

        // 4. Services section: scroll-scrubbed 3D fan-in + curtain reveal
        const serviceCards = gsap.utils.toArray<HTMLElement>('.service-card')
        if (serviceCards.length) {
          gsap.fromTo(
            '.service-image-wrap',
            { clipPath: 'inset(100% 0% 0% 0%)' },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              ease: 'power2.out',
              stagger: 0.12,
              scrollTrigger: {
                trigger: '.service-grid',
                start: 'top 92%',
                end: 'top 38%',
                scrub: 0.9,
              },
            }
          )

          serviceCards.forEach((card, idx) => {
            gsap.fromTo(
              card,
              {
                y: 85 + idx * 18,
                opacity: 0.15,
                rotateX: 18,
                rotateY: idx === 0 ? 8 : idx === 2 ? -8 : 0,
                scale: 0.9,
                transformPerspective: 1100,
              },
              {
                y: 0,
                opacity: 1,
                rotateX: 0,
                rotateY: 0,
                scale: 1,
                ease: 'power2.out',
                scrollTrigger: {
                  trigger: '.service-grid',
                  start: 'top 94%',
                  end: 'top 34%',
                  scrub: 1,
                },
              }
            )
          })
        }

        // 5. Editorial band: scroll-scrubbed aperture curtain + zoom + stamp rotation
        if (document.querySelector('.editorial-band')) {
          gsap.fromTo(
            '.editorial-photo',
            { clipPath: 'inset(12% 18% 12% 18%)', opacity: 0.35 },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              opacity: 1,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: '.editorial-band',
                start: 'top 92%',
                end: 'top 28%',
                scrub: 0.9,
              },
            }
          )

          gsap.fromTo(
            '.editorial-photo img',
            { scale: 1.24, y: 30 },
            {
              scale: 1,
              y: -30,
              ease: 'none',
              scrollTrigger: {
                trigger: '.editorial-band',
                start: 'top bottom',
                end: 'bottom top',
                scrub: 1.1,
              },
            }
          )

          gsap.to('.photo-stamp', {
            rotation: 160,
            ease: 'none',
            scrollTrigger: {
              trigger: '.editorial-band',
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1,
            },
          })

          gsap.fromTo(
            '.editorial-copy > *',
            { y: 38, opacity: 0, rotateX: 10, transformPerspective: 900 },
            {
              y: 0,
              opacity: 1,
              rotateX: 0,
              duration: 0.85,
              stagger: 0.12,
              ease: 'power3.out',
              clearProps: 'transform',
              scrollTrigger: { trigger: '.editorial-copy', start: 'top 82%', once: true },
            }
          )
        }

        // 6. Artists section: scroll-scrubbed 3D card fan & image curtain reveal
        const artistCards = gsap.utils.toArray<HTMLElement>('.artist-card')
        if (artistCards.length) {
          gsap.fromTo(
            '.artist-image',
            { clipPath: 'inset(100% 0% 0% 0%)' },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              stagger: 0.1,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: '.artist-grid',
                start: 'top 92%',
                end: 'top 38%',
                scrub: 0.9,
              },
            }
          )

          artistCards.forEach((card, idx) => {
            gsap.fromTo(
              card,
              {
                y: 80,
                opacity: 0.15,
                rotateY: idx === 0 ? 12 : idx === 2 ? -12 : 0,
                rotateX: 14,
                scale: 0.92,
                transformPerspective: 1100,
              },
              {
                y: 0,
                opacity: 1,
                rotateY: 0,
                rotateX: 0,
                scale: 1,
                ease: 'power2.out',
                scrollTrigger: {
                  trigger: '.artist-grid',
                  start: 'top 94%',
                  end: 'top 35%',
                  scrub: 1,
                },
              }
            )
          })
        }

        // 7. Quote section: scroll-scrubbed aperture expansion reveal
        if (document.querySelector('.quote-section')) {
          gsap.fromTo(
            '.quote-section',
            { scale: 0.93, borderRadius: '44px' },
            {
              scale: 1,
              borderRadius: '0px',
              ease: 'power2.out',
              scrollTrigger: {
                trigger: '.quote-section',
                start: 'top 95%',
                end: 'top 42%',
                scrub: 0.9,
              },
            }
          )
          gsap.fromTo(
            '.quote-mark, .quote-section .eyebrow, .quote-motion-wrap, .quote-controls',
            { y: 36, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.85,
              stagger: 0.1,
              ease: 'power3.out',
              scrollTrigger: { trigger: '.quote-section', start: 'top 78%', once: true },
            }
          )
        }

        // 8. CTA section: scroll-scrubbed 3D portal expansion reveal
        if (document.querySelector('.cta-section')) {
          gsap.fromTo(
            '.cta-section',
            { clipPath: 'inset(10% 6% 10% 6% round 42px)' },
            {
              clipPath: 'inset(0% 0% 0% 0% round 0px)',
              ease: 'power2.out',
              scrollTrigger: {
                trigger: '.cta-section',
                start: 'top 95%',
                end: 'top 35%',
                scrub: 0.9,
              },
            }
          )
          gsap.fromTo(
            '.cta-section .eyebrow, .cta-section h2, .cta-section .button',
            { y: 48, opacity: 0, rotateX: 16, scale: 0.94, transformPerspective: 1000 },
            {
              y: 0,
              opacity: 1,
              rotateX: 0,
              scale: 1,
              duration: 0.9,
              stagger: 0.14,
              ease: 'power3.out',
              clearProps: 'transform',
              scrollTrigger: { trigger: '.cta-section', start: 'top 80%', once: true },
            }
          )
        }

        // 9. Inner pages: PageIntro, Services, About, Experts, Gallery, Contact, Footer
        if (document.querySelector('.page-intro')) {
          gsap.fromTo(
            '.page-intro .eyebrow, .page-intro h1, .page-intro > p',
            { y: 30, opacity: 0, rotateX: 10, transformPerspective: 900 },
            {
              y: 0,
              opacity: 1,
              rotateX: 0,
              duration: 0.85,
              stagger: 0.1,
              ease: 'power3.out',
              clearProps: 'transform',
            }
          )
        }

        const fullServiceCards = gsap.utils.toArray<HTMLElement>('.full-service-card')
        if (fullServiceCards.length) {
          gsap.utils.toArray<HTMLElement>('.full-service-image').forEach((imgWrap) => {
            gsap.fromTo(
              imgWrap,
              { clipPath: 'inset(100% 0% 0% 0%)' },
              {
                clipPath: 'inset(0% 0% 0% 0%)',
                ease: 'power2.out',
                scrollTrigger: {
                  trigger: imgWrap,
                  start: 'top 92%',
                  end: 'top 45%',
                  scrub: 0.8,
                },
              }
            )
          })
          fullServiceCards.forEach((card, i) => {
            gsap.fromTo(
              card,
              {
                y: 65,
                opacity: 0.15,
                rotateX: 14,
                rotateY: i % 2 === 0 ? 6 : -6,
                scale: 0.93,
                transformPerspective: 1100,
              },
              {
                y: 0,
                opacity: 1,
                rotateX: 0,
                rotateY: 0,
                scale: 1,
                ease: 'power2.out',
                scrollTrigger: {
                  trigger: card,
                  start: 'top 95%',
                  end: 'top 48%',
                  scrub: 0.9,
                },
              }
            )
          })
        }

        if (document.querySelector('.about-story')) {
          gsap.fromTo(
            '.about-story > img',
            { clipPath: 'inset(10% 16% 10% 16%)', scale: 1.15 },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              scale: 1,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: '.about-story',
                start: 'top 92%',
                end: 'top 30%',
                scrub: 0.9,
              },
            }
          )
          gsap.to('.about-story > img', {
            y: -30,
            ease: 'none',
            scrollTrigger: {
              trigger: '.about-story',
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1,
            },
          })
          gsap.fromTo(
            '.about-story > div > *',
            { y: 34, opacity: 0, rotateX: 8, transformPerspective: 900 },
            {
              y: 0,
              opacity: 1,
              rotateX: 0,
              duration: 0.8,
              stagger: 0.1,
              ease: 'power3.out',
              clearProps: 'transform',
              scrollTrigger: { trigger: '.about-story', start: 'top 78%', once: true },
            }
          )
        }

        const valueArticles = gsap.utils.toArray<HTMLElement>('.values-grid article')
        if (valueArticles.length) {
          gsap.fromTo(
            valueArticles,
            { y: 55, opacity: 0.15, rotateX: 16, scale: 0.9, transformPerspective: 1000 },
            {
              y: 0,
              opacity: 1,
              rotateX: 0,
              scale: 1,
              stagger: 0.08,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: '.values-grid',
                start: 'top 94%',
                end: 'top 42%',
                scrub: 0.9,
              },
            }
          )
        }

        const expertRows = gsap.utils.toArray<HTMLElement>('.expert-row')
        if (expertRows.length) {
          expertRows.forEach((row, i) => {
            const photo = row.querySelector('.expert-photo')
            if (photo) {
              gsap.fromTo(
                photo,
                { clipPath: 'inset(100% 0% 0% 0%)' },
                {
                  clipPath: 'inset(0% 0% 0% 0%)',
                  ease: 'power2.out',
                  scrollTrigger: {
                    trigger: row,
                    start: 'top 92%',
                    end: 'top 45%',
                    scrub: 0.8,
                  },
                }
              )
            }
            gsap.fromTo(
              row,
              {
                x: i % 2 === 0 ? -50 : 50,
                opacity: 0.15,
                rotateY: i % 2 === 0 ? 10 : -10,
                transformPerspective: 1100,
              },
              {
                x: 0,
                opacity: 1,
                rotateY: 0,
                ease: 'power2.out',
                scrollTrigger: {
                  trigger: row,
                  start: 'top 95%',
                  end: 'top 48%',
                  scrub: 0.9,
                },
              }
            )
          })
        }

        const galleryItems = gsap.utils.toArray<HTMLElement>('.gallery-item')
        if (galleryItems.length) {
          galleryItems.forEach((item) => {
            gsap.fromTo(
              item,
              { y: 55, opacity: 0.2, scale: 0.92, rotateX: 12, transformPerspective: 1000 },
              {
                y: 0,
                opacity: 1,
                scale: 1,
                rotateX: 0,
                ease: 'power2.out',
                scrollTrigger: {
                  trigger: item,
                  start: 'top 95%',
                  end: 'top 52%',
                  scrub: 0.85,
                },
              }
            )
          })
        }

        if (document.querySelector('.contact-layout')) {
          gsap.fromTo(
            '.contact-details',
            { x: -45, opacity: 0.15, rotateY: 10, transformPerspective: 1000 },
            {
              x: 0,
              opacity: 1,
              rotateY: 0,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: '.contact-layout',
                start: 'top 92%',
                end: 'top 42%',
                scrub: 0.9,
              },
            }
          )
          gsap.fromTo(
            '.contact-form',
            { x: 45, opacity: 0.15, rotateY: -10, transformPerspective: 1000 },
            {
              x: 0,
              opacity: 1,
              rotateY: 0,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: '.contact-layout',
                start: 'top 92%',
                end: 'top 42%',
                scrub: 0.9,
              },
            }
          )
        }

        if (document.querySelector('.footer-top')) {
          gsap.fromTo(
            '.footer-top > *',
            { y: 24, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.7,
              stagger: 0.08,
              ease: 'power2.out',
              scrollTrigger: { trigger: '.site-footer', start: 'top 92%', once: true },
            }
          )
        }

        ScrollTrigger.refresh()
      }, mainRef)
    }, 50)

    return () => {
      window.clearTimeout(timer)
      context?.revert()
    }
  }, [route, pageMountKey])

  const notify = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 3200)
  }
  const saveUser = (next: User | null, token?: string | null) => {
    if (next) localStorage.setItem(KEYS.user, JSON.stringify(next))
    else localStorage.removeItem(KEYS.user)
    if (token !== undefined) setToken(token)
    setUser(next)
  }

  const isAppScreen =
    route.startsWith('/dashboard') ||
    route.startsWith('/booking') ||
    route === '/login' ||
    route === '/signup'

  return (
    <div ref={mainRef} className="salon-shell">
      <ScrollProgressBar />

      <SalonThreeBackdrop />

      {!isAppScreen && (
        <motion.header
          className={`floating-nav ${navScrolled ? 'scrolled' : ''}`}
          initial={{ y: -24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        >
          <button className="brand" onClick={() => go('/')} aria-label="Glow Beauty Salon home">
            <span className="brand-mark">
              glow<span>.</span>
            </span>
            <span className="brand-caption">BEAUTY, IN YOUR OWN LIGHT</span>
          </button>
          <nav className={menuOpen ? 'nav-links open' : 'nav-links'} aria-label="Main navigation">
            {[
              ['Services', '/services'],
              ['Our story', '/about'],
              ['Our artists', '/experts'],
              ['Journal', '/gallery'],
            ].map(([label, path]) => (
              <button
                key={path}
                className={route === path ? 'active-nav' : ''}
                onClick={() => go(path)}
              >
                {label}
              </button>
            ))}
          </nav>
          <div className="nav-actions">
            {user ? (
              <button className="user-chip" onClick={() => go('/dashboard')}>
                <span className="avatar-dot">{user.name[0]}</span>
                <span>{user.name.split(' ')[0]}</span>
                <ChevronDown size={14} />
              </button>
            ) : (
              <button className="login-link" onClick={() => go('/login')}>
                Sign in
              </button>
            )}
            <button className="button button-dark nav-book" onClick={() => go('/booking')}>
              Reserve a ritual <ArrowUpRight size={15} />
            </button>
            <button
              className="mobile-menu"
              aria-label="Toggle navigation"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </motion.header>
      )}

      <main className="salon-main-layer">
        <AnimatePresence mode="wait" onExitComplete={() => setPageMountKey((k) => k + 1)}>
          <motion.div
            key={route}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            {route === '/login' || route === '/signup' ? (
              <AuthPage
                mode={route === '/signup' ? 'signup' : 'login'}
                onDone={(next, token) => {
                  saveUser(next, token)
                  const nextRoute = new URLSearchParams(location.search).get('next') || '/dashboard'
                  go(nextRoute)
                }}
                go={go}
              />
            ) : route === '/booking' ? (
              <BookingPage
                user={user}
                services={services}
                staff={staff}
                onBooked={() => go('/booking/success')}
                go={go}
              />
            ) : route.startsWith('/dashboard') ? (
              <Dashboard
                route={route}
                user={user!}
                services={services}
                staff={staff}
                go={go}
                onLogout={() => {
                  saveUser(null, null)
                  go('/')
                }}
                notify={notify}
              />
            ) : route === '/services' ? (
              <ServicesPage services={services} onBook={() => go('/booking')} />
            ) : route === '/about' ? (
              <AboutPage onBook={() => go('/booking')} />
            ) : route === '/experts' ? (
              <ExpertsPage staff={staff} onProfile={setProfile} onBook={() => go('/booking')} />
            ) : route === '/gallery' ? (
              <GalleryPage services={services} />
            ) : route === '/contact' ? (
              <ContactPage />
            ) : route === '/booking/success' ? (
              <SuccessPage go={go} />
            ) : (
              <HomePage services={services} staff={staff} go={go} onProfile={setProfile} />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {!isAppScreen && <Footer go={go} />}

      {!isAppScreen && (
        <nav className="mobile-app-bar" aria-label="Quick mobile navigation">
          <button className={route === '/' ? 'active' : ''} onClick={() => go('/')}>
            <Home size={18} />
            <span>Home</span>
          </button>
          <button className={route === '/services' ? 'active' : ''} onClick={() => go('/services')}>
            <Scissors size={18} />
            <span>Rituals</span>
          </button>
          <button className="mobile-app-book" onClick={() => go('/booking')}>
            <CalendarDays size={18} />
            <span>Book</span>
          </button>
          <button className={route === '/experts' ? 'active' : ''} onClick={() => go('/experts')}>
            <Sparkles size={18} />
            <span>Artists</span>
          </button>
          <button
            className={route.startsWith('/dashboard') ? 'active' : ''}
            onClick={() => go(user ? '/dashboard' : '/login')}
          >
            <UserRound size={18} />
            <span>{user ? 'Space' : 'Sign in'}</span>
          </button>
        </nav>
      )}

      <AnimatePresence>
        {profile && (
          <ProfileModal
            person={profile}
            close={() => setProfile(null)}
            onBook={() => {
              setProfile(null)
              go('/booking')
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            className="toast-note"
            initial={{ opacity: 0, y: 20, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.25 }}
          >
            <Check size={16} />
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function HomePage({
  services,
  staff,
  go,
  onProfile,
}: {
  services: ServiceItem[]
  staff: StaffItem[]
  go: (to: string) => void
  onProfile: (person: StaffItem) => void
}) {
  const [review, setReview] = useState(0)

  return (
    <>
      <section className="hero-section">
        <div className="hero-copy">
          <span className="eyebrow">
            <span className="eyebrow-line" />A LITTLE SPACE TO FEEL LIKE YOU
          </span>
          <h1>
            Beauty, with
            <br />
            <em>room to breathe.</em>
          </h1>
          <p>
            Thoughtful rituals. Exceptional artists. A softer kind of luxury, made entirely yours.
          </p>
          <div className="hero-buttons">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="button button-dark"
              onClick={() => go('/booking')}
            >
              Find your ritual <ArrowUpRight size={16} />
            </motion.button>
            <button className="text-button" onClick={() => go('/services')}>
              Explore the menu <ArrowRight size={16} />
            </button>
          </div>
          <div className="hero-proof">
            <div className="proof-avatars">
              <span>R</span>
              <span>M</span>
              <span>A</span>
              <span>+</span>
            </div>
            <div>
              <div className="stars">
                {Array.from({ length: 5 }, (_, i) => (
                  <Star key={i} size={10} fill="currentColor" />
                ))}{' '}
                <b>4.9</b>
              </div>
              <small>Loved by 2,500+ guests</small>
            </div>
          </div>
        </div>

        <Tilt3DCard className="hero-visual-tilt" intensity={8}>
          <div className="hero-visual">
            <img src={photos.hero} alt="A guest enjoying a calm moment at Glow salon" />
            <div className="hero-orbit orbit-one" />
            <div className="hero-orbit orbit-two" />
            <div className="hero-image-note">
              <span className="note-icon">
                <Sparkles size={17} />
              </span>
              <span>
                <b>Your time, beautifully spent</b>
                <small>Thoughtful care, always</small>
              </span>
            </div>
            <div className="hero-side-label">GLOW BEAUTY STUDIO · EST. 2016</div>
          </div>
        </Tilt3DCard>

        <div className="hero-bottom">
          <span>01 / A NEW KIND OF SALON</span>
          <span>
            SCROLL TO EXPLORE <ArrowDown size={13} />
          </span>
        </div>
      </section>

      <section className="intro-strip">
        <div className="intro-strip-inner">
          <span>GOOD HAIR DAYS, GOOD SKIN DAYS, GOOD YOU DAYS.</span>
          <span className="intro-flower">
            <Sparkles size={17} />
          </span>
          <span>ALL UNDER ONE ROOF IN MUMBAI.</span>
        </div>
      </section>

      <section className="section services-section" id="services">
        <div className="section-heading" data-reveal>
          <div>
            <span className="eyebrow">THE GLOW EDIT</span>
            <h2>
              Rituals worth
              <br />
              <em>making time for.</em>
            </h2>
          </div>
          <button className="text-button" onClick={() => go('/services')}>
            View all rituals <ArrowRight size={16} />
          </button>
        </div>
        <div className="service-grid">
          {services.slice(0, 3).map((service, index) => (
            <Tilt3DCard key={service.id} className={`service-card-tilt-${index + 1}`} intensity={11}>
              <button
                className={`service-card service-card-${index + 1}`}
                onClick={() => go('/booking')}
              >
                <div className="service-image-wrap">
                  <img src={service.image} alt={service.name} />
                  <span className="service-index">0{index + 1}</span>
                  <span className="service-arrow">
                    <ArrowUpRight size={18} />
                  </span>
                </div>
                <div className="service-info">
                  <span className="eyebrow">{service.category}</span>
                  <h3>{service.name}</h3>
                  <div>
                    <span>{service.duration} min</span>
                    <span>From {money(service.price)}</span>
                  </div>
                </div>
              </button>
            </Tilt3DCard>
          ))}
        </div>
      </section>

      <section className="editorial-band">
        <div className="editorial-photo">
          <img
            src={photos.about}
            alt="A peaceful treatment room prepared for a restorative salon ritual"
          />
          <span className="photo-stamp">
            THE GLOW
            <br />
            STATE OF MIND
          </span>
        </div>
        <div className="editorial-copy">
          <span className="eyebrow">NOT JUST A SALON VISIT</span>
          <h2>
            A pause in the day.
            <br />
            <em>A return to yourself.</em>
          </h2>
          <p>
            We believe getting ready should feel as good as going out. So we made a place where
            every detail—the welcome, the consultation, the way you leave—has room to feel
            considered.
          </p>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="button button-outline"
            onClick={() => go('/about')}
          >
            Meet your new favourite place <ArrowUpRight size={15} />
          </motion.button>
          <div className="editorial-signature">
            Made with care, always{' '}
            <span>
              <Sparkles size={14} />
            </span>
          </div>
        </div>
      </section>

      <section className="section artists-section">
        <div className="section-heading" data-reveal>
          <div>
            <span className="eyebrow">GOOD HANDS, GOOD PEOPLE</span>
            <h2>
              Meet the people
              <br />
              <em>behind the glow.</em>
            </h2>
          </div>
          <button className="text-button" onClick={() => go('/experts')}>
            All our artists <ArrowRight size={16} />
          </button>
        </div>
        <div className="artist-grid">
          {staff.map((person) => (
            <Tilt3DCard key={person.id} intensity={11}>
              <button className="artist-card" onClick={() => onProfile(person)}>
                <div className="artist-image">
                  <img src={person.image} alt={person.name} />
                  <span className="artist-rating">
                    <Star size={12} fill="currentColor" />
                    {person.rating}
                  </span>
                </div>
                <div className="artist-meta">
                  <div>
                    <h3>{person.name}</h3>
                    <span>{person.role}</span>
                  </div>
                  <ArrowUpRight size={16} />
                </div>
              </button>
            </Tilt3DCard>
          ))}
        </div>
      </section>

      <section className="quote-section">
        <div className="quote-mark">“</div>
        <span className="eyebrow">A NOTE FROM THE GLOW COMMUNITY</span>
        <AnimatePresence mode="wait">
          <motion.div
            key={review}
            initial={{ opacity: 0, y: 18, rotateX: 12, transformPerspective: 900 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            exit={{ opacity: 0, y: -16, rotateX: -10 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className="quote-motion-wrap"
          >
            <blockquote>{reviews[review].quote}</blockquote>
            <div className="quote-byline">
              <span>{reviews[review].name}</span>
              <span>·</span>
              <span>{reviews[review].detail}</span>
            </div>
          </motion.div>
        </AnimatePresence>
        <div className="quote-controls">
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.92 }}
            onClick={() => setReview((review + reviews.length - 1) % reviews.length)}
            aria-label="Previous review"
          >
            <ArrowLeft size={16} />
          </motion.button>
          <span>
            0{review + 1} <i /> 0{reviews.length}
          </span>
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.92 }}
            onClick={() => setReview((review + 1) % reviews.length)}
            aria-label="Next review"
          >
            <ArrowRight size={16} />
          </motion.button>
        </div>
      </section>

      <section className="cta-section">
        <CtaThreeOrb variant="cta" />
        <span className="eyebrow">A LITTLE SOMETHING FOR YOURSELF</span>
        <h2>
          Your next favourite
          <br />
          <em>hour starts here.</em>
        </h2>
        <motion.button
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          className="button button-light"
          onClick={() => go('/booking')}
        >
          Book your appointment <ArrowUpRight size={16} />
        </motion.button>
        <div className="cta-orb" />
      </section>
    </>
  )
}

function ServicesPage({ services, onBook }: { services: ServiceItem[]; onBook: () => void }) {
  return (
    <div className="inner-page">
      <PageIntro
        eyebrow="THE GLOW MENU"
        title={
          <>
            Choose your
            <br />
            <em>kind of glow.</em>
          </>
        }
        text="Considered services, made personal. Every appointment begins with a conversation and ends with you feeling more like yourself."
      />
      <div className="full-service-grid">
        {services.map((service, i) => (
          <Tilt3DCard key={service.id} intensity={8}>
            <article className="full-service-card">
              <div className="full-service-image">
                <img src={service.image} alt={service.name} />
                <span>0{i + 1}</span>
              </div>
              <div className="full-service-copy">
                <span className="eyebrow">
                  {service.category} · {service.duration} MIN
                </span>
                <h2>{service.name}</h2>
                <p>{service.description}</p>
                <div className="service-card-bottom">
                  <b>From {money(service.price)}</b>
                  <motion.button
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    className="button button-dark"
                    onClick={onBook}
                  >
                    Reserve <ArrowUpRight size={14} />
                  </motion.button>
                </div>
              </div>
            </article>
          </Tilt3DCard>
        ))}
      </div>
      <div className="price-note" data-reveal>
        All prices are in Indian Rupees (INR). Your artist will confirm the final price after a
        personal consultation.
      </div>
    </div>
  )
}

function AboutPage({ onBook }: { onBook: () => void }) {
  return (
    <div className="inner-page">
      <PageIntro
        eyebrow="A MORE HUMAN KIND OF BEAUTY"
        title={
          <>
            The best version
            <br />
            is <em>still you.</em>
          </>
        }
        text="Glow began with a simple thought: the best beauty experience is the one that makes you feel at home in your own skin."
      />
      <section className="about-story">
        <img src={photos.about} alt="An intimate, softly lit treatment room at Glow" />
        <div data-reveal>
          <span className="eyebrow">OUR POINT OF VIEW</span>
          <h2>
            Care is the
            <br />
            <em>whole point.</em>
          </h2>
          <p>
            Since opening our doors in Mumbai, we have built a studio around the small things that
            make a big difference: listening before recommending, working with intention, and never
            treating beauty as something to fix.
          </p>
          <p>
            Our artists are curious, kind, and brilliantly good at what they do. Our products are
            chosen for how they make you feel, not just how they look on a shelf.
          </p>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="button button-dark"
            onClick={onBook}
          >
            Come spend an hour <ArrowUpRight size={15} />
          </motion.button>
        </div>
      </section>
      <Values />
    </div>
  )
}

function ExpertsPage({
  staff,
  onProfile,
  onBook,
}: {
  staff: StaffItem[]
  onProfile: (person: StaffItem) => void
  onBook: () => void
}) {
  return (
    <div className="inner-page">
      <PageIntro
        eyebrow="YOUR PEOPLE, AT GLOW"
        title={
          <>
            Good hands.
            <br />
            <em>Great energy.</em>
          </>
        }
        text="Meet the thoughtful, talented people who make every visit feel like yours."
      />
      <div className="expert-list">
        {staff.map((person, i) => (
          <article key={person.id} className="expert-row">
            <Tilt3DCard intensity={10}>
              <button className="expert-photo" onClick={() => onProfile(person)}>
                <img src={person.image} alt={person.name} />
              </button>
            </Tilt3DCard>
            <div className="expert-copy">
              <span className="eyebrow">
                0{i + 1} · {person.experience} EXPERIENCE
              </span>
              <h2>{person.name}</h2>
              <h3>{person.role}</h3>
              <p>{person.bio}</p>
              <div className="expert-actions">
                <button className="text-button" onClick={() => onProfile(person)}>
                  Meet {person.name.split(' ')[0]} <ArrowUpRight size={15} />
                </button>
                <button className="text-button" onClick={onBook}>
                  Book with {person.name.split(' ')[0]} <ArrowRight size={15} />
                </button>
              </div>
            </div>
            <span className="expert-rating">
              <Star size={14} fill="currentColor" /> {person.rating}
            </span>
          </article>
        ))}
      </div>
    </div>
  )
}

function GalleryPage({ services }: { services: ServiceItem[] }) {
  const [filter, setFilter] = useState('All')
  const tabs = ['All', 'Hair', 'Skin', 'Artistry']
  const categories = ['Hair', 'Skin', 'Artistry', 'Hair', 'Artistry', 'Skin']
  const gallery = [
    ...services.map((s) => ({
      ...s,
      type: s.category.includes('Hair') ? 'Hair' : s.category.includes('Skin') ? 'Skin' : 'Artistry',
    })),
    ...services.slice(0, 3).map((s, i) => ({
      ...s,
      id: `${s.id}-extra`,
      type: ['Artistry', 'Hair', 'Skin'][i],
    })),
  ]

  const items = gallery.filter((_, i) => filter === 'All' || categories[i % categories.length] === filter)

  return (
    <div className="inner-page">
      <PageIntro
        eyebrow="THE GLOW JOURNAL"
        title={
          <>
            Small moments.
            <br />
            <em>Big feelings.</em>
          </>
        }
        text="A little inspiration from the studio floor. Our artists at work, the details we love, and the glow you take with you."
      />
      <div className="gallery-tabs">
        {tabs.map((t) => (
          <button
            className={filter === t ? 'active' : ''}
            key={t}
            onClick={() => setFilter(t)}
          >
            {filter === t && (
              <motion.span
                layoutId="gallery-tab-pill"
                className="gallery-tab-pill"
                transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              />
            )}
            <span className="gallery-tab-label">{t}</span>
          </button>
        ))}
      </div>
      <motion.div layout className="gallery-grid">
        <AnimatePresence mode="popLayout">
          {items.map((item, i) => (
            <motion.div
              layout
              key={item.id}
              initial={{ opacity: 0, scale: 0.92, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.35, delay: i * 0.04 }}
              className={`gallery-item gallery-item-${i % 3}`}
            >
              <Tilt3DCard intensity={9} className="gallery-tilt-fill">
                <img src={item.image} alt={`${item.name} at Glow Beauty Studio`} />
                <span>
                  {item.type} / 0{i + 1}
                </span>
              </Tilt3DCard>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}

function ContactPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [sent, setSent] = useState(false)
  const [sending, setSending] = useState(false)
  const [err, setErr] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSending(true)
    setErr('')
    try {
      await api.sendContact({ name, email, message })
      setSent(true)
      setName('')
      setEmail('')
      setMessage('')
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Unable to send message.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="inner-page">
      <PageIntro
        eyebrow="WE’RE HERE FOR YOU"
        title={
          <>
            Say hello.
            <br />
            <em>We’ll take it from here.</em>
          </>
        }
        text="Questions about a ritual, a little advice before you book, or just want to say hi? We’re always happy to hear from you."
      />
      <section className="contact-layout">
        <motion.div
          className="contact-details"
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
        >
          <span className="eyebrow">COME ON IN</span>
          <h2>
            A warm welcome
            <br />
            is waiting.
          </h2>
          <p>
            Glow Beauty Studio
            <br />
            Bandra West, Mumbai, India
          </p>
          <p>
            Tue – Sun · 10:00 am – 8:00 pm
            <br />
            +91 22 4890 0210
          </p>
          <p>hello@glowbeauty.in</p>
        </motion.div>
        <motion.form
          className="contact-form"
          initial={{ opacity: 0, y: 24, rotateX: 6, transformPerspective: 1000 }}
          animate={{ opacity: 1, y: 0, rotateX: 0 }}
          transition={{ duration: 0.65, delay: 0.1 }}
          onSubmit={handleSubmit}
        >
          <span className="eyebrow">LEAVE US A NOTE</span>
          <label>
            Your name
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="What should we call you?"
            />
          </label>
          <label>
            Email address
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </label>
          <label>
            What’s on your mind?
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="We’re listening…"
            />
          </label>
          {err && <div className="form-error">{err}</div>}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            disabled={sending}
            className="button button-dark"
          >
            {sending ? 'Sending…' : sent ? 'Message received' : 'Send your note'}{' '}
            {sent ? <Check size={15} /> : <ArrowUpRight size={15} />}
          </motion.button>
          {sent && (
            <span className="contact-success" role="status">
              Thank you — your inquiry has been saved to PostgreSQL and is visible in the Admin Panel.
            </span>
          )}
        </motion.form>
      </section>
    </div>
  )
}

function Values() {
  const values = [
    ['01', 'Care, without compromise', 'Every choice starts with what feels good for you.'],
    ['02', 'A little more listening', 'Your story is the best place to begin.'],
    ['03', 'Good energy only', 'A welcoming space, just as you are.'],
    ['04', 'Beauty that feels like you', 'Nothing to fix. Plenty to celebrate.'],
  ]
  return (
    <section className="values-grid">
      {values.map((v) => (
        <article key={v[1]}>
          <span>{v[0]}</span>
          <h3>{v[1]}</h3>
          <p>{v[2]}</p>
        </article>
      ))}
    </section>
  )
}

function PageIntro({
  eyebrow,
  title,
  text,
}: {
  eyebrow: string
  title: React.ReactNode
  text: string
}) {
  return (
    <header className="page-intro" data-reveal>
      <span className="eyebrow">{eyebrow}</span>
      <h1>{title}</h1>
      <p>{text}</p>
    </header>
  )
}

function Footer({ go }: { go: (to: string) => void }) {
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <div className="footer-brand">
          <span className="brand-mark">
            glow<span>.</span>
          </span>
          <p>
            A little space to feel like you.
            <br />
            Mumbai, India.
          </p>
        </div>
        <div className="footer-links">
          <span className="eyebrow">COME ON IN</span>
          <p>Tue – Sun, 10 am – 8 pm</p>
          <p>+91 22 4890 0210</p>
          <p>hello@glowbeauty.in</p>
        </div>
        <div className="footer-links">
          <span className="eyebrow">TAKE A LOOK</span>
          {[
            ['Services', '/services'],
            ['Our story', '/about'],
            ['Meet the artists', '/experts'],
            ['The journal', '/gallery'],
          ].map(([l, p]) => (
            <button key={p} onClick={() => go(p)}>
              {l}
            </button>
          ))}
          <button onClick={() => go('/contact')}>Get in touch</button>
        </div>
        <motion.button
          whileHover={{ scale: 1.1, rotate: 6 }}
          whileTap={{ scale: 0.94 }}
          className="footer-insta"
          aria-label="Instagram"
        >
          <Camera size={19} />
        </motion.button>
      </div>
      <div className="footer-bottom">
        <span>© 2025 Glow Beauty Studio · Made with care in Mumbai</span>
        <span>All prices in ₹ INR</span>
      </div>
    </footer>
  )
}

function ProfileModal({
  person,
  close,
  onBook,
}: {
  person: StaffItem
  close: () => void
  onBook: () => void
}) {
  return (
    <motion.div
      className="modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <motion.section
        className="profile-modal"
        initial={{ opacity: 0, scale: 0.92, y: 24, rotateX: 8, transformPerspective: 1000 }}
        animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 14 }}
        transition={{ type: 'spring', stiffness: 280, damping: 24 }}
      >
        <button className="modal-close" onClick={close} aria-label="Close">
          <X size={19} />
        </button>
        <img src={person.image} alt={person.name} />
        <div>
          <span className="eyebrow">GLOW ARTIST · {person.experience}</span>
          <h2>{person.name}</h2>
          <h3>{person.role}</h3>
          <p>{person.bio}</p>
          <div className="modal-rating">
            <Star size={15} fill="currentColor" /> {person.rating} guest rating
          </div>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="button button-dark"
            onClick={onBook}
          >
            Book with {person.name.split(' ')[0]} <ArrowUpRight size={15} />
          </motion.button>
        </div>
      </motion.section>
    </motion.div>
  )
}

function AuthPage({
  mode,
  onDone,
  go,
}: {
  mode: 'login' | 'signup'
  onDone: (u: User, token: string) => void
  go: (to: string) => void
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const signup = mode === 'signup'

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const mail = email.trim().toLowerCase()
    if (!/^\S+@\S+\.\S+$/.test(mail)) {
      setError('Please enter a valid email address.')
      return
    }
    if (password.length < 6) {
      setError('Please use at least 6 characters for your password.')
      return
    }
    if (signup && !name.trim()) {
      setError('Please add your name so we know what to call you.')
      return
    }
    setSubmitting(true)
    try {
      const res = signup
        ? await api.signup({ name: name.trim(), email: mail, phone, password })
        : await api.login({ email: mail, password })
      onDone(res.user, res.token)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.')
    } finally {
      setSubmitting(false)
    }
  }

  const quickLogin = async (demoEmail: string, demoPassword: string) => {
    setError('')
    setSubmitting(true)
    try {
      const res = await api.login({ email: demoEmail, password: demoPassword })
      onDone(res.user, res.token)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo sign-in failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-visual">
        <img src={photos.hero} alt="A moment of calm at Glow Beauty Studio" />
        <CtaThreeOrb variant="auth" />
        <button className="auth-back" onClick={() => go('/')}>
          <ArrowLeft size={16} /> Back to Glow
        </button>
        <motion.div
          className="auth-visual-caption"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          <span className="eyebrow">YOUR TIME, BEAUTIFULLY SPENT</span>
          <h2>
            Come as you are.
            <br />
            <em>Leave a little lighter.</em>
          </h2>
          <p>A considered kind of care, waiting for you.</p>
        </motion.div>
        <span className="auth-disclaimer">DEMO EXPERIENCE · ACCOUNT DETAILS STAY IN THIS BROWSER</span>
      </div>
      <div className="auth-form-wrap">
        <div className="auth-logo">
          <span className="brand-mark">
            glow<span>.</span>
          </span>
          <span className="brand-caption">BEAUTY, IN YOUR OWN LIGHT</span>
        </div>
        <motion.div
          className="auth-form-block"
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55 }}
        >
          <span className="eyebrow">{signup ? 'A LOVELY PLACE TO BEGIN' : 'WELCOME BACK'}</span>
          <h1>{signup ? 'Make yourself at home.' : 'Good to see you.'}</h1>
          <p>
            {signup
              ? 'Create your Glow account to save your rituals and appointments.'
              : 'Sign in to pick up right where your next good hour begins.'}
          </p>
          <form onSubmit={submit} noValidate>
            {signup && (
              <label>
                Your name
                <input
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ananya Shah"
                />
              </label>
            )}
            <label>
              Email address
              <input
                autoComplete="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </label>
            {signup && (
              <label>
                Phone number <span className="optional">(optional)</span>
                <input
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                />
              </label>
            )}
            <label>
              Password
              <input
                autoComplete={signup ? 'new-password' : 'current-password'}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
              />
            </label>
            {error && (
              <motion.div
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                className="form-error"
                role="alert"
              >
                {error}
              </motion.div>
            )}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              disabled={submitting}
              className="button button-dark auth-submit"
              type="submit"
            >
              {submitting
                ? 'Please wait…'
                : signup
                  ? 'Create your account'
                  : 'Sign in'}{' '}
              <ArrowRight size={16} />
            </motion.button>
          </form>
          {!signup && (
            <div className="demo-quick-logins">
              <button type="button" onClick={() => quickLogin('ananya@example.com', 'glow123')}>
                Try Demo Guest Account (Ananya)
              </button>
            </div>
          )}
          <div className="auth-switch">
            {signup ? 'Already have an account?' : 'New to Glow?'}{' '}
            <button
              onClick={() => {
                const next = new URLSearchParams(location.search).get('next')
                go(`${signup ? '/login' : '/signup'}${next ? `?next=${encodeURIComponent(next)}` : ''}`)
              }}
            >
              {signup ? 'Sign in' : 'Create an account'}
            </button>
          </div>
          <p className="auth-privacy">
            Connected to Express.js + PostgreSQL backend with JWT authentication.
          </p>
        </motion.div>
      </div>
    </div>
  )
}

function BookingPage({
  user,
  services,
  staff,
  onBooked,
  go,
}: {
  user: User | null
  services: ServiceItem[]
  staff: StaffItem[]
  onBooked: (a: Appointment) => void
  go: (to: string) => void
}) {
  const [step, setStep] = useState(0)
  const [forWho, setForWho] = useState('myself')
  const [recipient, setRecipient] = useState('')
  const [phone, setPhone] = useState(user?.phone || '')
  const [selected, setSelected] = useState<string[]>([])
  const [expert, setExpert] = useState('any')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [weekOffset, setWeekOffset] = useState(0)
  const [busySlots, setBusySlots] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    if (!date) {
      setBusySlots([])
      return
    }
    api
      .availability(date, expert)
      .then((res) => setBusySlots(res.busySlots))
      .catch(() => setBusySlots([]))
  }, [date, expert])

  const availableStaff = staff.filter(
    (p) => selected.length === 0 || selected.every((id) => p.services.includes(id))
  )
  const total = services
    .filter((s) => selected.includes(s.id))
    .reduce((sum, s) => sum + s.price, 0)
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() + i + 1 + weekOffset * 14)
    return d
  })
  const slots = ['10:00 am', '11:30 am', '1:00 pm', '2:30 pm', '4:00 pm', '5:30 pm']
  const busy = (slot: string) => busySlots.includes(slot)

  const next = async () => {
    setErr('')
    if (step === 0 && forWho === 'someone' && !recipient.trim()) {
      setErr('Please add the name of the person joining us.')
      return
    }
    if (step === 1 && !selected.length) {
      setErr('Choose at least one ritual to continue.')
      return
    }
    if (step === 2 && !expert) {
      setErr('Choose an artist preference.')
      return
    }
    if (step === 3 && (!date || !time)) {
      setErr('Choose a date and a time to continue.')
      return
    }
    if (step < 4) setStep(step + 1)
    else {
      setSubmitting(true)
      try {
        const created = await api.createAppointment({
          recipient: forWho === 'myself' ? user?.name || 'Guest' : recipient.trim(),
          phone,
          services: selected,
          expert,
          date,
          time,
        })
        onBooked(created)
      } catch (error) {
        setErr(error instanceof Error ? error.message : 'Unable to confirm appointment.')
      } finally {
        setSubmitting(false)
      }
    }
  }
  const prev = () => {
    if (step > 0) setStep(step - 1)
    else go('/')
  }

  return (
    <div className="booking-page">
      <header className="booking-top">
        <button className="brand" onClick={() => go('/')}>
          <span className="brand-mark">
            glow<span>.</span>
          </span>
        </button>
        <div className="booking-secure">
          <span className="secure-dot" /> YOUR PRIVATE GLOW MOMENT
        </div>
        <button className="booking-exit" onClick={() => go('/dashboard')}>
          Save for later <X size={15} />
        </button>
      </header>

      <div className="booking-progress">
        <span>YOUR APPOINTMENT</span>
        <div>
          {['For you', 'Your rituals', 'Your artist', 'Date & time', 'Review'].map((s, i) => (
            <div key={s} className={`progress-step ${i <= step ? 'done' : ''}`}>
              <span>{i < step ? <Check size={12} /> : `0${i + 1}`}</span>
              <small>{s}</small>
            </div>
          ))}
        </div>
      </div>

      <div className="booking-content">
        <div className="booking-main">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 26, rotateY: 6, transformPerspective: 1000 }}
              animate={{ opacity: 1, x: 0, rotateY: 0 }}
              exit={{ opacity: 0, x: -22, rotateY: -6 }}
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="eyebrow">A GOOD HOUR, YOUR WAY · STEP 0{step + 1}</span>
              <h1>
                {
                  [
                    'Who is this appointment for?',
                    'What would feel good today?',
                    'Who would you love to see?',
                    'When works for you?',
                    'A moment to make it yours.',
                  ][step]
                }
              </h1>
              <p className="booking-subtitle">
                {
                  [
                    'We’ll make the details feel personal from the very beginning.',
                    'Choose one or more rituals. Your artist will confirm the details together.',
                    'Pick your preferred artist or let us find a wonderful fit.',
                    'Choose a day and a time. Your selected slot is held in this demo until you leave.',
                    'Take a look through your appointment before confirming.',
                  ][step]
                }
              </p>

              {step === 0 && (
                <div className="choice-grid">
                  <motion.button
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.98 }}
                    className={`choice-card ${forWho === 'myself' ? 'selected' : ''}`}
                    onClick={() => setForWho('myself')}
                  >
                    <span className="choice-icon">
                      <UserRound />
                    </span>
                    <h3>For myself</h3>
                    <p>A little time, just for me.</p>
                    {forWho === 'myself' && (
                      <span className="choice-check">
                        <Check size={15} />
                      </span>
                    )}
                  </motion.button>
                  <motion.button
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.98 }}
                    className={`choice-card ${forWho === 'someone' ? 'selected' : ''}`}
                    onClick={() => setForWho('someone')}
                  >
                    <span className="choice-icon">
                      <Heart />
                    </span>
                    <h3>For someone else</h3>
                    <p>Good things are even better shared.</p>
                    {forWho === 'someone' && (
                      <span className="choice-check">
                        <Check size={15} />
                      </span>
                    )}
                  </motion.button>
                  {forWho === 'someone' && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="recipient-fields"
                    >
                      <label>
                        Guest’s name
                        <input
                          value={recipient}
                          onChange={(e) => setRecipient(e.target.value)}
                          placeholder="Who are we welcoming?"
                        />
                      </label>
                      <label>
                        Guest’s phone <span className="optional">(optional)</span>
                        <input
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+91 98765 43210"
                        />
                      </label>
                      <span className="owner-note">
                        Your appointment stays in your account. We’ll welcome{' '}
                        {recipient || 'your guest'} as the service recipient.
                      </span>
                    </motion.div>
                  )}
                </div>
              )}

              {step === 1 && (
                <div className="booking-services">
                  {services.map((s) => (
                    <motion.button
                      whileHover={{ y: -2, scale: 1.008 }}
                      whileTap={{ scale: 0.99 }}
                      key={s.id}
                      className={`booking-service ${selected.includes(s.id) ? 'selected' : ''}`}
                      onClick={() =>
                        setSelected((cur) =>
                          cur.includes(s.id) ? cur.filter((x) => x !== s.id) : [...cur, s.id]
                        )
                      }
                    >
                      <img src={s.image} alt="" />
                      <div>
                        <span className="eyebrow">
                          {s.category} · {s.duration} MIN
                        </span>
                        <h3>{s.name}</h3>
                        <p>{s.description}</p>
                        <b>{money(s.price)}</b>
                      </div>
                      <span className="select-circle">
                        {selected.includes(s.id) ? <Check size={14} /> : <Plus size={14} />}
                      </span>
                    </motion.button>
                  ))}
                </div>
              )}

              {step === 2 && (
                <div className="expert-choice-list">
                  <motion.button
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.99 }}
                    className={`expert-choice any-choice ${expert === 'any' ? 'selected' : ''}`}
                    onClick={() => setExpert('any')}
                  >
                    <span className="any-icon">
                      <Sparkles />
                    </span>
                    <span>
                      <b>Any available expert</b>
                      <small>We’ll find your perfect match.</small>
                    </span>
                    <span className="select-circle">
                      {expert === 'any' ? <Check size={14} /> : <Plus size={14} />}
                    </span>
                  </motion.button>
                  {availableStaff.length ? (
                    availableStaff.map((p) => (
                      <motion.button
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.99 }}
                        className={`expert-choice ${expert === p.id ? 'selected' : ''}`}
                        key={p.id}
                        onClick={() => setExpert(p.id)}
                      >
                        <img src={p.image} alt="" />
                        <span>
                          <b>{p.name}</b>
                          <small>
                            {p.role} · ★ {p.rating}
                          </small>
                        </span>
                        <span className="select-circle">
                          {expert === p.id ? <Check size={14} /> : <Plus size={14} />}
                        </span>
                      </motion.button>
                    ))
                  ) : (
                    <div className="price-note">
                      No single artist performs all selected services. Choose “Any available expert”
                      and our team will coordinate your visit.
                    </div>
                  )}
                </div>
              )}

              {step === 3 && (
                <div className="date-time-select">
                  <div className="calendar-head">
                    <button
                      aria-label="Previous dates"
                      disabled={weekOffset === 0}
                      onClick={() => {
                        setWeekOffset((value) => Math.max(0, value - 1))
                        setDate('')
                        setTime('')
                      }}
                    >
                      <ArrowLeft size={15} />
                    </button>
                    <b>{days[0].toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</b>
                    <button
                      aria-label="More dates"
                      onClick={() => {
                        setWeekOffset((value) => value + 1)
                        setDate('')
                        setTime('')
                      }}
                    >
                      <ArrowRight size={15} />
                    </button>
                  </div>
                  <div className="calendar-days">
                    {days.map((d) => {
                      const iso = d.toISOString().slice(0, 10)
                      return (
                        <motion.button
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.95 }}
                          className={date === iso ? 'selected' : ''}
                          key={iso}
                          onClick={() => {
                            setDate(iso)
                            setTime('')
                          }}
                        >
                          <small>{d.toLocaleDateString('en-IN', { weekday: 'short' })}</small>
                          <b>{d.getDate()}</b>
                          <span>{d.toLocaleDateString('en-IN', { month: 'short' })}</span>
                        </motion.button>
                      )
                    })}
                  </div>
                  {date && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="slots-wrap"
                    >
                      <div className="slot-heading">
                        <span className="eyebrow">AVAILABLE TIMES</span>
                        <span>
                          {new Date(`${date}T12:00:00`).toLocaleDateString('en-IN', {
                            weekday: 'long',
                            day: 'numeric',
                            month: 'long',
                          })}
                        </span>
                      </div>
                      <div className="time-slots">
                        {slots.map((slot) => (
                          <motion.button
                            whileHover={!busy(slot) ? { scale: 1.04 } : undefined}
                            whileTap={!busy(slot) ? { scale: 0.96 } : undefined}
                            key={slot}
                            disabled={busy(slot)}
                            className={`${time === slot ? 'selected' : ''} ${busy(slot) ? 'unavailable' : ''}`}
                            onClick={() => setTime(slot)}
                          >
                            {slot}
                          </motion.button>
                        ))}
                      </div>
                      <small className="availability-note">
                        <span /> Times shown in India Standard Time (IST)
                      </small>
                    </motion.div>
                  )}
                </div>
              )}

              {step === 4 && (
                <div className="review-booking">
                  <div className="review-block">
                    <span className="eyebrow">YOUR RITUALS</span>
                    {services
                      .filter((s) => selected.includes(s.id))
                      .map((s) => (
                        <div className="review-service" key={s.id}>
                          <span>
                            {s.name}
                            <small>{s.duration} min</small>
                          </span>
                          <b>{money(s.price)}</b>
                        </div>
                      ))}
                  </div>
                  <div className="review-block">
                    <span className="eyebrow">YOUR DETAILS</span>
                    <div className="review-line">
                      <span>Guest</span>
                      <b>{forWho === 'myself' ? user?.name : recipient}</b>
                    </div>
                    <div className="review-line">
                      <span>Artist</span>
                      <b>
                        {expert === 'any'
                          ? 'Any available expert'
                          : staff.find((p) => p.id === expert)?.name}
                      </b>
                    </div>
                    <div className="review-line">
                      <span>Date & time</span>
                      <b>
                        {date &&
                          new Date(`${date}T12:00:00`).toLocaleDateString('en-IN', {
                            weekday: 'short',
                            day: 'numeric',
                            month: 'short',
                          })}{' '}
                        · {time}
                      </b>
                    </div>
                  </div>
                  <div className="review-total">
                    <span>
                      Estimated total <small>Final price confirmed at consultation</small>
                    </span>
                    <b>{money(total)}</b>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {err && (
            <div className="form-error" role="alert">
              {err}
            </div>
          )}
          <div className="booking-buttons">
            <button className="button button-outline" onClick={prev}>
              <ArrowLeft size={15} /> {step === 0 ? 'Exit' : 'Back'}
            </button>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              disabled={submitting}
              className="button button-dark"
              onClick={next}
            >
              {submitting ? 'Confirming…' : step === 4 ? 'Confirm appointment' : 'Continue'}{' '}
              <ArrowRight size={15} />
            </motion.button>
          </div>
          <div className="demo-note">
            <Sparkles size={14} /> Saved directly to PostgreSQL via Express.js API.
          </div>
        </div>

        <Tilt3DCard intensity={7}>
          <aside className="booking-aside">
            <span className="eyebrow">YOUR LITTLE ESCAPE</span>
            <div className="aside-flower">
              <Sparkles size={30} />
            </div>
            <h3>
              Good things
              <br />
              are on the way.
            </h3>
            <p>Every Glow visit starts with a warm welcome and a little time to settle in.</p>
            <div className="aside-rule" />
            <div className="aside-mini">
              <Clock3 size={15} />
              <span>
                Tue – Sun
                <br />
                <b>10:00 am – 8:00 pm</b>
              </span>
            </div>
            <div className="aside-mini">
              <CalendarDays size={15} />
              <span>
                Thoughtfully scheduled
                <br />
                <b>One guest at a time</b>
              </span>
            </div>
            <small>Questions? hello@glowbeauty.in</small>
          </aside>
        </Tilt3DCard>
      </div>
    </div>
  )
}

function SuccessPage({ go }: { go: (to: string) => void }) {
  useEffect(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.fromTo(
        '.success-sparkle',
        { scale: 0, rotation: -40, opacity: 0 },
        { scale: 1, rotation: 0, opacity: 1, duration: 0.8, stagger: 0.12, ease: 'back.out(1.7)' }
      )
    }
  }, [])

  return (
    <div className="success-page">
      <CtaThreeOrb variant="success" />
      <motion.div
        className="success-card"
        initial={{ opacity: 0, scale: 0.92, y: 24, rotateX: 8, transformPerspective: 1000 }}
        animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="success-burst">
          <span className="success-sparkle">
            <Sparkles size={18} />
          </span>
          <span className="success-sparkle">
            <Star size={13} />
          </span>
          <span className="success-check">
            <Check size={26} />
          </span>
          <span className="success-sparkle">
            <Star size={13} />
          </span>
          <span className="success-sparkle">
            <Sparkles size={18} />
          </span>
        </div>
        <span className="eyebrow">A LITTLE SOMETHING TO LOOK FORWARD TO</span>
        <h1>
          It’s all <em>yours.</em>
        </h1>
        <p>Your appointment is saved in this browser. We can’t wait to welcome you.</p>
        <div className="success-note">
          <Sparkles size={18} />
          <span>
            We’ve saved your appointment details.
            <small>Frontend demo · no confirmation email is sent</small>
          </span>
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="button button-dark"
          onClick={() => go('/dashboard')}
        >
          See my appointments <ArrowRight size={16} />
        </motion.button>
        <button className="success-home" onClick={() => go('/')}>
          Back to Glow
        </button>
      </motion.div>
    </div>
  )
}

function Dashboard({
  route,
  user,
  services,
  staff,
  go,
  onLogout,
  notify,
}: {
  route: string
  user: User
  services: ServiceItem[]
  staff: StaffItem[]
  go: (to: string) => void
  onLogout: () => void
  notify: (s: string) => void
}) {
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [editName, setEditName] = useState(user.name)
  const [editPhone, setEditPhone] = useState(user.phone || '')
  const [modal, setModal] = useState<Appointment | null>(null)
  const [rescheduling, setRescheduling] = useState(false)
  const [newDate, setNewDate] = useState('')
  const [newTime, setNewTime] = useState('')

  useEffect(() => {
    api
      .appointments()
      .then(setAppointments)
      .catch(() => {})
  }, [user.email])

  const upcoming = appointments
    .filter((a) => a.status === 'upcoming')
    .sort((a, b) => a.date.localeCompare(b.date))
  const isProfile = route.endsWith('/profile')
  const isHistory = route.endsWith('/history')
  const isAppointments = route.endsWith('/appointments')
  const titles = isProfile
    ? 'Profile settings'
    : isHistory
      ? 'Booking history'
      : isAppointments
        ? 'My appointments'
        : 'Your Glow space'
  const filtered = appointments.filter(
    (a) =>
      (filter === 'all' || a.status === filter) &&
      `${a.recipient} ${a.services.map((id) => services.find((s) => s.id === id)?.name).join(' ')} ${a.date}`
        .toLowerCase()
        .includes(search.toLowerCase())
  )
  const cancel = async (id: string) => {
    try {
      const updated = await api.updateAppointment(id, { status: 'cancelled' })
      setAppointments((prev) => prev.map((a) => (a.id === id ? updated : a)))
      setModal(null)
      notify('Your appointment has been cancelled.')
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to cancel appointment.')
    }
  }

  return (
    <div className="dashboard">
      <aside className="dash-sidebar">
        <button className="brand" onClick={() => go('/')}>
          <span className="brand-mark">
            glow<span>.</span>
          </span>
          <span className="brand-caption">YOUR BEAUTY SPACE</span>
        </button>
        <div className="dash-user">
          <span className="dash-avatar">{user.name[0]}</span>
          <span>
            <b>{user.name}</b>
            <small>Glow guest</small>
          </span>
        </div>
        <span className="eyebrow dash-label">YOUR SPACE</span>
        <nav>
          {[
            ['Overview', '/dashboard', 'overview'],
            ['My appointments', '/dashboard/appointments', 'calendar'],
            ['Booking history', '/dashboard/history', 'history'],
            ['Profile settings', '/dashboard/profile', 'profile'],
          ].map(([l, p, i]) => (
            <button
              className={route === p || route.startsWith(p + '/') ? 'active' : ''}
              key={p}
              onClick={() => go(p)}
            >
              <span>
                {i === 'overview' ? (
                  <LayoutDashboard size={15} />
                ) : i === 'calendar' ? (
                  <CalendarDays size={15} />
                ) : i === 'history' ? (
                  <Clock3 size={15} />
                ) : (
                  <UserRound size={15} />
                )}
              </span>
              {l}
            </button>
          ))}
        </nav>
        <button className="dash-logout" onClick={onLogout}>
          Sign out <ArrowRight size={14} />
        </button>
        <div className="dash-sidebar-foot">
          A little space to
          <br />
          feel like you.{' '}
          <span>
            <Sparkles size={14} />
          </span>
        </div>
      </aside>

      <main className="dash-main">
        <header className="dash-top">
          <div>
            <span className="eyebrow">YOUR PERSONAL GLOW SPACE</span>
            <h1>{titles}</h1>
          </div>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="button button-dark"
            onClick={() => go('/booking')}
          >
            <Plus size={15} /> Book an appointment
          </motion.button>
        </header>

        <AnimatePresence mode="wait">
          <motion.div
            key={route}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28 }}
          >
            {isProfile ? (
              <section className="profile-settings">
                <span className="eyebrow">YOUR DETAILS</span>
                <h2>Make yourself at home.</h2>
                <p>Keep your details up to date so we can make every visit feel personal.</p>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault()
                    try {
                      const { user: updated } = await api.updateProfile({
                        name: editName,
                        phone: editPhone,
                      })
                      localStorage.setItem(KEYS.user, JSON.stringify(updated))
                      window.dispatchEvent(new Event('popstate'))
                      notify('Your profile has been updated in PostgreSQL.')
                    } catch (err) {
                      notify(err instanceof Error ? err.message : 'Unable to update profile.')
                    }
                  }}
                >
                  <label>
                    Your name
                    <input value={editName} onChange={(e) => setEditName(e.target.value)} />
                  </label>
                  <label>
                    Email address
                    <input value={user.email} disabled />
                  </label>
                  <label>
                    Phone number
                    <input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} />
                  </label>
                  <button className="button button-dark">
                    Save changes <Check size={15} />
                  </button>
                  <p className="demo-note">
                    Profile information is stored in this browser for demo purposes.
                  </p>
                </form>
              </section>
            ) : (
              <>
                <Tilt3DCard intensity={5}>
                  <div className="dash-welcome">
                    <div>
                      <span className="eyebrow">HELLO, {user.name.split(' ')[0].toUpperCase()}</span>
                      <h2>
                        Let’s make room
                        <br />
                        for <em>something lovely.</em>
                      </h2>
                      <p>Your next little moment of care is just around the corner.</p>
                      <button className="button button-dark" onClick={() => go('/booking')}>
                        Plan your next visit <ArrowRight size={15} />
                      </button>
                    </div>
                    <div className="welcome-flower">
                      <Sparkles size={96} />
                    </div>
                  </div>
                </Tilt3DCard>
                <div className="dash-stats">
                  <motion.article whileHover={{ y: -3 }}>
                    <span className="eyebrow">UPCOMING</span>
                    <b>{upcoming.length}</b>
                    <small>appointments</small>
                  </motion.article>
                  <motion.article whileHover={{ y: -3 }}>
                    <span className="eyebrow">VISITS WITH GLOW</span>
                    <b>{appointments.filter((a) => a.status === 'completed').length}</b>
                    <small>little moments made</small>
                  </motion.article>
                  <motion.article whileHover={{ y: -3 }}>
                    <span className="eyebrow">TOTAL RITUALS</span>
                    <b>{appointments.reduce((n, a) => n + a.services.length, 0)}</b>
                    <small>across all visits</small>
                  </motion.article>
                </div>
                <section className="dash-appointments">
                  <div className="dash-section-title">
                    <div>
                      <span className="eyebrow">YOUR TIME, ALREADY RESERVED</span>
                      <h2>{isHistory ? 'Every visit, in one place' : 'Coming up next'}</h2>
                    </div>
                    <button
                      className="text-button"
                      onClick={() =>
                        go(isHistory ? '/dashboard/appointments' : '/dashboard/history')
                      }
                    >
                      {isHistory ? 'My appointments' : 'See your history'}{' '}
                      <ArrowRight size={14} />
                    </button>
                  </div>
                  {isHistory || isAppointments ? (
                    <>
                      <div className="appointment-filters">
                        <input
                          placeholder="Search appointments"
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                        />
                        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                          <option value="all">All appointments</option>
                          <option value="upcoming">Upcoming</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </div>
                      {filtered.length ? (
                        <div className="appointment-list">
                          {filtered.map((a) => (
                            <AppointmentCard
                              key={a.id}
                              appointment={a}
                              services={services}
                              onOpen={() => setModal(a)}
                              onCancel={() => cancel(a.id)}
                            />
                          ))}
                        </div>
                      ) : (
                        <EmptyAppointments go={go} />
                      )}
                    </>
                  ) : upcoming.length ? (
                    <div className="appointment-list">
                      {upcoming.slice(0, 2).map((a) => (
                        <AppointmentCard
                          key={a.id}
                          appointment={a}
                          services={services}
                          onOpen={() => setModal(a)}
                          onCancel={() => cancel(a.id)}
                        />
                      ))}
                    </div>
                  ) : (
                    <EmptyAppointments go={go} />
                  )}
                </section>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <AnimatePresence>
        {modal && (
          <motion.div
            className="modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(e) => e.target === e.currentTarget && setModal(null)}
          >
            <motion.div
              className="booking-detail-modal"
              initial={{ opacity: 0, scale: 0.92, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ type: 'spring', stiffness: 280, damping: 24 }}
            >
              <button className="modal-close" onClick={() => setModal(null)}>
                <X size={18} />
              </button>
              <span className="eyebrow">APPOINTMENT DETAILS</span>
              <h2>Your Glow moment</h2>
              <div className="review-block">
                {services
                  .filter((s) => modal.services.includes(s.id))
                  .map((s) => (
                    <div className="review-service" key={s.id}>
                      <span>
                        {s.name}
                        <small>{s.duration} min</small>
                      </span>
                      <b>{money(s.price)}</b>
                    </div>
                  ))}
              </div>
              <div className="review-line">
                <span>Guest</span>
                <b>{modal.recipient}</b>
              </div>
              <div className="review-line">
                <span>Date & time</span>
                <b>
                  {modal.date} · {modal.time}
                </b>
              </div>
              <div className="review-line">
                <span>Artist preference</span>
                <b>
                  {modal.expert === 'any'
                    ? 'Any available expert'
                    : staff.find((p) => p.id === modal.expert)?.name}
                </b>
              </div>
              <div className="review-total">
                <span>Total</span>
                <b>{money(modal.total)}</b>
              </div>
              {modal.status === 'upcoming' && (
                <>
                  <button
                    className="reschedule-button"
                    onClick={() => {
                      setRescheduling((value) => !value)
                      setNewDate(modal.date)
                      setNewTime(modal.time)
                    }}
                  >
                    Reschedule appointment
                  </button>
                  {rescheduling && (
                    <div className="reschedule-fields">
                      <label>
                        New date
                        <input
                          type="date"
                          min={new Date().toISOString().slice(0, 10)}
                          value={newDate}
                          onChange={(e) => setNewDate(e.target.value)}
                        />
                      </label>
                      <label>
                        New time
                        <select value={newTime} onChange={(e) => setNewTime(e.target.value)}>
                          <option>10:00 am</option>
                          <option>11:30 am</option>
                          <option>1:00 pm</option>
                          <option>2:30 pm</option>
                          <option>4:00 pm</option>
                          <option>5:30 pm</option>
                        </select>
                      </label>
                      <button
                        className="button button-dark"
                        onClick={async () => {
                          if (!newDate || !newTime) return
                          try {
                            const updated = await api.updateAppointment(modal.id, {
                              date: newDate,
                              time: newTime,
                            })
                            setAppointments((prev) =>
                              prev.map((a) => (a.id === modal.id ? updated : a))
                            )
                            setModal(updated)
                            setRescheduling(false)
                            notify('Your appointment has been rescheduled.')
                          } catch (err) {
                            notify(
                              err instanceof Error
                                ? err.message
                                : 'That time is no longer available.'
                            )
                          }
                        }}
                      >
                        Save new time <Check size={14} />
                      </button>
                    </div>
                  )}
                  <button className="cancel-button" onClick={() => cancel(modal.id)}>
                    Cancel appointment
                  </button>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function AppointmentCard({
  appointment,
  services,
  onOpen,
  onCancel,
}: {
  appointment: Appointment
  services: ServiceItem[]
  onOpen: () => void
  onCancel: () => void
}) {
  const date = new Date(`${appointment.date}T12:00:00`)
  return (
    <motion.article
      className="appointment-card"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.28 }}
    >
      <div className="appointment-date">
        <span>{date.toLocaleDateString('en-IN', { month: 'short' }).toUpperCase()}</span>
        <b>{date.getDate()}</b>
        <small>{date.toLocaleDateString('en-IN', { weekday: 'short' })}</small>
      </div>
      <div className="appointment-info">
        <span className={`status-pill ${appointment.status}`}>{appointment.status}</span>
        <h3>{appointment.services.map((id) => services.find((s) => s.id === id)?.name).join(' + ')}</h3>
        <p>
          {appointment.recipient} · {appointment.time}
        </p>
      </div>
      <div className="appointment-price">
        <b>{money(appointment.total)}</b>
        <span>{appointment.status === 'upcoming' ? 'Estimated total' : appointment.status}</span>
      </div>
      <div className="appointment-actions">
        <button onClick={onOpen}>
          Details <ArrowUpRight size={14} />
        </button>
        {appointment.status === 'upcoming' && (
          <button className="cancel-small" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </motion.article>
  )
}

function EmptyAppointments({ go }: { go: (to: string) => void }) {
  return (
    <div className="empty-appointments">
      <Sparkles size={22} />
      <h3>Your next lovely moment is waiting.</h3>
      <p>There’s nothing on the calendar yet. Let’s change that.</p>
      <button className="button button-dark" onClick={() => go('/booking')}>
        Find your ritual <ArrowRight size={15} />
      </button>
    </div>
  )
}
