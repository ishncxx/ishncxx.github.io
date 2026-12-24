import tracks from '../data/music.json'
import quote from '../data/quote.json'

const make = (tag, className, text = '') => Object.assign(document.createElement(tag), { className, textContent: text })

export function initMusic() {
  const section = document.getElementById('music')
  section.querySelector('p')?.remove()
  if (!tracks.length) return section.append(make('p', '', 'no tracks yet. run npm run music.'))

  const search = Object.assign(make('input', 'search'), { type: 'search', placeholder: 'search…' })
  search.setAttribute('aria-label', 'search music')
  const filters = make('div', 'filters')
  const grid = make('div', 'grid')
  let folder = 'all'

  const items = tracks.map((t) => {
    const by = t.artists.join(', ')
    const link = make('a', 'track')
    link.href = `https://www.google.com/search?q=${encodeURIComponent(by ? `${t.title} by ${by}` : t.title)}`
    link.target = '_blank'
    link.rel = 'noopener'
    // every row gets a thumbnail slot so the columns line up, even without art
    link.append(t.cover
      ? Object.assign(make('img', 'thumb'), { src: t.cover, alt: '', loading: 'lazy', width: 48, height: 48 })
      : make('span', 'thumb'))
    const info = make('span', 'info')
    info.append(make('strong', '', t.title), make('span', '', by))
    if (t.note) info.append(make('em', '', t.note))
    link.append(info, make('span', 'album', t.album))
    grid.append(link)
    return { link, folder: t.folder, text: [t.title, by, t.album, ...t.tags].join(' ').toLowerCase() }
  })

  const update = () => {
    const query = search.value.trim().toLowerCase()
    items.forEach((i) => {
      i.link.hidden = !((folder === 'all' || i.folder === folder) && i.text.includes(query))
    })
  }

  for (const name of ['all', ...new Set(tracks.map((t) => t.folder))]) {
    const count = name === 'all' ? tracks.length : tracks.filter((t) => t.folder === name).length
    const button = make('button', '', `${name} (${count})`)
    button.setAttribute('aria-pressed', name === folder)
    button.addEventListener('click', () => {
      folder = name
      filters.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b === button))
      update()
    })
    filters.append(button)
  }
  search.addEventListener('input', update)
  if (quote.text) {
    const block = make('blockquote', 'quote')
    block.append(make('p', '', quote.text), make('cite', '', quote.source))
    section.append(block)
  }
  section.append(search, filters, grid)
}
