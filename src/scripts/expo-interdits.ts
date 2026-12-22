// Expo 2028, « Malmenez le logo » : un bouton = une interdiction de la charte. L'attribut
// data-essai du logo déclenche la déformation (CSS), le tampon tombe, puis tout revient en place.
const banc = document.querySelector<HTMLElement>('[data-interdits]');
const logo = banc?.querySelector<SVGElement>('[data-logo]');
const bilan = banc?.querySelector<HTMLElement>('[data-bilan]');

if (banc && logo && bilan) {
  const boutons = [...banc.querySelectorAll<HTMLButtonElement>('button[data-essai]')];
  const faits = new Set<string>();
  let retour = 0;

  const remettre = () => {
    delete logo.dataset.essai;
    banc.classList.remove('est-tamponne');
  };

  boutons.forEach((bouton) => {
    bouton.addEventListener('click', () => {
      const essai = bouton.dataset.essai;
      if (!essai) return;
      clearTimeout(retour);
      remettre();
      void banc.offsetWidth; // le tampon retombe à chaque essai
      logo.dataset.essai = essai;
      banc.classList.add('est-tamponne');
      bouton.classList.add('est-fait');
      faits.add(essai);
      bilan.textContent =
        faits.size === boutons.length
          ? `${faits.size} sur ${boutons.length} : vous connaissez la charte !`
          : `${faits.size} sur ${boutons.length}`;
      retour = window.setTimeout(remettre, 2200);
    });
  });
}
