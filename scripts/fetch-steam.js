import { readFile, writeFile } from 'node:fs/promises'

const { STEAM_API_KEY: key, STEAM_ID: steamid } = process.env

async function call(method, extra = '') {
  const res = await fetch(`https://api.steampowered.com/IPlayerService/${method}/v1/?key=${key}&steamid=${steamid}${extra}`)
  if (!res.ok) throw new Error(`${method} returned ${res.status}`) // never log the URL, it has the key
  return (await res.json()).response
}

try {
  if (!key || !steamid) throw new Error('STEAM_API_KEY or STEAM_ID is missing')
  const owned = (await call('GetOwnedGames', '&include_appinfo=1&include_played_free_games=1')).games
  if (!owned?.length) throw new Error('no games returned, check that Game details is Public')
  const recent = (await call('GetRecentlyPlayedGames')).games ?? []
  const favorites = JSON.parse(await readFile('src/data/games.json', 'utf8'))

  const byId = new Map(owned.map((g) => [g.appid, g]))
  const top = [...owned].sort((a, b) => b.playtime_forever - a.playtime_forever).slice(0, 20)
  const ids = new Set([...favorites, ...recent, ...top].map((g) => g.appid))
  const hours = (minutes = 0) => Math.round(minutes / 6) / 10

  const games = []
  for (const appid of ids) {
    const game = byId.get(appid) ?? recent.find((g) => g.appid === appid)
    // the store knows the right artwork address for newer games
    const store = await fetch(`https://store.steampowered.com/api/appdetails?appids=${appid}&filters=basic`)
      .then((r) => r.json()).catch(() => null)
    games.push({
      appid,
      name: game?.name ?? store?.[appid]?.data?.name ?? '',
      hours: hours(game?.playtime_forever),
      recentHours: hours(recent.find((g) => g.appid === appid)?.playtime_2weeks),
      header: store?.[appid]?.data?.header_image ?? '',
    })
  }

  const totalHours = Math.round(owned.reduce((sum, g) => sum + g.playtime_forever, 0) / 60)
  const data = { updated: new Date().toISOString(), count: owned.length, totalHours, games }
  await writeFile('src/data/steam.json', JSON.stringify(data, null, 2) + '\n')
  console.log(`saved ${games.length} of ${owned.length} games`)
} catch (error) {
  console.log(`::warning::Steam sync skipped, keeping old data: ${error.message}`)
}
