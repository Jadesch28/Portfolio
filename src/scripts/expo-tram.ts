// Trams de l'Expo 2028 : q va de 1 (la voie entre par le bas de l'écran) à −1 (elle sort par le haut).
// Si le tram tient dans l'écran, il arrive, s'arrête au milieu et repart ; sinon (mobile), il passe
// d'un bout à l'autre, à vitesse constante.
import { borner, mouvementReduit, surScroll } from './scroll-loop';

const voies = [...document.querySelectorAll<HTMLElement>('[data-voie]')].flatMap((voie) => {
  const tram = voie.querySelector<HTMLElement>('[data-tram]');
  return tram ? [{ voie, tram, sens: Number(voie.dataset.voie) }] : [];
});

const ARRET = 0.24;

if (voies.length > 0 && !mouvementReduit()) {
  surScroll(({ vw, vh }) => {
    const positions = voies.map(({ voie, tram, sens }) => {
      const r = voie.getBoundingClientRect();
      const q = borner((r.top + r.height / 2 - vh / 2) / ((vh + r.height) / 2), -1, 1);
      const course = (vw + tram.offsetWidth) / 2;
      if (tram.offsetWidth > vw) return -q * sens * course;
      const e = Math.pow(Math.max(0, Math.abs(q) - ARRET) / (1 - ARRET), 1.5);
      return -Math.sign(q) * e * sens * course;
    });
    return () => {
      voies.forEach(({ tram }, i) => {
        tram.style.transform = `translateX(${(positions[i] ?? 0).toFixed(1)}px)`;
      });
    };
  });
}
