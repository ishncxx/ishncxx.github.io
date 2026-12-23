import './style.css'
import { initBar } from './js/bar.js'
import { initWorkspaces } from './js/workspaces.js'
import { initCursor } from './js/cursor.js'
import { initMagnetic } from './js/magnetic.js'
import { renderContent } from './js/render.js'
import { initMusic } from './js/music.js'
import { initGames } from './js/games.js'

renderContent()
initMusic()
initGames()
initBar()
initWorkspaces()
initCursor()
initMagnetic()
