/**
 * Parcours complet de l'appli Android de KEVALIBI sur un vrai Android (émulateur de la CI ou
 * téléphone branché en USB) : installation, démarrage, polices embarquées, pont natif, réglages,
 * première affaire au doigt (briefing, fouille d'une pièce, indice examiné, témoin, contestation),
 * bouton retour à chaque niveau (panneau, pièce, témoin, enquête, affaires, titre), arrière-plan
 * (enquête sauvegardée), paysage, cadence d'images, puis sortie de l'appli.
 *
 * Lancer : npm run mobile:test -- [chemin/vers/app.apk]
 * (APK de debug par défaut : il autorise l'inspection de la WebView par adb)
 */
import { back, check, diag, finish, homeAndBack, inForeground, launch, measureFps, MIN_FPS, rotate, sh, shot, sleep, tapOn, until, VERSION } from './android-kit.mjs';

const APK = process.argv[2] || 'android/app/build/outputs/apk/debug/app-debug.apk';
const route = (page) => page.evaluate(() => window.__kevalibi.route());

let error = null;
try {
  const t0 = Date.now();
  const page = await launch(APK);
  await until(page, 'le jeu démarre', () => window.__kevalibi?.route().screen === 'titre' && !!document.querySelector('[data-testid=jouer]'), 30000);
  check(true, `appli ouverte et écran titre affiché en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  await page.evaluate(() => Promise.all(['20px Limelight', '600 20px "Cormorant Garamond"', '20px "Josefin Sans"'].map((f) => document.fonts.load(f))).then(() => document.fonts.ready)).catch(() => {});
  check(
    await page.evaluate(() => ['Limelight', 'Cormorant Garamond', 'Josefin Sans'].every((n) => [...document.fonts].some((f) => f.family.replace(/"/g, '') === n && f.status === 'loaded'))),
    'polices embarquées chargées (hors ligne)',
  );
  check(await page.evaluate(() => window.Capacitor?.isNativePlatform() && document.documentElement.classList.contains('natif')), 'pont natif Capacitor actif');
  check((await sh('logcat -d -s Capacitor/Console:*')).includes(`KEVALIBI natif prêt v${VERSION}`), `plugin App branché (journal : « natif prêt v${VERSION} »)`);
  check(await page.evaluate(() => !navigator.serviceWorker?.controller), "pas de service worker dans l'appli (fichiers déjà embarqués)");
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'portrait : aucun débordement horizontal');
  await shot('1-titre');

  // Réglages au doigt ; le bouton retour ramène au titre.
  await tapOn(page, '[data-testid=reglages]');
  await until(page, 'réglages au toucher', () => window.__kevalibi.route().screen === 'reglages');
  await back();
  if (await until(page, 'retour depuis les réglages : titre', () => window.__kevalibi.route().screen === 'titre', 8000)) check(true, 'retour depuis les réglages : écran titre');
  else await diag('retour depuis les réglages');

  // Première affaire au doigt : liste des affaires, briefing jusqu'à l'enquête.
  const c = await page.evaluate(() => {
    const a = window.__kevalibi.affaires[0];
    const room = a.rooms.find((r) => a.clues.some((k) => k.room === r));
    const lie = a.statements.find((s) => s.lie);
    return { id: a.id, pages: a.briefing.length, room, clue: a.clues.find((k) => k.room === room).id, suspect: lie.speaker, lie: lie.id };
  });
  await tapOn(page, '[data-testid=jouer]');
  await until(page, 'affaires au toucher', () => window.__kevalibi.route().screen === 'affaires');
  await tapOn(page, `[data-testid=affaire-${c.id}]`);
  await until(page, 'briefing au toucher', () => window.__kevalibi.route().screen === 'briefing');
  await shot('2-briefing');
  for (let i = 0; i < c.pages + 4 && (await route(page)).screen === 'briefing'; i++) {
    if (await page.evaluate(() => !!document.querySelector('.typewriter'))) await tapOn(page, '.typewriter');
    await tapOn(page, '[data-testid=briefing-suite]');
    await sleep(400);
  }
  if (!(await until(page, "l'enquête s'ouvre", () => window.__kevalibi.route().screen === 'enquete', 10000))) throw new Error("l'enquête ne s'ouvre pas après le briefing");

  // Fouille d'une pièce et indice examiné au doigt ; le retour ramène au plan.
  await tapOn(page, `[data-testid=piece-${c.room}]`);
  await until(page, 'pièce ouverte au toucher', (r) => window.__kevalibi.route().room === r, 8000, c.room);
  await tapOn(page, `[data-testid=examiner-${c.clue}]`);
  check(await page.waitForFunction((k) => !!document.querySelector(`[data-testid=indice-${k}]`), c.clue, { timeout: 8000 }).then(() => true, () => false), `indice « ${c.clue} » trouvé au doigt`);
  await shot('3-piece');
  await back();
  if (await until(page, 'retour dans une pièce : plan de l’hôtel', () => { const r = window.__kevalibi.route(); return r.screen === 'enquete' && r.tab === 'hotel' && !r.room; }, 8000)) check(true, "retour dans une pièce : plan de l'hôtel");
  else await diag('retour dans une pièce');

  // Témoin au doigt, contestation : le panneau des preuves se ferme au retour, puis la liste des témoins.
  await tapOn(page, '[data-testid=onglet-temoins]');
  await until(page, 'onglet témoins', () => window.__kevalibi.route().tab === 'temoins');
  await tapOn(page, `[data-testid=temoin-${c.suspect}]`);
  await until(page, 'témoin ouvert au toucher', (s) => window.__kevalibi.route().suspect === s, 8000, c.suspect);
  await tapOn(page, `[data-testid=contester-${c.lie}]`);
  await until(page, 'panneau des preuves', () => !!document.querySelector('.sheet[role=dialog]'), 8000);
  await shot('4-contestation');
  await back();
  if (await until(page, 'retour sur le panneau : fermé, témoin toujours là', (s) => !document.querySelector('.sheet') && window.__kevalibi.route().suspect === s, 8000, c.suspect)) check(true, 'retour sur le panneau des preuves : il se ferme, le témoin reste');
  else await diag('retour sur le panneau');
  await back();
  if (await until(page, 'retour sur un témoin : liste des témoins', () => { const r = window.__kevalibi.route(); return r.tab === 'temoins' && !r.suspect; }, 8000)) check(true, 'retour sur un témoin : liste des témoins');

  const fps = await measureFps(page);
  check(fps >= MIN_FPS, `cadence en enquête : ${fps.toFixed(0)} images/s (minimum ${MIN_FPS} sur l'émulateur sans carte graphique)`);

  // Arrière-plan (bouton accueil) : l'enquête est sauvegardée et retrouvée telle quelle.
  await page.evaluate(() => localStorage.removeItem('kevalibi.save'));
  await homeAndBack();
  await sleep(1500);
  const sauve = await page.evaluate(() => { try { return JSON.parse(localStorage.getItem('kevalibi.save')).currentCase; } catch { return null; } });
  const ici = await route(page);
  if (!check(sauve === c.id && ici.screen === 'enquete' && ici.tab === 'temoins', `après un passage en arrière-plan : enquête sauvegardée (${sauve}) et retrouvée`)) await diag('après accueil');

  // Paysage (téléphone tenu à l'horizontale)
  await rotate(page, 1);
  const land = await page.evaluate(() => {
    const inside = (sel) => { const b = document.querySelector(sel)?.getBoundingClientRect(); return !!b && b.width > 0 && b.left >= -1 && b.right <= innerWidth + 1 && b.top >= -1 && b.bottom <= innerHeight + 1; };
    return { w: innerWidth, h: innerHeight, landscape: innerWidth > innerHeight, overflow: document.documentElement.scrollWidth > innerWidth + 1, retour: inside('[data-testid=retour]'), onglet: inside('[data-testid=onglet-hotel]') };
  });
  check(land.landscape && !land.overflow && land.retour && land.onglet, `paysage : flèche retour et onglets à l'écran (${JSON.stringify(land)})`);
  await shot('5-paysage');
  await rotate(page, 0);

  // Retour : affaires, puis titre (« Reprendre » proposé), puis sortie de l'appli.
  await back();
  if (await until(page, "retour depuis l'enquête : affaires", () => window.__kevalibi.route().screen === 'affaires', 8000)) check(true, "retour depuis l'enquête : liste des affaires");
  await back();
  await until(page, 'retour depuis les affaires : titre', () => window.__kevalibi.route().screen === 'titre', 8000);
  check(await page.evaluate(() => !!document.querySelector('[data-testid=continuer]')), "au titre : « Reprendre » rouvre l'enquête sauvegardée");
  await sleep(800);
  await back();
  await sleep(2500);
  if (!check(!(await inForeground()), "retour depuis le titre : l'appli se ferme")) await diag('retour au titre');
} catch (e) {
  error = e;
}
await finish(error);
