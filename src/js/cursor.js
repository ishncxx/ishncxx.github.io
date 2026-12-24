export function initCursor() {
  if (!window.matchMedia('(pointer: fine)').matches) return
  const still = window.matchMedia('(prefers-reduced-motion: reduce)')
  const root = document.documentElement
  const make = (name) => {
    const node = document.createElement('div')
    node.className = name
    node.setAttribute('aria-hidden', 'true')
    document.body.append(node)
    return node
  }
  const dot = make('cursor')
  const point = make('point') // small white dot, exactly where the mouse is
  const mouse = { x: 0, y: 0 }
  const pos = { x: 0, y: 0 }
  let seen = false
  let frame = 0

  const move = (node, { x, y }) => { node.style.transform = `translate3d(${x}px, ${y}px, 0)` }
  const hover = (element) => {
    const target = element?.closest('a:not(.game), button')
    dot.classList.toggle('big', Boolean(target))
    dot.classList.toggle('small', Boolean(target?.closest('.bar')))
  }

  // the trail only animates until it catches up, then stops completely
  function follow() {
    const ease = still.matches ? 1 : 0.2
    pos.x += (mouse.x - pos.x) * ease
    pos.y += (mouse.y - pos.y) * ease
    const moving = Math.abs(mouse.x - pos.x) + Math.abs(mouse.y - pos.y) > 0.2
    move(dot, moving ? pos : mouse)
    frame = moving ? requestAnimationFrame(follow) : 0
  }

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return
    mouse.x = e.clientX
    mouse.y = e.clientY
    if (!seen) Object.assign(pos, mouse)
    seen = true
    move(point, mouse)
    root.classList.add('has-cursor')
    frame ||= requestAnimationFrame(follow)
  }, { passive: true })
  document.addEventListener('pointerover', (e) => hover(e.target))
  // after a workspace slides, look again at what is under the resting mouse
  window.addEventListener('hashchange', () => setTimeout(() => seen && hover(document.elementFromPoint(mouse.x, mouse.y)), 500))
  root.addEventListener('pointerleave', () => {
    seen = false
    root.classList.remove('has-cursor')
  })
}
