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

// Two ways to run the dev server:
//   npm run dev        -> http://localhost:5173 (laptop). Browsers allow the camera on localhost, no certificate warning.
//   npm run dev:phone  -> https://<laptop-ip>:5173 (phone). Phones only allow the camera on HTTPS pages,
//                         so basicSsl creates a self-signed certificate. The browser shows a one-time
//                         "connection is not private" warning for it: tap Advanced -> Proceed.
export default defineConfig(({ mode }) => {
  const forPhone = mode === 'phone'

  return {
    plugins: [react(), tailwindcss(), dropUnusedOrtWasm(), ...(forPhone ? [basicSsl()] : [])],
    server: {
      host: forPhone, // only expose the server on Wi-Fi when testing on the phone
    },
  }
})
