// Dates en français, sans dépendre des réglages du téléphone.
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const JOURS_COURTS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

const deux = (n) => String(n).padStart(2, '0');
export const cle = (d) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
export const lire = (c) => {
  const [a, m, j] = c.split('-').map(Number);
  return new Date(a, m - 1, j);
};
export const estDate = (c) => /^\d{4}-\d{2}-\d{2}$/.test(c) && cle(lire(c)) === c;
export const aujourdhui = () => cle(new Date());
export const majuscule = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const jourDuMois = (d) => (d.getDate() === 1 ? '1er' : String(d.getDate()));

/** « dimanche 27 décembre », avec l'année si demandée. */
export const longue = (c, annee = false) => {
  const d = lire(c);
  return `${JOURS[d.getDay()]} ${jourDuMois(d)} ${MOIS[d.getMonth()]}${annee ? ` ${d.getFullYear()}` : ''}`;
};
/** « 25 décembre 2026 » */
export const sansJour = (c) => {
  const d = lire(c);
  return `${jourDuMois(d)} ${MOIS[d.getMonth()]} ${d.getFullYear()}`;
};
/** « dim. 27 déc. » */
export const courte = (c) => {
  const d = lire(c);
  return `${JOURS_COURTS[d.getDay()]} ${jourDuMois(d)} ${MOIS_COURTS[d.getMonth()]}`;
};
export const morceaux = (c) => {
  const d = lire(c);
  return { jour: JOURS_COURTS[d.getDay()], numero: d.getDate(), mois: MOIS_COURTS[d.getMonth()] };
};
/** « décembre 2026 » à partir de « 2026-12 » */
export const moisLong = (m) => {
  const [a, n] = m.split('-').map(Number);
  return `${MOIS[n - 1]} ${a}`;
};

/** Les jours de programmation à venir, aujourd'hui compris : 0 = dimanche, 1 = lundi. */
export const prochainsJours = (jours, semaines) => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  const dates = [];
  while (dates.length < jours.length * semaines) {
    if (jours.includes(d.getDay())) dates.push(cle(d));
    d.setDate(d.getDate() + 1);
  }
  return dates;
};
/** Les mêmes jours sur tout un mois (« 2027-01 »), sans ceux qui sont passés. */
export const joursDuMois = (jours, mois) => {
  const [a, m] = mois.split('-').map(Number);
  const dates = [];
  for (const d = new Date(a, m - 1, 1, 12); d.getMonth() === m - 1; d.setDate(d.getDate() + 1)) {
    if (jours.includes(d.getDay()) && cle(d) >= aujourdhui()) dates.push(cle(d));
  }
  return dates;
};
