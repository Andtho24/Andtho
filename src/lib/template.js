/*
 * Malen for den publiserte siden. Brukes både av byggeskriptet
 * (scripts/assemble.mjs) og av siden selv når den lagrer en ny versjon:
 * spillene og spillpoolen ligger som JSON i <script id="thorsno-data">, og koden ligger
 * i <style id="app-css"> og <script id="app-js">.
 */
export const HEAD = `<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Andtho</title>
<meta name="claude:search" content="Andtho is the game log of the Twitch streamer Andtho: what is being played now, completed games with scores in five categories, a top list and a yearly Wrapped." />
<meta name="theme-color" content="#0b0f14" />
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='#0b1220'/%3E%3Ctext x='32' y='46' text-anchor='middle' font-family='Russo One,Arial Black,sans-serif' font-size='40' fill='#22d3ee'%3EA%3C/text%3E%3C/svg%3E" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700&family=Plus+Jakarta+Sans:wght@600;700;800&family=Russo+One&display=swap" rel="stylesheet" />`;

const LOADING =
  '<p style="margin:0;padding:24px;font:16px/1.5 system-ui,sans-serif;color:#94a3b8;background:#0b0f14;min-height:100vh">Loading Andtho …</p>';

const SCRIPT_END = '</' + 'script>';

export const dataJson = (games, pool = [], trophies = []) => JSON.stringify({ version: 2, games, pool, trophies }).replace(/</g, '\\u003c');

export function pageHtml({ css, js, games, pool = [], trophies = [] }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
${HEAD}
<style id="app-css">${css}</style>
</head>
<body>
<div id="root">${LOADING}</div>
<script type="application/json" id="thorsno-data">${dataJson(games, pool, trophies)}${SCRIPT_END}
<script type="module" id="app-js">${js}${SCRIPT_END}
<script src="https://andtho24.github.io/hub/bar.js" defer>${SCRIPT_END}
</body>
</html>
`;
}
