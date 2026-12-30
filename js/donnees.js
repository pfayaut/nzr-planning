// Tout reste dans le téléphone : personnes et programmations.
import { aujourdhui, estDate } from './dates.js';

export const GROUPES = {
  lead: { nom: 'Lead', rubrique: 'turquoise' },
  musiciens: { nom: 'Musiciens', rubrique: 'violet' },
  media: { nom: 'Équipe média', rubrique: 'orange' },
};

export const ROLES = [
  { id: 'lead', groupe: 'lead', nom: 'Lead', question: ['Qui sera', 'lead ?'], deja: 'Déjà lead' },
  { id: 'guitare', groupe: 'musiciens', nom: 'Guitariste', question: ['Qui sera', 'guitariste ?'], deja: 'Déjà à la guitare' },
  { id: 'piano', groupe: 'musiciens', nom: 'Pianiste', question: ['Qui sera', 'pianiste ?'], deja: 'Déjà au piano' },
  { id: 'basse', groupe: 'musiciens', nom: 'Bassiste', question: ['Qui sera', 'bassiste ?'], deja: 'Déjà à la basse' },
  { id: 'batterie', groupe: 'musiciens', nom: 'Batteur', question: ['Qui sera', 'batteur ?'], deja: 'Déjà à la batterie' },
  { id: 'projecteur', groupe: 'media', nom: 'Projecteur', question: ['Qui sera au', 'projecteur ?'], deja: 'Déjà au projecteur' },
  { id: 'photo', groupe: 'media', nom: 'Photographe', question: ['Qui sera', 'photographe ?'], deja: 'Déjà aux photos' },
  { id: 'live', groupe: 'media', nom: 'Opérateur live', question: ['Qui sera', 'opérateur live ?'], deja: 'Déjà au live' },
];
export const rolesDe = (groupe) => ROLES.filter((r) => r.groupe === groupe);
export const role = (id) => ROLES.find((r) => r.id === id);

const CLE = 'nzr-planning';
const vide = () => ({ version: 1, personnes: [], dates: [], programmes: { lead: {}, musiciens: {}, media: {} } });

const charger = () => {
  const d = vide();
  try {
    const lu = JSON.parse(localStorage.getItem(CLE));
    if (!lu) return d;
    for (const p of lu.personnes ?? []) {
      if (p?.id && typeof p.nom === 'string') d.personnes.push({ id: String(p.id), nom: p.nom, roles: (p.roles ?? []).filter(role), absences: (p.absences ?? []).filter(estDate) });
    }
    for (const g of Object.keys(GROUPES)) {
      for (const [date, a] of Object.entries(lu.programmes?.[g] ?? {})) if (estDate(date) && a) d.programmes[g][date] = a;
    }
    // Une date déjà programmée fait toujours partie des dates choisies.
    d.dates = [...new Set([...(lu.dates ?? []).filter(estDate), ...Object.values(d.programmes).flatMap(Object.keys)])];
  } catch {
    /* Contenu illisible : on repart d'une page vide. */
  }
  return d;
};

const donnees = charger();
let siErreur = () => {};
export const surErreur = (f) => (siErreur = f);

const enregistrer = () => {
  try {
    localStorage.setItem(CLE, JSON.stringify(donnees));
  } catch {
    siErreur('Le téléphone n’a pas pu enregistrer. Libérez de la place, puis recommencez.');
  }
};

/* Personnes */
const ordre = new Intl.Collator('fr', { sensitivity: 'base' });
export const personnes = () => [...donnees.personnes].sort((a, b) => ordre.compare(a.nom, b.nom));
export const personne = (id) => donnees.personnes.find((p) => p.id === id);
export const personnesPour = (r) => personnes().filter((p) => p.roles.includes(r));
export const nomPris = (nom, sauf) => donnees.personnes.some((p) => p.id !== sauf && ordre.compare(p.nom, nom) === 0);

export const enregistrerPersonne = ({ id, nom, roles }) => {
  const p = personne(id);
  if (p) Object.assign(p, { nom, roles });
  else {
    id = `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    donnees.personnes.push({ id, nom, roles, absences: [] });
  }
  enregistrer();
  return id;
};
export const datesDe = (id) => {
  const dates = new Set();
  for (const g of Object.keys(GROUPES)) {
    for (const [d, a] of Object.entries(donnees.programmes[g])) if (d >= aujourdhui() && Object.values(a).includes(id)) dates.add(d);
  }
  return [...dates].sort();
};
export const supprimerPersonne = (id) => {
  donnees.personnes = donnees.personnes.filter((p) => p.id !== id);
  for (const g of Object.keys(GROUPES)) {
    for (const [d, a] of Object.entries(donnees.programmes[g])) {
      for (const r of Object.keys(a)) if (a[r] === id) delete a[r];
      if (!Object.keys(a).length) delete donnees.programmes[g][d];
    }
  }
  enregistrer();
};

/* Absences */
export const absent = (id, date) => !!personne(id)?.absences.includes(date);
export const absencesDe = (id) => personne(id).absences.filter((d) => d >= aujourdhui()).sort();
export const noterAbsence = (id, date, oui) => {
  const p = personne(id);
  p.absences = p.absences.filter((d) => d !== date);
  if (oui) p.absences.push(date);
  enregistrer();
};

/* Programmations */
export const programme = (groupe) => donnees.programmes[groupe];
/** Nombre de dates où la personne sert dans le mois, tous groupes confondus. */
export const tours = (id, mois) => {
  const dates = new Set();
  for (const g of Object.keys(GROUPES)) for (const [d, a] of Object.entries(donnees.programmes[g])) if (d.startsWith(mois) && Object.values(a).includes(id)) dates.add(d);
  return dates.size;
};
export const affectations = (groupe, date) => donnees.programmes[groupe][date] ?? {};
export const nomPour = (groupe, date, r) => personne(affectations(groupe, date)[r])?.nom ?? '';
export const remplis = (groupe, date) => rolesDe(groupe).filter((r) => nomPour(groupe, date, r.id)).length;
export const premierVide = (groupe, date, apres) => {
  const roles = rolesDe(groupe);
  const debut = apres ? roles.findIndex((r) => r.id === apres) + 1 : 0;
  return roles.slice(debut).find((r) => !nomPour(groupe, date, r.id));
};
export const affecter = (groupe, date, r, id) => {
  // Une personne ne tient qu'un poste à la fois : elle quitte l'autre.
  const ancien = id && dejaPris(id, date, r);
  if (ancien) affecter(ancien.groupe, date, ancien.id, null);
  const a = { ...affectations(groupe, date) };
  if (id && !donnees.dates.includes(date)) donnees.dates.push(date);
  if (id) a[r] = id;
  else delete a[r];
  if (Object.keys(a).length) donnees.programmes[groupe][date] = a;
  else delete donnees.programmes[groupe][date];
  enregistrer();
};
/** Autre poste déjà tenu ce jour-là, dans tous les groupes. */
export const dejaPris = (id, date, sauf) =>
  ROLES.find((r) => r.id !== sauf && affectations(r.groupe, date)[r.id] === id);

export const datesProgrammees = (groupe) =>
  Object.keys(donnees.programmes[groupe])
    .filter((d) => d >= aujourdhui() && remplis(groupe, d))
    .sort();

/* Dates choisies : la première étape. */
export const datesChoisies = () => donnees.dates.filter((d) => d >= aujourdhui()).sort();
export const datesDuMois = (mois) => datesChoisies().filter((d) => d.startsWith(mois));
/** Personnes déjà placées à une date, tous groupes confondus. */
export const placees = (date) => Object.keys(GROUPES).reduce((n, g) => n + remplis(g, date), 0);
/** Ajoute ou retire des dates. Retirer une date enlève aussi les personnes placées ce jour-là. */
export const choisirDates = (dates, oui) => {
  donnees.dates = donnees.dates.filter((d) => !dates.includes(d));
  if (oui) donnees.dates.push(...dates);
  else for (const g of Object.keys(GROUPES)) for (const d of dates) delete donnees.programmes[g][d];
  enregistrer();
};
/** Enregistre une proposition acceptée. */
export const garderProposition = (groupe, plan) => {
  for (const [date, a] of Object.entries(plan)) {
    delete donnees.programmes[groupe][date];
    for (const [r, id] of Object.entries(a)) if (id) affecter(groupe, date, r, id);
  }
  enregistrer();
};

/* Annuler : on garde une copie des programmes et des absences, puis on la remet. */
export const copie = () => JSON.stringify({ dates: donnees.dates, programmes: donnees.programmes, absences: Object.fromEntries(donnees.personnes.map((p) => [p.id, p.absences])) });
export const remettre = (c) => {
  const { dates, programmes, absences } = JSON.parse(c);
  donnees.dates = dates;
  donnees.programmes = programmes;
  for (const p of donnees.personnes) p.absences = absences[p.id] ?? p.absences;
  enregistrer();
};

/* Équipe reçue par un lien : « Nom=role.role;Nom=role ». Tout reste après le # de l'adresse, donc jamais envoyé sur Internet. */
export const lireEquipe = (texte) =>
  texte
    .split(';')
    .map((ligne) => {
      const [nom, roles = ''] = ligne.split('=');
      return { nom: nom.trim().slice(0, 40), roles: roles.split('.').filter(role) };
    })
    .filter((p) => p.nom && p.roles.length);
/** Ajoute les nouvelles personnes et complète les rôles de celles déjà connues, sans rien effacer. */
export const ajouterEquipe = (liste) => {
  for (const { nom, roles } of liste) {
    const p = donnees.personnes.find((x) => ordre.compare(x.nom, nom) === 0);
    enregistrerPersonne({ id: p?.id ?? '', nom: p?.nom ?? nom, roles: [...new Set([...(p?.roles ?? []), ...roles])] });
  }
};
