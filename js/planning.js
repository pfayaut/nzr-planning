// Mise en page du planning (A4), dessinée deux fois à l'identique : à l'écran et dans le PDF.
import * as D from './donnees.js';
import { aujourdhui, longue, majuscule, moisLong, morceaux, rang, sansJour } from './dates.js';
import { dessinRole } from './dessins.js';
import { LOGO } from './logo.js';
import { Pdf, chargerPolices, largeurTexte } from './pdf.js';

const L = 595.28;
const H = 841.89;
const M = 42;
const TITRE = '#2b2a2d';
const TEXTE = '#414042';
const GRIS = '#66676a';
const FILET = '#dedfe0';
/* Une seule teinte par équipe : dimanche plein, autres jours en clair. */
const COULEURS = {
  violet: { uni: '#57446c', clair: '#e6deee', cercle: ['#836aa3', '#54a0ba'] },
  orange: { uni: '#a94a05', clair: '#f8dcc0', cercle: ['#bf5709', '#f5a742'] },
};
const teinte = (r) => COULEURS[D.GROUPES[r.groupe].rubrique];

/** Deux plannings distincts, jamais réunis dans un même PDF. La lead est avec les musiciens. */
export const PLANNINGS = {
  musiciens: { nom: 'Musiciens', groupes: ['lead', 'musiciens'], titre: 'Planning des musiciens', fichier: 'musiciens', rubrique: 'violet' },
  media: { nom: 'Équipe média', groupes: ['media'], titre: 'Planning de l’équipe média', fichier: 'equipe-media', rubrique: 'orange' },
};
export const datesAEnvoyer = (id) => [...new Set(PLANNINGS[id].groupes.flatMap(D.datesProgrammees))].sort();

/** Rassemble ce qui sera envoyé à une équipe : les dates à venir, chaque mois sur sa propre page. */
export const preparerPlanning = (id, mois) => {
  const dates = datesAEnvoyer(id).filter((d) => !mois || d.startsWith(mois));
  const liste = [...new Set(dates.map((d) => d.slice(0, 7)))];
  return {
    ...PLANNINGS[id],
    roles: PLANNINGS[id].groupes.flatMap(D.rolesDe),
    mois: liste.map((m) => ({ nom: majuscule(moisLong(m).split(' ')[0]), annee: m.slice(0, 4), dates: dates.filter((d) => d.startsWith(m)) })),
    fichier: `Planning-${PLANNINGS[id].fichier}-${mois || liste[0] || ''}.pdf`,
  };
};

/** Réduit un nom trop long pour qu'il tienne sur sa ligne. */
const ajuster = (texte, largeur, maxi) => {
  for (let taille = maxi; taille >= 8; taille -= 0.5) if (largeurTexte(texte, taille, 700) <= largeur) return { taille, texte };
  let court = texte;
  while (court.length > 1 && largeurTexte(`${court}…`, 8, 700) > largeur) court = court.slice(0, -1);
  return { taille: 8, texte: `${court}…` };
};

/** `s` est une surface : un canevas pour l'aperçu, le PDF pour l'envoi. */
const mettreEnPage = (s, plan) => {
  const BAS = H - 58;
  const HAUT = 174;
  const c = COULEURS[plan.rubrique];
  let page = 0;
  const bas = [];

  /* Le mois en très grand : c'est la première chose qu'on lit. */
  const nouvellePage = (mois) => {
    s.page();
    const n = ++page;
    // Le cercle en dégradé et la grille de points de la charte.
    for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) s.cercle(L - 250 + i * 13, 36 + j * 13, 1.2, { fond: '#c8cacd' });
    s.cercle(L - 34, 22, 118, { degrade: c.cercle });
    s.logo(M, 28, 88);
    s.texte(plan.titre, M, 110, { taille: 15, couleur: TEXTE });
    s.texte(mois.nom, M - 2, 155, { taille: 48, graisse: 700, couleur: TITRE });
    s.texte(mois.annee, M - 2 + largeurTexte(`${mois.nom} `, 48, 700), 155, { taille: 48, graisse: 300, couleur: TITRE });
    bas.push((total) => {
      s.aller(n - 1);
      s.rect(M, H - 42, L - 2 * M, 0.6, { fond: FILET });
      s.texte('Église du Nazaréen de Rémire-Montjoly', M, H - 26, { taille: 9, graisse: 700, couleur: TEXTE });
      s.texte(`Mis à jour le ${sansJour(aujourdhui())}${total > 1 ? `  ·  Page ${n} sur ${total}` : ''}`, L - M, H - 26, { taille: 9, couleur: GRIS, aligne: 'd' });
    });
    return HAUT;
  };
  const jour = (date) => majuscule(longue(date).split(' ')[0]);

  /* Une fiche par date. Cinq rangées par page : dix dates. */
  const ECART = 10;
  const largeur = (L - 2 * M - ECART) / 2;
  const haut = (BAS - HAUT - 4 * ECART) / 5;
  const roles = plan.roles.filter((r) => r.id !== 'lead');
  const lead = plan.roles.find((r) => r.id === 'lead');
  const TETE = 33;
  const pas = (haut - TETE - 11) / roles.length;
  const fiche = (date, x, y) => {
    const j = jour(date);
    const plein = j === 'Dimanche';
    const encre = plein ? '#ffffff' : c.uni;
    s.rect(x, y, largeur, haut, { fond: FILET, rayon: 10 });
    s.rect(x + 0.8, y + 0.8, largeur - 1.6, haut - 1.6, { fond: '#ffffff', rayon: 9.2 });
    s.rect(x + 5, y + 5, largeur - 10, TETE, { fond: plein ? c.uni : c.clair, rayon: 6 });
    const n = String(morceaux(date).numero);
    s.texte(n, x + 14, y + 29.5, { taille: 23, graisse: 700, couleur: encre });
    s.texte(j, x + 20 + largeurTexte(n, 23, 700), y + 28.5, { taille: 12.5, graisse: 700, couleur: encre });
    if (lead) {
      const nom = D.nomPour('lead', date, 'lead');
      const { taille, texte } = ajuster(nom || 'À définir', 108, 13.5);
      s.texte('Lead', x + largeur - 14, y + 16, { taille: 9, couleur: encre, aligne: 'd' });
      s.texte(texte, x + largeur - 14, y + 31, { taille, graisse: nom ? 700 : 400, couleur: plein ? '#ffffff' : TITRE, aligne: 'd' });
    }
    roles.forEach((r, i) => {
      const milieu = y + TETE + 7 + (i + 0.5) * pas;
      s.dessin(r.id, x + 11, milieu - 8, 16);
      s.texte(r.nom, x + 34, milieu + 3.6, { taille: 10, couleur: TEXTE });
      const nom = D.nomPour(r.groupe, date, r.id);
      if (!nom) return s.texte('À définir', x + 112, milieu + 3.6, { taille: 10.5, couleur: GRIS });
      const { taille, texte } = ajuster(nom, largeur - 124, 12.5);
      s.texte(texte, x + 112, milieu + taille * 0.36, { taille, graisse: 700, couleur: TITRE });
    });
  };

  plan.mois.forEach((mois) => {
    let y = nouvellePage(mois);
    // Deux jours de la semaine : chacun sa colonne, dans l'ordre où ils se suivent (dimanche puis lundi).
    const jours = [...new Set(mois.dates.map(rang))];
    const parPaire = jours.length === 2;
    const gauche = parPaire && (jours[1] - jours[0] + 7) % 7 <= 3 ? jours[0] : jours[1];
    let place = 0;
    for (const date of mois.dates) {
      if (parPaire && place % 2 !== (rang(date) === gauche ? 0 : 1)) place += 1;
      if (place >= 10) {
        y = nouvellePage(mois);
        place -= 10;
      }
      fiche(date, M + (place % 2) * (largeur + ECART), y + Math.floor(place / 2) * (haut + ECART));
      place += 1;
    }
  });
  bas.forEach((f) => f(page));
};

/* Illustrations : le dessin au trait devient une image nette, une seule fois. */
const COTE = 320;
const images = new Map();
const imageRole = (id) => {
  if (!images.has(id)) {
    images.set(
      id,
      (async () => {
        const c = Object.assign(document.createElement('canvas'), { width: COTE, height: COTE });
        const x = c.getContext('2d');
        const { uni } = teinte(D.role(id));
        x.fillStyle = '#ffffff';
        x.fillRect(0, 0, COTE, COTE);
        const img = new Image(COTE, COTE);
        img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(dessinRole(id, '20 20 360 360', { poids: 1.5, couleur: uni, plus: `width="${COTE}" height="${COTE}"` }))}`;
        await img.decode();
        x.drawImage(img, 0, 0, COTE, COTE);
        const jpeg = new Uint8Array(await (await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92))).arrayBuffer());
        return { canevas: c, jpeg, largeur: COTE, hauteur: COTE };
      })(),
    );
  }
  return images.get(id);
};
const preparer = async (plan) => {
  const ids = plan.roles.map((r) => r.id).filter((id) => id !== 'lead');
  const [liste] = await Promise.all([Promise.all(ids.map(imageRole)), chargerPolices()]);
  return Object.fromEntries(ids.map((id, i) => [id, liste[i]]));
};

/** Pages de l'aperçu, en canevas. */
export const dessinerApercu = async (plan) => {
  const [dessins] = await Promise.all([preparer(plan), ...[300, 400, 700].map((g) => document.fonts.load(`${g} 20px Lato`))]);
  const k = 2;
  const pages = [];
  let x;
  const peindre = (o, x0, y0, l, h) => {
    if (o.fond) return o.fond;
    const q = (l + h) / 4;
    const g = x.createLinearGradient(x0 + l / 2 - q, y0 + h / 2 - q, x0 + l / 2 + q, y0 + h / 2 + q);
    o.degrade.forEach((c, i) => g.addColorStop(i / (o.degrade.length - 1), c));
    return g;
  };
  mettreEnPage(
    {
      page() {
        const c = Object.assign(document.createElement('canvas'), { width: Math.round(L * k), height: Math.round(H * k), className: 'feuille-a4' });
        pages.push(c);
        this.aller(pages.length - 1);
        x.scale(k, k);
        x.fillStyle = '#fff';
        x.fillRect(0, 0, L, H);
      },
      aller(i) {
        x = pages[i].getContext('2d');
      },
      rect(a, b, l, h, o) {
        x.fillStyle = peindre(o, a, b, l, h);
        x.beginPath();
        x.roundRect(a, b, l, h, o.rayon ?? 0);
        x.fill();
      },
      cercle(cx, cy, r, o) {
        x.fillStyle = peindre(o, cx - r, cy - r, 2 * r, 2 * r);
        x.beginPath();
        x.arc(cx, cy, r, 0, 2 * Math.PI);
        x.fill();
      },
      texte(t, a, b, { taille, graisse = 400, couleur, aligne = 'g' }) {
        x.font = `${graisse} ${taille}px Lato`;
        x.fillStyle = couleur;
        x.textAlign = { g: 'left', c: 'center', d: 'right' }[aligne];
        x.fillText(t, a, b);
      },
      dessin(id, a, b, t) {
        x.drawImage(dessins[id].canevas, a, b, t, t);
      },
      logo(a, b, l) {
        const e = l / LOGO.vue[2];
        x.save();
        x.translate(a - LOGO.vue[0] * e, b - LOGO.vue[1] * e);
        x.scale(e, e);
        x.fillStyle = '#4a4b4c';
        for (const [pair, d] of LOGO.traces) x.fill(new Path2D(d), pair ? 'evenodd' : 'nonzero');
        x.restore();
      },
    },
    plan,
  );
  return pages;
};

/** Le fichier PDF, prêt à partager. */
export const creerPdf = async (plan) => {
  const dessins = await preparer(plan);
  const pdf = new Pdf(L, H, { titre: plan.titre, auteur: 'Église du Nazaréen de Rémire-Montjoly' });
  mettreEnPage(
    {
      page: () => pdf.page(),
      aller: (i) => pdf.aller(i),
      rect: (a, b, l, h, o) => pdf.rect(a, b, l, h, o),
      cercle: (cx, cy, r, o) => pdf.rect(cx - r, cy - r, 2 * r, 2 * r, { ...o, rayon: r }),
      texte: (t, a, b, o) => pdf.texte(t, a, b, o),
      dessin: (id, a, b, t) => pdf.image(id, dessins[id], a, b, t, t, [0, 0, 0, 0]),
      logo: (a, b, l) => pdf.traces(LOGO.traces, a, b, l / LOGO.vue[2], LOGO.vue, '#4a4b4c'),
    },
    plan,
  );
  return new File([await pdf.fichier()], plan.fichier, { type: 'application/pdf' });
};
