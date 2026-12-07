import { CASES } from '../../data/cases';
import { CAST } from '../../data/hotel';
import { nextReward, performanceLine, verdictTitle } from '../../engine/praise';
import { rankFor, starsFor } from '../../engine/scoring';
import type { CaseDef } from '../../engine/types';
import { Art, Portrait } from '../components/Art';
import { DecoRule, Snow, Stars, TopBar } from '../components/Common';
import { navigate, progressOf, restartCase, useStore } from '../store';

export function VerdictScreen({ c }: { c: CaseDef }) {
  useStore();
  const p = progressOf(c);
  const score = p.score ?? 0;
  const next = CASES[CASES.indexOf(c) + 1];
  const feat = performanceLine({ ...p, lies: p.broken.length, clues: p.discovered.length });
  // Les blocs arrivent en file, un toutes les 300 ms ; ce qui attend le joueur vient en dernier.
  let rank = 0;
  const i = () => ({ '--i': rank++ });
  return (
    <main class="screen verdict-screen">
      <TopBar title={verdictTitle(c.number, score, p.checks)} sub={c.title} onBack={() => navigate({ screen: 'affaires' })} />
      <article class="panel paper verdict file" data-testid="verdict">
        <div class="verdict-head" style={i()}>
          <Portrait id={c.culprit} size="l" />
          <div>
            <span class="stamp stamp-static">Coupable</span>
            <h2>{CAST[c.culprit]!.name}</h2>
          </div>
        </div>
        {c.confession.map((t) => (
          <p class="confession" style={i()}>{t}</p>
        ))}
        <div class="score" style={i()}>
          <Stars n={starsFor(score)} />
          <strong data-testid="score">{score} / 100</strong>
          <span class="rank">{rankFor(score)}</span>
        </div>
        <p class="feat" data-testid="exploit" style={i()}>{feat}</p>
        <dl class="stats" style={i()}>
          <div><dt>Contestations ratées</dt><dd>{p.wrongContests}</dd></div>
          <div><dt>Vérifications</dt><dd>{p.checks}</dd></div>
          <div><dt>Relectures</dt><dd>{p.hints}</dd></div>
          <div><dt>Fausses accusations</dt><dd>{p.wrongAccusations}</dd></div>
        </dl>
        {c.epilogue.map((t) => (
          <p class="epilogue" style={i()}>{t}</p>
        ))}
        <p class="reward" data-testid="suite" style={i()}>{nextReward(score, next ? next.title : null)}</p>
        <div class="row wrap">
          {next ? (
            <button class="btn btn-plaque" data-testid="affaire-suivante" onClick={() => navigate({ screen: 'briefing', caseId: next.id })}>
              Nuit suivante : {next.title}
            </button>
          ) : (
            <button class="btn btn-plaque" data-testid="epilogue" onClick={() => navigate({ screen: 'fin' })}>
              Épilogue
            </button>
          )}
          <button class="btn btn-carton" onClick={() => (restartCase(c), navigate({ screen: 'briefing', caseId: c.id }))}>
            Rejouer l'affaire
          </button>
        </div>
      </article>
    </main>
  );
}

export function EndScreen() {
  const { data } = useStore();
  const total = CASES.reduce((s, c) => s + (data.best[c.id] ?? 0), 0);
  return (
    <main class="screen end-screen" data-testid="fin">
      <Art name="fin" hue={45} label="L'aube sur le Grand Hôtel Céleste" class="title-bg" eager />
      <div class="title-veil" />
      <Snow count={18} />
      <div class="end-content panel paper">
        <h1 class="title-logo small"><span>KEV</span><span class="title-logo-gold">ALIBI</span></h1>
        <DecoRule />
        <p>Trois nuits, trois coupables. L'Étoile de Céleste a quitté la montagne, et le Grand Hôtel garde ses secrets.</p>
        <p class="score"><strong>{total} / 300</strong> <span class="rank">{rankFor(total / 3)}</span></p>
        <p class="muted small">Un jeu original de la collection Kevin Creations. Écriture, code, musique procédurale et énigmes vérifiées par solveur.</p>
        <button class="btn btn-plaque" onClick={() => navigate({ screen: 'titre' })}>Retour au titre</button>
      </div>
    </main>
  );
}
