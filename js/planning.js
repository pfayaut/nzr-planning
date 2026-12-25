// Mise en page du planning (A4), dessinée deux fois à l'identique : à l'écran et dans le PDF.
import * as D from './donnees.js';
import { aujourdhui, longue, majuscule, moisLong, morceaux, sansJour } from './dates.js';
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
const COULEURS = {
  violet: { uni: '#57446c', fond: '#f2eef6', degrade: ['#57446c', '#745a94'] },
  orange: { uni: '#a94a05', fond: '#fcefe2', degrade: ['#8f3d06', '#bf5709'] },
};
const LIGNE = 56;
const LIGNE_SERREE = 48;
const ENTETE_SECTION = 118;
const BAS = H - 62;

/** Les tableaux du planning. La lead est dans celui des musiciens, pour que chacun sache avec qui il joue. */
export const TABLEAUX = {
  musiciens: { nom: 'Lead et musiciens', groupes: ['lead', 'musiciens'], rubrique: 'violet', titre: 'des musiciens', fichier: 'musiciens' },
  media: { nom: 'Équipe média', groupes: ['media'], rubrique: 'orange', titre: 'de l’équipe média', fichier: 'equipe-media' },
};
const choisis = (choix) => (choix === 'tous' ? Object.keys(TABLEAUX) : [choix]);
const datesDuTableau = (id) => [...new Set(TABLEAUX[id].groupes.flatMap(D.datesProgrammees))].sort();
export const datesAEnvoyer = (choix) => choisis(choix).flatMap(datesDuTableau);

/** Rassemble ce qui sera envoyé : les dates à venir, pour un tableau ou les deux, sur un mois ou tous. */
export const preparerPlanning = (choix, mois) => {
  const sections = choisis(choix)
    .map((id) => {
      const roles = TABLEAUX[id].groupes.flatMap(D.rolesDe);
      return {
        ...TABLEAUX[id],
        roles,
        lignes: datesDuTableau(id)
          .filter((d) => !mois || d.startsWith(mois))
          .map((date) => ({ date, noms: roles.map((r) => D.nomPour(r.groupe, date, r.id)) })),
      };
    })
    .filter((s) => s.lignes.length);
  const dates = sections.flatMap((s) => s.lignes.map((l) => l.date)).sort();
  const seule = sections.length === 1 ? sections[0] : null;
  const debut = dates[0];
  const fin = dates.at(-1);
  return {
    sections,
    titre: seule ? seule.titre : 'des équipes',
    periode: !debut ? '' : mois ? majuscule(moisLong(mois)) : debut === fin ? majuscule(longue(debut, true)) : `Du ${longue(debut, debut.slice(0, 4) !== fin.slice(0, 4))} au ${longue(fin, true)}`,
    fichier: `Planning-${seule ? seule.fichier : 'equipes'}-${mois || debut || ''}.pdf`,
  };
};

/** Coupe un nom sur deux lignes, et réduit la taille s'il ne tient toujours pas. */
const ajuster = (texte, largeur) => {
  for (let taille = 13; taille >= 8; taille -= 0.5) {
    const lignes = [];
    for (const mot of texte.split(' ')) {
      const essai = lignes.length ? `${lignes.at(-1)} ${mot}` : mot;
      if (lignes.length && largeurTexte(essai, taille, 700) <= largeur) lignes[lignes.length - 1] = essai;
      else lignes.push(mot);
    }
    if (lignes.length <= 2 && lignes.every((l) => largeurTexte(l, taille, 700) <= largeur)) return { taille, lignes };
  }
  let court = texte;
  while (court.length > 1 && largeurTexte(`${court}…`, 8, 700) > largeur) court = court.slice(0, -1);
  return { taille: 8, lignes: [`${court}…`] };
};

/** `s` est une surface : un canevas pour l'aperçu, le PDF pour l'envoi. */
const mettreEnPage = (s, plan) => {
  let y = 0;
  let page = 0;
  const bas = [];

  const nouvellePage = () => {
    s.page();
    page += 1;
    const n = page;
    bas.push((total) => {
      s.aller(n - 1);
      s.rect(M, H - 46, L - 2 * M, 0.75, { fond: FILET });
      s.texte('Église du Nazaréen de Rémire-Montjoly', M, H - 29, { taille: 9, graisse: 700, couleur: TEXTE });
      const droite = `Mis à jour le ${sansJour(aujourdhui())}${total > 1 ? `  ·  Page ${n} sur ${total}` : ''}`;
      s.texte(droite, L - M, H - 29, { taille: 9, couleur: GRIS, aligne: 'd' });
    });
    if (n > 1) {
      y = M;
      return;
    }
    // Cercle en dégradé et grille de points de la charte.
    s.cercle(L - 34, 22, 118, { degrade: ['#836aa3', '#54a0ba'] });
    for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) s.cercle(L - 250 + i * 13, 38 + j * 13, 1.2, { fond: '#c8cacd' });
    s.logo(M, 36, 108);
    const l = largeurTexte('Planning ', 30, 300);
    s.texte('Planning ', M, 158, { taille: 30, graisse: 300, couleur: TITRE });
    s.texte(plan.titre, M + l, 158, { taille: 30, graisse: 700, couleur: TITRE });
    s.texte(plan.periode, M, 180, { taille: 12.5, couleur: GRIS });
    y = 204;
  };

  const entete = (section, suite) => {
    const c = COULEURS[section.rubrique];
    const colonne = (L - 2 * M - 104) / section.roles.length;
    s.texte(section.nom, M, y + 21, { taille: 19, graisse: 700, couleur: c.uni });
    if (suite) s.texte('suite', M + largeurTexte(`${section.nom}  `, 19, 700), y + 21, { taille: 11, couleur: GRIS });
    y += 32;
    s.rect(M, y, L - 2 * M, 74, { fond: c.fond, rayon: 12 });
    section.roles.forEach((r, i) => {
      const x = M + 104 + i * colonne;
      s.dessin(r.id, x, y + 8, 42);
      s.texte(r.nom, x, y + 65, { taille: 10.5, graisse: 700, couleur: c.uni });
    });
    y += ENTETE_SECTION - 32 - 6;
  };

  const ligne = (section, l, haut, derniere) => {
    const c = COULEURS[section.rubrique];
    const colonne = (L - 2 * M - 104) / section.roles.length;
    const m = morceaux(l.date);
    const milieu = y + haut / 2;
    s.rect(M, y + 6, 86, haut - 12, { degrade: c.degrade, rayon: 10 });
    s.texte(String(m.numero), M + 25, milieu + 7.5, { taille: 21, graisse: 700, couleur: '#ffffff', aligne: 'c' });
    s.texte(m.jour, M + 46, milieu - 2.5, { taille: 10, graisse: 700, couleur: '#ffffff' });
    s.texte(m.mois, M + 46, milieu + 10, { taille: 10, graisse: 700, couleur: '#ffffff' });
    l.noms.forEach((nom, i) => {
      const x = M + 104 + i * colonne;
      if (!nom) return s.texte('À définir', x, milieu + 4, { taille: 11, couleur: GRIS });
      const { taille, lignes } = ajuster(nom, colonne - 10);
      const pas = taille * 1.2;
      lignes.forEach((t, k) => s.texte(t, x, milieu + taille * 0.36 + (k - (lignes.length - 1) / 2) * pas, { taille, graisse: 700, couleur: TITRE }));
    });
    y += haut;
    if (!derniere) s.rect(M + 104, y - 0.4, L - 2 * M - 104, 0.75, { fond: FILET });
  };

  nouvellePage();
  plan.sections.forEach((section, i) => {
    if (i) {
      const hauteur = 26 + ENTETE_SECTION + section.lignes.length * LIGNE_SERREE;
      const tient = y + hauteur <= BAS;
      const deuxLignes = y + 26 + ENTETE_SECTION + 2 * LIGNE <= BAS;
      if (tient || (deuxLignes && hauteur > BAS - M)) y += 26;
      else nouvellePage();
    }
    entete(section);
    // Une ou deux dates de trop pour la page : on serre un peu plutôt que de les isoler à la page suivante.
    const juste = (BAS - y) / section.lignes.length;
    let haut = juste >= LIGNE_SERREE ? Math.min(LIGNE, juste) : LIGNE;
    section.lignes.forEach((l, k) => {
      if (y + haut > BAS + 0.5) {
        nouvellePage();
        entete(section, true);
        haut = LIGNE;
      }
      ligne(section, l, haut, k === section.lignes.length - 1 || y + 2 * haut > BAS + 0.5);
    });
  });
  bas.forEach((f) => f(page));
};

/* Illustrations : le dessin vectoriel devient une image nette, une seule fois. */
const images = new Map();
const imageRole = (id) => {
  if (!images.has(id)) {
    images.set(
      id,
      (async () => {
        const c = Object.assign(document.createElement('canvas'), { width: 360, height: 360 });
        const x = c.getContext('2d');
        const g = x.createLinearGradient(0, 0, 360, 360);
        g.addColorStop(0, '#2b628c');
        g.addColorStop(1, '#17324d');
        x.fillStyle = g;
        x.fillRect(0, 0, 360, 360);
        const img = new Image(360, 360);
        img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(dessinRole(id).replace('<svg ', '<svg width="360" height="360" '))}`;
        await img.decode();
        x.drawImage(img, 0, 0, 360, 360);
        const jpeg = new Uint8Array(await (await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.9))).arrayBuffer());
        return { canevas: c, jpeg, largeur: 360, hauteur: 360 };
      })(),
    );
  }
  return images.get(id);
};
const preparer = async (plan) => {
  const ids = plan.sections.flatMap((s) => s.roles.map((r) => r.id));
  const [liste] = await Promise.all([Promise.all(ids.map(imageRole)), chargerPolices()]);
  return Object.fromEntries(ids.map((id, i) => [id, liste[i]]));
};
/** Coins de la carte « feuille » : grands en haut à gauche et en bas à droite. */
const coins = (t) => [t * 0.27, t * 0.12, t * 0.27, t * 0.12];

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
        x.save();
        x.beginPath();
        x.roundRect(a, b, t, t, coins(t));
        x.clip();
        x.drawImage(dessins[id].canevas, a, b, t, t);
        x.restore();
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
  const pdf = new Pdf(L, H, { titre: `Planning ${plan.titre}`, auteur: 'Église du Nazaréen de Rémire-Montjoly' });
  mettreEnPage(
    {
      page: () => pdf.page(),
      aller: (i) => pdf.aller(i),
      rect: (a, b, l, h, o) => pdf.rect(a, b, l, h, o),
      cercle: (cx, cy, r, o) => pdf.rect(cx - r, cy - r, 2 * r, 2 * r, { ...o, rayon: r }),
      texte: (t, a, b, o) => pdf.texte(t, a, b, o),
      dessin: (id, a, b, t) => pdf.image(id, dessins[id], a, b, t, t, coins(t)),
      logo: (a, b, l) => pdf.traces(LOGO.traces, a, b, l / LOGO.vue[2], LOGO.vue, '#4a4b4c'),
    },
    plan,
  );
  return new File([await pdf.fichier()], plan.fichier, { type: 'application/pdf' });
};
