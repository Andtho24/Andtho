# Andtho

Game log for the Twitch channel **Andtho** – an English version of the Thorsno site
(the game log at thorsno.no), with a text logo and without the trophy shelf, mini games and overlay.

- **Same data as Thorsno.** `public/supabase-config.json` points to the same Supabase project, so games
  added or edited on either site show up on both. Sign in with the same admin user (footer › Admin sign-in,
  or add `#admin` to the address).
- **Pages:** Home (now playing, next up, stats), All games, Top list, and Wrapped (from 2027).
- **Hosting:** GitHub Pages via `.github/workflows/deploy.yml` (Settings › Pages › Source: GitHub Actions).

## Development

```bash
npm ci
npm run dev      # local dev server
npm run build    # single-file build in dist/
```
