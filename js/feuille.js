// Panneau qui monte du bas de l'écran. Il suit le doigt et se ferme d'un geste, avec « Retour » ou « Échap ».
const dlg = document.querySelector('#feuille');
const voile = dlg.querySelector('.voile');
const panneau = dlg.querySelector('.panneau');
const zone = dlg.querySelector('.zone');
const calme = matchMedia('(prefers-reduced-motion: reduce)');

const COURBE = 'cubic-bezier(0.16, 1, 0.3, 1)';
let minuterie = 0;
let apresFermeture = null;
let enFermeture = false;

const bouger = (y, duree) => {
  const t = calme.matches ? 1 : duree;
  panneau.style.transition = t ? `transform ${t}ms ${COURBE}` : 'none';
  voile.style.transition = t ? `opacity ${t}ms ease-out` : 'none';
  panneau.style.transform = `translateY(${y}px)`;
  voile.style.opacity = String(Math.max(0, 1 - Math.max(0, y) / (panneau.offsetHeight || 1)));
};

export const estOuverte = () => dlg.open && !enFermeture;

const finir = () => {
  const f = apresFermeture;
  apresFermeture = null;
  f?.();
};

export const ouvrir = (html, { rubrique = 'violet', enFermant } = {}) => {
  clearTimeout(minuterie);
  enFermeture = false;
  // Rouvert avant la fin de la fermeture : on termine d'abord le panneau d'avant.
  finir();
  apresFermeture = enFermant ?? null;
  dlg.dataset.rubrique = rubrique;
  zone.innerHTML = html;
  zone.scrollTop = 0;
  if (!dlg.open) {
    dlg.showModal();
    bouger(panneau.offsetHeight, 0);
    panneau.getBoundingClientRect();
  }
  bouger(0, 300);
  zone.querySelector('[data-focus]')?.focus({ preventScroll: true });
};

/** Remplace le contenu sans fermer : le nouveau arrive du côté où l'on va. */
export const changer = (html, sens = 1) => {
  const avant = zone.offsetHeight;
  zone.innerHTML = html;
  zone.scrollTop = 0;
  const apres = zone.offsetHeight;
  if (!calme.matches) {
    if (avant !== apres) zone.animate([{ height: `${avant}px` }, { height: `${apres}px` }], { duration: 260, easing: COURBE });
    zone.firstElementChild?.animate(
      [{ opacity: 0, transform: `translateX(${sens * 36}px)` }, { opacity: 1, transform: 'none' }],
      { duration: 260, easing: COURBE },
    );
  }
  zone.querySelector('[data-focus]')?.focus({ preventScroll: true });
};

export const fermer = () => {
  if (!dlg.open || enFermeture) return;
  enFermeture = true;
  bouger(panneau.offsetHeight, 220);
  minuterie = setTimeout(() => {
    dlg.close();
    terminer();
  }, calme.matches ? 0 : 200);
};

dlg.addEventListener('cancel', (e) => {
  if (!e.cancelable) return;
  e.preventDefault();
  fermer();
});
// Le navigateur peut annoncer la fermeture très tard : on termine nous-mêmes, une seule fois.
const terminer = () => {
  if (dlg.open) return;
  clearTimeout(minuterie);
  enFermeture = false;
  zone.innerHTML = '';
  finir();
};
dlg.addEventListener('close', terminer);

/* Le geste : la position suit le doigt, puis la feuille finit sa course toute seule. */
let g = null;
const positionActuelle = () => new DOMMatrixReadOnly(getComputedStyle(panneau).transform).m42;

panneau.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || !e.target.closest('.poignee, .tete-feuille') || e.target.closest('button')) return;
  // Une feuille en train de se fermer se rattrape au vol.
  clearTimeout(minuterie);
  enFermeture = false;
  const y = positionActuelle();
  g = { id: e.pointerId, depart: e.clientY - y, y, temps: e.timeStamp, vitesse: 0 };
  panneau.setPointerCapture(e.pointerId);
  bouger(y, 0);
});
panneau.addEventListener('pointermove', (e) => {
  if (!g || e.pointerId !== g.id) return;
  const brut = e.clientY - g.depart;
  const y = brut < 0 ? brut * 0.15 : brut;
  const dt = e.timeStamp - g.temps;
  if (dt > 0) g.vitesse = 0.6 * ((y - g.y) / dt) + 0.4 * g.vitesse;
  Object.assign(g, { y, temps: e.timeStamp });
  bouger(y, 0);
});
const lacher = (e) => {
  if (!g || e.pointerId !== g.id) return;
  const { y, vitesse } = g;
  g = null;
  if (e.type === 'pointerup' && (y > panneau.offsetHeight * 0.4 || (vitesse > 0.5 && y > 12))) fermer();
  else bouger(0, 260);
};
panneau.addEventListener('pointerup', lacher);
panneau.addEventListener('pointercancel', lacher);
