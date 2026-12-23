export function initBar() {
  const time = document.querySelector('.bar time')
  const tick = () => {
    const now = new Date()
    const day = now.toLocaleDateString('en-GB', { weekday: 'long' })
    const clock = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    time.textContent = `${day} ${clock}`
    time.dateTime = now.toISOString()
  }
  tick()
  setInterval(tick, 1000)
}
