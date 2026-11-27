import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { audio } from '../../audio/audio';
import { getState, useStore } from '../store';
import { Icon } from './Icons';

/** Texte tapé à la machine. Un toucher l'affiche en entier. */
export function Typewriter({ text, onDone }: { text: string; onDone?: () => void }) {
  const speed = getState().data.settings.textSpeed;
  const reduce = getState().data.settings.reduceMotion;
  const cps = speed === 'lente' ? 35 : speed === 'normale' ? 70 : Infinity;
  const [n, setN] = useState(cps === Infinity || reduce ? text.length : 0);
  const done = n >= text.length;
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    setN(cps === Infinity || reduce ? text.length : 0);
  }, [text]);

  useEffect(() => {
    if (done) {
      doneRef.current?.();
      return;
    }
    const id = setTimeout(() => {
      setN((x) => Math.min(text.length, x + 2));
      if (n % 6 === 0) audio.play('touche');
    }, 2000 / cps);
    return () => clearTimeout(id);
  }, [n, done, text]);

  return (
    <p class="typewriter" onClick={() => setN(text.length)}>
      <span>{text.slice(0, n)}</span>
      <span class="typewriter-rest" aria-hidden="true">{text.slice(n)}</span>
    </p>
  );
}

export function Toasts() {
  const { toasts } = useStore();
  return (
    <div class="toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} class={`toast toast-${t.tone}`} data-testid="toast">
          {t.text}
        </div>
      ))}
    </div>
  );
}

/** Neige qui tombe derrière l'interface. Peu d'éléments : légère sur mobile. */
export function Snow({ count = 28 }: { count?: number }) {
  const { data } = useStore();
  const flakes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: (i * 37) % 100,
        delay: -((i * 1.7) % 12),
        dur: 9 + ((i * 13) % 9),
        size: 2 + ((i * 7) % 4),
        drift: ((i % 5) - 2) * 14,
      })),
    [count],
  );
  if (data.settings.reduceMotion) return null;
  return (
    <div class="snow" aria-hidden="true">
      {flakes.map((f, i) => (
        <i
          key={i}
          style={{
            left: `${f.left}%`,
            width: `${f.size}px`,
            height: `${f.size}px`,
            animationDelay: `${f.delay}s`,
            animationDuration: `${f.dur}s`,
            '--drift': `${f.drift}px`,
          }}
        />
      ))}
    </div>
  );
}

export function Sheet({
  title,
  onClose,
  children,
  testid,
}: {
  title: string;
  onClose: () => void;
  children: ComponentChildren;
  testid?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('button, [tabindex]')?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, []);
  return (
    <div class="sheet-backdrop" onClick={onClose}>
      <div
        class="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        ref={ref}
        data-testid={testid}
        onClick={(e) => e.stopPropagation()}
      >
        <header class="sheet-head">
          <h2>{title}</h2>
          <button class="btn-icon" onClick={onClose} aria-label="Fermer">
            ✕
          </button>
        </header>
        <div class="sheet-body">{children}</div>
      </div>
    </div>
  );
}

/** Petit conseil de l'inspecteur, affiché pendant la première affaire. */
export function Tip({ children }: { children: ComponentChildren }) {
  return (
    <aside class="tip" role="note">
      <span class="tip-mark" aria-hidden="true">✦</span>
      <p>{children}</p>
    </aside>
  );
}

export function Stars({ n, of = 3 }: { n: number; of?: number }) {
  return (
    <span class="stars" aria-label={`${n} étoile${n > 1 ? 's' : ''} sur ${of}`}>
      {Array.from({ length: of }, (_, i) => (
        <span class={i < n ? 'star on' : 'star'}>
          <Icon name="etoile" size={18} />
        </span>
      ))}
    </span>
  );
}

export function DecoRule() {
  return (
    <div class="deco-rule" aria-hidden="true">
      <span />
      <i>◆</i>
      <span />
    </div>
  );
}

export function TopBar({ title, sub, onBack, right }: { title: string; sub?: string; onBack?: () => void; right?: ComponentChildren }) {
  return (
    <header class="topbar">
      {onBack ? (
        <button class="btn-icon" onClick={onBack} aria-label="Retour" data-testid="retour">
          <Icon name="retour" />
        </button>
      ) : (
        <span class="btn-icon-spacer" />
      )}
      <div class="topbar-title">
        <h1>{title}</h1>
        {sub && <small>{sub}</small>}
      </div>
      {right ?? <span class="btn-icon-spacer" />}
    </header>
  );
}
