// change anything here, save, and the page updates
export default {
  // one accent per workspace
  accents: {
    home: '#de6145', about: '#d9a35f', setup: '#6fb3a8', music: '#c58bb7',
    games: '#8fb573', projects: '#7c9fd1', socials: '#e07a8b',
  },
  // weather for your area, not the visitor's
  weather: { latitude: 19.26, longitude: 72.58, label: 'the weather in my area' },
  // extra quick links in the top-left menu: ['name', 'https://…']
  links: [],
  animations: true,    // text reveals and staggered entrances
  speed: 1,            // higher is faster
  // background shapes: [shape, left %, top %, size in rem, motion, seconds]. [] hides them
  // shapes: circle, square, triangle, bar   motions: float, spin, sway, pulse
  shapes: [
    ['circle', 86, 12, 7, 'float', 11],
    ['square', 72, 70, 4, 'spin', 40],
    ['triangle', 93, 52, 3.5, 'sway', 9],
    ['bar', 58, 9, 6, 'sway', 13],
    ['circle', 3, 86, 2.5, 'pulse', 7],
    ['triangle', 47, 88, 2, 'spin', 28],
    ['square', 66, 34, 1.2, 'float', 8],
  ],
  shufflePick: true,   // random track card on music
}
