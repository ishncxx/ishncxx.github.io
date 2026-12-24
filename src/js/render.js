import '../keys.css'
import about from '../data/about.json'
import setup from '../data/setup.json'
import socials from '../data/socials.json'

// builds an element with text (never raw HTML) and children
function el(tag, className, ...children) {
  const node = document.createElement(tag)
  if (className) node.className = className
  node.append(...children)
  return node
}

function fill(id, ...nodes) {
  const section = document.getElementById(id)
  section.querySelector('p')?.remove()
  section.append(...nodes)
}

export function renderContent() {
  const keys = el('div', 'wasd', ...['W', 'A', 'S', 'D'].map((k) => el('kbd', '', k)), el('small', '', 'to navigate'))
  keys.setAttribute('aria-hidden', 'true')
  document.getElementById('home').append(keys)

  fill('about', ...about.map((line) => el('p', 'lead', line)))

  fill('setup', el('dl', 'specs', ...setup.map((row) =>
    el('div', '', el('dt', '', row.category), el('dd', '', el('strong', '', row.item), el('span', '', row.specs))),
  )))

  fill('socials', el('div', 'actions', ...socials.map((s) => {
    const link = el('a', 'magnetic', el('span', '', `${s.name} / ${s.handle}`))
    link.href = s.link
    link.target = '_blank'
    link.rel = 'noopener me'
    return link
  })))
}
