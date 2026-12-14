import assert from 'node:assert/strict'
import { appendFileSync } from 'node:fs'
import { createServer } from 'node:http'

const logPath = process.argv[2]
const id = 'registry-action-fixture'
const version = `1.0.0-ci.${process.env.GITHUB_RUN_ID}.${process.env.GITHUB_RUN_ATTEMPT}`

const server = createServer(async (request, response) => {
  try {
    assert.equal(request.headers.authorization, 'Bearer fixture-key')
    assert.equal(request.method, 'POST')
    if (request.url === '/creator/uploads') {
      assert.equal(request.headers['x-archive-filename'], `${id}-${version}.zip`)
      const body = await Array.fromAsync(request)
      assert.equal(Buffer.concat(body).subarray(0, 2).toString(), 'PK')
      appendFileSync(logPath, 'uploaded\n')
      response.writeHead(201)
    } else {
      assert.equal(request.url, `/creator/games/${id}/versions/${version}/submit`)
      appendFileSync(logPath, 'submitted\n')
    }
    response.end('{"ok":true}')
  } catch (error) {
    response.writeHead(400)
    response.end(error.message)
  }
})
server.listen(8719, '127.0.0.1')
