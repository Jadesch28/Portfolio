// Expo 2028 : p = progression dans la scène (0 → 1). Le symbole se trace, le 5 puis le 2 passent en
// rouge, l'année défile de 1958 à 2028, puis le symbole grandit jusqu'au motif de l'affiche.
import { borner, mouvementReduit, surScroll } from './scroll-loop';

const scene = document.querySelector<HTMLElement>('[data-expo-symbole]');
const stage = scene?.querySelector<HTMLElement>('.stage');

if (scene && stage && !mouvementReduit()) {
  const un = (s: string) => scene.querySelector<SVGElement>(s);
  const axe = (id: string) => un(`[data-axe="${id}"]`);
  const mot = (id: string) => un(`[data-mot="${id}"]`);
  const motif = un('[data-motif]');
  const symbole = un('[data-symbole]');
  const guides = un('[data-guides]');
  const cinq = un('[data-chiffre="cinq"]');
  const deux = un('[data-chiffre="deux-rouge"]');
  const annee = scene.querySelector<HTMLElement>('[data-annee]');
  const etapes = [...scene.querySelectorAll<HTMLElement>('[data-etape]')];

  // Le symbole dans son carré, puis à la taille du motif de l'affiche (échelle x, échelle y, x, y).
  const DEPART = [7.702, 7.702, 95.3, 347.1] as const;
  const ARRIVEE = [16.821, 14.6186, -399.865, -104.983] as const;
  // Du bleu au jaune en passant par le rouge et l'orange de la charte (le mélange direct est gris).
  const COULEURS = [
    [0, 48, 73],
    [214, 40, 40],
    [247, 127, 0],
    [252, 191, 73],
  ];

  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const sortie = (t: number) => 1 - Math.pow(1 - t, 3);
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;

  const traces = [
    { id: 'barre', de: 0.04, a: 0.1 },
    { id: 'deux', de: 0.08, a: 0.18 },
    { id: 'haut', de: 0.17, a: 0.23 },
    { id: 'bas', de: 0.22, a: 0.28 },
  ].map((t) => ({ ...t, axe: axe(t.id), trait: un(`[data-trait="${t.id}"]`) }));

  // Arrivée des textes de l'affiche : décalage de départ en points.
  const mots = [
    { el: mot('exposition'), de: 0.8, x: -1250, y: 0 },
    { el: mot('universelle'), de: 0.82, x: 1250, y: 0 },
    { el: mot('annee'), de: 0.845, x: 320, y: 0 },
    { el: mot('dates'), de: 0.86, x: -420, y: 0 },
    { el: mot('bruxelles'), de: 0.88, x: 0, y: 320 },
    { el: mot('logo'), de: 0.9, x: 0, y: 320 },
  ];

  let derniere = -1;

  surScroll(({ vh }) => {
    const rect = scene.getBoundingClientRect();
    const distance = rect.height - stage.offsetHeight;
    // Hors de l'écran, p reste borné à 0 ou 1 : un seul calcul puis plus rien.
    const p = distance > 0 && vh > 0 ? borner(-rect.top / distance) : 0;
    if (p === derniere) return;
    derniere = p;
    const seg = (de: number, a: number) => borner((p - de) / (a - de));

    return () => {
      guides?.style.setProperty('stroke-dashoffset', String(1 - seg(0, 0.12)));
      guides?.style.setProperty('opacity', String(1 - seg(0.6, 0.64)));

      traces.forEach((t) => {
        const e = seg(t.de, t.a);
        t.axe?.style.setProperty('stroke-dashoffset', String(1 - ease(e)));
        // Tracé terminé : plus de masque (il coûterait cher une fois agrandi).
        if (e < 1) t.trait?.setAttribute('mask', `url(#expo-${t.id})`);
        else t.trait?.removeAttribute('mask');
      });

      // Pendant qu'un chiffre est en rouge, le reste du symbole s'efface un peu.
      const retrait = seg(0.31, 0.35) - seg(0.6, 0.64);
      symbole?.style.setProperty('opacity', String(1 - 0.78 * retrait));
      axe('cinq')?.style.setProperty('stroke-dashoffset', String(1 - ease(seg(0.32, 0.4))));
      cinq?.style.setProperty('opacity', String(1 - seg(0.44, 0.48)));
      axe('deux-rouge')?.style.setProperty('stroke-dashoffset', String(1 - ease(seg(0.48, 0.56))));
      deux?.style.setProperty('opacity', String(1 - seg(0.6, 0.64)));
      [cinq, deux].forEach((el, i) => {
        const visible = i ? p > 0.48 && p < 0.64 : p > 0.32 && p < 0.48;
        el?.style.setProperty('visibility', visible ? 'visible' : 'hidden');
      });
      if (annee) annee.textContent = String(Math.round(mix(1958, 2028, ease(seg(0.43, 0.55)))));

      const z = ease(seg(0.65, 0.83));
      const m = DEPART.map((v, i) => mix(v, ARRIVEE[i] ?? v, z).toFixed(3));
      motif?.setAttribute('transform', `matrix(${m[0]} 0 0 ${m[1]} ${m[2]} ${m[3]})`);
      scene.style.setProperty('--z', (1 - z).toFixed(4));
      const teinte = seg(0.67, 0.82) * (COULEURS.length - 1);
      const de = COULEURS[Math.floor(teinte)] ?? [];
      const vers = COULEURS[Math.ceil(teinte)] ?? de;
      const c = de.map((v, i) => Math.round(mix(v, vers[i] ?? v, teinte % 1)));
      motif?.style.setProperty('fill', `rgb(${c.join(' ')})`);

      mots.forEach(({ el, de, x, y }) => {
        const reste = 1 - sortie(seg(de, de + 0.065));
        el?.setAttribute(
          'transform',
          `translate(${(x * reste).toFixed(1)} ${(y * reste).toFixed(1)})`,
        );
      });
      scene.classList.toggle('est-collee', p > 0.965);

      const active = p < 0.29 ? 0 : p < 0.46 ? 1 : p < 0.65 ? 2 : 3;
      etapes.forEach((el, i) => el.classList.toggle('est-active', i === active));
    };
  });
}
