import gsap from 'gsap'

export function initCursor() {
  if (!window.matchMedia('(pointer: fine)').matches) return
  const still = window.matchMedia('(prefers-reduced-motion: reduce)')
  const dot = document.createElement('div')
  dot.className = 'cursor'
  dot.setAttribute('aria-hidden', 'true')
  // small white dot sits exactly where the mouse is
  const point = document.createElement('div')
  point.className = 'point'
  point.setAttribute('aria-hidden', 'true')
  document.body.append(dot, point)

  const mouse = { x: 0, y: 0 }
  const pos = { x: 0, y: 0 }
  let seen = false

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return
    mouse.x = e.clientX
    mouse.y = e.clientY
    if (!seen) Object.assign(pos, mouse)
    seen = true
    gsap.set(point, { x: mouse.x, y: mouse.y })
    document.documentElement.classList.add('has-cursor')
  })
  document.documentElement.addEventListener('pointerleave', () => {
    seen = false
    document.documentElement.classList.remove('has-cursor')
  })

  gsap.ticker.add(() => {
    if (!seen) return
    const ease = still.matches ? 1 : 1 - Math.pow(0.8, gsap.ticker.deltaRatio())
    pos.x += (mouse.x - pos.x) * ease
    pos.y += (mouse.y - pos.y) * ease
    gsap.set(dot, { x: pos.x, y: pos.y })
    // checked every frame so it stays right when a workspace slides underneath
    const target = document.elementFromPoint(mouse.x, mouse.y)?.closest('a:not(.game), button')
    dot.classList.toggle('big', Boolean(target))
    dot.classList.toggle('small', Boolean(target?.closest('.bar')))
  })
}
