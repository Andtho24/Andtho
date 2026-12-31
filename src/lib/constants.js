import { BookOpen, Gamepad2, Palette, Music, Sparkles } from 'lucide-react';

/* Navn og Twitch-kanal: sjekk at lenken peker til riktig konto */
export const BRAND = 'Andtho';
export const CHANNEL = {
  name: 'Andtho',
  twitch: 'https://www.twitch.tv/andtho_',
  twitchLabel: 'twitch.tv/andtho_',
};

export const STATUS_ORDER = ['playing', 'completed', 'planned', 'backlog'];
export const STATUS = {
  playing: { label: 'Now playing' },
  completed: { label: 'Completed' },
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

export const SORTS = [
  { id: 'recent', label: 'Newest first' },
  { id: 'score', label: 'Highest score' },
  { id: 'hours', label: 'Most hours' },
  { id: 'release', label: 'Release year' },
  { id: 'title', label: 'Title A–Z' },
];
