// Mise en page du planning (A4), dessinée deux fois à l'identique : à l'écran et dans le PDF.
import * as D from './donnees.js';
import { aujourdhui, longue, majuscule, moisLong, morceaux, sansJour } from './dates.js';
import { dessinRole } from './dessins.js';
import { LOGO } from './logo.js';
import { Pdf, chargerPolices, largeurTexte } from './pdf.js';

const A4 = [595.28, 841.89];
const M = 42;
const TITRE = '#2b2a2d';
const TEXTE = '#414042';
const GRIS = '#66676a';
const FILET = '#dedfe0';
const COULEURS = {
  turquoise: { uni: '#17695f', fond: '#e3f2ef' },
  violet: { uni: '#57446c', fond: '#f2eef6' },
  orange: { uni: '#a94a05', fond: '#fcefe2' },
  bleu: { uni: '#1f4968', fond: '#e8eff5' },
};
const teinte = (r) => COULEURS[D.GROUPES[r.groupe].rubrique];
export const MODELES = { tableau: 'Tableau', fiches: 'Fiches', grille: 'Grille' };

/** Les tableaux du planning. La lead est dans celui des musiciens, pour que chacun sache avec qui il joue. */
export const TABLEAUX = {
  musiciens: { nom: 'Musiciens', groupes: ['lead', 'musiciens'], rubrique: 'violet', titre: 'des musiciens', fichier: 'musiciens' },
  media: { nom: 'Équipe média', groupes: ['media'], rubrique: 'orange', titre: 'de l’équipe média', fichier: 'equipe-media' },
};
const choisis = (choix) => (choix === 'tous' ? Object.keys(TABLEAUX) : [choix]);
const datesDuTableau = (id) => [...new Set(TABLEAUX[id].groupes.flatMap(D.datesProgrammees))].sort();
export const datesAEnvoyer = (choix) => choisis(choix).flatMap(datesDuTableau);

/** Rassemble ce qui sera envoyé : les dates à venir, mois par mois, chaque mois sur sa propre page. */
export const preparerPlanning = (choix, mois, modele = 'tableau') => {
  const ids = choisis(choix);
  const tableaux = ids.map((id) => ({ ...TABLEAUX[id], id, roles: TABLEAUX[id].groupes.flatMap(D.rolesDe) }));
  const liste = [...new Set(datesAEnvoyer(choix).map((d) => d.slice(0, 7)))].sort().filter((m) => !mois || m === mois);
  const nomPour = (date, r) => D.nomPour(r.groupe, date, r.id);
  return {
    modele,
    titre: `Planning ${ids.length === 1 ? tableaux[0].titre : 'des équipes'}`,
    roles: tableaux.flatMap((s) => s.roles),
    mois: liste.map((m) => {
      const sections = tableaux.map((s) => ({ ...s, dates: datesDuTableau(s.id).filter((d) => d.startsWith(m)) })).filter((s) => s.dates.length);
      return { nom: majuscule(moisLong(m).split(' ')[0]), annee: m.slice(0, 4), sections, dates: [...new Set(sections.flatMap((s) => s.dates))].sort() };
    }),
    nomPour,
    fichier: `Planning-${ids.length === 1 ? tableaux[0].fichier : 'equipes'}-${mois || liste[0] || ''}.pdf`,
  };
};

/** Coupe un nom sur deux lignes si la place le permet, et réduit la taille s'il ne tient toujours pas. */
const ajuster = (texte, largeur, maxi = 13, nLignes = 2) => {
  for (let taille = maxi; taille >= 8; taille -= 0.5) {
    const lignes = [];
    for (const mot of texte.split(' ')) {
      const essai = lignes.length ? `${lignes.at(-1)} ${mot}` : mot;
      if (lignes.length && largeurTexte(essai, taille, 700) <= largeur) lignes[lignes.length - 1] = essai;
      else lignes.push(mot);
    }
    if (lignes.length <= nLignes && lignes.every((l) => largeurTexte(l, taille, 700) <= largeur)) return { taille, lignes };
  }
  let court = texte;
  while (court.length > 1 && largeurTexte(`${court}…`, 8, 700) > largeur) court = court.slice(0, -1);
  return { taille: 8, lignes: [`${court}…`] };
};

/** Largeur et hauteur de la page : la grille est en paysage. */
const format = (plan) => (plan.modele === 'grille' ? [...A4].reverse() : A4);

/** `s` est une surface : un canevas pour l'aperçu, le PDF pour l'envoi. */
const mettreEnPage = (s, plan) => {
  const [L, H] = format(plan);
  const BAS = H - 58;
  const HAUT = 142;
  let page = 0;
  const bas = [];

  /* Le mois en très grand : c'est la première chose qu'on lit. */
  const nouvellePage = (mois) => {
    s.page();
    const n = ++page;
    s.texte(plan.titre, M, 58, { taille: 17, couleur: TEXTE });
    s.texte(mois.nom, M - 2, 108, { taille: 50, graisse: 700, couleur: TITRE });
    s.texte(mois.annee, M - 2 + largeurTexte(`${mois.nom} `, 50, 700), 108, { taille: 50, graisse: 300, couleur: TITRE });
    s.logo(L - M - 92, 40, 92);
    bas.push((total) => {
      s.aller(n - 1);
      s.rect(M, H - 42, L - 2 * M, 0.6, { fond: FILET });
      s.texte('Église du Nazaréen de Rémire-Montjoly', M, H - 26, { taille: 9, graisse: 700, couleur: TEXTE });
      s.texte(`Mis à jour le ${sansJour(aujourdhui())}${total > 1 ? `  ·  Page ${n} sur ${total}` : ''}`, L - M, H - 26, { taille: 9, couleur: GRIS, aligne: 'd' });
    });
    return HAUT;
  };
  const nomDans = (nom, x, milieu, largeur, maxi, nLignes, aligne = 'g') => {
    if (!nom) return s.texte('À définir', x, milieu + 3.4, { taille: Math.min(9.5, maxi), couleur: GRIS, aligne });
    const { taille, lignes } = ajuster(nom, largeur, maxi, nLignes);
    lignes.forEach((t, k) => s.texte(t, x, milieu + taille * 0.36 + (k - (lignes.length - 1) / 2) * taille * 1.15, { taille, graisse: 700, couleur: TITRE, aligne }));
  };
  const jour = (date) => majuscule(longue(date).split(' ')[0]);

  /* Modèle 1 : un tableau par équipe, une ligne par date. */
  const tableau = (mois) => {
    const ENTETE = 74;
    const ECART = 22;
    const MINI = 23;
    const MAXI = 38;
    let y = nouvellePage(mois);
    const total = mois.sections.reduce((n, x) => n + x.dates.length, 0);
    const commun = (BAS - y - mois.sections.length * ENTETE - (mois.sections.length - 1) * ECART) / total;
    mois.sections.forEach((section, i) => {
      const c = COULEURS[section.rubrique];
      const x0 = M + 108;
      const colonne = (L - M - x0) / section.roles.length;
      if (i) y = commun >= MINI ? y + ECART : nouvellePage(mois);
      const haut = Math.min(MAXI, Math.max(MINI, commun >= MINI ? commun : (BAS - y - ENTETE) / section.dates.length));
      const entete = () => {
        s.texte(section.nom, M, y + 30, { taille: 15, graisse: 700, couleur: c.uni });
        section.roles.forEach((r, k) => {
          s.dessin(r.id, x0 + k * colonne - 3, y + 14, 34);
          s.texte(r.nom, x0 + k * colonne, y + 62, { taille: 10.5, graisse: 700, couleur: c.uni });
        });
        s.rect(M, y + 71, L - 2 * M, 1.2, { fond: c.uni });
        y += ENTETE;
      };
      entete();
      section.dates.forEach((date, k) => {
        if (y + haut > BAS + 0.5) {
          y = nouvellePage(mois);
          entete();
        }
        const milieu = y + haut / 2;
        if (jour(date) === 'Dimanche') s.rect(M, y + 1, L - 2 * M, haut - 2, { fond: c.fond, rayon: 6 });
        s.texte(String(morceaux(date).numero), M + 32, milieu + 6, { taille: 17, graisse: 700, couleur: c.uni, aligne: 'd' });
        s.texte(jour(date), M + 40, milieu + 3.8, { taille: 10.5, couleur: TEXTE });
        section.roles.forEach((r, q) => nomDans(plan.nomPour(date, r), x0 + q * colonne, milieu, colonne - 11, 12, haut >= 31 ? 2 : 1));
        y += haut;
      });
    });
  };

  /* Modèle 2 : une fiche par date, la lead en tête. */
  const fiches = (mois) => {
    const ECART = 10;
    const largeur = (L - 2 * M - ECART) / 2;
    const groupes = mois.sections.length ? [...new Set(plan.roles.map((r) => r.groupe))].filter((g) => g !== 'lead') : [];
    const avecLead = plan.roles.some((r) => r.groupe === 'lead');
    const lignes = Math.max(...groupes.map((g) => D.rolesDe(g).length));
    const PAS = 16;
    const haut = 45 + lignes * PAS + 7;
    // Dimanche à gauche, lundi à droite : chaque rangée est un week-end.
    const jours = mois.dates.map(jour);
    const parPaire = jours.every((j) => j === 'Dimanche' || j === 'Lundi') && new Set(jours).size === 2;
    let y = 0;
    let rang = 0;
    let place = 0;
    y = nouvellePage(mois);
    mois.dates.forEach((date, i) => {
      if (parPaire) {
        const cote = jours[i] === 'Lundi' ? 1 : 0;
        if (place % 2 !== cote) place += 1;
      }
      rang = Math.floor(place / 2);
      if (y + rang * (haut + ECART) + haut > BAS + 1) {
        y = nouvellePage(mois);
        place %= 2;
        rang = 0;
      }
      const x = M + (place % 2) * (largeur + ECART);
      const h = y + rang * (haut + ECART);
      const c = jours[i] === 'Lundi' ? COULEURS.bleu : COULEURS.violet;
      s.rect(x, h, largeur, haut, { fond: FILET, rayon: 10 });
      s.rect(x + 0.8, h + 0.8, largeur - 1.6, haut - 1.6, { fond: '#ffffff', rayon: 9.2 });
      s.rect(x + 5, h + 5, largeur - 10, 33, { fond: c.fond, rayon: 6 });
      const n = String(morceaux(date).numero);
      s.texte(n, x + 14, h + 29, { taille: 21, graisse: 700, couleur: c.uni });
      s.texte(jours[i], x + 19 + largeurTexte(n, 21, 700), h + 28, { taille: 11.5, graisse: 700, couleur: c.uni });
      if (avecLead) {
        const nom = plan.nomPour(date, D.role('lead'));
        const { taille, lignes: l } = ajuster(nom || 'À définir', 92, 12, 1);
        s.texte('Lead', x + largeur - 14, h + 17, { taille: 8.5, couleur: TEXTE, aligne: 'd' });
        s.texte(l[0], x + largeur - 14, h + 31, { taille, graisse: nom ? 700 : 400, couleur: nom ? TITRE : TEXTE, aligne: 'd' });
      }
      const colonne = (largeur - 22) / groupes.length;
      groupes.forEach((g, k) =>
        D.rolesDe(g).forEach((r, q) => {
          const x1 = x + 12 + k * colonne;
          const milieu = h + 45 + q * PAS + PAS / 2;
          s.dessin(r.id, x1 - 2, milieu - 7.5, 15);
          s.texte({ live: 'Live', photo: 'Photo' }[r.id] ?? r.nom, x1 + 16, milieu + 3, { taille: 8.5, couleur: TEXTE });
          nomDans(plan.nomPour(date, r), x1 + 66, milieu, colonne - 70, 10, 1);
        }),
      );
      place += 1;
    });
  };

  /* Modèle 3 : le mois d'un coup d'œil, une colonne par date. */
  const grille = (mois) => {
    const PAR_PAGE = 10;
    for (let d = 0; d < mois.dates.length; d += PAR_PAGE) {
      const dates = mois.dates.slice(d, d + PAR_PAGE);
      let y = nouvellePage(mois);
      const x0 = M + 118;
      const colonne = (L - M - x0) / dates.length;
      const haut = Math.min(44, (BAS - y - 50 - 8 * (mois.sections.length - 1)) / plan.roles.length);
      dates.forEach((date, i) => {
        const x = x0 + i * colonne;
        const c = jour(date) === 'Lundi' ? COULEURS.bleu : COULEURS.violet;
        s.rect(x + 2, y, colonne - 4, 42, { fond: c.fond, rayon: 8 });
        s.texte(jour(date), x + colonne / 2, y + 14, { taille: 9.5, couleur: c.uni, aligne: 'c' });
        s.texte(String(morceaux(date).numero), x + colonne / 2, y + 34, { taille: 19, graisse: 700, couleur: c.uni, aligne: 'c' });
      });
      y += 48;
      plan.roles.forEach((r, k) => {
        const c = teinte(r);
        if (k && r.groupe === 'media' && plan.roles[k - 1].groupe !== 'media') y += 8;
        if (r.id === 'lead') s.rect(M, y + 2, L - 2 * M, haut - 4, { fond: c.fond, rayon: 8 });
        else s.dessin(r.id, M + 4, y + haut / 2 - 14, 28);
        if (r.id === 'lead') s.dessin('lead', M + 4, y + haut / 2 - 14, 28, true);
        s.texte(r.nom, M + 38, y + haut / 2 + 4, { taille: 11, graisse: 700, couleur: c.uni });
        dates.forEach((date, i) => nomDans(plan.nomPour(date, r), x0 + (i + 0.5) * colonne, y + haut / 2, colonne - 7, 11, 2, 'c'));
        y += haut;
        if (r.id !== 'lead') s.rect(M, y - 0.3, L - 2 * M, 0.6, { fond: FILET });
      });
    }
  };

  plan.mois.forEach({ tableau, fiches, grille }[plan.modele]);
  bas.forEach((f) => f(page));
};

/* Illustrations : le dessin au trait devient une image nette, une seule fois par fond. */
const COTE = 320;
const images = new Map();
const imageRole = (id, surTeinte) => {
  const cle = `${id}${surTeinte ? '-teinte' : ''}`;
  if (!images.has(cle)) {
    images.set(
      cle,
      (async () => {
        const c = Object.assign(document.createElement('canvas'), { width: COTE, height: COTE });
        const x = c.getContext('2d');
        const { uni, fond } = teinte(D.role(id));
        x.fillStyle = surTeinte ? fond : '#ffffff';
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
  return images.get(cle);
};
const preparer = async (plan) => {
  const cles = [...plan.roles.map((r) => [r.id, false]), ['lead', true]];
  const [liste] = await Promise.all([Promise.all(cles.map(([id, f]) => imageRole(id, f))), chargerPolices()]);
  return Object.fromEntries(cles.map(([id, f], i) => [f ? `${id}-teinte` : id, liste[i]]));
};

/** Pages de l'aperçu, en canevas. */
export const dessinerApercu = async (plan) => {
  const [dessins] = await Promise.all([preparer(plan), ...[300, 400, 700].map((g) => document.fonts.load(`${g} 20px Lato`))]);
  const k = 2;
  const [L, H] = format(plan);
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
      dessin(id, a, b, t, surTeinte) {
        x.drawImage(dessins[surTeinte ? `${id}-teinte` : id].canevas, a, b, t, t);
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
  const pdf = new Pdf(...format(plan), { titre: plan.titre, auteur: 'Église du Nazaréen de Rémire-Montjoly' });
  mettreEnPage(
    {
      page: () => pdf.page(),
      aller: (i) => pdf.aller(i),
      rect: (a, b, l, h, o) => pdf.rect(a, b, l, h, o),
      cercle: (cx, cy, r, o) => pdf.rect(cx - r, cy - r, 2 * r, 2 * r, { ...o, rayon: r }),
      texte: (t, a, b, o) => pdf.texte(t, a, b, o),
      dessin: (id, a, b, t, surTeinte) => {
        const cle = surTeinte ? `${id}-teinte` : id;
        pdf.image(cle, dessins[cle], a, b, t, t, [0, 0, 0, 0]);
      },
      logo: (a, b, l) => pdf.traces(LOGO.traces, a, b, l / LOGO.vue[2], LOGO.vue, '#4a4b4c'),
    },
    plan,
  );
  return new File([await pdf.fichier()], plan.fichier, { type: 'application/pdf' });
};
