// Livret de la charte Expo 2028 (≥ 760 px). `tournees` = nombre de feuilles déjà tournées.
// On tourne avec les boutons, les flèches du clavier, ou en tirant la page à la souris ou au doigt.
import { borner, mouvementReduit } from './scroll-loop';

const livret = document.querySelector<HTMLElement>('[data-livret]');
const bloc = livret?.querySelector<HTMLElement>('[data-feuilles]');

if (livret && bloc) {
  const feuilles = [...bloc.querySelectorAll<HTMLElement>('[data-feuille]')];
  const faces = [...bloc.querySelectorAll<HTMLElement>('[data-face]')];
  const position = livret.querySelector<HTMLElement>('[data-position]');
  const reculer = livret.querySelector<HTMLElement>('[data-reculer]');
  const avancer = livret.querySelector<HTMLElement>('[data-avancer]');
  const large = window.matchMedia('(min-width: 760px)');
  const n = feuilles.length;
  let tournees = 0;
  let touche = false;

  const poser = () => {
    feuilles.forEach((f, i) => {
      const tournee = i < tournees;
      f.style.setProperty('--angle', tournee ? '-180deg' : '0deg');
      f.style.setProperty('--z', String(tournee ? i + 1 : n - i));
    });
    // Fermé, le livret (une seule page) est centré ; ouvert, c'est la reliure qui l'est.
    bloc.style.setProperty('--dx', tournees === 0 ? '-25%' : tournees === n ? '25%' : '0%');

    // Seules les pages visibles restent accessibles au clavier et aux lecteurs d'écran.
    const gauche = tournees * 2 - 1;
    faces.forEach((face, i) => {
      face.inert = large.matches && i !== gauche && i !== gauche + 1;
    });
    if (position) {
      position.textContent =
        tournees === 0
          ? 'couverture'
          : tournees === n
            ? 'fin, page 16'
            : `pages ${gauche + 1} et ${gauche + 2} sur ${faces.length}`;
    }
    reculer?.setAttribute('aria-disabled', String(tournees === 0));
    avancer?.setAttribute('aria-disabled', String(tournees === n));
  };

  const aller = (cible: number) => {
    tournees = borner(cible, 0, n);
    poser();
  };

  const tourner = (sens: number) => {
    touche = true;
    aller(tournees + sens);
  };

  reculer?.addEventListener('click', () => tourner(-1));
  avancer?.addEventListener('click', () => tourner(1));
  livret.addEventListener('keydown', (e) => {
    if (!large.matches || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault();
    tourner(e.key === 'ArrowRight' ? 1 : -1);
  });

  // Tirer une page : la moitié touchée décide de la feuille et du sens.
  let tirage: { x: number; sens: 1 | -1; feuille: HTMLElement; avance: number } | undefined;
  let aTire = false;

  bloc.addEventListener('pointerdown', (e) => {
    aTire = false;
    if (!large.matches || e.button !== 0) return;
    const r = livret.getBoundingClientRect();
    const sens =
      tournees === 0 ? 1 : tournees === n ? -1 : e.clientX > r.left + r.width / 2 ? 1 : -1;
    const feuille = feuilles[sens === 1 ? tournees : tournees - 1];
    if (feuille) tirage = { x: e.clientX, sens, feuille, avance: 0 };
  });

  window.addEventListener('pointermove', (e) => {
    if (!tirage) return;
    const dx = (tirage.x - e.clientX) * tirage.sens;
    if (!aTire && Math.abs(dx) < 8) return;
    aTire = true;
    touche = true;
    bloc.classList.add('est-tiree');
    tirage.avance = borner(dx / (bloc.offsetWidth * 0.7));
    const angle = tirage.sens === 1 ? -180 * tirage.avance : -180 + 180 * tirage.avance;
    tirage.feuille.style.setProperty('--angle', `${angle.toFixed(1)}deg`);
    tirage.feuille.style.setProperty('--z', String(n + 1));
  });

  const lacher = () => {
    if (!tirage) return;
    const { sens, avance } = tirage;
    tirage = undefined;
    bloc.classList.remove('est-tiree');
    if (aTire) aller(avance > 0.22 ? tournees + sens : tournees);
  };
  window.addEventListener('pointerup', lacher);
  window.addEventListener('pointercancel', lacher);

  // Une page tirée n'est pas un clic : ne pas ouvrir la visionneuse.
  bloc.addEventListener(
    'click',
    (e) => {
      if (!aTire) return;
      e.preventDefault();
      e.stopPropagation();
      aTire = false;
    },
    true,
  );
  bloc.addEventListener('dragstart', (e) => e.preventDefault());
  large.addEventListener('change', poser);
  poser();

  // À la première apparition, la couverture s'ouvre toute seule : on comprend que ça se feuillette.
  if (!mouvementReduit() && 'IntersectionObserver' in window) {
    const vu = new IntersectionObserver(
      ([entree]) => {
        if (!entree?.isIntersecting) return;
        vu.disconnect();
        setTimeout(() => {
          if (!touche && large.matches) aller(1);
        }, 1100);
      },
      { threshold: 0.6 },
    );
    vu.observe(livret);
  }
}
