#!/usr/bin/env node
/**
 * Fails the build when the JavaScript a first visit must download grows past the budget: the entry
 * module plus everything index.html preloads, measured gzipped at the level nginx uses.
 * Lower the budget when a change shrinks the bundle; raising it should be a deliberate decision.
 *
 * Usage (after `npm run build`): npm run size
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

const INITIAL_JS_GZIP_BUDGET_KB = 410
const NGINX_GZIP_LEVEL = 6
const DIST = new URL('../dist/', import.meta.url).pathname
const INITIAL_SCRIPT = /<(?:script[^>]*type="module"[^>]*src|link[^>]*rel="modulepreload"[^>]*href)="\/(assets\/[^"]+\.js)"/g

const initialScripts = [...readFileSync(join(DIST, 'index.html'), 'utf8').matchAll(INITIAL_SCRIPT)].map(match => match[1])
const initial = measure(initialScripts)
const all = measure(readdirSync(join(DIST, 'assets')).filter(name => name.endsWith('.js')).map(name => `assets/${name}`))

console.log(`Initial JS: ${initialScripts.length} file(s), ${kb(initial.raw)} KB raw, ${kb(initial.gzip)} KB gzip (budget ${INITIAL_JS_GZIP_BUDGET_KB} KB)`)
console.log(`All JS:     ${all.files} file(s), ${kb(all.raw)} KB raw, ${kb(all.gzip)} KB gzip`)

if (initial.gzip / 1024 > INITIAL_JS_GZIP_BUDGET_KB) {
  console.error(`Initial JS exceeds the ${INITIAL_JS_GZIP_BUDGET_KB} KB gzip budget`)
  process.exit(1)
}

function measure(paths) {
  return paths.reduce((total, path) => {
    const content = readFileSync(join(DIST, path))
    return {
      files: total.files + 1,
      raw: total.raw + statSync(join(DIST, path)).size,
      gzip: total.gzip + gzipSync(content, { level: NGINX_GZIP_LEVEL }).length,
    }
  }, { files: 0, raw: 0, gzip: 0 })
}

function kb(bytes) {
  return (bytes / 1024).toFixed(1)
}
