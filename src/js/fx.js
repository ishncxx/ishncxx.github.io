import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import config from '../theme.config.js'
import tracks from '../data/music.json'

gsap.registerPlugin(SplitText)
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text })

export function initFx() {
  const root = document.documentElement
  const still = window.matchMedia('(prefers-reduced-motion: reduce)')
  const sections = [...document.querySelectorAll('main section')]
  const open = () => sections.find((s) => `#${s.id}` === location.hash) ?? sections[0]

  // small path-style labels instead of giant titles
  sections.forEach((s) => { const h = s.querySelector('h2'); if (h) h.textContent = `~/${s.id}` })

  const h1 = document.querySelector('#home h1')
  const words = h1.textContent.split(' ')
  const name = make('span', 'name', words.pop())
  h1.replaceChildren(`${words.join(' ')} `, name)

  if (config.shapes.length) {
    const layer = make('div', config.animations ? 'shapes' : 'shapes still')
    layer.setAttribute('aria-hidden', 'true')
    config.shapes.forEach(([shape, x, y, size, motion, seconds]) => {
      const item = make('i', `${shape} ${motion}`)
      item.style.cssText = `left:${x}%;top:${y}%;width:${size}rem;animation-duration:${seconds}s`
      layer.append(item)
    })
    document.body.append(layer)
  }

  const covered = tracks.filter((t) => t.cover)
  if (config.shufflePick && covered.length) {
    const card = make('div', 'pick')
    const art = make('img')
    art.alt = ''
    const title = make('strong')
    const by = make('span')
    const again = make('button', '', 'another one ↻')
    const shuffle = () => {
      const t = covered[Math.floor(Math.random() * covered.length)]
      art.src = t.cover
      title.textContent = t.title
      by.textContent = t.artists.join(', ')
      if (config.animations && !still.matches) gsap.fromTo(art, { rotate: -120, scale: 0.8 }, { rotate: 0, scale: 1, duration: 0.7, ease: 'back.out(1.6)' })
    }
    again.addEventListener('click', shuffle)
    const text = make('div')
    text.append(make('small', '', 'random pick'), title, by, again)
    card.append(art, text)
    document.querySelector('#music h2').after(card)
    shuffle()
  }

  let running
  function reveal(section) {
    if (!config.animations || still.matches) return
    running?.revert()
    running = gsap.context(() => {
      const d = 1 / config.speed
      const title = section.querySelector('h1, h2')
      const split = SplitText.create(title, { type: 'words,chars' })
      gsap.from(split.chars, { yPercent: 80, opacity: 0, rotate: 8, duration: 0.5 * d, stagger: 0.03 * d, ease: 'back.out(2)' })
      const items = [
        ...section.querySelectorAll(':scope > :not(h1, h2, .wasd, .specs, .grid), .specs > div'),
        ...[...section.querySelectorAll('.track:not([hidden])')].slice(0, 14),
      ]
      gsap.from(items, { y: 28, opacity: 0, duration: 0.55 * d, delay: 0.1 * d, stagger: 0.045 * d, ease: 'power3.out', clearProps: 'transform,opacity' })
    })
  }

  function enter() {
    const section = open()
    root.style.setProperty('--raw', config.accents[section.id])
    reveal(section)
  }
  window.addEventListener('hashchange', enter)
  // wait for the boot intro so the first reveal isn't hidden behind it
  if (document.getElementById('boot-intro') && !root.classList.contains('boot-done')) {
    window.addEventListener('boot:done', enter, { once: true })
  } else enter()
}
