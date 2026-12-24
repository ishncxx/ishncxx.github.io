import gsap from 'gsap'

export function initWorkspaces() {
  const sections = [...document.querySelectorAll('main section')]
  const nav = document.querySelector('.bar nav')
  const meter = document.querySelector('.bar .scroll')
  const still = window.matchMedia('(prefers-reduced-motion: reduce)')
  let current = -1

  const links = sections.map((section, i) => {
    const link = document.createElement('a')
    link.href = `#${section.id}`
    link.textContent = i + 1
    link.title = section.id
    link.setAttribute('aria-label', section.id)
    nav.append(link)
    return link
  })

  const updateMeter = () => {
    const s = sections[current]
    const max = s.scrollHeight - s.clientHeight
    meter.textContent = `POS ${max > 0 ? Math.round((s.scrollTop / max) * 100) : 100}%`
  }

  // one shared position: sections sit side by side and slide together
  const view = { pos: 0 }
  const render = () => {
    sections.forEach((section, i) => {
      const offset = i - view.pos
      gsap.set(section, { xPercent: offset * 100, autoAlpha: Math.abs(offset) < 1 ? 1 : 0 })
    })
  }

  function show() {
    const id = location.hash.slice(1)
    const next = Math.max(0, sections.findIndex((s) => s.id === id))
    if (next === current) return
    sections.forEach((section, i) => {
      section.inert = i !== next
      links[i].toggleAttribute('aria-current', i === next)
    })
    const first = current === -1
    current = next
    sections[next].scrollTop = 0

    gsap.to(view, {
      pos: next,
      duration: first || still.matches ? 0 : 0.45,
      ease: 'power3.out',
      overwrite: true,
      onUpdate: render,
      onComplete: render,
    })
    updateMeter()
  }

  sections.forEach((s) => s.addEventListener('scroll', updateMeter, { passive: true }))
  window.addEventListener('hashchange', show)
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input, textarea')) return
    // W and S scroll the open workspace (on games they move the shelf instead)
    const scroll = { KeyW: -1, KeyS: 1 }[e.code]
    if (scroll && sections[current].id !== 'games') sections[current].scrollBy({ top: scroll * 120, behavior: still.matches ? 'auto' : 'smooth' })
    // A and D step between workspaces
    const step = { KeyA: -1, KeyD: 1 }[e.code]
    const section = step ? sections[current + step] : sections[Number(e.key) - 1]
    if (section) location.hash = section.id
  })
  show()
}
