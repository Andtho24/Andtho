import { useState } from 'react';
import { LogIn } from 'lucide-react';
import { Modal } from './ui';

/** Admin-innlogging mot Supabase (e-post og passord). */
export default function LoginModal({ onClose, onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onLogin(email.trim(), password);
    } catch (err) {
      setError(err.message || 'Could not sign in.');
      setBusy(false);
    }
  };

  return (
    <Modal onClose={onClose} labelledBy="login-title" maxWidth="max-w-md">
      <form onSubmit={submit} className="px-5 py-6 sm:px-7">
        <h2 id="login-title" className="pr-12 font-display text-2xl font-bold text-white">
          Admin sign-in
        </h2>
        <p className="mt-1 text-[15px] text-slate-400">Sign in with your Supabase user to edit the log.</p>
        <div className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="label">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field"
              required
            />
          </div>
          <div>
            <label htmlFor="login-password" className="label">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="field"
              required
            />
          </div>
        </div>
        {error && (
          <p className="mt-4 text-sm text-rose-300" role="alert">
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="btn-ghost">
            Cancel
          </button>
          <button type="submit" disabled={busy || !email || !password} className="btn-primary">
            <LogIn size={17} /> {busy ? 'Signing in …' : 'Sign in'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
