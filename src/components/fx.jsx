import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

/*
 * Små bevegelseshjelpere for redesignet:
 *  - CountUp: tall som teller opp med en fjær-aktig kurve når de kommer til syne.
 *  - LiquidBar: glødende fremdriftslinje som fylles fra 0 og har en glans som renner.
 *  - withTransition: kjører en tilstandsendring som View Transition (glidende omorganisering),
 *    med vanlig oppdatering som reserve. Alt hopper rett til slutten med «redusert bevegelse».
 */
export const reducedMotion = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

const spring = (t) => 1 - Math.exp(-6.5 * t) * Math.cos(t * 7.5) * (1 - t * 0.15);

export function CountUp({ value, decimals = 0, duration = 1400, format, className = '' }) {
  const target = Number(value) || 0;
  const [shown, setShown] = useState(() => (reducedMotion() ? target : 0));
  const ref = useRef(null);
  const from = useRef(0);
  useEffect(() => {
    if (reducedMotion()) {
      setShown(target);
      return undefined;
    }
    let raf = 0;
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      const t0 = performance.now();
      const a = from.current;
      const tick = (now) => {
        const t = Math.min(1, (now - t0) / duration);
        const v = a + (target - a) * (t >= 1 ? 1 : spring(t));
        setShown(v);
        if (t < 1) raf = requestAnimationFrame(tick);
        else from.current = target;
      };
      raf = requestAnimationFrame(tick);
    };
    const el = ref.current;
    const io = el && 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && start(), { threshold: 0.3 }) : null;
    if (io) io.observe(el);
    else start();
    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
    };
  }, [target, duration]);
  const v = Math.max(0, shown);
  const text = format ? format(v) : v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {text}
    </span>
  );
}

export function LiquidBar({ pct, className = '', tone = 'cyan', label }) {
  const [w, setW] = useState(() => (reducedMotion() ? pct : 0));
  useEffect(() => {
    const id = requestAnimationFrame(() => setW(pct));
    return () => cancelAnimationFrame(id);
  }, [pct]);
  return (
    <span
      className={`liquid-bar ${tone === 'platinum' ? 'liquid-bar-plat' : ''} ${className}`}
      role={label ? 'progressbar' : undefined}
      aria-label={label}
      aria-valuenow={label ? Math.round(pct) : undefined}
      aria-valuemin={label ? 0 : undefined}
      aria-valuemax={label ? 100 : undefined}
    >
      <span className="liquid-fill" style={{ width: `${Math.max(pct > 0 ? 2 : 0, Math.min(100, w))}%` }} />
    </span>
  );
}

export function withTransition(update) {
  if (reducedMotion() || !document.startViewTransition) {
    update();
    return;
  }
  // flushSync gjør at React tegner endringen inne i overgangen.
  document.startViewTransition(() => flushSync(update));
}
