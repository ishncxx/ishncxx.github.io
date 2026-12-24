import '../panel.css'
import config from '../theme.config.js'
import socials from '../data/socials.json'

const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text })

// a bar button with a panel that opens on hover, click or keyboard
function dropdown(button, panel, side) {
  const box = make('div', `drop ${side}`)
  let hovering = false
  let timer
  const set = (open) => {
    box.classList.toggle('open', open)
    button.setAttribute('aria-expanded', open)
    panel.inert = !open
  }
  box.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hovering = true; clearTimeout(timer); set(true) } })
  box.addEventListener('pointerleave', () => { hovering = false; timer = setTimeout(() => set(false), 250) })
  button.addEventListener('click', () => set(hovering || !box.classList.contains('open')))
  panel.addEventListener('click', (e) => { if (e.target.closest('a')) set(false) })
  box.addEventListener('focusout', (e) => { if (!hovering && !box.contains(e.relatedTarget)) set(false) })
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false) })
  box.append(button, panel)
  set(false)
  return box
}

const link = (text, href, external) => {
  const a = make('a', '', text)
  a.href = href
  if (external) { a.target = '_blank'; a.rel = 'noopener' }
  return a
}

function themeToggle() {
  const root = document.documentElement
  const button = make('button', 'mode')
  const apply = (mode) => {
    root.dataset.theme = mode
    button.textContent = mode === 'light' ? '☾' : '☀'
    button.setAttribute('aria-label', `switch to ${mode === 'light' ? 'dark' : 'light'} mode`)
  }
  let saved
  try { saved = localStorage.getItem('theme') } catch {}
  apply(saved === 'light' ? 'light' : 'dark')
  button.addEventListener('click', () => {
    apply(root.dataset.theme === 'light' ? 'dark' : 'light')
    try { localStorage.setItem('theme', root.dataset.theme) } catch {}
  })
  return button
}

function superMenu(toggle) {
  const button = make('button', 'super', '❖')
  button.setAttribute('aria-label', 'quick actions')
  const panel = make('div', 'panel')
  const ids = [...document.querySelectorAll('main section')].map((s) => s.id)
  const theme = make('button', '', 'toggle light / dark')
  theme.addEventListener('click', () => toggle.click())
  const replay = make('button', '', 'replay boot intro')
  replay.addEventListener('click', () => { location.href = `${location.pathname}?boot` })
  const copy = make('button', '', 'copy link to this page')
  copy.addEventListener('click', () => navigator.clipboard.writeText(location.href).then(() => { copy.textContent = 'copied ✓' }, () => { copy.textContent = 'couldn’t copy' }))
  panel.append(
    make('small', '', 'go to'), ...ids.map((id) => link(`cd ~/${id}`, `#${id}`)),
    make('small', '', 'links'), ...socials.map((s) => link(s.name, s.link, true)), ...config.links.map(([name, url]) => link(name, url, true)),
    make('small', '', 'actions'), theme, replay, copy,
  )
  return dropdown(button, panel, 'left')
}

function weather() {
  const { latitude, longitude, label } = config.weather
  const button = make('button', 'weather', '…')
  button.setAttribute('aria-label', label)
  const panel = make('div', 'panel')
  panel.append(make('small', '', label), make('p', '', 'loading…'))
  const sky = (code) => code === 0 ? ['☀', 'clear'] : code <= 3 ? ['⛅', 'cloudy'] : code <= 48 ? ['🌫', 'foggy'] : code <= 57 ? ['🌦', 'drizzle'] : code <= 67 ? ['🌧', 'rain'] : code <= 77 ? ['❄', 'snow'] : code <= 82 ? ['🌧', 'showers'] : code <= 86 ? ['❄', 'snow'] : ['⛈', 'storm']

  async function load() {
    try {
      const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`)
      if (!res.ok) throw new Error(res.status)
      const { current: c, daily: d } = await res.json()
      const [icon, words] = sky(c.weather_code)
      const t = Math.round
      button.textContent = `${icon} ${t(c.temperature_2m)}°`
      panel.replaceChildren(
        make('small', '', label),
        make('strong', '', `${icon} ${t(c.temperature_2m)}°C`),
        make('p', '', `${words} · feels like ${t(c.apparent_temperature)}°`),
        make('p', '', `high ${t(d.temperature_2m_max[0])}° · low ${t(d.temperature_2m_min[0])}°`),
        make('p', '', `humidity ${c.relative_humidity_2m}% · wind ${t(c.wind_speed_10m)} km/h`),
        link('data: Open-Meteo', 'https://open-meteo.com/', true),
      )
    } catch {
      button.textContent = '—°'
      panel.replaceChildren(make('small', '', label), make('p', '', 'weather is unavailable right now'))
    }
  }
  load()
  setInterval(() => { if (!document.hidden) load() }, 15 * 60 * 1000)
  return dropdown(button, panel, 'middle')
}

export function initPanel() {
  const bar = document.querySelector('.bar')
  const [nav, time, pos] = ['nav', 'time', '.scroll'].map((s) => bar.querySelector(s))
  const group = (name, ...nodes) => { const g = make('div', name); g.append(...nodes); return g }
  const toggle = themeToggle()
  bar.append(group('bar-left', superMenu(toggle), nav), group('bar-mid', time, weather()), group('bar-right', pos, toggle))
}
