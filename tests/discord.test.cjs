const test = require('node:test')
const assert = require('node:assert/strict')
const { EventEmitter } = require('node:events')
const discord = require('discord-rpc')
const rpc = require('../electron/discordRPC.cjs')

test('Discord branding, page text and game timestamps survive connection', async t => {
  const sent = []
  const client = new EventEmitter()
  client.login = async ({clientId}) => {
    assert.equal(clientId, '1588937232516124868')
    client.emit('ready')
  }
  client.destroy = () => {}
  client.request = async (cmd, payload) => sent.push({cmd, ...payload})
  t.mock.method(discord, 'register', () => {})
  t.mock.method(discord, 'Client', function () { return client })
  t.after(() => rpc.disconnect())
  rpc.PRESETS.playing('1.20.1', 'Test', 'User', 'fabric', 1700000000000)
  await rpc.connect()
  assert.equal(sent[0].activity.timestamps.start, 1700000000000)
  for (const page of ['home','play','profiles','mods','servers','screenshots','accounts','settings']) {
    rpc.PRESETS.browsing(page)
    const {cmd, activity} = sent.at(-1)
    assert.equal(cmd, 'SET_ACTIVITY')
    assert.equal(activity.name, 'AcousticForge')
    assert.match(activity.assets.large_image, /AcousticForge\/main\/public\/icon.png$/)
    assert.notEqual(activity.state, page)
    assert.equal(activity.timestamps, undefined)
    if (page === 'profiles') assert.equal(activity.state, 'Quản lý hồ sơ')
  }
})
