const { app, BrowserWindow } = require('electron')
const path = require('node:path')
const assert = require('node:assert/strict')
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))

// Exercise the production file:// renderer with no user profile or Discord connection.
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, webPreferences: {
    partition: 'renderer-test', backgroundThrottling: false,
  } })
  const wc = win.webContents
  const run = code => wc.executeJavaScript(code)
  let block = true
  wc.session.webRequest.onBeforeRequest((req, done) => {
    done({ cancel: req.url.startsWith('https:') || (block && /\/ModsPage-[^/]+\.js$/.test(req.url)) })
  })
  async function waitFor(code) {
    for (let i = 0; i < 100; i++) {
      if (await run(code)) return
      await delay(100)
    }
    throw Error(code + ' timed out: ' + await run('document.body.innerText.slice(0,400)'))
  }
  async function go(label) {
    const selector = JSON.stringify('nav button[aria-label="' + label + '"]')
    await waitFor('!!document.querySelector(' + selector + ')')
    await run('document.querySelector(' + selector + ').click()')
    await waitFor('document.querySelector(' + selector + ').hasAttribute("aria-current")')
  }
  const root = process.argv[2] || path.resolve(__dirname, '..')
  await win.loadFile(path.resolve(root, 'dist/index.html'))
  await go('Mod & Modpack')
  await waitFor('document.body.innerText.includes("Tải lại giao diện")')
  assert(await run('!!document.querySelector("nav")'))
  block = false
  const reloaded = new Promise(resolve => wc.once('did-finish-load', resolve))
  await run('document.querySelector("[role=alert] button").click()')
  await reloaded
  await go('Mod & Modpack')
  await waitFor('document.querySelector("main")?.innerText.includes("Modrinth")')
  console.log('PASS missing module, navigation preserved, reload, Mods')
  for (const label of ['Hồ sơ', 'Máy chủ', 'Ảnh chụp', 'Tài khoản', 'Cài đặt', 'Chơi game', 'Trang chủ']) {
    await go(label)
    await delay(300)
    assert(!await run('document.body.innerText.includes("Đã xảy ra lỗi")'), label)
    console.log('PASS', label)
  }
  app.exit(0)
}).catch(err => { console.error(err); app.exit(1) })
setTimeout(() => app.exit(2), 35000)
