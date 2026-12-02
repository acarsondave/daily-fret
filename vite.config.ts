import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

// Stamped into diagnostics exports so a report says which build produced it.
const gitSha = (() => {
  try { return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() } catch { return 'nogit' }
})()
const appBuild = `${JSON.parse(readFileSync('./package.json', 'utf8')).version}+${gitSha} ${new Date().toISOString().slice(0, 16)}Z`

// https://vite.dev/config/
export default defineConfig({
  define: { __APP_BUILD__: JSON.stringify(appBuild) },
  plugins: [
    react(),
    // The app has to open with no connection. Everything the routine depends on
    // already survives a disconnection (Zustand persists to localStorage,
    // diagnostics to IndexedDB, footage to OPFS, Firebase Auth to its own store)
    // but the page hosting all of it was still fetched from the network on every
    // cold load, so a practice session with no signal began with a browser error.
    VitePWA({
      // Never swap the running app underneath a session in progress. A new build
      // waits, the header says so, and the reload is the player's own tap.
      registerType: 'prompt',
      // Registration happens through virtual:pwa-register/react so the waiting
      // build has somewhere to be announced.
      injectRegister: null,
      includeAssets: ['favicon.svg', 'icons.svg', 'app-icon-192.png', 'app-icon-512.png'],
      manifest: {
        name: 'Daily Fret',
        short_name: 'Daily Fret',
        description: 'Your guitar practice, run end to end.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0F0F11',
        theme_color: '#0F0F11',
        icons: [
          { src: '/app-icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/app-icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/app-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      workbox: {
        // Everything the app can show or play, hashed or revisioned by the
        // build, so ONE online visit after a deploy leaves the app complete
        // offline and an update lands atomically. That includes the whole coach
        // voice pack and its manifest: the owner accepted the data cost (about
        // 4 MB) in exchange for "everything works offline". Files whose content
        // did not change keep their revision, so a later deploy only downloads
        // the clips that are new or changed.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,woff,mp3,wav,ogg,m4a,json,webmanifest,wasm,onnx}'],
        navigateFallback: 'index.html',
        // Cloudflare Pages serves a root 404.html with a real 404 for paths that
        // do not exist (without one it answers index.html 200 for everything,
        // which could be precached as a missing asset). The app has no client
        // router, and navigations are still answered by navigateFallback, so the
        // worker neither needs nor should cache it.
        globIgnores: ['404.html'],
        cleanupOutdatedCaches: true,
        // Runs before Workbox's own routes (see public/sw-extra.js): answers the
        // Range requests Safari makes for audio, and deletes the runtime caches
        // earlier builds kept the coach clips in.
        importScripts: ['sw-extra.js'],
        // Firestore, Firebase Auth and YouTube are deliberately absent from this
        // list. Firestore has its own offline machinery and a service worker in
        // front of it is a way to serve stale user data back to its owner; the
        // YouTube embed is cross-origin and opaque, and its terms are clear that
        // the player is not a media source to be kept.
      },
    }),
  ],
  build: {
    // Without an explicit CSS target the minifier collapsed every
    // `backdrop-filter` / `-webkit-backdrop-filter` pair down to the prefixed
    // one alone. Chromium and Firefox do not support the prefixed form at all,
    // so seven of the app's nine glass surfaces — including the full-screen
    // practice overlay — rendered with no blur on every browser except Safari.
    // Naming the targets makes the toolchain own the prefixing instead.
    cssTarget: ['chrome111', 'edge111', 'firefox113', 'safari16.4'],
  },
})
