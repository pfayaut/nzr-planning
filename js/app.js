import * as D from './donnees.js';
import * as F from './feuille.js';
import { icone } from './icones.js';
import { dessinRole, dessinCalendrier, dessinInstruments } from './dessins.js';
import { longue, majuscule, moisLong, morceaux, aujourdhui, joursDuMois, rang, NOMS_JOURS } from './dates.js';
import { PLANNINGS, preparerPlanning, datesAEnvoyer, dessinerApercu, creerPdf } from './planning.js';
import { proposer, habitudes } from './proposition.js';
import { surveillerMisesAJour, installation } from './installation.js';

const ecran = document.querySelector('#ecran');
const calme = matchMedia('(prefers-reduced-motion: reduce)');
const $ = (s, dans = document) => dans.querySelector(s);
const $$ = (s, dans = document) => [...dans.querySelectorAll(s)];
const t = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const vibrer = (ms) => navigator.vibrate?.(ms);

const etat = { ecran: 'planning', onglet: 'dates', groupe: 'lead', vue: '', envoi: 'musiciens', mois: '' };

/* ---------- Messages ---------- */
let minuterieMessage = 0;
let avantChangement = '';
const effacerMessage = () => {
  avantChangement = '';
  $('#message').innerHTML = '';
};
/** Avec `avant` (une copie des données), le message propose d'annuler. */
const dire = (texte, genre = 'ok', avant = '') => {
  const m = $('#message');
  avantChangement = avant;
  m.innerHTML = `<p class="message ${genre}">${icone(genre === 'ok' ? 'check' : 'info')}<span>${t(texte)}</span>${avant ? `<button type="button" data-action="annuler">Annuler</button>` : ''}</p>`;
  if (F.estOuverte()) $('#feuille').append(m);
  else document.body.append(m);
  clearTimeout(minuterieMessage);
  minuterieMessage = setTimeout(effacerMessage, genre === 'ok' && !avant ? 2600 : 6000);
};
D.surErreur((texte) => dire(texte, 'erreur'));

/** Papiers découpés, quand le mois est complet. */
const papiers = () => {
  if (calme.matches) return;
  const zone = document.createElement('div');
  zone.className = 'papiers';
  const couleurs = ['#f89626', '#f4d40f', '#40996d', '#53819a', '#836aa3'];
  const formes = ['polygon(0 0,100% 20%,70% 100%)', 'polygon(10% 0,100% 0,90% 100%,0 80%)', 'ellipse(50% 32%)', 'polygon(0 30%,100% 0,100% 70%,0 100%)'];
  document.body.append(zone);
  const l = innerWidth;
  const h = innerHeight;
  const fins = Array.from({ length: 34 }, (_, i) => {
    const p = document.createElement('i');
    const cote = i % 2 ? 1 : -1;
    const taille = 10 + Math.random() * 14;
    p.style.cssText = `width:${taille}px;height:${taille}px;background:${couleurs[i % 5]};clip-path:${formes[i % 4]};left:${cote > 0 ? -20 : l + 6}px;top:${h * 0.62}px`;
    zone.append(p);
    const x = cote * (l * (0.12 + Math.random() * 0.62));
    const y = -h * (0.2 + Math.random() * 0.36);
    const r = cote * (180 + Math.random() * 420);
    return p.animate(
      [
        { transform: 'none', opacity: 1, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
        { transform: `translate(${x}px, ${y}px) rotate(${r * 0.6}deg)`, opacity: 1, offset: 0.45, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' },
        { transform: `translate(${x * 1.1}px, ${h * 0.45}px) rotate(${r}deg)`, opacity: 1 },
      ],
      { duration: 1500 + Math.random() * 500, delay: Math.random() * 90, fill: 'both' },
    ).finished;
  });
  Promise.allSettled(fins).then(() => zone.remove());
};

/* ---------- Le mois ---------- */
/** Le cercle en dégradé et la grille de points, communs aux trois écrans et aux PDF. */
const TEINTES = ['lead', 'musiciens', 'media'];
const decor = (teinte) => `<div class="decor" data-teinte="${teinte}" aria-hidden="true"><i></i>${TEINTES.map((x) => `<span class="cercle-${x}"></span>`).join('')}</div>`;
const LOGO_EGLISE = '<span class="logo arrive" role="img" aria-label="Église du Nazaréen de Rémire-Montjoly"></span>';

const ONGLETS_GROUPE = { dates: 'Dates', lead: 'Lead', musiciens: 'Musiciens', media: 'Média' };
const moisVoisin = (mois, n) => {
  const [a, m] = mois.split('-').map(Number);
  const total = a * 12 + m - 1 + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`;
};
const moisActuel = () => aujourdhui().slice(0, 7);
/** On ouvre sur le premier mois déjà préparé. Sinon ce mois-ci, ou le suivant s'il finit dans la semaine. */
const moisDepart = () => {
  const [d] = D.datesChoisies();
  if (d) return d.slice(0, 7);
  const m = moisActuel();
  return joursDuMois(m).length - Number(aujourdhui().slice(8)) < 7 ? moisVoisin(m, 1) : m;
};
const estPrete = (groupe, d) => D.remplis(groupe, d) === D.rolesDe(groupe).length;
/** Prochaine date du même mois qui n'a pas encore de lead. */
const sansLead = (date) => D.datesDuMois(date.slice(0, 7)).find((d) => d > date && !D.nomPour('lead', d, 'lead'));

const rubriqueDe = (g) => D.GROUPES[g]?.rubrique ?? 'bleu';

const planning = () => `<main class="page planning">
    ${decor(etat.groupe)}
    ${LOGO_EGLISE}
    <header class="tete-mois arrive">
      <h1 aria-live="polite"></h1>
      <button data-action="mois-voisin" data-n="-1" aria-label="Mois précédent">${icone('chevron-left')}</button>
      <button data-action="mois-voisin" data-n="1" aria-label="Mois suivant">${icone('chevron-right')}</button>
    </header>
    ${
      D.personnes().length || etat.onglet === 'dates'
        ? ''
        : `<div class="carte depart arrive" style="--i:1"><span class="feuille vivant">${dessinInstruments()}</span><div><h3>Pour commencer</h3><p>Ajoutez les personnes de votre équipe.</p></div>
           <button class="btn btn-principal btn-grand" data-action="premiere-personne">${icone('user-plus')} Ajouter une personne</button></div>`
    }
    <div class="groupes arrive" style="--i:1" role="group" aria-label="Quel groupe"><i class="curseur"></i>${Object.entries(ONGLETS_GROUPE)
      .map(([g, nom]) => `<button data-action="changer-groupe" data-groupe="${g}" data-rubrique="${rubriqueDe(g)}">${nom}</button>`)
      .join('')}</div>
    <section class="mois-corps arrive" style="--i:2"></section>
  </main>`;

const place = (groupe, d, r) => {
  const id = D.affectations(groupe, d)[r.id];
  const nom = D.personne(id)?.nom;
  const absente = nom && D.absent(id, d);
  // Un prénom long s'écrit un peu plus petit plutôt que de se couper.
  const serre = nom && Math.max(...nom.split(/[\s-]+/).map((m) => m.length)) > 7;
  return `<button class="place ${serre ? 'serre' : ''} ${nom ? '' : 'vide'} ${absente ? 'souci' : ''}" data-action="ouvrir-place" data-date="${d}" data-role="${r.id}" aria-label="${r.nom}, ${longue(d)} : ${nom ? t(nom) + (absente ? ', absence notée' : '') : 'à choisir'}">${
    nom ? `<strong>${t(nom)}</strong>${absente ? '<small>Absence</small>' : ''}` : icone('plus')
  }</button>`;
};
/** Redessine le mois. `sens` : le contenu arrive de ce côté. `touchee` : la place qui vient de changer. */
const majPlanning = ({ sens = 0, touchee } = {}) => {
  const corps = $('.mois-corps', ecran);
  if (!corps) return;
  const { groupe, vue, onglet } = etat;
  const roles = D.rolesDe(groupe);
  const dates = D.datesDuMois(vue);
  const pretes = dates.filter((d) => estPrete(groupe, d)).length;
  const fini = pretes === dates.length;
  const [nomMois, annee] = moisLong(vue).split(' ');
  $('.tete-mois h1', ecran).innerHTML = `${majuscule(nomMois)} <span class="leger">${annee}</span>`;
  $('[data-n="-1"]', ecran).disabled = vue <= moisActuel();
  $('[data-n="1"]', ecran).disabled = vue >= moisVoisin(moisActuel(), 12);
  $('.decor', ecran).dataset.teinte = onglet === 'dates' ? 'musiciens' : groupe;
  const curseur = $('.curseur', ecran);
  curseur.dataset.rubrique = rubriqueDe(onglet);
  curseur.style.transform = `translateX(${Object.keys(ONGLETS_GROUPE).indexOf(onglet) * 100}%)`;
  for (const b of $$('.groupes button', ecran)) b.setAttribute('aria-pressed', b.dataset.groupe === onglet);
  if (onglet === 'dates' || !dates.length) {
    delete corps.dataset.part;
    corps.dataset.rubrique = 'bleu';
    corps.innerHTML = onglet === 'dates' ? vueDates(vue, dates) : vueSansDate(vue);
    if (sens && !calme.matches) corps.animate([{ opacity: 0, transform: `translateX(${sens * 26}px)` }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
    return;
  }

  const musiciensApres = groupe === 'lead' && fini && dates.some((d) => !estPrete('musiciens', d));
  const bouton =
    groupe !== 'lead'
      ? `<button class="btn ${fini ? 'btn-secondaire' : 'btn-principal'}" data-action="proposer-mois">${icone('calendar-check')} Proposer</button>`
      : !fini
        ? `<button class="btn btn-principal" data-action="suite-leads">${icone('user-plus')} Choisir les leads</button>`
        : musiciensApres
          ? `<button class="btn btn-principal" data-action="proposer-musiciens">Proposer les musiciens ${icone('arrow-right')}</button>`
          : '';
  const part = dates.length ? pretes / dates.length : 0;
  const partAvant = Number(corps.dataset.part ?? part);
  corps.dataset.part = part;
  corps.dataset.rubrique = D.GROUPES[groupe].rubrique;
  corps.style.setProperty('--n', roles.length);
  corps.innerHTML = `
    <div class="ligne-mois"><div class="avancee"><p class="${fini ? 'fini' : ''}">${fini ? `${icone('check')} Tout est prêt` : `<strong>${pretes} date${pretes > 1 ? 's' : ''} prête${pretes > 1 ? 's' : ''}</strong> <span>sur ${dates.length}</span>`}</p><span class="jauge"><i style="transform:scaleX(${part})"></i></span></div>${bouton}</div>
    ${
      roles.length > 1
        ? `<div class="colonnes">${roles.map((r) => `<button data-action="ouvrir-colonne" data-role="${r.id}" aria-label="${r.nom} : choisir plusieurs dates">${dessinRole(r.id, '0 34 400 346')}<span>${r.nom}</span></button>`).join('')}</div>`
        : ''
    }
    <ul class="rangs">${dates
      .map((d) => {
        const m = morceaux(d);
        const lead = groupe === 'musiciens' ? D.nomPour('lead', d, 'lead') : '';
        return `<li class="rang"><div class="rang-date ${m.jour === 'dim.' ? 'dimanche' : ''}"><span>${m.jour}</span><strong>${m.numero}</strong></div>
          <div class="rang-corps">${groupe === 'musiciens' ? `<p class="rang-lead">${lead ? `Lead : <strong>${t(lead)}</strong>` : 'Lead à choisir'}</p>` : ''}<div class="places">${roles.map((r) => place(groupe, d, r)).join('')}</div></div></li>`;
      })
      .join('')}</ul>
    <button class="btn btn-secondaire autre-date" data-action="changer-groupe" data-groupe="dates">${icone('calendar-plus')} Modifier les dates</button>`;
  if (calme.matches) return;
  if (part !== partAvant) $('.jauge i', corps).animate([{ transform: `scaleX(${partAvant})` }, { transform: `scaleX(${part})` }], { duration: 420, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
  if (sens) $('.rangs', corps).animate([{ opacity: 0, transform: `translateX(${sens * 26}px)` }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
  if (touchee)
    $(`.place[data-date="${touchee[0]}"][data-role="${touchee[1]}"]`, corps)?.animate([{ transform: 'scale(0.9)' }, { transform: 'scale(1.05)', offset: 0.55 }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
};
const changerGroupe = (onglet) => {
  if (onglet === etat.onglet) return;
  const ordre = Object.keys(ONGLETS_GROUPE);
  const sens = ordre.indexOf(onglet) > ordre.indexOf(etat.onglet) ? 1 : -1;
  etat.onglet = onglet;
  if (D.GROUPES[onglet]) etat.groupe = onglet;
  history.replaceState(history.state, '', `#${onglet}`);
  majPlanning({ sens });
  if (scrollY > 120) scrollTo(0, 0);
};
const changerMois = (mois) => {
  const sens = mois > etat.vue ? 1 : -1;
  etat.vue = mois;
  majPlanning({ sens });
};
/* ---------- Première étape : les dates ---------- */
const vueDates = (mois, choisies) => {
  const jours = joursDuMois(mois);
  const auj = aujourdhui();
  return `<div class="etape-dates">
    <div><h2>Quelles <strong>dates&nbsp;?</strong></h2><p class="secondaire">Touchez les dates à programmer. Touchez un jour, comme «&nbsp;dim&nbsp;», pour prendre tous ceux du mois.</p></div>
    <div class="calendrier" role="group" aria-label="${majuscule(moisLong(mois))}">
      ${NOMS_JOURS.map((nom, i) => {
        const libres = jours.filter((d) => rang(d) === i && d >= auj);
        return `<button class="cal-jour" data-action="dates-jour" data-rang="${i}" aria-pressed="${libres.length > 0 && libres.every((d) => choisies.includes(d))}" aria-label="Tous les ${nom}s du mois" ${libres.length ? '' : 'disabled'}>${nom.slice(0, 3)}</button>`;
      }).join('')}
      ${jours
        .map((d, i) => {
          const n = D.placees(d);
          return `<button class="cal-date" ${i ? '' : `style="grid-column-start:${rang(d) + 1}"`} data-action="date-basculer" data-date="${d}" aria-pressed="${choisies.includes(d)}" ${d < auj ? 'disabled' : ''} aria-label="${longue(d)}${n ? `, ${n} personne${n > 1 ? 's' : ''}` : ''}">${i + 1}${n ? '<i></i>' : ''}</button>`;
        })
        .join('')}
    </div>
    ${choisies.some(D.placees) ? '<p class="legende"><i></i> Des personnes sont déjà choisies ce jour-là.</p>' : ''}
    <div class="suite-dates"><p class="compte-dates" aria-live="polite">${choisies.length ? `<strong>${choisies.length} date${choisies.length > 1 ? 's' : ''}</strong> choisie${choisies.length > 1 ? 's' : ''}` : 'Aucune date choisie pour l’instant'}</p>
    <button class="btn btn-principal btn-grand large" data-action="dates-suite" ${choisies.length ? '' : 'disabled'}>Choisir les personnes ${icone('arrow-right')}</button></div>
  </div>`;
};
const vueSansDate = (mois) => `<div class="page-vide"><span class="feuille">${dessinCalendrier()}</span><h3>Aucune date en ${nomDuMois(mois)}</h3><p>Choisissez d’abord les dates à programmer. Vous choisirez les personnes ensuite.</p>
    <button class="btn btn-principal btn-grand large" data-action="changer-groupe" data-groupe="dates">${icone('calendar-plus')} Choisir les dates</button></div>`;
const basculerDates = (dates, oui) => {
  const touchees = dates.filter((d) => D.datesDuMois(etat.vue).includes(d) !== oui);
  const perdues = oui ? 0 : touchees.reduce((n, d) => n + D.placees(d), 0);
  const avant = D.copie();
  D.choisirDates(touchees, oui);
  vibrer(8);
  const { action, date, rang: r } = document.activeElement?.dataset ?? {};
  majPlanning();
  if (action) $(`[data-action="${action}"]${date ? `[data-date="${date}"]` : `[data-rang="${r}"]`}`, ecran)?.focus({ preventScroll: true });
  if (perdues) dire(`${touchees.length === 1 ? `${majuscule(longue(touchees[0]))} retiré` : `${touchees.length} dates retirées`}, avec ${perdues === 1 ? 'la personne choisie' : `les ${perdues} personnes choisies`}.`, 'ok', avant);
};

/* ---------- Choisir une personne ---------- */
let flux = null;

const initiales = (nom) => {
  const m = nom.replace(/^(sr|fr|sœur|soeur|frère)\.?\s+/i, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  return m.length ? (m[0][0] + (m.length > 1 ? m.at(-1)[0] : '')).toUpperCase() : '?';
};
const teteFeuille = (titre, sous = '') =>
  `<div class="tete-feuille"><div><h2 id="titre-feuille" tabindex="-1" data-focus>${titre}</h2>${sous && `<p class="secondaire">${sous}</p>`}</div>
   <button type="button" class="btn fermer" data-action="fermer-feuille">${icone('x')} Fermer</button></div>`;

const fois = (n) => (n ? `${n} date${n > 1 ? 's' : ''}` : 'Aucune date');
const vueChoix = () => {
  const { groupe, date, role: rid, suite } = flux;
  const r = D.role(rid);
  const actuel = D.affectations(groupe, date)[rid];
  const mois = date.slice(0, 7);
  const avecLead = groupe === 'musiciens' ? (habitudes('musiciens')[D.affectations('lead', date).lead] ?? {}) : {};
  const habitude = (id) => avecLead[id] ?? 0;
  // Les personnes libres ce jour-là d'abord, puis celles qui ont le moins servi.
  const gens = D.personnesPour(rid)
    .map((p) => ({ ...p, note: D.absent(p.id, date) ? 'Absence notée' : (D.dejaPris(p.id, date, rid)?.deja ?? ''), fois: D.tours(p.id, mois) }))
    .sort((a, b) => !!a.note - !!b.note || a.fois - b.fois || habitude(b.id) - habitude(a.id));
  // Les trois plus adaptées en premier, quand la liste est longue.
  const libres = gens.filter((p) => !p.note).length;
  const separer = gens.length > 4 && libres > 3;
  const roles = D.rolesDe(groupe);
  const lead = groupe === 'musiciens' && D.nomPour('lead', date, 'lead');
  return `<div class="vue">
    ${teteFeuille(`<span class="leger">${r.question[0]}</span> ${r.question[1].replace(' ?', '&nbsp;?')}`, majuscule(longue(date)) + (lead ? `<br />Lead : ${t(lead)}` : ''))}
    ${roles.length < 2 ? '' : `<div class="etapes" style="--n:${roles.length}">${roles
      .map((x) => {
        const nom = D.nomPour(groupe, date, x.id);
        return `<button class="etape ${nom ? 'pris' : ''}" data-action="aller-role" data-role="${x.id}" aria-label="${x.nom}${nom ? `, ${t(nom)}` : ''}" ${x.id === rid ? 'aria-current="step"' : ''}><span class="feuille ${x.id === rid ? 'vivant' : ''}">${dessinRole(x.id, '0 34 400 346')}<span class="coche">${icone('check')}</span></span></button>`;
      })
      .join('')}</div>`}
    ${gens.length ? '' : `<p class="vide-court">Personne n’est encore dans la liste pour ce rôle.</p>`}
    <div class="noms">${gens
      .map((p, i) => {
        const titre = !separer || (i !== 0 && i !== 3) ? '' : `<h3 class="titre-noms">${i ? 'Les autres' : 'Conseillés'}</h3>`;
        return `${titre}<button class="nom arrive" style="--i:${Math.min(i, 8) * 0.5}" data-action="choisir" data-id="${p.id}" aria-pressed="${p.id === actuel}">
          <span class="initiales">${t(initiales(p.nom))}</span><span class="nom-texte"><strong>${t(p.nom)}</strong>${p.note ? `<small>${p.note}</small>` : `<small class="fois">${fois(p.fois)}</small>`}</span></button>`;
      })
      .join('')}
      <button class="nom nom-ajout arrive" style="--i:${Math.min(gens.length, 9) * 0.5}" data-action="ajouter-ici">${icone('user-plus')}<span class="nom-texte"><strong>Ajouter une personne</strong></span></button>
    </div>
    ${suite && !actuel ? `<button class="btn btn-secondaire large" data-action="passer">${D.premierVide(groupe, date, rid) || (groupe === 'lead' && sansLead(date)) ? `Passer ${icone('arrow-right')}` : `${icone('check')} Terminer`}</button>` : ''}
    ${suite ? '' : `<div class="outils">${
      actuel ? `<button class="btn btn-secondaire" data-action="absent-ici">${icone('calendar-off')} Absent ce jour-là</button><button class="btn btn-secondaire" data-action="retirer">${icone('x')} Laisser vide</button>` : ''
    }${gens.length ? `<button class="btn btn-secondaire" data-action="serie">${icone('calendar-check')} Choisir plusieurs dates</button>` : ''}</div>`}
  </div>`;
};
const ouvrirChoix = (rid, date, suite = false) => {
  const { groupe } = D.role(rid);
  flux = { groupe, date, role: rid, suite, avant: D.copie(), note: '', complet: moisComplet(groupe) };
  const f = flux;
  F.ouvrir(vueChoix(), { rubrique: D.GROUPES[groupe].rubrique, enFermant: () => finirChoix(f) });
};
const moisComplet = (groupe) => D.datesDuMois(etat.vue).length > 0 && D.datesDuMois(etat.vue).every((d) => estPrete(groupe, d));
const feter = () => {
  setTimeout(papiers, 160);
  vibrer([12, 60, 18]);
};
/** Le panneau se ferme : on dit ce qui a changé, et on propose d'annuler. */
const finirChoix = (f) => {
  const { groupe, date, role: rid, avant, note, complet: deja } = f;
  if (flux === f) flux = null;
  if (D.copie() === avant) return;
  const ancien = JSON.parse(avant).programmes[groupe];
  const maintenant = D.programme(groupe);
  const changees = [...new Set([...Object.keys(ancien), ...Object.keys(maintenant)])].flatMap((d) => D.rolesDe(groupe).filter((r) => ancien[d]?.[r.id] !== maintenant[d]?.[r.id]).map((r) => [d, r]));
  const complet = !deja && moisComplet(groupe);
  const [d, r] = changees.length === 1 ? changees[0] : [date, D.role(rid)];
  const nom = D.nomPour(groupe, d, r.id);
  dire(
    complet ? `${majuscule(nomDuMois(etat.vue))} est complet.` : note || (changees.length > 1 ? `${changees.length} places ont changé.` : nom ? `${nom}, ${r.nom.toLowerCase()} le ${longue(d)}.` : `${r.nom} : place vide le ${longue(d)}.`),
    'ok',
    avant,
  );
  if (complet) feter();
};
const roleSuivant = () => {
  const { groupe, date, role: rid, suite } = flux;
  const prochain = suite && D.premierVide(groupe, date, rid);
  if (prochain) {
    flux.role = prochain.id;
    F.changer(vueChoix(), 1);
    return;
  }
  const autreLead = suite && groupe === 'lead' && sansLead(date);
  if (autreLead) {
    flux.date = autreLead;
    F.changer(vueChoix(), 1);
    return;
  }
  F.fermer();
};
const prendre = (id) => {
  const { groupe, date, role: rid } = flux;
  const ancien = D.dejaPris(id, date, rid);
  if (ancien) flux.note = `${D.personne(id).nom} n’est plus ${ancien.deja.slice(5)} ce jour-là.`;
  D.affecter(groupe, date, rid, id);
  vibrer(12);
  majPlanning({ touchee: [date, rid] });
};

/* Une personne, plusieurs dates. */
const vueSerie = () => {
  const { groupe, role: rid, id } = flux;
  const p = D.personne(id);
  return `<div class="vue">
    ${teteFeuille(`<span class="leger">${D.role(rid).nom}</span> ${deMois(etat.vue)}`, 'Choisissez une personne, puis touchez ses dates.')}
    <div class="puces" role="group" aria-label="Qui">${D.personnesPour(rid)
      .map((x) => `<button data-action="serie-qui" data-id="${x.id}" aria-pressed="${x.id === id}">${t(x.nom)}<span>${D.tours(x.id, etat.vue)}</span></button>`)
      .join('')}</div>
    ${p ? '' : '<p class="vide-court">Personne n’est encore dans la liste pour ce rôle.</p>'}
    <div class="cases serie">${D.datesDuMois(etat.vue)
      .map((d) => {
        const m = morceaux(d);
        const nom = D.nomPour(groupe, d, rid);
        const absente = p && D.absent(id, d);
        const autre = p && D.dejaPris(id, d, rid);
        return `<button class="case-date" data-action="serie-date" data-date="${d}" aria-pressed="${!!p && D.affectations(groupe, d)[rid] === id}" ${!p || absente || autre ? 'disabled' : ''} aria-label="${longue(d)} : ${absente ? 'absence notée' : autre ? autre.deja.toLowerCase() : nom ? t(nom) : 'à choisir'}"><span>${m.jour} <strong>${m.numero}</strong></span><small>${absente ? 'Absence' : autre ? autre.nom : nom ? t(nom) : 'Libre'}</small></button>`;
      })
      .join('')}</div>
    <button class="btn btn-principal btn-grand large" data-action="fermer-feuille">${icone('check')} Terminer</button>
  </div>`;
};
const ouvrirSerie = (rid) => {
  const { groupe } = D.role(rid);
  flux = { groupe, date: D.datesDuMois(etat.vue)[0], role: rid, suite: false, avant: D.copie(), note: '', complet: moisComplet(groupe), id: D.personnesPour(rid)[0]?.id };
  const f = flux;
  F.ouvrir(vueSerie(), { rubrique: D.GROUPES[groupe].rubrique, enFermant: () => finirChoix(f) });
};
/** Rafraîchit la série sur place, sans la faire glisser. */
const majSerie = () => {
  const zone = $('#feuille .zone');
  const y = zone.scrollTop;
  const actif = document.activeElement?.dataset ?? {};
  const cible = actif.action === 'serie-date' ? `[data-date="${actif.date}"]` : `.puces [data-id="${flux.id}"]`;
  zone.innerHTML = vueSerie();
  zone.scrollTop = y;
  $(cible, zone)?.focus({ preventScroll: true });
};

/* ---------- Proposer le mois ---------- */
let prop = null;
const nomDuMois = (m) => moisLong(m).split(' ')[0];
const deMois = (m) => (/^[aeiouy]/.test(nomDuMois(m)) ? `d’${nomDuMois(m)}` : `de ${nomDuMois(m)}`);
const caseDate = (d, coche, action) => {
  const m = morceaux(d);
  return `<button type="button" class="case-date" data-action="${action}" data-date="${d}" aria-pressed="${coche}" aria-label="${longue(d)}"><span>${m.jour}</span><strong>${m.numero}</strong></button>`;
};
const boutonRetour = (action) => `<button type="button" class="btn btn-secondaire btn-grand large" data-action="${action}">${icone('arrow-left')} Retour</button>`;

const ouvrirProposition = () => {
  const { groupe } = etat;
  const mois = etat.vue;
  const toutes = D.datesDuMois(mois);
  // On part des leads déjà choisies ; sans aucune, toutes les dates sont cochées.
  const avecLead = toutes.filter((d) => D.nomPour('lead', d, 'lead'));
  prop = { groupe, mois, toutes, sansLead: !avecLead.length, dates: new Set(avecLead.length ? avecLead : toutes), remplacer: false, vues: new Set(), plan: null };
  const p = prop;
  F.ouvrir(vueProposition(), { rubrique: D.GROUPES[groupe].rubrique, enFermant: () => finirProposition(p) });
};
const finirProposition = (p) => {
  if (prop === p) prop = null;
  majPlanning();
};
const dejaChoisis = () => [...prop.dates].some((d) => D.remplis(prop.groupe, d));
const gensDuGroupe = () => D.personnes().filter((p) => p.roles.some((r) => D.role(r).groupe === prop.groupe));
const vueProposition = () => {
  const { groupe, mois, toutes, dates, remplacer } = prop;
  const absents = gensDuGroupe().filter((p) => p.absences.some((d) => toutes.includes(d))).length;
  return `<div class="vue">
    ${teteFeuille(`<span class="leger">Proposer</span> ${nomDuMois(mois)}`, D.GROUPES[groupe].nom)}
    ${prop.sansLead && groupe === 'musiciens' ? `<p class="secondaire">Aucune lead n’est choisie ce mois-ci. Vous pouvez continuer, ou commencer par les leads.</p><button class="btn btn-secondaire large" data-action="aller-leads">${icone('user-plus')} Choisir les leads</button>` : ''}
    <div><h3 class="titre-bloc">Quelles dates&nbsp;?</h3><div class="cases">${toutes.map((d) => caseDate(d, dates.has(d), 'prop-date')).join('')}</div></div>
    <button class="btn btn-secondaire btn-grand large" data-action="prop-absences">${icone('calendar-off')} Absences${absents ? `&nbsp;: ${absents} personne${absents > 1 ? 's' : ''}` : ''}</button>
    ${dejaChoisis() ? `<label class="option"><input type="checkbox" data-champ="remplacer" ${remplacer ? 'checked' : ''} /><span>Refaire aussi les places déjà choisies</span></label>` : ''}
    <button class="btn btn-principal btn-grand large" data-action="prop-lancer" ${dates.size ? '' : 'disabled'}>${icone('calendar-check')} Proposer</button>
  </div>`;
};
const vueResultat = () => {
  const { groupe, mois, plan } = prop;
  const roles = D.rolesDe(groupe);
  const vides = Object.values(plan).reduce((n, a) => n + roles.filter((r) => !a[r.id]).length, 0);
  const compte = gensDuGroupe()
    .map((p) => [p.nom, toursProposes(p.id)])
    .sort((a, b) => b[1] - a[1]);
  return `<div class="vue">
    ${teteFeuille(`<span class="leger">Proposition</span> ${deMois(mois)}`, 'Touchez un nom pour le changer.')}
    ${vides ? `<p class="erreur alerte">${vides === 1 ? 'Une place reste vide. Touchez-la pour choisir quelqu’un.' : `${vides} places restent vides. Touchez-les pour choisir quelqu’un.`}</p>` : ''}
    <div class="resultat">${Object.entries(plan)
      .map(([d, a]) => {
        const m = morceaux(d);
        const lead = groupe === 'musiciens' && D.nomPour('lead', d, 'lead');
        return `<section class="res-jour" aria-label="${longue(d)}"><h3><strong>${m.numero}</strong> ${longue(d).split(' ')[0]}${lead ? `<span>${t(lead)}</span>` : ''}</h3><div>${roles
          .map((r) => {
            const nom = D.personne(a[r.id])?.nom;
            return `<button class="res-place ${nom ? '' : 'vide'}" data-action="prop-changer" data-date="${d}" data-role="${r.id}"><small>${r.nom}</small><strong>${nom ? t(nom) : 'À choisir'}</strong></button>`;
          })
          .join('')}</div></section>`;
      })
      .join('')}</div>
    <div><h3 class="titre-bloc">Nombre de dates ${deMois(mois)}</h3><ul class="compteurs">${compte.map(([nom, n]) => `<li><span>${t(nom)}</span><strong>${n}</strong></li>`).join('')}</ul></div>
    <div class="deux"><button class="btn btn-secondaire btn-grand" data-action="prop-lancer">${icone('refresh')} Autre idée</button><button class="btn btn-principal btn-grand" data-action="prop-garder">${icone('check')} Garder</button></div>
  </div>`;
};
/** Dates du mois où la personne servirait si la proposition était gardée. */
const toursProposes = (id) => {
  const dates = new Set();
  for (const g of Object.keys(D.GROUPES))
    for (const [d, a] of Object.entries(D.programme(g))) if (d.startsWith(prop.mois) && !(g === prop.groupe && prop.plan[d]) && Object.values(a).includes(id)) dates.add(d);
  for (const [d, a] of Object.entries(prop.plan)) if (Object.values(a).includes(id)) dates.add(d);
  return dates.size;
};
const vueRemplacer = () => {
  const { groupe, plan, place } = prop;
  const { date, role: rid } = place;
  const r = D.role(rid);
  const gens = D.personnesPour(rid)
    .map((p) => {
      const ici = D.rolesDe(groupe).find((x) => x.id !== rid && plan[date][x.id] === p.id);
      const ailleurs = D.ROLES.find((x) => x.groupe !== groupe && D.affectations(x.groupe, date)[x.id] === p.id);
      return { ...p, note: D.absent(p.id, date) ? 'Absence notée' : ((ici ?? ailleurs)?.deja ?? ''), n: toursProposes(p.id) };
    })
    .sort((a, b) => !!a.note - !!b.note || a.n - b.n);
  return `<div class="vue">
    ${teteFeuille(`<span class="leger">${r.question[0]}</span> ${r.question[1].replace(' ?', '&nbsp;?')}`, majuscule(longue(date)))}
    <div class="noms">${gens
      .map(
        (p) => `<button class="nom" data-action="prop-prendre" data-id="${p.id}" aria-pressed="${plan[date][rid] === p.id}"><span class="initiales">${t(initiales(p.nom))}</span><span class="nom-texte"><strong>${t(p.nom)}</strong><small class="${p.note ? '' : 'fois'}">${p.note || fois(p.n)}</small></span></button>`,
      )
      .join('')}</div>
    ${gens.length ? '' : '<p class="vide-court">Personne n’est encore dans la liste pour ce rôle.</p>'}
    ${boutonRetour('prop-resultat')}
  </div>`;
};
const montrerResultat = (sens) => {
  const y = prop.defilement ?? 0;
  F.changer(vueResultat(), sens);
  $('#feuille .zone').scrollTop = y;
};

/* ---------- Absences ---------- */
let absence = null;
const texteAbsences = (id) => {
  const n = D.absencesDe(id).length;
  return n ? `Absences : ${n} date${n > 1 ? 's' : ''}` : 'Noter une absence';
};
const vueAbsents = () => `<div class="vue">
    ${teteFeuille('Qui sera absent&nbsp;?', majuscule(moisLong(prop.mois)))}
    <div class="noms">${gensDuGroupe()
      .map((p) => {
        const n = p.absences.filter((d) => prop.toutes.includes(d)).length;
        return `<button class="nom" data-action="absences-de" data-id="${p.id}"><span class="initiales">${t(initiales(p.nom))}</span><span class="nom-texte"><strong>${t(p.nom)}</strong>${n ? `<small>${n} date${n > 1 ? 's' : ''}</small>` : ''}</span></button>`;
      })
      .join('')}</div>
    ${boutonRetour('prop-reglages')}
  </div>`;
const vueAbsences = () => {
  const { id, retour: r } = absence;
  const dates = prop ? prop.toutes : [...new Set([...D.datesChoisies(), ...D.absencesDe(id)])].sort();
  const parMois = Map.groupBy ? Map.groupBy(dates, (d) => d.slice(0, 7)) : dates.reduce((m, d) => m.set(d.slice(0, 7), [...(m.get(d.slice(0, 7)) ?? []), d]), new Map());
  return `<div class="vue">
    ${teteFeuille(t(D.personne(id).nom), dates.length ? 'Touchez les dates où cette personne sera absente.' : 'Choisissez d’abord vos dates dans Planning. Vous pourrez ensuite noter les absences.')}
    ${[...parMois].map(([m, l]) => `<div><h3 class="titre-bloc">${majuscule(nomDuMois(m))}</h3><div class="cases absences">${l.map((d) => caseDate(d, D.absent(id, d), 'absence-date')).join('')}</div></div>`).join('')}
    ${boutonRetour(r)}
  </div>`;
};

/* ---------- Une personne ---------- */
let fiche = null;

const vueFiche = () => {
  const { id, nom, roles } = fiche;
  return `<form class="vue" data-formulaire="fiche" novalidate>
    ${teteFeuille(id ? 'Modifier la personne' : 'Ajouter une personne')}
    <label class="champ">Nom<input name="nom" value="${t(nom)}" placeholder="Prénom et nom" autocomplete="off" autocapitalize="words" enterkeyhint="done" maxlength="40" /></label>
    <p class="erreur" data-erreur="nom" role="alert"></p>
    <fieldset><legend>Que fait cette personne&nbsp;?</legend>
      <div class="choix-roles">${D.ROLES.map(
        (r) =>
          `<label class="choix-role" data-rubrique="${D.GROUPES[r.groupe].rubrique}"><input type="checkbox" name="role" value="${r.id}" ${roles.includes(r.id) ? 'checked' : ''} /><span class="feuille">${dessinRole(r.id, '0 34 400 346')}<span class="coche">${icone('check')}</span></span><span>${r.nom}</span></label>`,
      ).join('')}</div>
    </fieldset>
    <p class="erreur" data-erreur="roles" role="alert"></p>
    <button class="btn btn-principal btn-grand large">${icone('check')} Enregistrer</button>
    ${id ? `<button type="button" class="btn btn-secondaire large" data-action="absences-fiche">${icone('calendar-off')} ${texteAbsences(id)}</button>` : ''}
    ${id ? `<button type="button" class="btn btn-danger large" data-action="demander-suppression">${icone('trash')} Supprimer cette personne</button>` : ''}
  </form>`;
};
const ouvrirFiche = (p) => {
  fiche = p ? { id: p.id, nom: p.nom, roles: [...p.roles] } : { id: '', nom: '', roles: [] };
  const f = fiche;
  F.ouvrir(vueFiche(), {
    enFermant: () => {
      if (fiche === f) fiche = null;
    },
  });
  if (!p) $('#feuille input[name="nom"]').focus({ preventScroll: true });
};
const enregistrerFiche = (form) => {
  if (!fiche) return;
  const donnees = new FormData(form);
  const nom = String(donnees.get('nom')).trim().replace(/\s+/g, ' ');
  const roles = donnees.getAll('role');
  const erreurs = {
    nom: !nom ? 'Écrivez le nom de la personne.' : D.nomPris(nom, fiche.id) ? `${nom} est déjà dans la liste. Ajoutez une initiale pour les distinguer.` : '',
    roles: roles.length ? '' : 'Choisissez au moins un rôle.',
  };
  for (const [k, v] of Object.entries(erreurs)) $(`[data-erreur="${k}"]`, form).textContent = v;
  form.elements.nom.setAttribute('aria-invalid', !!erreurs.nom);
  if (erreurs.nom) return form.elements.nom.focus();
  if (erreurs.roles) return $('input[name="role"]', form).focus();

  const nouveau = !fiche.id;
  const id = D.enregistrerPersonne({ id: fiche.id, nom, roles });
  vibrer(12);
  if (flux) {
    // Ajout depuis le choix d'un rôle : la personne prend la place tout de suite.
    fiche = null;
    if (roles.includes(flux.role)) {
      prendre(id);
      roleSuivant();
    } else F.changer(vueChoix(), -1);
    return;
  }
  F.fermer();
  rafraichir();
  const ligne = $(`[data-id="${id}"]`, ecran);
  ligne?.scrollIntoView({ block: 'nearest' });
  if (!calme.matches) ligne?.animate([{ background: 'var(--accent-fond-2)' }, { background: 'transparent' }], { duration: 1200, easing: 'ease-out' });
  dire(nouveau ? `${nom} fait partie de l’équipe.` : 'C’est enregistré.');
};
const vueSuppression = () => {
  const n = D.datesDe(fiche.id).length;
  return `<div class="vue">
    ${teteFeuille(`Supprimer ${t(fiche.nom)}&nbsp;?`)}
    <p>${n ? `Cette personne sera aussi retirée de ${n === 1 ? 'la date à venir où elle est programmée' : `${n} dates à venir`}.` : 'Cette personne n’est programmée à aucune date.'}</p>
    <button class="btn btn-danger btn-grand large" data-action="supprimer">${icone('trash')} Supprimer</button>
    <button class="btn btn-secondaire btn-grand large" data-action="garder">Garder</button>
  </div>`;
};

/* ---------- Équipe ---------- */
const parametres = () => {
  const gens = D.personnes();
  return `<main class="page parametres">
    ${decor('musiciens')}
    ${LOGO_EGLISE}
    <h1 class="titre-ecran arrive">Équipe${gens.length ? ` <span class="leger">${gens.length} personne${gens.length > 1 ? 's' : ''}</span>` : ''}</h1>
    ${
      gens.length
        ? `<ul class="liste carte arrive" style="--i:1">${gens
            .map(
              (p) => `<li><button class="ligne" data-action="modifier" data-id="${p.id}"><span class="initiales">${t(initiales(p.nom))}</span>
                <span class="nom-texte"><strong>${t(p.nom)}</strong><span class="secondaire">${p.roles.map((r) => D.role(r).nom).join(' · ')}</span></span>${icone('chevron-right')}</button></li>`,
            )
            .join('')}</ul>`
        : `<div class="page-vide arrive" style="--i:1"><span class="feuille vivant">${dessinInstruments()}</span><h3>Votre liste est vide</h3><p>Ajoutez une personne, puis dites ce qu’elle fait. Elle apparaîtra au moment de programmer.</p></div>`
    }
    <div class="arrive" style="--i:2" id="installer">${boutonInstaller()}</div>
    <footer class="barre"><button class="btn btn-principal btn-grand" data-action="nouvelle-personne">${icone('user-plus')} Ajouter une personne</button></footer>
  </main>`;
};
const boutonInstaller = () =>
  installation.possible() ? `<button class="btn btn-secondaire btn-grand large" data-action="installer">${icone('smartphone')} Installer sur ce téléphone</button>` : '';

/* ---------- Envoyer ---------- */
let pdf = null;

const moisDisponibles = () => [...new Set(datesAEnvoyer(etat.envoi).map((d) => d.slice(0, 7)))].sort();
const envoi = () => `<main class="page envoi" data-rubrique="bleu">
    ${decor(etat.envoi)}
    ${LOGO_EGLISE}
    <h1 class="titre-ecran arrive">Envoyer</h1>
    <div class="envoi-corps"></div>
    <footer class="barre double"></footer>
  </main>`;

const majEnvoi = async (premier) => {
  // On montre d'abord une équipe qui a des dates.
  if (premier && !datesAEnvoyer(etat.envoi).length) etat.envoi = Object.keys(PLANNINGS).find((id) => datesAEnvoyer(id).length) ?? etat.envoi;
  const mois = moisDisponibles();
  if (!mois.includes(etat.mois) && (etat.mois !== 'tout' || mois.length < 2)) etat.mois = mois[0] ?? '';
  $('.decor', ecran).dataset.teinte = etat.envoi;
  const plan = preparerPlanning(etat.envoi, etat.mois === 'tout' ? '' : etat.mois);
  const corps = $('.envoi-corps', ecran);
  const barre = $('.barre', ecran);
  const choix = (action, valeur, actuel, texte) => `<button data-action="${action}" data-valeur="${valeur}" aria-pressed="${valeur === actuel}">${texte}</button>`;
  const rien = !Object.keys(PLANNINGS).some((id) => datesAEnvoyer(id).length);

  if (rien) {
    corps.innerHTML = `<div class="page-vide arrive"><span class="feuille vivant">${dessinCalendrier()}</span><h3>Rien à envoyer pour l’instant</h3><p>Programmez une première date. Le planning se prépare ensuite tout seul.</p></div>`;
    barre.innerHTML = `<button class="btn btn-principal btn-grand" data-action="retour">${icone('user-plus')} Programmer une date</button>`;
    return;
  }
  corps.innerHTML = `
    <div class="bascule ${premier ? 'arrive' : ''}" role="group" aria-label="Pour qui">${Object.entries(PLANNINGS).map(([id, p]) => choix('envoi-groupe', id, etat.envoi, p.nom)).join('')}</div>
    ${mois.length > 1 ? `<div class="mois ${premier ? 'arrive' : ''}" role="group" aria-label="Quel mois">${mois.map((m) => choix('envoi-mois', m, etat.mois, majuscule(moisLong(m).split(' ')[0]))).join('')}${choix('envoi-mois', 'tout', etat.mois, 'Tout')}</div>` : ''}
    <div class="apercu" aria-label="Aperçu du planning"></div>`;

  if (!plan.mois.length) {
    pdf = null;
    $('.apercu', corps).innerHTML = `<div class="page-vide"><span class="feuille vivant">${dessinCalendrier()}</span><h3>Aucune date pour ce groupe</h3><p>Programmez d’abord cette équipe dans Planning.</p></div>`;
    barre.innerHTML = '';
    return;
  }
  barre.innerHTML = `<button class="btn btn-secondaire btn-grand" data-action="garder-pdf">${icone('download')} Enregistrer</button><button class="btn btn-principal btn-grand" data-action="envoyer-pdf">${icone('send')} Envoyer</button>`;
  // Le PDF se fabrique pendant que l'aperçu s'affiche : l'envoi est alors immédiat.
  pdf = creerPdf(plan);
  pdf.catch(() => {});
  const pages = await dessinerApercu(plan);
  const zone = $('.apercu', ecran);
  if (!zone || !corps.isConnected) return;
  zone.replaceChildren(...pages);
  pages.forEach((p, i) => p.style.setProperty('--i', i));
};

const obtenirPdf = async () => {
  try {
    return await pdf;
  } catch {
    dire('Le PDF n’a pas pu être préparé. Fermez l’application, rouvrez-la, puis recommencez.', 'erreur');
    return null;
  }
};
const telecharger = (fichier) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(fichier);
  a.download = fichier.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
};

/* ---------- Navigation ---------- */
const ECRANS = {
  planning: { html: planning, apres: () => majPlanning() },
  parametres: { html: parametres },
  envoi: { html: envoi, apres: () => majEnvoi(true) },
};
const ONGLETS = [
  ['planning', '', 'calendar-check', 'Planning'],
  ['parametres', 'parametres', 'users', 'Équipe'],
  ['envoi', 'envoi', 'send', 'Envoyer'],
];
$('#onglets').innerHTML = ONGLETS.map(([id, vers, i, nom]) => `<button data-action="aller" data-vers="${vers}" data-ecran="${id}">${icone(i)}<span>${nom}</span></button>`).join('');

const lireAdresse = () => {
  const h = location.hash.slice(1);
  etat.ecran = h === 'parametres' || h === 'envoi' ? h : 'planning';
  if (D.GROUPES[h]) etat.groupe = h;
  if (!etat.vue || etat.vue < moisActuel()) etat.vue = moisDepart();
  if (etat.ecran !== 'planning') return;
  // Les dates d'abord ; une fois choisies, on ouvre sur les personnes.
  etat.onglet = ONGLETS_GROUPE[h] ? h : D.datesDuMois(etat.vue).length ? etat.groupe : 'dates';
};
const peindre = () => {
  const { html, apres } = ECRANS[etat.ecran];
  ecran.innerHTML = html();
  scrollTo(0, 0);
  $('meta[name="theme-color"]').content = document.documentElement.dataset.theme === 'dark' ? '#18171b' : '#eef0f2';
  for (const b of $$('#onglets button')) b.toggleAttribute('aria-current', b.dataset.ecran === etat.ecran);
  apres?.();
};
/** L'écran est déjà en place : ses arrivées ne doivent pas se rejouer. */
const finArrivees = () => {
  for (const e of $$('.arrive', ecran)) e.classList.remove('arrive');
  document.documentElement.classList.remove('sans-arrivee');
};
const rafraichir = () => {
  const y = scrollY;
  document.documentElement.classList.add('sans-arrivee');
  peindre();
  scrollTo(0, y);
  finArrivees();
};
const afficher = (sens) => {
  document.documentElement.dataset.sens = sens;
  lireAdresse();
  if (!document.startViewTransition || calme.matches || document.hidden) return peindre();
  document.documentElement.classList.add('sans-arrivee');
  const v = document.startViewTransition(peindre);
  v.finished.finally(finArrivees);
};
/** Planning reste dessous : « Retour » du téléphone y ramène toujours en une fois. */
const aller = (adresse) => {
  if (F.estOuverte()) F.fermer();
  if (adresse === location.hash.slice(1) || (!adresse && etat.ecran === 'planning')) return scrollTo({ top: 0, behavior: calme.matches ? 'instant' : 'smooth' });
  if (!adresse) return retour();
  if (adresse === 'envoi' && etat.ecran === 'planning') {
    etat.envoi = etat.groupe === 'media' ? 'media' : 'musiciens';
    etat.mois = etat.vue;
  }
  if (etat.ecran === 'planning') history.pushState({ dessus: true }, '', `#${adresse}`);
  else history.replaceState(history.state, '', `#${adresse}`);
  afficher('avant');
};
const retour = () => {
  if (history.state?.dessus) return history.back();
  history.replaceState(null, '', `#${etat.onglet}`);
  afficher('retour');
};
addEventListener('popstate', () => {
  if (F.estOuverte()) F.fermer();
  recevoirEquipe();
  afficher('retour');
});

const suiteLeads = () => {
  const date = D.datesDuMois(etat.vue).find((d) => !D.nomPour('lead', d, 'lead'));
  if (date) ouvrirChoix('lead', date, true);
};

/* ---------- Actions ---------- */
const ACTIONS = {
  aller: (b) => aller(b.dataset.vers),
  retour,
  annuler: () => {
    if (!avantChangement) return;
    D.remettre(avantChangement);
    effacerMessage();
    majPlanning();
    vibrer(8);
    dire('C’est annulé.');
  },
  'changer-groupe': (b) => changerGroupe(b.dataset.groupe),
  'date-basculer': (b) => basculerDates([b.dataset.date], b.getAttribute('aria-pressed') !== 'true'),
  'dates-jour': (b) =>
    basculerDates(
      joursDuMois(etat.vue).filter((d) => rang(d) === Number(b.dataset.rang) && d >= aujourdhui()),
      b.getAttribute('aria-pressed') !== 'true',
    ),
  'dates-suite': () => changerGroupe('lead'),
  'mois-voisin': (b) => changerMois(moisVoisin(etat.vue, Number(b.dataset.n))),
  'ouvrir-place': (b) => ouvrirChoix(b.dataset.role, b.dataset.date),
  'ouvrir-colonne': (b) => ouvrirSerie(b.dataset.role),
  'suite-leads': () => suiteLeads(),
  'proposer-musiciens': () => {
    changerGroupe('musiciens');
    ouvrirProposition();
  },
  serie: () => {
    flux.id = D.affectations(flux.groupe, flux.date)[flux.role] ?? D.personnesPour(flux.role)[0].id;
    F.changer(vueSerie(), 1);
  },
  'serie-qui': (b) => {
    flux.id = b.dataset.id;
    vibrer(8);
    majSerie();
  },
  'serie-date': (b) => {
    const { date } = b.dataset;
    const { groupe, role: rid, id } = flux;
    D.affecter(groupe, date, rid, D.affectations(groupe, date)[rid] === id ? null : id);
    vibrer(8);
    majSerie();
    majPlanning();
  },
  'absent-ici': () => {
    const { groupe, date, role: rid } = flux;
    const id = D.affectations(groupe, date)[rid];
    D.noterAbsence(id, date, true);
    D.affecter(groupe, date, rid, null);
    flux.note = `${D.personne(id).nom} : absence notée le ${longue(date)}.`;
    vibrer(12);
    majPlanning();
    // Le panneau reste ouvert : il propose tout de suite qui peut remplacer.
    F.changer(vueChoix(), 1);
  },
  'aller-role': (b) => {
    if (b.dataset.role === flux.role) return;
    const ids = D.rolesDe(flux.groupe).map((r) => r.id);
    const sens = ids.indexOf(b.dataset.role) > ids.indexOf(flux.role) ? 1 : -1;
    flux.role = b.dataset.role;
    F.changer(vueChoix(), sens);
  },
  choisir: (b) => {
    if (b.parentElement.dataset.fait) return;
    b.parentElement.dataset.fait = '1';
    for (const x of $$('.nom', b.parentElement)) x.setAttribute('aria-pressed', x === b);
    prendre(b.dataset.id);
    // Juste le temps de voir le nom se cocher.
    setTimeout(() => flux && F.estOuverte() && roleSuivant(), calme.matches ? 0 : 190);
  },
  passer: () => roleSuivant(),
  retirer: () => {
    D.affecter(flux.groupe, flux.date, flux.role, null);
    majPlanning({ touchee: [flux.date, flux.role] });
    F.fermer();
  },
  'ajouter-ici': () => {
    fiche = { id: '', nom: '', roles: [flux.role] };
    F.changer(vueFiche(), 1);
    $('#feuille input[name="nom"]').focus({ preventScroll: true });
  },
  'fermer-feuille': () => F.fermer(),
  'premiere-personne': () => {
    aller('parametres');
    setTimeout(() => ouvrirFiche(), calme.matches ? 0 : 320);
  },
  'nouvelle-personne': () => ouvrirFiche(),
  modifier: (b) => ouvrirFiche(D.personne(b.dataset.id)),
  'demander-suppression': () => F.changer(vueSuppression(), 1),
  garder: () => F.changer(vueFiche(), -1),
  supprimer: () => {
    const { id, nom } = fiche;
    D.supprimerPersonne(id);
    F.fermer();
    rafraichir();
    dire(`${nom} n’est plus dans la liste.`);
  },
  'envoi-groupe': (b) => {
    etat.envoi = b.dataset.valeur;
    majEnvoi();
    $(`[data-action="envoi-groupe"][data-valeur="${etat.envoi}"]`).focus({ preventScroll: true });
  },
  'envoi-mois': (b) => {
    etat.mois = b.dataset.valeur;
    majEnvoi();
    $(`[data-action="envoi-mois"][data-valeur="${etat.mois}"]`)?.focus({ preventScroll: true });
  },
  'ajouter-equipe': () => {
    D.ajouterEquipe(recue);
    const n = recue.length;
    F.fermer();
    rafraichir();
    dire(n === 1 ? 'Cette personne est dans votre équipe.' : `${n} personnes sont dans votre équipe.`);
  },
  'proposer-mois': () => ouvrirProposition(),
  'aller-leads': () => {
    prop = null;
    changerGroupe('lead');
    suiteLeads();
  },
  'prop-date': (b) => {
    const { date } = b.dataset;
    if (!prop.dates.delete(date)) prop.dates.add(date);
    b.setAttribute('aria-pressed', prop.dates.has(date));
    $('[data-action="prop-lancer"]').disabled = !prop.dates.size;
    vibrer(8);
  },
  'prop-absences': () => F.changer(vueAbsents(), 1),
  'prop-reglages': () => F.changer(vueProposition(), -1),
  'absences-de': (b) => {
    absence = { id: b.dataset.id, retour: 'prop-absences-retour' };
    F.changer(vueAbsences(), 1);
  },
  'prop-absences-retour': () => F.changer(vueAbsents(), -1),
  'absences-fiche': () => {
    absence = { id: fiche.id, retour: 'garder' };
    F.changer(vueAbsences(), 1);
  },
  'absence-date': (b) => {
    const { date } = b.dataset;
    const oui = !D.absent(absence.id, date);
    D.noterAbsence(absence.id, date, oui);
    b.setAttribute('aria-pressed', oui);
    vibrer(8);
    const poste = oui && D.dejaPris(absence.id, date);
    if (poste) dire(`Cette personne est encore programmée le ${longue(date)} : ${poste.nom}.`, 'erreur');
  },
  'prop-lancer': () => {
    prop.plan = proposer(prop);
    prop.defilement = 0;
    vibrer(12);
    F.changer(vueResultat(), 1);
  },
  'prop-changer': (b) => {
    prop.place = { date: b.dataset.date, role: b.dataset.role };
    prop.defilement = $('#feuille .zone').scrollTop;
    F.changer(vueRemplacer(), 1);
  },
  'prop-resultat': () => montrerResultat(-1),
  'prop-prendre': (b) => {
    const jour = prop.plan[prop.place.date];
    const { id } = b.dataset;
    // Un seul poste par jour : l'ancienne place de la personne redevient libre.
    for (const r of Object.keys(jour)) if (jour[r] === id) jour[r] = null;
    jour[prop.place.role] = id;
    vibrer(12);
    montrerResultat(-1);
  },
  'prop-garder': () => {
    const { groupe, plan } = prop;
    const avant = D.copie();
    const deja = moisComplet(groupe);
    D.garderProposition(groupe, plan);
    F.fermer();
    majPlanning();
    vibrer(12);
    if (D.copie() === avant) return;
    if (!deja && moisComplet(groupe)) feter();
    const n = Object.keys(plan).length;
    dire(`${n === 1 ? 'La date est' : `Les ${n} dates sont`} dans le planning.`, 'ok', avant);
  },
  'garder-pdf': async () => {
    const f = await obtenirPdf();
    if (!f) return;
    telecharger(f);
    dire('Le PDF est dans vos téléchargements.');
  },
  'envoyer-pdf': async () => {
    const f = await obtenirPdf();
    if (!f) return;
    if (!navigator.canShare?.({ files: [f] })) {
      telecharger(f);
      dire('Le PDF est dans vos téléchargements. Joignez-le à votre message.');
      return;
    }
    try {
      await navigator.share({ files: [f], title: f.name.replace('.pdf', '') });
    } catch (e) {
      if (e.name !== 'AbortError') dire('L’envoi n’a pas abouti. Touchez « Enregistrer », puis joignez le PDF à votre message.', 'erreur');
    }
  },
  installer: async () => {
    await installation.lancer();
    const z = $('#installer');
    if (z) z.innerHTML = boutonInstaller();
  },
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  // Annuler ne vaut que pour le dernier changement.
  if (avantChangement && !['annuler', 'mois-voisin', 'changer-groupe'].includes(b.dataset.action)) effacerMessage();
  ACTIONS[b.dataset.action]?.(b);
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  if (e.target.dataset.formulaire === 'fiche') enregistrerFiche(e.target);
});
document.addEventListener('input', (e) => {
  const form = e.target.closest('[data-formulaire="fiche"]');
  if (!form) return;
  const f = new FormData(form);
  Object.assign(fiche, { nom: f.get('nom'), roles: f.getAll('role') });
  $(`[data-erreur="${e.target.name === 'role' ? 'roles' : 'nom'}"]`, form).textContent = '';
  if (e.target.name === 'role') vibrer(8);
});
document.addEventListener('change', (e) => {
  if (e.target.dataset.champ === 'remplacer') prop.remplacer = e.target.checked;
});

/* ---------- Équipe reçue par un lien ---------- */
let recue = [];
const recevoirEquipe = () => {
  if (!location.hash.startsWith('#equipe=')) return false;
  try {
    recue = D.lireEquipe(decodeURIComponent(location.hash.slice(8)));
  } catch {
    recue = [];
  }
  history.replaceState(history.state, '', '#parametres');
  setTimeout(() => {
    if (!recue.length) return dire('Ce lien est incomplet. Copiez-le en entier, puis ouvrez-le de nouveau.', 'erreur');
    F.ouvrir(`<div class="vue">
      ${teteFeuille(`Ajouter ${recue.length === 1 ? 'une personne' : `${recue.length} personnes`}&nbsp;?`, 'Les personnes déjà dans votre liste sont gardées.')}
      <ul class="liste-recue">${recue.map((p) => `<li><strong>${t(p.nom)}</strong><span>${p.roles.map((r) => D.role(r).nom).join(' · ')}</span></li>`).join('')}</ul>
      <button class="btn btn-principal btn-grand large" data-action="ajouter-equipe">${icone('user-plus')} Ajouter à l’équipe</button>
    </div>`);
  }, 350);
  return true;
};

/* ---------- Démarrage ---------- */
const memoire = sessionStorage.getItem('nzr-reprise');
if (memoire) {
  sessionStorage.removeItem('nzr-reprise');
  const { groupe, vue } = JSON.parse(memoire);
  Object.assign(etat, { groupe: groupe ?? etat.groupe, vue: vue ?? '' });
}
recevoirEquipe();
lireAdresse();
peindre();
if (memoire) dire('L’application est à jour.');

navigator.storage?.persist?.();
installation.surChangement(() => {
  const z = $('#installer');
  if (z) z.innerHTML = boutonInstaller();
});
surveillerMisesAJour({
  occupe: () => F.estOuverte(),
  avant: () => sessionStorage.setItem('nzr-reprise', JSON.stringify({ groupe: etat.groupe, vue: etat.vue })),
});
let jour = aujourdhui();
document.addEventListener('visibilitychange', () => {
  if (document.hidden || jour === aujourdhui() || F.estOuverte()) return;
  jour = aujourdhui();
  lireAdresse();
  peindre();
});
