import gsap from 'gsap'

const PULL = 0.25 // how far the button follows the mouse
const REACH = 0.75 // trigger radius, as a share of button width

export function initMagnetic() {
  if (!window.matchMedia('(pointer: fine)').matches) return
  const still = window.matchMedia('(prefers-reduced-motion: reduce)')

  document.querySelectorAll('.magnetic').forEach((button) => {
    const label = button.querySelector('span')
    const move = { duration: 0.5, ease: 'power3.out' }
    const bx = gsap.quickTo(button, 'x', move)
    const by = gsap.quickTo(button, 'y', move)
    const lx = gsap.quickTo(label, 'x', move)
    const ly = gsap.quickTo(label, 'y', move)

    window.addEventListener('pointermove', (e) => {
      if (still.matches || button.closest('[inert]')) return
      const box = button.getBoundingClientRect()
      // distance from where the button rests, not where it has been pulled to
      const dx = e.clientX - (box.left + box.width / 2 - gsap.getProperty(button, 'x'))
      const dy = e.clientY - (box.top + box.height / 2 - gsap.getProperty(button, 'y'))
      const near = Math.hypot(dx, dy) < box.width * REACH
      bx(near ? dx * PULL : 0)
      by(near ? dy * PULL : 0)
      lx(near ? dx * PULL * 0.5 : 0)
      ly(near ? dy * PULL * 0.5 : 0)
    })
  })
}
