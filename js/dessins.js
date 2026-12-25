// Illustrations de NZR Planning : instruments et matériel, en aplats, couleurs de la charte, carré de 400 sur 400.
// Les classes « d-… » sont animées par styles/app.css quand le dessin est dans une zone « vivant ».

const C = {
  vert: '#40996d', vert2: '#4daf7c', vert3: '#265039',
  orange: '#f89626', orange2: '#df7f13',
  jaune: '#f4d40f', jaune2: '#e8be1f',
  violet: '#a688bf', violet2: '#836aa3', violet3: '#57446c',
  bleu: '#53819a', ciel: '#8cc7dd', nuit: '#0f2438',
  creme: '#fbf8f1', ombre: '#e2dccd', gris: '#abadb0', encre: '#2b2a2d', bois: '#3a2115',
};

/* Morceaux communs */
const note = (x, y, c, k = 1) =>
  `<g transform="translate(${x} ${y}) scale(${k})"><g class="d-note"><ellipse cx="0" cy="0" rx="13" ry="10" transform="rotate(-20)" fill="${c}"/><path d="M12-3V-46q4 14 20 18" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g></g>`;
const fond = () => `<circle cx="200" cy="200" r="146" fill="${C.bleu}" opacity=".45"/>`;
const traits = (ys, x1, x2) => ys.map((y) => `M${x1} ${y}H${x2}`).join('');

/* Lead : un micro sur son pied */
const lead = () => `
  <path d="M206 262L176 420" stroke="${C.gris}" stroke-width="12" stroke-linecap="round"/>
  <g class="d-micro">
    <g transform="rotate(38 200 200)">
      <path d="M172 178h56l-11 150a17 17 0 0 1-34 0z" fill="${C.violet}"/><path d="M206 178h22l-11 150a17 17 0 0 1-17 16z" fill="${C.violet2}"/>
      <rect x="190" y="212" width="20" height="34" rx="10" fill="${C.creme}"/><rect class="d-voyant" x="194" y="216" width="12" height="13" rx="6" fill="${C.vert}"/>
      <circle cx="200" cy="116" r="60" fill="${C.creme}"/>
      <path d="M200 56a60 60 0 0 1 0 120q34-60 0-120z" fill="${C.ombre}"/>
      <path d="M160 72q40 26 80 0M143 98q57 32 114 0M143 134q57-32 114 0M160 160q40-26 80 0M200 56v120M172 63q-22 53 0 106M228 63q22 53 0 106" fill="none" stroke="${C.gris}" stroke-width="4"/>
      <rect x="156" y="162" width="88" height="24" rx="10" fill="${C.jaune}"/>
    </g>
  </g>
  <path d="M158 250l52 40" stroke="${C.encre}" stroke-width="26" stroke-linecap="round"/><circle cx="196" cy="280" r="7" fill="${C.jaune}"/>
  ${note(96, 158, C.jaune, 1.15)}${note(124, 92, C.orange, 0.9)}`;

/* Guitare sèche */
const CAISSE = 'M0-22C-32-22-64-14-64 24-64 50-50 56-50 74-50 92-86 100-86 142-86 184-46 196 0 196 46 196 86 184 86 142 86 100 50 92 50 74 50 56 64 50 64 24 64-14 32-22 0-22Z';
const guitare = () => `
  <g class="d-balance"><g transform="translate(186 208) rotate(32) scale(.8)">
    <path d="${CAISSE}" fill="${C.orange2}" transform="translate(9 9)"/><path d="${CAISSE}" fill="${C.orange}"/>
    <path d="M34 92q36 18 36 52-2 26-28 36 32-42-8-88z" fill="${C.orange2}" opacity=".7"/>
    <circle cx="0" cy="62" r="31" fill="${C.creme}"/><circle cx="0" cy="62" r="23" fill="${C.bois}"/>
    <rect x="-34" y="134" width="68" height="15" rx="6" fill="${C.bois}"/>
    <rect x="-13" y="-162" width="26" height="206" fill="${C.bois}"/>
    <path d="${traits([-136, -110, -84, -58, -32, -6, 20], -13, 13)}" stroke="${C.jaune2}" stroke-width="3.5"/>
    <path d="M-30-198h60M-30-176h60" stroke="${C.creme}" stroke-width="11" stroke-linecap="round"/>
    <path d="M-20-212q20-10 40 0l-5 54h-30z" fill="${C.orange2}"/>
    <path class="d-cordes" d="M-7-204V141M0-206V141M7-204V141" stroke="${C.creme}" stroke-width="2.4" opacity=".9"/>
  </g></g>
  ${note(74, 142, C.jaune, 1)}${note(330, 300, C.ciel, 0.95)}`;

/* Piano droit */
const TOUCHES = 12;
const piano = () => {
  const l = 264 / TOUCHES;
  let blanches = '';
  let noires = '';
  for (let i = 1; i < TOUCHES; i++) {
    const x = 68 + i * l;
    blanches += `M${x} 228v44`;
    if (![3, 7, 10].includes(i)) noires += `<rect x="${x - 6.5}" y="226" width="13" height="27" rx="2.5" fill="${C.encre}"/>`;
  }
  const touche = (i, n) => `<rect class="d-touche${n}" x="${68 + i * l + 1.5}" y="254" width="${l - 3}" height="18" rx="2" fill="${C.jaune}"/>`;
  return `
  <rect x="66" y="82" width="268" height="272" rx="14" fill="${C.violet2}"/><rect x="50" y="68" width="300" height="24" rx="10" fill="${C.violet}"/>
  <rect x="84" y="108" width="232" height="96" rx="8" fill="${C.violet3}"/>
  <rect x="134" y="98" width="64" height="88" rx="4" fill="${C.creme}"/><rect x="202" y="98" width="64" height="88" rx="4" fill="${C.creme}"/>
  <path d="${traits([116, 132, 148, 164], 144, 188)}${traits([116, 132, 148, 164], 212, 256)}" stroke="${C.gris}" stroke-width="3"/>
  <g fill="${C.violet3}"><circle cx="154" cy="124" r="5"/><circle cx="170" cy="132" r="5"/><circle cx="182" cy="148" r="5"/><circle cx="220" cy="140" r="5"/><circle cx="236" cy="124" r="5"/><circle cx="250" cy="156" r="5"/></g>
  <rect x="116" y="184" width="168" height="12" rx="6" fill="${C.jaune2}"/>
  <rect x="46" y="212" width="308" height="76" rx="12" fill="${C.violet}"/><rect x="46" y="276" width="308" height="14" rx="7" fill="${C.violet3}"/>
  <rect x="68" y="226" width="264" height="48" rx="4" fill="${C.creme}"/>${touche(2, 1)}${touche(5, 2)}${touche(9, 3)}
  <path d="${blanches}" stroke="${C.gris}" stroke-width="2.5"/>${noires}
  <path d="M66 288v72M334 288v72" stroke="${C.violet}" stroke-width="22" stroke-linecap="round"/>
  <path d="M182 340v14M200 340v14M218 340v14" stroke="${C.jaune2}" stroke-width="9" stroke-linecap="round"/>`;
};

/* Guitare basse */
const CORPS_BASSE = 'M-16 36C-28 40-36 28-40 2-44-20-76-18-78 14-80 48-58 58-58 82-58 104-86 114-86 150-86 186-46 198-2 198 44 198 82 184 82 146 82 112 58 102 58 82 58 62 74 54 70 32 66 10 46 12 38 28 32 40 24 40 16 36Z';
const basse = () => `
  <g class="d-balance"><g transform="translate(214 204) rotate(-34) scale(.8)">
    <path d="${CORPS_BASSE}" fill="${C.vert3}" transform="translate(-8 9)"/><path d="${CORPS_BASSE}" fill="${C.vert2}"/>
    <path d="M-34 62q34-16 66 2 2 26 18 46 12 40-26 44-24-20-52-10-22-10-14-38 12-20 8-44z" fill="${C.creme}"/>
    <rect x="-26" y="78" width="52" height="15" rx="5" fill="${C.encre}"/><rect x="-26" y="112" width="52" height="15" rx="5" fill="${C.encre}"/>
    <rect x="-28" y="158" width="56" height="17" rx="5" fill="${C.gris}"/><circle cx="54" cy="144" r="8" fill="${C.jaune}"/><circle cx="46" cy="166" r="8" fill="${C.jaune}"/>
    <rect x="-13" y="-176" width="26" height="236" fill="${C.jaune2}"/>
    <path d="${traits([-150, -122, -94, -66, -38, -10, 18, 44], -13, 13)}" stroke="${C.bois}" stroke-width="3.5"/>
    <path d="M-34-222h20M-34-206h20M-34-190h20M-34-174h20" stroke="${C.creme}" stroke-width="9" stroke-linecap="round"/>
    <path d="M-20-232q22-14 36 4 6 26-3 56h-26z" fill="${C.vert2}"/>
    <path class="d-cordes" d="M-8-222V166M-2.7-216V166M2.7-210V166M8-204V166" stroke="${C.encre}" stroke-width="2.4" opacity=".7"/>
  </g></g>
  ${note(300, 160, C.jaune, 1)}${note(64, 300, C.orange, 0.95)}`;

/* Batterie */
const batterie = () => {
  const tom = (x, y, l, h, c, o) =>
    `<path d="M${x - l} ${y}v${h}a${l} ${l * 0.28} 0 0 0 ${2 * l} 0v-${h}z" fill="${c}"/><path d="M${x + l * 0.4} ${y}v${h + l * 0.25}q${l * 0.5}-4 ${l * 0.6}-${l * 0.25}v-${h}z" fill="${o}"/><ellipse cx="${x}" cy="${y}" rx="${l}" ry="${l * 0.28}" fill="${C.creme}"/>`;
  const cymbale = (x, y, r) => `<g class="d-cymbale"><ellipse cx="${x}" cy="${y}" rx="56" ry="12" transform="rotate(${r} ${x} ${y})" fill="${C.jaune}"/><circle cx="${x}" cy="${y - 5}" r="7" fill="${C.jaune2}"/></g>`;
  const baguette = 'stroke-width="10" stroke-linecap="round"';
  return `
  <path d="M74 134V356M326 134V356M74 340l-28 24M74 340l28 24M326 340l-28 24M326 340l28 24" stroke="${C.gris}" stroke-width="7" stroke-linecap="round"/>
  ${tom(148, 176, 48, 42, C.orange, C.orange2)}${tom(252, 176, 48, 42, C.orange, C.orange2)}
  <circle cx="200" cy="284" r="84" fill="${C.orange2}"/><circle cx="200" cy="284" r="72" fill="${C.creme}"/><circle class="d-grosse" cx="200" cy="284" r="36" fill="${C.ciel}"/>
  <path d="M136 344l-16 24M264 344l16 24" stroke="${C.gris}" stroke-width="9" stroke-linecap="round"/>
  <path d="M56 316v50M116 316v50M284 322v44M348 322v44" stroke="${C.gris}" stroke-width="7" stroke-linecap="round"/>
  ${tom(86, 268, 44, 28, C.vert2, C.vert)}${tom(316, 256, 46, 66, C.orange, C.orange2)}
  ${cymbale(74, 132, -10)}${cymbale(326, 132, 10)}
  <path class="d-baguetteg" d="M88 70L144 166" stroke="${C.creme}" ${baguette}/><path class="d-baguetted" d="M312 70L256 166" stroke="${C.creme}" ${baguette}/>`;
};

/* Projection */
const projecteur = () => `
  <path class="d-faisceau" d="M200 272L84 78H316z" fill="${C.jaune}" opacity=".3"/>
  <rect x="80" y="70" width="240" height="140" rx="8" fill="${C.creme}"/><rect x="66" y="56" width="268" height="20" rx="10" fill="${C.ciel}"/><rect x="74" y="204" width="252" height="12" rx="6" fill="${C.bleu}"/>
  <g fill="none" stroke-width="12" stroke-linecap="round"><path class="d-ligne" d="M122 108h156" stroke="${C.violet2}"/><path class="d-ligne" d="M140 138h120" stroke="${C.gris}"/><path class="d-ligne" d="M130 168h140" stroke="${C.gris}"/></g>
  <rect x="40" y="348" width="320" height="20" rx="8" fill="${C.orange2}"/>
  <path d="M138 336v12M262 336v12" stroke="${C.encre}" stroke-width="14" stroke-linecap="round"/>
  <rect x="106" y="266" width="188" height="74" rx="16" fill="${C.violet}"/><path d="M106 312h188v12a16 16 0 0 1-16 16H122a16 16 0 0 1-16-16z" fill="${C.violet2}"/>
  <circle cx="200" cy="298" r="33" fill="${C.creme}"/><circle cx="200" cy="298" r="25" fill="${C.nuit}"/><circle class="d-voyant" cx="200" cy="298" r="14" fill="${C.jaune}"/>
  <path d="M124 286h26M124 300h26" stroke="${C.violet3}" stroke-width="6" stroke-linecap="round"/><circle cx="266" cy="292" r="7" fill="${C.vert2}"/>`;

/* Appareil photo */
const photo = () => `
  <g class="d-souffle">
    <path d="M96 128Q60 216 88 300M304 128Q340 216 312 300" fill="none" stroke="${C.orange}" stroke-width="12" stroke-linecap="round"/>
    <path d="M144 134l14-34a14 14 0 0 1 13-9h58a14 14 0 0 1 13 9l14 34z" fill="${C.ombre}"/><rect x="92" y="114" width="42" height="24" rx="8" fill="${C.jaune}"/>
    <rect x="66" y="130" width="268" height="180" rx="26" fill="${C.creme}"/><rect x="66" y="174" width="268" height="92" fill="${C.violet3}"/>
    <circle cx="200" cy="220" r="78" fill="${C.creme}"/><circle cx="200" cy="220" r="65" fill="${C.encre}"/><circle cx="200" cy="220" r="50" fill="${C.bleu}"/><circle cx="200" cy="220" r="29" fill="${C.nuit}"/><circle cx="181" cy="201" r="12" fill="${C.creme}"/>
    <rect x="278" y="144" width="38" height="18" rx="6" fill="${C.ciel}"/><circle cx="88" cy="153" r="7" fill="${C.vert}"/>
    <path class="d-flash" d="M306 104l18-28M334 118l32-15M280 92l3-34" stroke="${C.jaune}" stroke-width="11" stroke-linecap="round"/>
  </g>`;

/* Caméra du live */
const live = () => `
  <path d="M200 268L126 410M200 268v142M200 268l74 142" stroke="${C.gris}" stroke-width="13" stroke-linecap="round"/><rect x="168" y="252" width="64" height="24" rx="10" fill="${C.encre}"/>
  <g class="d-camera">
    <path d="M296 148l62-30a7 7 0 0 1 10 6v112a7 7 0 0 1-10 6l-62-30z" fill="${C.ciel}"/><path d="M296 180h72v56a7 7 0 0 1-10 6l-62-30z" fill="${C.bleu}"/>
    <path d="M136 112V92a12 12 0 0 1 12-12h92a12 12 0 0 1 12 12v20" fill="none" stroke="${C.encre}" stroke-width="15"/>
    <rect x="86" y="108" width="216" height="146" rx="24" fill="${C.creme}"/><path d="M86 218h216v12a24 24 0 0 1-24 24H110a24 24 0 0 1-24-24z" fill="${C.ombre}"/>
    <rect x="112" y="130" width="122" height="78" rx="10" fill="${C.nuit}"/>
    <path class="d-niveau" d="M138 180v-20M158 186v-34M178 190v-42M198 184v-30M216 178v-16" stroke="${C.jaune}" stroke-width="9" stroke-linecap="round"/>
    <circle class="d-voyant" cx="268" cy="142" r="10" fill="${C.orange}"/><path d="M256 172h26M256 190h26" stroke="${C.gris}" stroke-width="7" stroke-linecap="round"/>
    <rect x="50" y="146" width="40" height="56" rx="12" fill="${C.encre}"/>
  </g>`;

const OBJETS = { lead, guitare, piano, basse, batterie, projecteur, photo, live };

const svg = (corps, vue = '0 0 400 400', plus = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vue}" aria-hidden="true" ${plus}>${corps}</svg>`;
const scene = (corps) => svg(`<circle cx="330" cy="200" r="176" fill="#fff" opacity=".11"/>${corps}`, '0 0 520 380', 'preserveAspectRatio="xMaxYMid meet"');
const pose = (objet, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${objet()}</g>`;

/** Un objet seul, à poser sur une carte bleu nuit (classe « feuille »). */
export const dessinRole = (role, vue) => svg(`${fond()}${OBJETS[role]()}`, vue);

export const sceneLead = () => scene(`${pose(lead, 150, 4, 0.95)}${note(470, 300, C.creme, 1.1)}`);
export const sceneMusiciens = () => scene(`${pose(batterie, 176, 40, 0.88)}${pose(guitare, 36, 24, 0.9)}`);
export const sceneMedia = () => scene(`${pose(live, 190, -4, 0.86)}${pose(photo, 62, 110, 0.66)}`);

/** Calendrier et papiers découpés : pages vides. */
export const dessinCalendrier = () =>
  svg(
    `${fond()}<rect x="96" y="96" width="220" height="220" rx="22" fill="${C.orange2}" transform="rotate(5 206 206)"/>
     <rect x="88" y="88" width="224" height="224" rx="22" fill="${C.creme}"/><path d="M88 150v-40a22 22 0 0 1 22-22h180a22 22 0 0 1 22 22v40z" fill="${C.orange}"/>
     <path d="M142 70v38M258 70v38" stroke="${C.ciel}" stroke-width="16" stroke-linecap="round"/>
     <g fill="${C.ciel}"><rect x="116" y="176" width="36" height="32" rx="7"/><rect x="164" y="176" width="36" height="32" rx="7"/><rect x="212" y="176" width="36" height="32" rx="7"/><rect x="116" y="220" width="36" height="32" rx="7"/><rect x="212" y="220" width="36" height="32" rx="7"/><rect x="164" y="264" width="36" height="32" rx="7"/></g>
     <g class="d-coche"><circle cx="196" cy="236" r="34" fill="${C.vert}"/><path d="M180 237l12 12 20-24" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></g>
     <path d="M322 300l44 12-30 32z" fill="${C.jaune}"/><path d="M40 276q30-20 44 14-26 22-44-14z" fill="${C.violet}"/>`,
  );

/** Les instruments réunis : page des paramètres vide, premier pas. */
export const dessinInstruments = () => svg(`${fond()}${pose(piano, 6, 28, 0.66)}${pose(guitare, 122, 84, 0.72)}`);
