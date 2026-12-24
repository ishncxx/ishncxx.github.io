// reads ~/Music (or the folder you pass) and writes src/data/music.json + public/covers/
import { readdir, readFile, writeFile, mkdir, rm } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { homedir } from 'node:os'
import path from 'node:path'
import { parseFile } from 'music-metadata'
import sharp from 'sharp'

const root = path.resolve(process.argv[2] ?? path.join(homedir(), 'Music'))
const out = 'src/data/music.json'
const covers = 'public/covers'

const old = JSON.parse(await readFile(out, 'utf8').catch(() => '[]'))
const extras = new Map(old.map((t) => [t.file, t]))
await mkdir(covers, { recursive: true })

const files = (await readdir(root, { recursive: true }))
  .filter((f) => /\.(flac|opus|mp3|m4a|ogg)$/i.test(f))
  .sort()
if (!files.length) throw new Error(`no music found in ${root}, leaving ${out} alone`)

const tracks = []
const used = new Set()
const problems = []

for (const file of files) {
  try {
    const { common } = await parseFile(path.join(root, file))
    const [nameArtist, ...nameTitle] = path.parse(file).name.split(' - ')
    const artists = (common.artists?.length ? common.artists : [common.artist ?? (nameTitle.length ? nameArtist : '')])
      .flatMap((a) => a.split(';')).map((a) => a.trim()).filter(Boolean)
    let cover = ''
    const picture = common.picture?.[0]
    if (picture) {
      const name = createHash('sha1').update(picture.data).digest('hex').slice(0, 12) + '.webp'
      await sharp(picture.data).resize(224, 224, { fit: 'cover' }).webp({ quality: 75 }).toFile(path.join(covers, name))
      used.add(name)
      cover = `/covers/${name}`
    }
    if (!common.title || !common.artist || !cover) problems.push(file)
    tracks.push({
      file,
      folder: file.includes(path.sep) ? file.split(path.sep)[0] : 'other',
      title: common.title ?? (nameTitle.join(' - ') || nameArtist),
      artists: [...new Set(artists)],
      album: common.album ?? '',
      cover,
      tags: extras.get(file)?.tags ?? [],
      note: extras.get(file)?.note ?? '',
    })
  } catch (error) {
    problems.push(`${file} (${error.message})`)
  }
}

for (const name of await readdir(covers)) {
  if (name.endsWith('.webp') && !used.has(name)) await rm(path.join(covers, name))
}
await writeFile(out, JSON.stringify(tracks, null, 2) + '\n')
console.log(`${tracks.length} tracks, ${used.size} covers`)
if (problems.length) console.log('missing tags or art:\n  ' + problems.join('\n  '))
