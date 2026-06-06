# SwimPulse AI

AI-powered swimmer development intelligence platform — coach dashboard, analytics, AI insights, parent app, meet result import, and more.

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Run dev server (opens http://localhost:3000)
npm run dev

# Build for production
npm run build

# Preview production build locally
npm run preview
```

## 📁 Project Structure

```
swimpulse-ai/
├── index.html              # HTML entry point
├── package.json            # Dependencies & scripts
├── vite.config.js          # Vite config
├── .gitignore
└── src/
    ├── main.jsx            # React entry point
    └── App.jsx             # ⭐ ALL 13 modules live here
```

## 🧩 What's Included

13 fully functional modules in a single navigable app:

1. 🏠 **Home** — Coach dashboard overview
2. 👥 **Team Roster** — Athletes grid + drill-down profiles
3. 📊 **Analytics** — Reverse-axis timeline with AI projection
4. 🎯 **Time Standards** — Gap-to-cut tracking
5. ✨ **AI Engine** — Plateau/regression detection + goal predictions
6. ⚖️ **Compare** — Head-to-head multi-athlete analytics
7. 💪 **Training** — Attendance × performance correlation
8. 🎲 **Event Picks** — AI event recommendations
9. 🏅 **Achievements** — PB celebrations & social feed
10. 🔔 **Notifications** — Cross-module alert routing
11. 💬 **Feedback** — Coach notes with templates
12. 📥 **Import** — SD3/HY3 meet result wizard
13. 📱 **Parent View** — Mobile-first parent dashboard

## 💾 Persistence

State is saved to `localStorage` automatically:
- UI preferences (active module, selected swimmer, sidebar state)
- Coach feedback entries
- Achievement likes
- Notification read state

Use the **🔄 Reset Data** button in the sidebar footer to clear all saved state.

## 🚢 Deploy

### Vercel (recommended)
```bash
npm i -g vercel
vercel
```
Or push to GitHub and connect at [vercel.com](https://vercel.com).

### Netlify
```bash
npm i -g netlify-cli
netlify deploy --prod
```
Build command: `npm run build` · Publish directory: `dist`

### Static hosting (any)
```bash
npm run build
# Upload contents of `dist/` folder to any static host
```

## 🛠️ Tech Stack

- **React 18** — UI framework
- **Vite 5** — Build tool & dev server
- **Recharts 2** — Charts & visualizations
- **localStorage** — Client-side persistence
- No backend required for trial — all data is mocked & client-side

## 📝 Next Steps

To turn this into production:
- Add real backend (FastAPI + PostgreSQL per PRS spec)
- Replace mock ROSTER with API calls
- Add authentication (NextAuth, Clerk, Auth0)
- Add real SD3/HY3 parser
- Train real AI models (forecasting, classification)
