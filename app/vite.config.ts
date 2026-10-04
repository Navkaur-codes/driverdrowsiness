import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import basicSsl from '@vitejs/plugin-basic-ssl'
import { defineConfig } from 'vite'

// Two ways to run the dev server:
//   npm run dev        -> http://localhost:5173 (laptop). Browsers allow the camera on localhost, no certificate warning.
//   npm run dev:phone  -> https://<laptop-ip>:5173 (phone). Phones only allow camera/GPS on HTTPS pages,
//                         so basicSsl creates a self-signed certificate. The browser shows a one-time
//                         "connection is not private" warning for it: tap Advanced -> Proceed.
export default defineConfig(({ mode }) => {
  const forPhone = mode === 'phone'

  return {
    plugins: [react(), tailwindcss(), ...(forPhone ? [basicSsl()] : [])],
    server: {
      host: forPhone, // only expose the server on Wi-Fi when testing on the phone
    },
  }
})
