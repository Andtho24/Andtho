import { BookOpen, Gamepad2, Palette, Music, Sparkles } from 'lucide-react';

/* Navn og Twitch-kanal: sjekk at lenken peker til riktig konto */
export const BRAND = 'Andtho';
export const CHANNEL = {
  name: 'Andtho',
  twitch: 'https://www.twitch.tv/andtho',
  twitchLabel: 'twitch.tv/andtho',
};

export const STATUS_ORDER = ['playing', 'completed', 'ongoing', 'planned', 'backlog'];
export const STATUS = {
  playing: { label: 'Now playing' },
  completed: { label: 'Completed' },
  ongoing: { label: 'Endless' },
  planned: { label: 'Upcoming' },
  backlog: { label: 'Wishlist' },
};

export const PLATFORMS = [
  { id: 'PS5', short: 'PS5', family: 'ps' },
  { id: 'PS4', short: 'PS4', family: 'ps' },
  { id: 'PC', short: 'PC', family: 'pc' },
  { id: 'Steam Deck', short: 'Deck', family: 'pc' },
  { id: 'Xbox Series X|S', short: 'Xbox', family: 'xbox' },
  { id: 'Switch 2', short: 'Switch 2', family: 'nintendo' },
  { id: 'Switch', short: 'Switch', family: 'nintendo' },
];
export const FAMILY_COLOR = {
  ps: '#5b8cff',
  xbox: '#3ccf6e',
  nintendo: '#ff5c5c',
  pc: '#cbd5e1',
  other: '#94a3b8',
};
export const platformInfo = (id) =>
  PLATFORMS.find((p) => p.id === id) ?? { id, short: id, family: 'other' };

export const GENRES = [
  'Action-Adventure',
  'Action-RPG',
  'RPG',
  'JRPG',
  'Survival Horror',
  'Horror',
  'Sci-Fi',
  'Open World',
  'Soulslike',
  'Stealth',
  'Platformer',
  'Metroidvania',
  'Narrative Adventure',
  'Interactive Drama',
  'Puzzle',
  'Strategy',
  'Sports',
  'Racing',
  'Shooter',
  'Multiplayer',
];

/* Spillene deles med Thorsno, så eldre norske sjangernavn vises på engelsk. */
const GENRE_EN = { Plattform: 'Platformer', 'Narrativt eventyr': 'Narrative Adventure', 'Interaktivt drama': 'Interactive Drama', Strategi: 'Strategy', Skrekk: 'Horror', Eventyr: 'Adventure' };
export const genreLabel = (g) => GENRE_EN[g] ?? g;

export const STATUS_NOTES = [
  'Platinum hunt',
  'First playthrough',
  'Blind playthrough',
  'New Game+',
  'Trophy cleanup',
  'DLC playthrough',
];

/* De fem faste anmeldelseskriteriene */
export const CRITERIA = [
  { key: 'story', label: 'Story & Characters', icon: BookOpen },
  { key: 'gameplay', label: 'Gameplay & Mechanics', icon: Gamepad2 },
  { key: 'visuals', label: 'Graphics & Visual Style', icon: Palette },
  { key: 'audio', label: 'Sound & Music', icon: Music },
  { key: 'immersion', label: 'Immersion & Overall Impression', icon: Sparkles },
];

/*
 * Endeløse spill (NHL, FC, Fortnite …) blir aldri «ferdige», så de får ingen karakter i de fem
 * kategoriene og er ikke med på topplista. I stedet får de én enkel dom, lagret i ratings.verdict.
 */
export const VERDICTS = [
  { id: 'hooked', label: "Can't stop playing", tone: 'text-emerald-300 ring-emerald-300/40' },
  { id: 'good', label: 'Always a good time', tone: 'text-cyan-200 ring-cyan-300/40' },
  { id: 'friends', label: 'Best with friends', tone: 'text-violet-200 ring-violet-300/40' },
  { id: 'skip', label: 'Not worth the grind', tone: 'text-rose-200 ring-rose-300/40' },
];
export const verdictOf = (g) => (g.status === 'ongoing' && VERDICTS.find((v) => v.id === g.ratings?.verdict)) || null;
/** Titler som nesten alltid er endeløse – brukes bare til et forslag i skjemaet. */
export const looksEndless = (title) =>
  /^(ea sports )?(nhl|fc|fifa|madden|nba 2k|nba|mlb|f1|wwe 2k|pga tour)\b.*\d|fortnite|rocket league|call of duty|warzone|overwatch|apex legends|valorant|counter-?strike|minecraft|helldivers|destiny 2/i.test(String(title || '').trim());

export const SORTS = [
  { id: 'recent', label: 'Newest first' },
  { id: 'score', label: 'Highest score' },
  { id: 'hours', label: 'Most hours' },
  { id: 'release', label: 'Release year' },
  { id: 'title', label: 'Title A–Z' },
];
