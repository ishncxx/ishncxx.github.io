import './style.css'
import { initBar } from './js/bar.js'
import { initWorkspaces } from './js/workspaces.js'
import { initCursor } from './js/cursor.js'
import { initMagnetic } from './js/magnetic.js'
import { renderContent } from './js/render.js'
import { initMusic } from './js/music.js'

renderContent()
initMusic()
initBar()
initWorkspaces()
initCursor()
initMagnetic()
