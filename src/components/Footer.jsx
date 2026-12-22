import { Database, Download, LogIn, LogOut, RotateCcw, Twitch } from 'lucide-react';
import { BrandMark, NAV } from './Header';
import { CHANNEL } from '../lib/constants';

export default function Footer({ mode, editMode, canEdit, email, storageOk, onBackup, onReset, onDownload, onLeaveAdmin, onLogin, onLogout }) {
  let note = null;
  if (editMode && mode === 'claude') {
    note =
      'The log is shared: everyone who opens the page sees the same one, and only you can edit. Every save is published as a new version of the page.';
  } else if (mode === 'supabase' && editMode) {
    note = `Signed in as admin${email ? ` (${email})` : ''}. Changes are saved to Supabase and everyone sees them right away.`;
  } else if (mode === 'static' && editMode) {
    note =
      'Admin mode: your changes are saved in this browser until you download games.json and upload it to the GitHub repo. Viewers only see what is in the repo.';
  } else if (mode === 'local') {
    note = storageOk
      ? 'Games are saved in this browser (localStorage, and IndexedDB for uploaded covers).'
      : 'This browser does not allow saving here, so changes are lost when the page reloads. Use Backup to keep them.';
  }

  return (
    <footer className="border-t border-white/[0.06] bg-ink-950">
      <div className="wrap grid gap-8 py-10 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
        <div>
          <BrandMark />
          <div className="mt-2 flex flex-wrap gap-x-5 text-[15px]">
            <a href={CHANNEL.twitch} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 py-2.5 text-slate-300 hover:text-cyan-300">
              <Twitch size={16} /> {CHANNEL.twitchLabel}
            </a>
            {NAV.map((n) => (
              <a key={n.id} href={n.href} className="py-2.5 text-slate-400 hover:text-white">
                {n.label}
              </a>
            ))}
          </div>
        </div>

        {editMode && (
          <div className="flex flex-wrap gap-2 md:justify-end">
            {(mode === 'static' || mode === 'local') && (
              <button type="button" onClick={onDownload} className="btn-ghost">
                <Download size={16} /> Download games.json
              </button>
            )}
            <button type="button" onClick={onBackup} className="btn-ghost">
              <Database size={16} /> Backup
            </button>
            {mode === 'static' && (
              <button type="button" onClick={onLeaveAdmin} className="btn-ghost">
                <LogOut size={16} /> Leave admin mode
              </button>
            )}
            {mode === 'supabase' && (
              <button type="button" onClick={onLogout} className="btn-ghost">
                <LogOut size={16} /> Sign out
              </button>
            )}
            {mode === 'local' && (
              <button type="button" onClick={onReset} className="btn-ghost">
                <RotateCcw size={16} /> Reset sample data
              </button>
            )}
          </div>
        )}

        {mode === 'supabase' && !canEdit && (
          <div className="md:justify-self-end">
            <button type="button" onClick={onLogin} className="inline-flex h-10 items-center gap-2 rounded-lg px-2 text-sm text-slate-500 hover:text-slate-300">
              <LogIn size={15} /> Admin sign-in
            </button>
          </div>
        )}

        {note && <p className="text-[13px] text-slate-500 md:col-span-2">{note}</p>}
      </div>
    </footer>
  );
}
