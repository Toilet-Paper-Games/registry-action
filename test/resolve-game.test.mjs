import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolveGame } from '../resolve-game.mjs'

const game = { id: 'lobby-quiz', version: '1.2.3', title: 'Lobby Quiz' }

test('assigns separate registry versions to consecutive runs and retries', () => {
  const resolveVersion = (runId, attempt) => resolveGame(game, {}, runId, attempt).version
  assert.equal(resolveVersion('40', '1'), '1.2.3-ci.40.1')
  assert.equal(resolveVersion('40', '2'), '1.2.3-ci.40.2')
  assert.equal(resolveVersion('41', '1'), '1.2.3-ci.41.1')
})

test('accepts explicit metadata for legacy games and rejects unsafe or missing metadata', () => {
  assert.deepEqual(resolveGame(undefined, game, '40', '1'), {
    ...game, version: '1.2.3-ci.40.1'
  })
  assert.throws(() => resolveGame(undefined, {}, '40', '1'), /game id/)
  assert.throws(() => resolveGame(game, { version: '../other' }, '40', '1'), /version/)
  assert.throws(() => resolveGame(game, { title: 'Lobby\nQuiz' }, '40', '1'), /title/)
})
