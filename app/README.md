# DriveSafe — web app

**Driver Drowsiness Detection System 2.0**

The React + TypeScript + Vite app. See the [project README](../README.md) for the overview and [docs/](../docs) for the plan and progress.

```bash
npm install
npm run dev          # http://localhost:5173 (laptop)
npm run dev:phone    # https://<laptop-ip>:5173 (phone on the same Wi-Fi)
npm run build        # production build -> dist/
npm run preview      # serve the production build locally
npm run lint         # check the code with oxlint
```

Deploy on Vercel with **Root Directory = `app`**; `vercel.json` sends all page routes to `index.html`.
