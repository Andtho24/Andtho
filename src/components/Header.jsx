import { Eye, EyeOff, Plus, Twitch } from 'lucide-react';
import { BRAND, CHANNEL } from '../lib/constants';

export const NAV = [
  { id: 'home', label: 'Home', href: '#home' },
  { id: 'games', label: 'All games', href: '#games' },
  { id: 'top', label: 'Top list', href: '#top' },
];
export const VIEW_HASH = { ...Object.fromEntries(NAV.map((n) => [n.id, n.href])), wrapped: '#wrapped' };

/** The wordmark: just «ANDTHO» in Russo One. */
export function BrandMark({ size = 'md' }) {
  return (
    <span className={`font-logo uppercase tracking-[0.06em] text-white ${size === 'lg' ? 'text-2xl' : 'text-xl'}`}>{BRAND}</span>
  );
}

export default function Header({ view, editMode, canEdit, viewerPreview, onTogglePreview, onAdd }) {
  return (
    <header className="site-header sticky top-0 z-30 border-b border-white/[0.06] bg-ink-900/85 backdrop-blur-xl transition-[background-color] duration-700">
      <span className="game-line" aria-hidden="true" />
      <div className="wrap flex h-16 items-center gap-3">
        <a href="#home" className="flex items-center gap-2.5 rounded-lg" aria-label={`${BRAND} – home`}>
          <BrandMark />
        </a>

        <nav className="ml-6 hidden h-full items-center gap-1 md:flex" aria-label="Main menu">
          {NAV.map((n) => {
            const active = view === n.id;
            return (
              <a
                key={n.id}
                href={n.href}
                aria-current={active ? 'page' : undefined}
                className={`relative flex h-full items-center px-3.5 font-display text-[15px] font-semibold transition ${
                  active ? 'text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {n.label}
                <span className={`absolute inset-x-3 bottom-0 h-0.5 rounded-full transition ${active ? 'nav-underline' : 'bg-transparent'}`} />
              </a>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          <a
            href={CHANNEL.twitch}
            target="_blank"
            rel="noopener noreferrer"
            className={`h-10 items-center gap-2 rounded-full bg-[#9146ff] px-4 text-[14.5px] font-semibold text-white shadow-[0_8px_24px_-10px_#9146ff] transition hover:bg-[#a970ff] lg:inline-flex ${
              editMode ? 'hidden' : 'inline-flex'
            }`}
          >
            <Twitch size={17} /> Twitch
          </a>

          {canEdit && (
            <button
              type="button"
              onClick={onTogglePreview}
              aria-pressed={viewerPreview}
              title={viewerPreview ? 'Back to editing' : 'See the site the way viewers see it'}
              className={`inline-flex h-11 items-center gap-2 rounded-lg px-3 text-[15px] font-medium transition ${
                viewerPreview
                  ? 'bg-cyan-400/10 text-cyan-300 ring-1 ring-inset ring-cyan-400/50 hover:bg-cyan-400/15'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              {viewerPreview ? <EyeOff size={17} /> : <Eye size={17} />}
              <span className={viewerPreview ? 'hidden sm:inline' : 'hidden xl:inline'}>{viewerPreview ? 'Exit viewer mode' : 'Viewer mode'}</span>
            </button>
          )}

          {editMode && (
            <button type="button" onClick={onAdd} className="btn-primary admin-fade ml-1 rounded-full px-4 shadow-[0_8px_24px_-10px_rgb(56_189_248)]">
              <Plus size={18} strokeWidth={2.6} />
              <span className="sm:hidden">Add</span>
              <span className="hidden sm:inline">Add game</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile: the menu gets its own row so it is always visible */}
      <nav className="border-t border-white/[0.06] md:hidden" aria-label="Main menu">
        <div className="wrap grid grid-cols-3 gap-1 py-2">
          {NAV.map((n) => {
            const active = view === n.id;
            return (
              <a
                key={n.id}
                href={n.href}
                aria-current={active ? 'page' : undefined}
                className={`relative flex h-11 items-center justify-center whitespace-nowrap rounded-xl px-0.5 text-[13px] font-semibold tracking-tight transition ${
                  active ? 'bg-cyan-400/10 text-cyan-300 ring-1 ring-inset ring-cyan-400/50' : 'text-slate-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                {n.label}
              </a>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
