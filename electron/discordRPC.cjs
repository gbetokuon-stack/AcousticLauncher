'use strict'

const DiscordRPC = require('discord-rpc')

const CLIENT_ID = '1532141524635226343'

const LOGO = 'https://raw.githubusercontent.com/gbetokuon-stack/AcousticLauncher/main/public/icon.png'

let client = null
let connected = false
let retryTimer = null
let intentionalDisconnect = false

const DEFAULT_ACTIVITY = {
  details: 'AcousticForge Launcher',
  state: 'Đang ở menu chính',
  largeImageKey: LOGO,
  largeImageText: 'AcousticForge • Minecraft Java Edition',
  instance: false,
}

let currentActivity = { ...DEFAULT_ACTIVITY }

async function connect() {
  intentionalDisconnect = false
  if (CLIENT_ID === 'YOUR_DISCORD_CLIENT_ID') {
    console.log('[Discord RPC] CLIENT_ID not configured — skipping')
    return
  }

  try {
    DiscordRPC.register(CLIENT_ID)
    client = new DiscordRPC.Client({ transport: 'ipc' })

    client.on('ready', () => {
      connected = true
      console.log('[Discord RPC] Connected as', client.user?.username)
      publish(currentActivity)
    })

    client.on('disconnected', () => {
      connected = false
      console.log('[Discord RPC] Disconnected')
      if (!intentionalDisconnect) scheduleRetry()
    })

    await client.login({ clientId: CLIENT_ID })
  } catch (err) {
    console.warn('[Discord RPC] Connect failed:', err.message)
    connected = false
    scheduleRetry()
  }
}

function scheduleRetry() {
  if (retryTimer) return
  retryTimer = setTimeout(() => {
    retryTimer = null
    connect()
  }, 15000)
}

function setActivity(activity = {}) {
  const isPlaying = !!activity.isPlaying

  currentActivity = {
    ...DEFAULT_ACTIVITY,
    ...activity,
  }

  delete currentActivity.isPlaying

  if (isPlaying) {
    currentActivity.startTimestamp = activity.startTimestamp || Date.now()
  } else {
    delete currentActivity.startTimestamp
  }

  if (!connected || !client) return

  publish(currentActivity)
}

// discord-rpc 4.x drops the activity name in setActivity(). Send it explicitly.
function publish(activity) {
  const rpc = client
  const { details, state, startTimestamp, largeImageKey, largeImageText, smallImageKey, smallImageText } = activity
  const payload = {
    name: 'AcousticForge',
    type: 0,
    details, state,
    assets: { large_image: largeImageKey, large_text: largeImageText,
      small_image: smallImageKey, small_text: smallImageText },
    instance: false,
  }
  if (startTimestamp) payload.timestamps = { start: startTimestamp }
  rpc.request('SET_ACTIVITY', { pid: process.pid, activity: payload }).catch(async err => {
    if (rpc !== client || !connected || activity !== currentActivity) return
    console.warn('[Discord RPC] Custom activity failed:', err.message)
    // Older clients may reject external images or a custom application name.
    await rpc.setActivity({ ...activity, largeImageKey: undefined, largeImageText: undefined })
  }).catch(err => console.warn('[Discord RPC] Fallback failed:', err.message))
}

function disconnect() {
  intentionalDisconnect = true
  if (retryTimer) {
    clearTimeout(retryTimer)
    retryTimer = null
  }
  if (client) {
    try { client.destroy() } catch { }
    client = null
    connected = false
  }
}

const PRESETS = {
  menu: () => setActivity({
    details: 'AcousticForge Launcher',
    state: 'Trang chủ',
  }),
  browsing: (page) => {
    const pageNames = {
      home: 'Trang chủ',
      play: 'Khởi chạy game',
      profiles: 'Quản lý hồ sơ',
      mods: 'Khám phá mod & modpack',
      servers: 'Danh sách máy chủ',
      screenshots: 'Thư viện ảnh chụp',
      accounts: 'Tài khoản & Skin',
      settings: 'Cấu hình hệ thống',
    }
    const name = pageNames[page] || 'Trang chủ'
    setActivity({
      details: 'AcousticForge Launcher',
      state: name,
    })
  },
  launching: (version) => setActivity({
    details: `Đang khởi chạy Minecraft ${version}`,
    state: 'Chuẩn bị vào game...',
    isPlaying: true,
  }),
  playing: (version, profileName, username, loader, startTimestamp) => setActivity({
    details: `Đang chơi Minecraft ${version}`,
    state: `${profileName} · ${username}`,
    largeImageKey: LOGO,
    largeImageText: profileName || 'AcousticForge Launcher',
    smallImageKey: loader || 'vanilla',
    smallImageText: loader ? (loader.charAt(0).toUpperCase() + loader.slice(1)) : 'Vanilla',
    isPlaying: true,
    startTimestamp: startTimestamp || Date.now(),
  }),
}

module.exports = { connect, disconnect, setActivity, PRESETS }
