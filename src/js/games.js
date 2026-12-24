import favorites from '../data/games.json'
import steam from '../data/steam.json'

const make = (tag, className, text = '') => Object.assign(document.createElement(tag), { className, textContent: text })

export function initGames() {
  const section = document.getElementById('games')
  section.querySelector('p')?.remove()

  const stats = new Map(steam.games.map((g) => [g.appid, g]))
  const picked = new Map(favorites.map((g) => [g.appid, g]))
  const rank = (g) => (picked.has(g.appid) ? 2 : g.recentHours > 0 ? 1 : 0)
  const list = [...new Set([...picked.keys(), ...stats.keys()])]
    .map((appid) => ({ hours: 0, recentHours: 0, ...stats.get(appid), ...picked.get(appid), appid }))
    .sort((a, b) => rank(b) - rank(a) || b.recentHours - a.recentHours || b.hours - a.hours)
  if (!list.length) return section.append(make('p', '', 'shelf is empty until steam syncs.'))

  const shelf = make('div', 'shelf')
  const title = make('strong', 'game-title')
  const meta = make('p', '')
  const note = make('p', 'lead')
  let selected

  function select(card, game) {
    selected?.classList.remove('on')
    selected = card
    card.classList.add('on')
    card.openArt?.()
    title.textContent = game.name
    meta.textContent = [
      picked.has(game.appid) && 'favorite',
      game.hours && `${game.hours} h played`,
      game.recentHours && `${game.recentHours} h in the last 2 weeks`,
    ].filter(Boolean).join(' · ')
    note.textContent = game.note ?? ''
  }

  const cards = list.map((game) => {
    const card = make('a', 'game')
    card.href = `https://store.steampowered.com/app/${game.appid}`
    card.target = '_blank'
    card.rel = 'noopener'
    card.setAttribute('aria-label', game.name)
    const art = `https://cdn.cloudflare.steamstatic.com/steam/apps/${game.appid}`
    card.append(make('span', '', game.name))
    // each image tries its addresses in order, sharpest first
    const picture = (kind, sources, onFallback) => {
      const img = Object.assign(make('img', kind), { alt: '', decoding: 'async', loading: kind === 'tall' ? 'lazy' : 'eager' })
      img.onerror = () => {
        onFallback?.()
        if (sources.length) img.src = sources.shift()
        else img.remove()
      }
      img.src = sources.shift()
      card.append(img)
      return img
    }
    picture('tall', [`${art}/library_600x900_2x.jpg`, `${art}/library_600x900.jpg`])
    // the big banner and logo are only fetched once a card is opened
    card.openArt = () => {
      card.openArt = null
      let logo
      // the smaller fallback art has its own title, so the separate logo goes
      picture('wide', [`${art}/library_hero.jpg`, `${art}/capsule_616x353.jpg`, game.header || `${art}/header.jpg`], () => logo?.remove())
      logo = picture('logo', [`${art}/logo.png`])
    }
    let ready = false // on touch, the first tap selects and the second opens
    card.addEventListener('pointerdown', () => { ready = selected === card })
    card.addEventListener('click', (e) => {
      if (e.detail && !ready) e.preventDefault()
      select(card, game)
    })
    card.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && selected !== card) select(card, game) })
    card.addEventListener('focus', () => select(card, game))
    shelf.append(card)
    return card
  })

  shelf.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return
    shelf.scrollLeft += e.deltaY
    e.preventDefault()
  }, { passive: false })

  window.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, KeyS: 1, KeyW: -1 }[e.code]
    if (!step || section.inert || e.ctrlKey || e.metaKey || e.altKey) return
    const i = Math.max(0, Math.min(cards.length - 1, cards.indexOf(selected) + step))
    cards[i].focus({ preventScroll: true })
    // worked out from closed card widths, so it's right even mid-animation
    const slot = (cards[i].offsetHeight * 2) / 3 + 12
    shelf.scrollTo({ left: i * slot - shelf.clientWidth * 0.15, behavior: 'smooth' })
    e.preventDefault()
  })

  section.append(shelf, title, meta, note)
  if (steam.updated) {
    const date = new Date(steam.updated).toLocaleDateString('en-GB', { dateStyle: 'medium' })
    section.append(make('p', 'synced', `${steam.count} games · ${steam.totalHours} h total · synced ${date}`))
  }
  select(cards[0], list[0])
}
