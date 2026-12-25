// Illustrations de NZR Planning : silhouettes géométriques en deux tons, une seule touche de couleur.
// Carré de 400 sur 400. Les classes « d-… » s'animent (styles/app.css) dans une zone « vivant ».

const CLAIR = '#fbf8f1';
const NUIT = '#17324d';
const VOILE = 'fill="#fff" opacity=".34"';
const FIL = 'fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="7" stroke-linecap="round"';
/* La touche de couleur des cartes bleu nuit, selon le groupe. */
const TOUCHE = { lead: '#62c4b4', musiciens: '#b79ad0', media: '#f89626' };

const CAISSE = 'M0-22C-32-22-64-14-64 24-64 50-50 56-50 74-50 92-86 100-86 142-86 184-46 196 0 196 46 196 86 184 86 142 86 100 50 92 50 74 50 56 64 50 64 24 64-14 32-22 0-22Z';
const CORPS_BASSE = 'M-16 36C-28 40-36 28-40 2-44-20-76-18-78 14-80 48-58 58-58 82-58 104-86 114-86 150-86 186-46 198-2 198 44 198 82 184 82 146 82 112 58 102 58 82 58 62 74 54 70 32 66 10 46 12 38 28 32 40 24 40 16 36Z';

/* Micro */
const lead = (c) => `<g transform="rotate(40 200 200)">
  <path d="M168 190h64l-14 150a18 18 0 0 1-36 0z" ${VOILE}/>
  <rect x="146" y="40" width="108" height="126" rx="54" fill="${CLAIR}"/>
  <path class="d-grille" d="M168 82h64M160 103h80M168 124h64" stroke="${NUIT}" stroke-width="6" stroke-linecap="round" opacity=".85"/>
  <rect x="150" y="176" width="100" height="16" rx="8" fill="${c}"/></g>`;

/* Guitare */
const guitare = (c) => `<g transform="translate(182 212) rotate(40) scale(.88)">
  <rect x="-10" y="-168" width="20" height="150" ${VOILE}/><rect x="-19" y="-218" width="38" height="54" rx="10" fill="${CLAIR}"/>
  <path d="${CAISSE}" fill="${CLAIR}"/><circle cx="0" cy="56" r="27" fill="${NUIT}"/><rect x="-32" y="138" width="64" height="10" rx="5" fill="${NUIT}"/>
  <path class="d-cordes" d="M-9 40V142M0 40V142M9 40V142" stroke="${c}" stroke-width="4"/></g>`;

/* Clavier */
const piano = (c) => `
  <rect x="62" y="112" width="276" height="176" rx="22" fill="${CLAIR}"/>
  <path class="d-touche" d="M180 112h39v176h-39z" fill="${c}"/>
  <path d="M101.4 200v88M140.8 112v176M180.2 200v88M219.6 200v88M259 112v176M298.4 200v88" stroke="${NUIT}" stroke-width="4" opacity=".28"/>
  <path d="M88 112h27v88a6 6 0 0 1-6 6H94a6 6 0 0 1-6-6zM167 112h27v88a6 6 0 0 1-6 6h-15a6 6 0 0 1-6-6zM206 112h27v88a6 6 0 0 1-6 6h-15a6 6 0 0 1-6-6zM285 112h27v88a6 6 0 0 1-6 6h-15a6 6 0 0 1-6-6z" fill="${NUIT}"/>`;

/* Basse */
const basse = (c) => `<g transform="translate(216 214) rotate(-40) scale(.84)">
  <rect x="-10" y="-190" width="20" height="230" ${VOILE}/><path d="M-19-240h28a10 10 0 0 1 10 10v44h-38z" fill="${CLAIR}"/>
  <path d="${CORPS_BASSE}" fill="${CLAIR}"/><rect x="-30" y="84" width="60" height="13" rx="6" fill="${NUIT}"/><rect x="-30" y="120" width="60" height="13" rx="6" fill="${NUIT}"/>
  <path class="d-cordes" d="M-7 52V164M7 52V164" stroke="${c}" stroke-width="5"/></g>`;

/* Batterie */
const batterie = (c) => `
  <path d="M84 126v212M316 126v212" ${FIL}/>
  <rect x="112" y="134" width="80" height="62" rx="14" ${VOILE}/><rect x="208" y="134" width="80" height="62" rx="14" ${VOILE}/>
  <g class="d-cymbale"><rect x="38" y="116" width="92" height="12" rx="6" fill="${CLAIR}"/></g><g class="d-cymbale"><rect x="270" y="116" width="92" height="12" rx="6" fill="${CLAIR}"/></g>
  <circle cx="200" cy="258" r="86" fill="${CLAIR}"/><circle cx="200" cy="258" r="66" fill="${NUIT}"/><circle class="d-grosse" cx="200" cy="258" r="24" fill="${c}"/>`;

/* Projecteur et son faisceau */
const projecteur = (c) => `
  <path class="d-faisceau" d="M176 214L326 96v220L176 238z" ${VOILE}/><path d="M330 88v236" stroke="${CLAIR}" stroke-width="12" stroke-linecap="round"/>
  <rect x="54" y="176" width="134" height="100" rx="22" fill="${CLAIR}"/><circle cx="146" cy="226" r="25" fill="${NUIT}"/><circle class="d-voyant" cx="146" cy="226" r="11" fill="${c}"/>
  <path d="M78 212h22M78 230h22" stroke="${NUIT}" stroke-width="6" stroke-linecap="round" opacity=".5"/>`;

/* Appareil photo */
const photo = (c) => `
  <path d="M148 138l12-28a16 16 0 0 1 15-10h50a16 16 0 0 1 15 10l12 28z" ${VOILE}/>
  <rect x="62" y="130" width="276" height="180" rx="32" fill="${CLAIR}"/>
  <circle cx="200" cy="220" r="64" fill="${NUIT}"/><circle class="d-objectif" cx="200" cy="220" r="40" fill="none" stroke="${c}" stroke-width="9"/><circle cx="296" cy="168" r="9" fill="${NUIT}"/>`;

/* Caméra du live */
const live = (c) => `
  <path d="M184 270v84M184 270l-62 84M184 270l62 84" ${FIL}/>
  <path d="M268 176l66-38a8 8 0 0 1 12 7v106a8 8 0 0 1-12 7l-66-38z" ${VOILE}/>
  <rect x="60" y="120" width="216" height="150" rx="32" fill="${CLAIR}"/>
  <path class="d-niveau" d="M124 184v22M150 170v50M176 178v34M202 164v62" stroke="${NUIT}" stroke-width="10" stroke-linecap="round"/><circle class="d-voyant" cx="244" cy="152" r="10" fill="${c}"/>`;

const OBJETS = { lead, guitare, piano, basse, batterie, projecteur, photo, live };
const GROUPE = { lead: 'lead', projecteur: 'media', photo: 'media', live: 'media' };

const svg = (corps, vue = '0 0 400 400', plus = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vue}" aria-hidden="true" ${plus}>${corps}</svg>`;

/** Un objet seul, à poser sur une carte bleu nuit (classe « feuille »). */
export const dessinRole = (role, vue) => svg(OBJETS[role](TOUCHE[GROUPE[role] ?? 'musiciens']), vue);

/* Sur les tuiles : un seul objet, en grand, qui sort du cadre. */
const scene = (objet, couleur, x, y, k) =>
  svg(`<g transform="translate(${x} ${y}) scale(${k})">${objet(couleur)}</g>`, '0 0 520 380', 'preserveAspectRatio="xMaxYMid meet"');
export const sceneLead = () => scene(lead, '#0b3e3b', 130, 0, 1.12);
export const sceneMusiciens = () => scene(guitare, '#b79ad0', 110, -8, 1.14);
export const sceneMedia = () => scene(photo, '#f89626', 128, -14, 1.04);

/** Calendrier : page Envoyer et pages vides. */
export const dessinCalendrier = () =>
  svg(`<path d="M146 74v44M254 74v44" ${FIL.replace('width="7"', 'width="14"')}/>
    <rect x="82" y="98" width="236" height="222" rx="32" fill="${CLAIR}"/><path d="M82 156h236" stroke="${NUIT}" stroke-width="6" opacity=".25"/>
    <path class="d-coche" d="M156 240l32 32 60-66" pathLength="1" fill="none" stroke="#2f7f58" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>`);

/** Premier pas et liste vide. */
export const dessinInstruments = () => dessinRole('guitare');
