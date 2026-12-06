# Healthy Life (Frontend)

Angular 21 frontend for the Healthy Life graduation project: workouts, nutrition, water, sleep, cardio, profile and settings, with English/Arabic (RTL) and light/dark themes.

## Requirements
- Node.js and npm (the project uses npm, see `packageManager` in `package.json`)

## Run
```bash
npm install
npm start          # dev server, http://localhost:4200
npm run build      # production build into dist/
npm test           # unit tests (Vitest, jsdom)
```
To run the tests once without watch mode: `npx ng test --watch=false`

## Pages (routes)
- Auth, no sidebar: `/login`, `/register`, `/forgot-password`, `/complete-profile`
- With sidebar: `/dashboard`, `/profile`, `/settings`, `/workouts`, `/nutrition`, `/water-tracker`, `/sleep`, `/cardio`
- Workout splits: Bro Split, Push/Pull/Legs, Upper/Lower, Arnold Split, Anterior/Posterior

The exact route paths are in `src/app/app.routes.ts`.

## Folder map
- `src/app/pages/` one folder per page (component, template, styles, spec)
- `src/app/layout/` shared layout with the sidebar
- `src/app/services/translation.service.ts` English/Arabic texts, language and RTL
- `src/index.html` page metadata and the small script that restores the saved theme before the app starts
- `src/styles.css` global design tokens (`--hl-*` variables), light and dark

## Current data status
There is no backend connection yet. Data is kept in the browser (`localStorage`), so it is per browser, not per account:
- `healthyLifeRegistration`, `healthyLifeProfile`, `healthyLifeGoals`: sign-up details, profile and goals
- `healthyLifeSettings`: theme and language
- `healthy-life-sleep-records`, `healthyLifeWaterEntries_<date>`: sleep and water logs
- workout "Done" progress per split page

Forgot-password runs in demo mode (`demoMode` in `forgot-password.ts`) until the real API is connected. Login has no sign-in logic yet.
