// Illustrations de NZR Planning : dessins au trait, une seule couleur (celle du texte autour).
// Carré de 400 sur 400. Trait principal, puis traits fins pour les détails (classe « f »).
// Les classes « d-… » s'animent (styles/app.css) dans une zone « vivant ».

const lignes = (ys, x1, x2) => ys.map((y) => `M${x1} ${y}H${x2}`).join('');

const lead = () => `<g transform="rotate(40 200 200)">
  <rect x="146" y="36" width="108" height="128" rx="54"/><rect x="150" y="170" width="100" height="20" rx="10"/>
  <path d="M166 190l14 150a20 20 0 0 0 40 0l14-150"/>
  <g class="f"><path class="d-pouls" d="M200 38v124M174 46q-13 54 0 108M226 46q13 54 0 108${lignes([82], 153, 247)}${lignes([104], 148, 252)}${lignes([126], 156, 244)}"/><rect x="191" y="216" width="18" height="38" rx="9"/><path d="M200 222v10M186 320h28"/></g></g>`;

/* Guitare électrique à deux cornes et trois micros */
const guitare = () => `<g transform="translate(180 214) rotate(40) scale(.84)">
  <path d="M-12 34C-26 36-32 22-38-4-44-28-70-30-76-4-82 26-62 46-60 70-58 92-84 108-88 142-92 180-60 196-14 196 36 196 84 186 88 146 91 112 62 96 60 72 58 52 74 40 72 14 70-8 48-12 40 8 34 24 26 34 12 34"/>
  <path d="M-12 56V-172M12 56V-172M-12 56H12M-12-172C-20-184-24-198-22-236-21-250 2-255 14-247 27-238 22-224 12-219 6-212 10-190 12-172"/>
  <rect x="-22" y="68" width="44" height="12" rx="6"/><rect x="-22" y="92" width="44" height="12" rx="6"/><rect x="-22" y="116" width="44" height="12" rx="6" transform="rotate(-12 0 122)"/>
  <g class="f"><path d="${lignes([-148, -124, -100, -76, -52, -28, -4, 18, 38], -12, 12)}M-24-186h-12M-25-196h-12M-25-206h-12M-25-216h-12M-25-226h-12M-24-236h-12"/>
  <path d="M-14 46c-14 6-30-8-38-32-6 10 10 34 8 56-2 22-14 34-12 52 2 14 16 16 30 16M14 46c10-2 22-8 30-18-6 16-10 30-8 46 2 22 18 34 16 60"/>
  <rect x="-22" y="150" width="44" height="16" rx="4"/><circle cx="58" cy="124" r="6"/><circle cx="62" cy="146" r="6"/><circle cx="50" cy="166" r="6"/><path class="d-cordes" d="M-7 132v18M0 131v19M7 130v20"/></g></g>`;

const piano = () => `
  <rect x="44" y="104" width="312" height="192" rx="22"/><path d="M68 284V176H332V284Z"/>
  <path d="M92 176v60h18v-60M125 176v60h18v-60M191 176v60h18v-60M224 176v60h18v-60M257 176v60h18v-60"/>
  <g class="f"><path d="M101 236v48M134 236v48M167 176v108M200 236v48M233 236v48M266 236v48M299 176v108"/><rect x="152" y="124" width="96" height="30" rx="7"/><path class="d-pouls" d="M164 139h44"/><circle cx="80" cy="139" r="9"/><circle cx="112" cy="139" r="9"/><circle cx="288" cy="139" r="9"/><circle cx="320" cy="139" r="9"/></g>`;

const basse = () => `<g transform="translate(216 214) rotate(-40) scale(.84)">
  <path d="M-12 37C-28 40-36 28-40 2-44-20-76-18-78 14-80 48-58 58-58 82-58 104-86 114-86 150-86 186-46 198-2 198 44 198 82 184 82 146 82 112 58 102 58 82 58 62 74 54 70 32 66 10 46 12 38 28 32 40 24 40 12 37"/>
  <path d="M-12 68V-188M12 68V-188M-12 68H12M-12-188l-9-10v-40q24-14 40 6 6 22-7 44z"/><rect x="-30" y="84" width="60" height="15" rx="6"/><rect x="-30" y="114" width="60" height="15" rx="6"/>
  <g class="f"><path d="${lignes([-160, -132, -104, -76, -48, -20, 8, 34, 54], -12, 12)}M-21-234h-13M-21-220h-13M-21-206h-13M-21-248h-13"/><rect x="-24" y="160" width="48" height="16" rx="5"/><circle cx="54" cy="136" r="7"/><circle cx="50" cy="162" r="7"/><path class="d-cordes" d="M-9 129v31M-3 129v31M3 129v31M9 129v31"/></g></g>`;

const batterie = () => `
  <circle cx="200" cy="262" r="84"/><rect x="112" y="122" width="78" height="54" rx="10"/><rect x="210" y="122" width="78" height="54" rx="10"/>
  <g class="d-cymbale"><path d="M32 114q44-18 88 0z"/></g><g class="d-cymbale"><path d="M280 114q44-18 88 0z"/></g><path d="M76 116V340M324 116V340"/>
  <g class="f"><circle cx="200" cy="262" r="70"/><circle class="d-grosse" cx="200" cy="262" r="24"/><path d="M112 138h78M210 138h78M76 318l-24 24M76 318l24 24M324 318l-24 24M324 318l24 24M200 144v34M190 144h20M138 320l-18 24M262 320l18 24M134 148v14M168 148v14M232 148v14M266 148v14M76 105v-9M324 105v-9"/></g>`;

const projecteur = () => `
  <rect x="46" y="172" width="142" height="104" rx="20"/><circle cx="142" cy="224" r="28"/><path d="M332 84V332M320 84h24M320 332h24M72 276v12M160 276v12"/>
  <g class="f"><circle class="d-pouls" cx="142" cy="224" r="15"/><path d="M68 204h28M68 218h28M68 232h28M68 246h28M112 188h14"/><path class="d-faisceau" d="M200 208L318 108M200 224H318M200 240L318 308" stroke-dasharray="2 13"/></g>`;

const photo = () => `
  <path d="M92 130h50l14-26a16 16 0 0 1 14-8h60a16 16 0 0 1 14 8l14 26h50a30 30 0 0 1 30 30v120a30 30 0 0 1-30 30H92a30 30 0 0 1-30-30V160a30 30 0 0 1 30-30z"/><circle cx="200" cy="220" r="66"/>
  <g class="f"><circle cx="200" cy="220" r="52"/><circle class="d-objectif" cx="200" cy="220" r="28"/><path d="M186 208a18 18 0 0 1 14-7M62 176h88M250 176h88M62 268h92M246 268h92M176 112h48"/><rect x="284" y="144" width="32" height="16" rx="5"/><path d="M84 130v-10h34v10"/></g>`;

const live = () => `
  <rect x="56" y="122" width="216" height="146" rx="26"/><path d="M272 178l58-36a9 9 0 0 1 14 7v92a9 9 0 0 1-14 7l-58-36M106 122v-16a12 12 0 0 1 12-12h88a12 12 0 0 1 12 12v16"/><path d="M144 268v14h42v-14M165 282v70M152 282l-42 70M178 282l42 70"/>
  <g class="f"><rect x="82" y="146" width="122" height="82" rx="10"/><path class="d-niveau" d="M108 180v14M126 170v34M144 176v22M162 164v46M180 178v18"/><circle class="d-pouls" cx="238" cy="154" r="9"/><path d="M226 184h24M226 200h24M226 216h24M82 248h60M318 162v66"/></g>`;

const OBJETS = { lead, guitare, piano, basse, batterie, projecteur, photo, live };

/** `poids` épaissit le trait quand le dessin est tout petit, comme dans le PDF. */
const svg = (corps, vue = '0 0 400 400', { poids = 1, couleur = 'currentColor', plus = '' } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vue}" aria-hidden="true" ${plus}><g fill="none" stroke="${couleur}" stroke-width="${7 * poids}" stroke-linecap="round" stroke-linejoin="round">${corps.replaceAll('class="f"', `stroke-width="${4 * poids}"`)}</g></svg>`;

/** Un objet seul. */
export const dessinRole = (role, vue, options) => svg(OBJETS[role](), vue, options);

/* Sur les tuiles : un seul objet, en grand. */
const scene = (objet, x, y, k) => svg(`<g transform="translate(${x} ${y}) scale(${k})">${objet()}</g>`, '0 0 520 380', { plus: 'preserveAspectRatio="xMaxYMid meet"', poids: 0.85 });
export const sceneLead = () => scene(lead, 118, -8, 1.06);
export const sceneMusiciens = () => scene(guitare, 110, -22, 1.06);
export const sceneMedia = () => scene(photo, 128, -14, 1.0);

/** Calendrier : page Envoyer et pages vides. */
export const dessinCalendrier = () =>
  svg(`<rect x="78" y="96" width="244" height="226" rx="28"/><path d="M78 156h244M142 74v42M258 74v42"/><path class="d-coche" d="M158 242l30 30 56-62" pathLength="1"/>
    <g class="f"><path d="M106 184h12M106 214h12M106 244h12M106 274h12M282 184h12M282 214h12M282 244h12M282 274h12M150 184h12M194 184h12M238 184h12"/></g>`);

/** Premier pas et liste vide. */
export const dessinInstruments = () => dessinRole('guitare');
