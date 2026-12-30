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

/** Toutes les dates d'un mois (« 2027-01 »). */
export const joursDuMois = (mois) => {
  const [a, m] = mois.split('-').map(Number);
  return Array.from({ length: new Date(a, m, 0).getDate() }, (_, i) => `${mois}-${deux(i + 1)}`);
};
/** Rang dans la semaine, lundi en premier : 0 = lundi, 6 = dimanche. */
export const rang = (c) => (lire(c).getDay() + 6) % 7;
export const NOMS_JOURS = [...JOURS.slice(1), JOURS[0]];
