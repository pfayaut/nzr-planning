// Installation sur le téléphone, fonctionnement sans Internet et mises à jour automatiques.

let invitation = null;
let prevenir = () => {};
const installee = () => matchMedia('(display-mode: standalone)').matches;

export const installation = {
  possible: () => !!invitation && !installee(),
  surChangement: (f) => (prevenir = f),
  lancer: async () => {
    const i = invitation;
    invitation = null;
    await i?.prompt();
    await i?.userChoice;
  },
};
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  invitation = e;
  prevenir();
});
addEventListener('appinstalled', () => {
  invitation = null;
  prevenir();
});

/**
 * Une nouvelle version publiée arrive toute seule : l'application la cherche à l'ouverture,
 * au retour au premier plan, puis chaque minute, et se recharge quand personne n'est en train de choisir.
 */
export const surveillerMisesAJour = async ({ occupe, avant }) => {
  if (!('serviceWorker' in navigator)) return;
  const essai = ['localhost', '127.0.0.1'].includes(location.hostname) && !location.search.includes('horsligne');
  if (essai) return;

  const dejaLa = !!navigator.serviceWorker.controller;
  let enCours = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!dejaLa || enCours) return;
    enCours = true;
    const recharger = () => {
      if (occupe()) return setTimeout(recharger, 1000);
      avant();
      location.reload();
    };
    recharger();
  });

  const r = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
  const chercher = () => {
    if (!document.hidden && navigator.onLine) r.update().catch(() => {});
  };
  document.addEventListener('visibilitychange', chercher);
  addEventListener('online', chercher);
  setInterval(chercher, 60000);
};
