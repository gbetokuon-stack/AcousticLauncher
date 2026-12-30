'use strict'

const { httpsGet } = require('../common/net.cjs')

const PROMOS_URL = 'https://maven.minecraftforge.net/net/minecraftforge/forge/promotions_slim.json'

let _cache = null
let _cacheTime = 0
const TTL = 30 * 60 * 1000

/**
 * Fetch Forge promotions map → { '1.20.1-latest': '47.2.0', '1.20.1-recommended': '47.2.0', ... }
 * We list every promoted version for the requested mcversion.
 */
async function fetchPromos() {
  if (_cache && Date.now() - _cacheTime < TTL) return _cache
  _cache = await httpsGet(PROMOS_URL, { timeoutMs: 5000 })
  _cacheTime = Date.now()
  return _cache
}

/**
 * List Forge versions for a given Minecraft version.
 * Combines promotions (recommended/latest) and scans maven-metadata for full list.
 * @param {string} mcVersion e.g. "1.20.1"
 * @returns {Promise<Array<{ version: string, mcVersion: string, recommended?: boolean, latest?: boolean }>>}
 */
async function listVersions(mcVersion) {
  if (!mcVersion) return []
  const metaUrl = 'https://maven.minecraftforge.net/net/minecraftforge/forge/maven-metadata.xml'
  const [metadata, promotions] = await Promise.allSettled([
    httpsGet(metaUrl, { raw: true }),
    fetchPromos(),
  ])
  const promos = promotions.value?.promos
  const recommended = promos?.[mcVersion + '-recommended']
  const promoted = promos?.[mcVersion + '-latest']
  const versions = new Set(parseForgeMetadata(metadata.value || '')
    .filter(v => v.mcVersion === mcVersion).map(v => v.version))
  if (recommended) versions.add(recommended)
  if (promoted) versions.add(promoted)
  if (!versions.size && metadata.status === 'rejected') throw metadata.reason
  return [...versions].sort((a,b) => compareVersions(b,a))
    .map((version, i) => ({ version, mcVersion, recommended: version === recommended, latest: i === 0 }))
}

function parseForgeMetadata(xml) {
  // Format: <version>X.Y.Z-{mcVersion}</version>
  // Examples: 47.2.0, 1.20.1-47.2.0
  const out = []
  const re = /<version>([^<]+)<\/version>/g
  let m
  while ((m = re.exec(xml))) {
    const v = m[1]
    const dash = v.indexOf('-')
    if (dash > 0) {
      const mc = v.substring(0, dash)
      const forge = v.substring(dash + 1)
      out.push({ mcVersion: mc, version: forge })
    } else {
      // Pure forge version (newer format starting at 1.20.4+)
      out.push({ mcVersion: null, version: v })
    }
  }
  return out
}

function compareVersions(a, b) {
  const pa = a.split('.').map((n) => parseInt(n, 10) || 0)
  const pb = b.split('.').map((n) => parseInt(n, 10) || 0)
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] || 0, y = pb[i] || 0
    if (x !== y) return x - y
  }
  return 0
}

module.exports = { listVersions, fetchPromos }