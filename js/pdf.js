// Écrit un vrai fichier PDF (texte net et sélectionnable, police Lato intégrée), sans Internet ni bibliothèque.

const GRAISSES = [300, 400, 700];
let polices = null;
let attente = null;

export const chargerPolices = () =>
  (attente ??= Promise.all(
    GRAISSES.map(async (g) => {
      const [mesures, fichier] = await Promise.all([
        fetch(`Polices/lato-pdf-${g}.json`).then((r) => r.json()),
        fetch(`Polices/lato-pdf-${g}.ttf`).then((r) => r.arrayBuffer()),
      ]);
      return [g, { ...mesures, fichier: new Uint8Array(fichier) }];
    }),
  ).then(
    (l) => (polices = Object.fromEntries(l)),
    (e) => {
      attente = null;
      throw e;
    },
  ));

/** Lettre absente de la police : on essaie sans son accent, sinon un point d'interrogation. */
const glyphe = (p, c) => p.g[c.codePointAt(0)] ?? p.g[c.normalize('NFD').codePointAt(0)] ?? p.g[63];

export const largeurTexte = (t, taille, graisse) => {
  const p = polices[graisse];
  let l = 0;
  for (const c of t.normalize('NFC')) l += glyphe(p, c)[1];
  return (l * taille) / 1000;
};

const n = (v) => String(Math.round(v * 1000) / 1000);
const rgb = (h) => [1, 3, 5].map((i) => n(parseInt(h.slice(i, i + 2), 16) / 255)).join(' ');
const hex4 = (v) => v.toString(16).padStart(4, '0').toUpperCase();
const octets = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0) & 255);
const unicode = (s) => `<FEFF${[...s].map((c) => hex4(c.charCodeAt(0))).join('')}>`;
const compresser = async (o) => new Uint8Array(await new Response(new Blob([o]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());

export class Pdf {
  constructor(largeur, hauteur, infos) {
    Object.assign(this, { largeur, hauteur, infos, pages: [], images: new Map(), degrades: new Map() });
  }
  page() {
    this.pages.push([]);
    this.sortie = this.pages.at(-1);
  }
  aller(i) {
    this.sortie = this.pages[i];
  }
  /** Le PDF compte depuis le bas de la page : on retourne les hauteurs ici, une fois pour toutes. */
  y(v) {
    return this.hauteur - v;
  }

  contour(x, y, l, h, rayons) {
    const max = Math.min(l, h) / 2;
    const [a, b, c, d] = rayons.map((r) => Math.min(r, max));
    const k = 0.5523;
    const p = (px, py) => `${n(px)} ${n(this.y(py))}`;
    const courbe = (x1, y1, x2, y2, x3, y3) => `${p(x1, y1)} ${p(x2, y2)} ${p(x3, y3)} c`;
    const o = [`${p(x + a, y)} m`, `${p(x + l - b, y)} l`];
    if (b) o.push(courbe(x + l - b + b * k, y, x + l, y + b - b * k, x + l, y + b));
    o.push(`${p(x + l, y + h - c)} l`);
    if (c) o.push(courbe(x + l, y + h - c + c * k, x + l - c + c * k, y + h, x + l - c, y + h));
    o.push(`${p(x + d, y + h)} l`);
    if (d) o.push(courbe(x + d - d * k, y + h, x, y + h - d + d * k, x, y + h - d));
    o.push(`${p(x, y + a)} l`);
    if (a) o.push(courbe(x, y + a - a * k, x + a - a * k, y, x + a, y));
    return `${o.join('\n')} h`;
  }
  rect(x, y, l, h, { fond, degrade, rayon = 0 }) {
    const forme = this.contour(x, y, l, h, [rayon, rayon, rayon, rayon]);
    if (fond) {
      this.sortie.push(`${rgb(fond)} rg\n${forme} f`);
      return;
    }
    const cle = degrade.join();
    if (!this.degrades.has(cle)) this.degrades.set(cle, { nom: `D${this.degrades.size}`, couleurs: degrade });
    // Dégradé à 135 degrés, comme linear-gradient(135deg, …).
    const q = (l + h) / 4;
    const cx = x + l / 2;
    const cy = this.y(y + h / 2);
    this.sortie.push(`q ${forme} W n ${n(2 * q)} 0 0 ${n(-2 * q)} ${n(cx - q)} ${n(cy + q)} cm /${this.degrades.get(cle).nom} sh Q`);
  }
  texte(t, x, y, { taille, graisse = 400, couleur, aligne = 'g' }) {
    const p = polices[graisse];
    const l = largeurTexte(t, taille, graisse);
    const x0 = aligne === 'd' ? x - l : aligne === 'c' ? x - l / 2 : x;
    const code = [...t.normalize('NFC')].map((c) => hex4(glyphe(p, c)[0])).join('');
    this.sortie.push(`BT ${rgb(couleur)} rg /F${graisse} ${n(taille)} Tf ${n(x0)} ${n(this.y(y))} Td <${code}> Tj ET`);
  }
  image(cle, img, x, y, l, h, rayons) {
    if (!this.images.has(cle)) this.images.set(cle, { nom: `I${this.images.size}`, ...img });
    this.sortie.push(`q ${this.contour(x, y, l, h, rayons)} W n ${n(l)} 0 0 ${n(h)} ${n(x)} ${n(this.y(y + h))} cm /${this.images.get(cle).nom} Do Q`);
  }
  traces(liste, x, y, e, vue, couleur) {
    const formes = liste.map(([pair, d]) => {
      const o = d.replace(/([MLCZ])([^MLCZ]*)/g, (_, c, v) => (c === 'Z' ? 'h ' : `${v} ${c.toLowerCase()} `));
      return `${o}${pair ? 'f*' : 'f'}`;
    });
    this.sortie.push(`q ${rgb(couleur)} rg ${n(e)} 0 0 ${n(-e)} ${n(x - vue[0] * e)} ${n(this.y(y) + vue[1] * e)} cm\n${formes.join('\n')}\nQ`);
  }

  async fichier() {
    const objets = [];
    const ajouter = (o) => objets.push(o) && objets.length;
    const flux = async (dico, donnees, deja = false) => {
      const o = deja ? donnees : await compresser(donnees);
      return ajouter([`<< ${dico}${deja ? '' : ' /Filter /FlateDecode'} /Length ${o.length} >>\nstream\n`, o, '\nendstream']);
    };

    const fontes = [];
    for (const g of GRAISSES) {
      const p = polices[g];
      const nom = `NZRPLA+${p.nom}`;
      const lettres = Object.entries(p.g).map(([u, [id, l]]) => [Number(u), id, l]);
      const fichier = await flux(`/Length1 ${p.fichier.length}`, p.fichier);
      const desc = ajouter(
        `<< /Type /FontDescriptor /FontName /${nom} /Flags 4 /FontBBox [${p.bbox.map(n).join(' ')}] /ItalicAngle 0 /Ascent ${n(p.asc)} /Descent ${n(p.desc)} /CapHeight ${n(p.cap)} /StemV ${n(p.stem)} /FontFile2 ${fichier} 0 R >>`,
      );
      const largeurs = [...new Map(lettres.map(([, id, l]) => [id, l]))].sort((a, b) => a[0] - b[0]).map(([id, l]) => `${id} [${n(l)}]`);
      const cid = ajouter(
        `<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${nom} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${desc} 0 R /CIDToGIDMap /Identity /DW 580 /W [${largeurs.join(' ')}] >>`,
      );
      const paires = [...new Map(lettres.map(([u, id]) => [id, u]).reverse())].map(([id, u]) => `<${hex4(id)}> <${hex4(u)}>`);
      const blocs = [];
      for (let i = 0; i < paires.length; i += 100) blocs.push(`${Math.min(100, paires.length - i)} beginbfchar\n${paires.slice(i, i + 100).join('\n')}\nendbfchar`);
      const versTexte = await flux(
        '',
        octets(
          `/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def /CMapName /Adobe-Identity-UCS def /CMapType 2 def 1 begincodespacerange <0000> <FFFF> endcodespacerange\n${blocs.join('\n')}\nendcmap CMapName currentdict /CMap defineresource pop end end`,
        ),
      );
      fontes.push(`/F${g} ${ajouter(`<< /Type /Font /Subtype /Type0 /BaseFont /${nom} /Encoding /Identity-H /DescendantFonts [${cid} 0 R] /ToUnicode ${versTexte} 0 R >>`)} 0 R`);
    }

    const ombres = [...this.degrades.values()].map(({ nom, couleurs }) => {
      const f = couleurs.slice(1).map((c, i) => `<< /FunctionType 2 /Domain [0 1] /C0 [${rgb(couleurs[i])}] /C1 [${rgb(c)}] /N 1 >>`);
      const fonction =
        f.length === 1
          ? f[0]
          : `<< /FunctionType 3 /Domain [0 1] /Functions [${f.join(' ')}] /Bounds [${f.slice(1).map((_, i) => n((i + 1) / f.length)).join(' ')}] /Encode [${f.map(() => '0 1').join(' ')}] >>`;
      return `/${nom} << /ShadingType 2 /ColorSpace /DeviceRGB /Coords [0 0 1 1] /Function ${fonction} /Extend [true true] >>`;
    });
    const dessins = [];
    for (const i of this.images.values()) {
      const id = await flux(`/Type /XObject /Subtype /Image /Width ${i.largeur} /Height ${i.hauteur} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`, i.jpeg, true);
      dessins.push(`/${i.nom} ${id} 0 R`);
    }
    const ressources = ajouter(`<< /Font << ${fontes.join(' ')} >> /Shading << ${ombres.join(' ')} >> /XObject << ${dessins.join(' ')} >> >>`);

    const contenus = [];
    for (const p of this.pages) contenus.push(await flux('', octets(p.join('\n'))));
    const racinePages = objets.length + this.pages.length + 1;
    const ids = contenus.map((c) => ajouter(`<< /Type /Page /Parent ${racinePages} 0 R /MediaBox [0 0 ${n(this.largeur)} ${n(this.hauteur)}] /Resources ${ressources} 0 R /Contents ${c} 0 R >>`));
    ajouter(`<< /Type /Pages /Kids [${ids.map((i) => `${i} 0 R`).join(' ')}] /Count ${ids.length} >>`);
    const catalogue = ajouter(`<< /Type /Catalog /Pages ${racinePages} 0 R /Lang (fr-FR) /ViewerPreferences << /DisplayDocTitle true >> >>`);
    const infos = ajouter(`<< /Title ${unicode(this.infos.titre)} /Author ${unicode(this.infos.auteur)} /Producer (NZR Planning) >>`);

    const morceaux = [];
    const positions = [];
    let taille = 0;
    const ecrire = (o) => {
      const b = typeof o === 'string' ? octets(o) : o;
      morceaux.push(b);
      taille += b.length;
    };
    ecrire('%PDF-1.6\n%\xE2\xE3\xCF\xD3\n');
    objets.forEach((o, i) => {
      positions.push(taille);
      ecrire(`${i + 1} 0 obj\n`);
      for (const part of Array.isArray(o) ? o : [o]) ecrire(part);
      ecrire('\nendobj\n');
    });
    const debut = taille;
    ecrire(`xref\n0 ${objets.length + 1}\n0000000000 65535 f \n${positions.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objets.length + 1} /Root ${catalogue} 0 R /Info ${infos} 0 R >>\nstartxref\n${debut}\n%%EOF\n`);
    return new Blob(morceaux, { type: 'application/pdf' });
  }
}
