import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import basicSsl from '@vitejs/plugin-basic-ssl'
import { defineConfig, type Plugin } from 'vite'

// onnxruntime-web contains a fallback line `new URL('ort-wasm-simd-threaded.wasm', import.meta.url)`.
// Vite sees it and copies that 14 MB file into dist/assets. The app never uses that copy:
// phoneDetector.ts always loads our own copy from public/models/ort (ort.env.wasm.wasmPaths).
// So this small build step removes the unused duplicate. It runs only for `npm run build`.
function dropUnusedOrtWasm(): Plugin {
  return {
    name: 'drop-unused-ort-wasm',
    apply: 'build',
    generateBundle(_options, bundle) {
      for (const fileName of Object.keys(bundle)) {
        if (/^assets\/ort-wasm-simd-threaded.*\.wasm$/.test(fileName)) delete bundle[fileName]
      }
    },
  }
}

// ---------- Final plan Step 4: save test-session logs as project files ----------
// A browser cannot write into the project folder, but the dev server (Node) can.
// The app POSTs { participant, sessionId, files: { 'trials.csv': '...', ... } } to /api/save-log
// and this writes them to evaluation/results/<participant>/<sessionId>/.
// Only in `npm run dev` / `dev:phone` (apply: 'serve'); the built app downloads the files instead.
const PROJECT_ROOT = fileURLToPath(new URL('..', import.meta.url))
const RESULTS_DIR = path.join(PROJECT_ROOT, 'evaluation', 'results')
const LOG_FILES = ['session.json', 'trials.csv', 'events.csv', 'samples.csv', 'results.csv']
const MAX_LOG_BYTES = 20 * 1024 * 1024 // 20 MB, far more than one session needs

// Folder names: letters, digits, - and _ only, so a request can't write outside evaluation/results
function isSafeName(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(value)
}

function saveLogEndpoint(): Plugin {
  return {
    name: 'save-log-endpoint',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/save-log', (req, res) => {
        const reply = (status: number, body: object) => {
          res.statusCode = status
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(body))
        }
        if (req.method !== 'POST') return reply(405, { ok: false, error: 'Use POST' })

        let body = ''
        let tooBig = false
        req.setEncoding('utf8')
        req.on('data', (chunk: string) => {
          body += chunk
          if (body.length > MAX_LOG_BYTES && !tooBig) {
            tooBig = true
            reply(413, { ok: false, error: 'Log too big' })
          }
        })
        req.on('end', () => {
          if (tooBig) return
          try {
            const { participant, sessionId, files } = JSON.parse(body)
            if (!isSafeName(participant) || !isSafeName(sessionId)) {
              return reply(400, { ok: false, error: 'Bad participant or session id' })
            }
            const folder = path.join(RESULTS_DIR, participant, sessionId)
            fs.mkdirSync(folder, { recursive: true })
            const written: string[] = []
            for (const name of LOG_FILES) {
              if (typeof files?.[name] !== 'string') continue // only the 5 known file names are written
              fs.writeFileSync(path.join(folder, name), files[name])
              written.push(name)
            }
            reply(200, { ok: true, folder: path.relative(PROJECT_ROOT, folder).replace(/\\/g, '/'), written })
          } catch (error) {
            reply(400, { ok: false, error: String(error) })
          }
        })
      })

      // Final plan Step 6: the Results page tables → evaluation/results/summary/<name>.csv
      server.middlewares.use('/api/save-results', (req, res) => {
        const reply = (status: number, body: object) => {
          res.statusCode = status
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(body))
        }
        if (req.method !== 'POST') return reply(405, { ok: false, error: 'Use POST' })
        let body = ''
        req.setEncoding('utf8')
        req.on('data', (chunk: string) => (body += chunk))
        req.on('end', () => {
          try {
            if (body.length > MAX_LOG_BYTES) return reply(413, { ok: false, error: 'Too big' })
            const { files } = JSON.parse(body)
            const folder = path.join(RESULTS_DIR, 'summary')
            fs.mkdirSync(folder, { recursive: true })
            const written: string[] = []
            for (const [name, content] of Object.entries(files ?? {})) {
              // only simple CSV names like "per-detector.csv" (no folders)
              if (!/^[a-z0-9_-]{1,40}\.csv$/.test(name) || typeof content !== 'string') continue
              fs.writeFileSync(path.join(folder, name), content)
              written.push(name)
            }
            reply(200, { ok: true, folder: 'evaluation/results/summary', written })
          } catch (error) {
            reply(400, { ok: false, error: String(error) })
          }
        })
      })
    },
  }
}

// Two ways to run the dev server:
//   npm run dev        -> http://localhost:5173 (laptop). Browsers allow the camera on localhost, no certificate warning.
//   npm run dev:phone  -> https://<laptop-ip>:5173 (phone). Phones only allow the camera on HTTPS pages,
//                         so basicSsl creates a self-signed certificate. The browser shows a one-time
//                         "connection is not private" warning for it: tap Advanced -> Proceed.
export default defineConfig(({ mode }) => {
  const forPhone = mode === 'phone'

  return {
    plugins: [react(), tailwindcss(), dropUnusedOrtWasm(), saveLogEndpoint(), ...(forPhone ? [basicSsl()] : [])],
    server: {
      host: forPhone, // only expose the server on Wi-Fi when testing on the phone
    },
  }
})
