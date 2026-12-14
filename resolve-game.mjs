import { appendFileSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export function resolveGame(config = {}, overrides, runId, attempt) {
  const id = overrides.id || config.id
  const version = overrides.version || config.version
  const title = overrides.title || config.title
  if (typeof id !== 'string' || !/^[a-z0-9-]+$/.test(id)) {
    throw new Error('Set the game id in tpgames.json or the game-id input.')
  }
  if (typeof version !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(version)) {
    throw new Error('Set a filename-safe game version in tpgames.json or the game-version input.')
  }
  if (typeof title !== 'string' || !title.trim() || /[\r\n]/.test(title)) {
    throw new Error('Set a single-line game title in tpgames.json or the game-title input.')
  }
  if (!/^\d+$/.test(runId ?? '') || !/^\d+$/.test(attempt ?? '')) {
    throw new Error('GitHub Actions must supply a numeric run ID and attempt.')
  }

  return { id, version: `${version}-ci.${runId}.${attempt}`, title }
}

function readGameConfig() {
  try {
    return JSON.parse(readFileSync('tpgames.json', 'utf8')).game
  } catch (cause) {
    if (cause.code !== 'ENOENT') throw cause
    return undefined
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const env = process.env
  const overrides = {
    id: env.INPUT_GAME_ID,
    version: env.INPUT_GAME_VERSION,
    title: env.INPUT_GAME_TITLE,
  }
  const { id, version, title } = resolveGame(
    readGameConfig(), overrides, env.GITHUB_RUN_ID, env.GITHUB_RUN_ATTEMPT
  )
  appendFileSync(env.GITHUB_OUTPUT, `game-id=${id}\ngame-version=${version}\ngame-title=${title}\n`)
}
