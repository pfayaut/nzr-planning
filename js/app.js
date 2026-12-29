import * as D from './donnees.js';
import * as F from './feuille.js';
import { icone } from './icones.js';
import { dessinRole, dessinCalendrier, dessinInstruments, sceneLead, sceneMusiciens, sceneMedia } from './dessins.js';
import { courte, longue, majuscule, moisLong, morceaux, estDate, aujourdhui } from './dates.js';
import { PLANNINGS, preparerPlanning, datesAEnvoyer, dessinerApercu, creerPdf } from './planning.js';
import { proposer } from './proposition.js';
import { surveillerMisesAJour, installation } from './installation.js';

const ecran = document.querySelector('#ecran');
const calme = matchMedia('(prefers-reduced-motion: reduce)');
const $ = (s, dans = document) => dans.querySelector(s);
const $$ = (s, dans = document) => [...dans.querySelectorAll(s)];
const t = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const vibrer = (ms) => navigator.vibrate?.(ms);
const SCENES = { lead: sceneLead, musiciens: sceneMusiciens, media: sceneMedia };

const etat = { ecran: 'accueil', groupe: 'musiciens', date: '', envoi: 'musiciens', mois: '' };

/* ---------- Messages ---------- */
let minuterieMessage = 0;
const dire = (texte, genre = 'ok') => {
  const m = $('#message');
  m.innerHTML = `<p class="message ${genre}">${icone(genre === 'ok' ? 'check' : 'info')}<span>${t(texte)}</span></p>`;
  if (F.estOuverte()) $('#feuille').append(m);
  else document.body.append(m);
  clearTimeout(minuterieMessage);
  minuterieMessage = setTimeout(() => (m.innerHTML = ''), genre === 'ok' ? 2600 : 6000);
};
D.surErreur((texte) => dire(texte, 'erreur'));

/** Papiers découpés, quand une date est complète. */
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

/* ---------- Accueil ---------- */
const resume = (groupe) => {
  const [date] = D.datesProgrammees(groupe);
  if (!date) return 'Rien de programmé';
  const n = D.remplis(groupe, date);
  const total = D.rolesDe(groupe).length;
  if (groupe === 'lead') return `${majuscule(courte(date))}<br />${t(D.nomPour(groupe, date, 'lead'))}`;
  return `${majuscule(courte(date))}<br />${n === total ? 'Équipe complète' : `${n} sur ${total}`}`;
};
const tuile = (groupe, i) => {
  const { nom, rubrique } = D.GROUPES[groupe];
  return `<button class="tuile vivant" data-rubrique="${rubrique}" data-groupe="${groupe}" data-action="ouvrir-groupe" style="--i:${i}">
    <span class="tuile-scene">${SCENES[groupe]()}</span>
    <span class="tuile-texte"><span class="tuile-nom">${nom}</span><span class="tuile-resume">${resume(groupe)}</span></span>
    <span class="tuile-ouvrir">Ouvrir ${icone('arrow-right')}</span>
  </button>`;
};
const accueil = () => {
  const seul = !D.personnes().length;
  return `<main class="page accueil">
    <header class="entete arrive">
      <span class="logo" role="img" aria-label="Église du Nazaréen de Rémire-Montjoly"></span>
      <strong class="nom-app">NZR Planning</strong>
      <button class="btn-reglages" data-action="aller" data-vers="parametres">${icone('settings')}<span>Paramètres</span></button>
    </header>
    <h1 class="arrive" style="--i:1"><span class="leger">Qui <span class="insecable">voulez-vous</span></span> programmer&nbsp;?</h1>
    ${
      seul
        ? `<div class="carte depart arrive" style="--i:2"><span class="feuille vivant">${dessinInstruments()}</span><div><h3>Pour commencer</h3><p>Ajoutez les personnes de votre équipe.</p></div>
           <button class="btn btn-principal btn-grand" data-action="premiere-personne">${icone('user-plus')} Ajouter une personne</button></div>`
        : ''
    }
    <div class="tuiles">${Object.keys(D.GROUPES).map((g, i) => tuile(g, i + 2)).join('')}</div>
    ${seul ? '' : `<div class="accueil-bas arrive" style="--i:5"><button class="btn btn-secondaire btn-grand" data-action="aller" data-vers="envoi">${icone('send')} Envoyer le planning</button></div>`}
  </main>`;
};

/* ---------- Un groupe ---------- */
const bandeau = (titre, rubrique, scene, groupe = '') =>
  `<header class="bandeau" data-rubrique="${rubrique}" ${groupe && `data-groupe="${groupe}"`}>
    <span class="bandeau-scene vivant">${scene}</span>
    <button class="retour" data-action="retour">${icone('arrow-left')} Accueil</button>
    <h2>${titre}</h2>
  </header>`;

const pageGroupe = () => {
  const { groupe } = etat;
  const { nom, rubrique } = D.GROUPES[groupe];
  return `<main class="page groupe" data-rubrique="${rubrique}">
    ${bandeau(nom, rubrique, SCENES[groupe](), groupe)}
    <nav class="dates arrive" aria-label="Choisir une date"></nav>
    <div class="ligne-mois arrive" style="--i:1"></div>
    <div class="jour arrive" style="--i:1">
      <div><h3 class="jour-nom"></h3><p class="etat jour-etat"></p></div>
      <label class="btn btn-secondaire autre-date">${icone('calendar-plus')} Autre date<input type="date" data-champ="autre-date" aria-label="Choisir une autre date" min="${aujourdhui()}" /></label>
    </div>
    ${groupe === 'musiciens' ? `<button class="rappel-lead arrive" data-rubrique="turquoise" data-action="choisir-lead" style="--i:2"><span class="feuille">${dessinRole('lead')}</span><span><span class="role-nom">Lead</span><strong></strong></span><span class="geste"></span></button>` : ''}
    <div class="roles">${D.rolesDe(groupe)
      .map(
        (r, i) => `<button class="carte-role arrive" data-action="ouvrir-role" data-role="${r.id}" style="--i:${i + 2}">
          <span class="feuille">${dessinRole(r.id, '0 34 400 346')}<span class="coche">${icone('check')}</span></span>
          <span class="carte-role-texte"><span class="role-nom">${r.nom}</span><span class="role-qui"></span></span>
        </button>`,
      )
      .join('')}</div>
    <footer class="barre"><button class="btn btn-principal btn-grand" data-action="principal"></button></footer>
  </main>`;
};

/** Met à jour la page du groupe sans la reconstruire, pour que tout glisse au lieu de sauter. */
const majGroupe = (sens = 0) => {
  const { groupe, date } = etat;
  const roles = D.rolesDe(groupe);
  const total = roles.length;
  const n = D.remplis(groupe, date);

  const nav = $('.dates', ecran);
  const dates = D.datesProposees(date);
  const signature = dates.join();
  if (nav.dataset.dates !== signature) {
    nav.dataset.dates = signature;
    nav.innerHTML = `<span class="curseur"></span>${dates
      .map((d) => {
        const m = morceaux(d);
        return `<button class="date" data-action="choisir-date" data-date="${d}" aria-label="${longue(d)}"><span>${m.jour}</span><strong>${m.numero}</strong><span>${m.mois}</span><span class="points-date">${'<i></i>'.repeat(total)}</span></button>`;
      })
      .join('')}`;
  }
  for (const b of $$('.date', nav)) {
    b.setAttribute('aria-pressed', b.dataset.date === date);
    const pris = D.remplis(groupe, b.dataset.date);
    $$('i', b).forEach((p, i) => p.classList.toggle('plein', i < pris));
  }
  const choisi = $('.date[aria-pressed="true"]', nav);
  const curseur = $('.curseur', nav);
  curseur.style.transform = `translateX(${choisi.offsetLeft}px)`;
  nav.scrollTo({ left: choisi.offsetLeft - (nav.clientWidth - choisi.offsetWidth) / 2, behavior: sens && !calme.matches ? 'smooth' : 'instant' });

  const mois = date.slice(0, 7);
  const duMois = D.datesDuMois(mois);
  const pretes = duMois.filter((d) => D.remplis(groupe, d) === total).length;
  const nomMois = moisLong(mois).split(' ')[0];
  $('.ligne-mois', ecran).innerHTML = `<p><strong>${majuscule(nomMois)}</strong><span>${pretes === duMois.length ? 'Tout est prêt' : `${pretes} sur ${duMois.length} ${pretes > 1 ? 'prêtes' : 'prête'}`}</span></p>${
    groupe === 'lead' ? '' : `<button class="btn btn-secondaire" data-action="proposer-mois">${icone('calendar-check')} Proposer le mois</button>`
  }`;

  $('.jour-nom', ecran).textContent = majuscule(longue(date));
  const e = $('.jour-etat', ecran);
  e.textContent = n === total ? (total > 1 ? 'Équipe complète' : 'C’est choisi') : n ? `${n} sur ${total}` : 'Personne pour l’instant';
  e.classList.toggle('etat-ok', n === total);

  const rappel = $('.rappel-lead', ecran);
  if (rappel) {
    const nom = D.nomPour('lead', date, 'lead');
    $('strong', rappel).textContent = nom || 'Pas encore choisie';
    $('.geste', rappel).innerHTML = nom ? 'Changer' : `${icone('plus')} Choisir`;
    $('.feuille', rappel).classList.toggle('vivant', !!nom);
  }

  for (const carte of $$('.carte-role', ecran)) {
    const nom = D.nomPour(groupe, date, carte.dataset.role);
    const qui = $('.role-qui', carte);
    const nouveau = nom || 'Choisir';
    const change = qui.dataset.nom !== nouveau;
    carte.classList.toggle('pris', !!nom);
    carte.classList.toggle('vivant', !!nom);
    if (!change) continue;
    qui.dataset.nom = nouveau;
    qui.innerHTML = nom ? t(nom) : `${icone('plus')} Choisir`;
    if (calme.matches) continue;
    if (sens) qui.animate([{ opacity: 0, transform: `translateX(${sens * 24}px)` }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
    else if (nom && carte.dataset.pret) carte.animate([{ transform: 'scale(0.95)' }, { transform: 'scale(1.025)', offset: 0.55 }, { transform: 'none' }], { duration: 340, easing: 'ease-out' });
  }
  for (const carte of $$('.carte-role', ecran)) carte.dataset.pret = '1';

  const b = $('[data-action="principal"]', ecran);
  const suivante = D.datesProposees(date).find((d) => d > date && D.remplis(groupe, d) < total);
  // Les leads du mois d'abord, à la suite ; puis les musiciens.
  const leadSuivante = groupe === 'lead' && n === total && sansLead(date);
  const musiciens = groupe === 'lead' && duMois.some((d) => D.nomPour('lead', d, 'lead') && D.premierVide('musiciens', d));
  const [faire, texte] =
    n < total
      ? ['programmer', groupe === 'lead' ? `${icone('user-plus')} Choisir la lead` : n ? `${icone('arrow-right')} Continuer` : `${icone('user-plus')} Programmer`]
      : leadSuivante
        ? ['lead-suivante', `Lead suivante ${icone('arrow-right')}`]
        : musiciens
          ? ['proposer', `${icone('calendar-check')} Proposer les musiciens`]
          : suivante
            ? ['suivante', `Date suivante ${icone('arrow-right')}`]
            : ['envoyer', `${icone('send')} Envoyer le planning`];
  b.dataset.faire = faire;
  b.dataset.suivante = suivante ?? '';
  b.innerHTML = texte;
};

/** Prochaine date du même mois qui n'a pas encore de lead. */
const sansLead = (date) => D.datesDuMois(date.slice(0, 7)).find((d) => d > date && !D.nomPour('lead', d, 'lead'));

const choisirDate = (date) => {
  if (date === etat.date) return;
  const sens = date > etat.date ? 1 : -1;
  etat.date = date;
  majGroupe(sens);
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

const fois = (n, mois) => (n ? `${n} fois en ${moisLong(mois).split(' ')[0]}` : `Libre en ${moisLong(mois).split(' ')[0]}`);
const vueChoix = () => {
  const { groupe, date, role: rid, suite } = flux;
  const r = D.role(rid);
  const actuel = D.affectations(groupe, date)[rid];
  const mois = date.slice(0, 7);
  // Les personnes libres ce jour-là d'abord.
  const gens = D.personnesPour(rid)
    .map((p) => ({ ...p, note: D.absent(p.id, date) ? 'Absence notée' : (D.dejaPris(p.id, date, rid)?.deja ?? ''), fois: D.tours(p.id, mois) }))
    .sort((a, b) => !!a.note - !!b.note);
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
        return `<button class="nom arrive" style="--i:${Math.min(i, 8) * 0.5}" data-action="choisir" data-id="${p.id}" aria-pressed="${p.id === actuel}">
          <span class="initiales">${t(initiales(p.nom))}</span><span class="nom-texte"><strong>${t(p.nom)}</strong>${p.note ? `<small>${p.note}</small>` : `<small class="fois">${fois(p.fois, mois)}</small>`}</span></button>`;
      })
      .join('')}
      <button class="nom nom-ajout arrive" style="--i:${Math.min(gens.length, 9) * 0.5}" data-action="ajouter-ici">${icone('user-plus')}<span class="nom-texte"><strong>Ajouter une personne</strong></span></button>
    </div>
    ${suite && !actuel ? `<button class="btn btn-secondaire large" data-action="passer">${D.premierVide(groupe, date, rid) || (groupe === 'lead' && sansLead(date)) ? `Passer ${icone('arrow-right')}` : `${icone('check')} Terminer`}</button>` : ''}
    ${actuel ? `<button class="btn btn-secondaire large" data-action="retirer">${icone('undo-2')} Laisser ce rôle vide</button>` : ''}
  </div>`;
};
const ouvrirChoix = (rid, suite) => {
  const { groupe } = D.role(rid);
  flux = { groupe, date: etat.date, role: rid, suite };
  F.ouvrir(vueChoix(), { rubrique: D.GROUPES[groupe].rubrique, enFermant: () => (flux = null) });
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
    choisirDate(autreLead);
    F.changer(vueChoix(), 1);
    return;
  }
  const total = D.rolesDe(groupe).length;
  const complet = total > 1 && D.remplis(groupe, date) === total;
  F.fermer();
  if (complet) {
    setTimeout(papiers, 160);
    vibrer([12, 60, 18]);
    dire('L’équipe est complète.');
  }
};
const prendre = (id) => {
  const { groupe, date, role: rid } = flux;
  const ancien = D.dejaPris(id, date, rid);
  if (ancien) dire(`${D.personne(id).nom} n’est plus ${ancien.deja.slice(5)} ce jour-là.`);
  D.affecter(groupe, date, rid, id);
  vibrer(12);
  majGroupe();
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
  const mois = etat.date.slice(0, 7);
  const toutes = D.datesDuMois(mois);
  // On part des leads déjà choisies ; sans aucune, toutes les dates sont cochées.
  const avecLead = toutes.filter((d) => D.nomPour('lead', d, 'lead'));
  prop = { groupe, mois, toutes, sansLead: !avecLead.length, dates: new Set(avecLead.length ? avecLead : toutes), remplacer: false, vues: new Set(), plan: null };
  F.ouvrir(vueProposition(), { rubrique: D.GROUPES[groupe].rubrique, enFermant: () => (prop = null) });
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
        (p) => `<button class="nom" data-action="prop-prendre" data-id="${p.id}" aria-pressed="${plan[date][rid] === p.id}"><span class="initiales">${t(initiales(p.nom))}</span><span class="nom-texte"><strong>${t(p.nom)}</strong><small class="${p.note ? '' : 'fois'}">${p.note || fois(p.n, prop.mois)}</small></span></button>`,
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
  const dates = prop ? prop.toutes : [...new Set([...D.datesProposees(), ...D.absencesDe(id)])].sort();
  const parMois = Map.groupBy ? Map.groupBy(dates, (d) => d.slice(0, 7)) : dates.reduce((m, d) => m.set(d.slice(0, 7), [...(m.get(d.slice(0, 7)) ?? []), d]), new Map());
  return `<div class="vue">
    ${teteFeuille(t(D.personne(id).nom), 'Touchez les dates où cette personne sera absente.')}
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
  F.ouvrir(vueFiche(), { enFermant: () => (fiche = null) });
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

/* ---------- Paramètres ---------- */
const parametres = () => {
  const gens = D.personnes();
  return `<main class="page parametres">
    <div class="tete-simple arrive"><button class="btn btn-secondaire retour-simple" data-action="retour">${icone('arrow-left')}${icone('house')} Accueil</button></div>
    <h2 class="arrive">Paramètres</h2>
    <h3 class="arrive">Votre équipe</h3>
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
    ${bandeau('Envoyer', 'bleu', dessinCalendrier())}
    <div class="envoi-corps"></div>
    <footer class="barre double"></footer>
  </main>`;

const majEnvoi = async (premier) => {
  // Depuis l'accueil, on montre d'abord une équipe qui a des dates.
  if (premier && !datesAEnvoyer(etat.envoi).length) etat.envoi = Object.keys(PLANNINGS).find((id) => datesAEnvoyer(id).length) ?? etat.envoi;
  const mois = moisDisponibles();
  if (!mois.includes(etat.mois) && (etat.mois !== 'tout' || mois.length < 2)) etat.mois = mois[0] ?? '';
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
    $('.apercu', corps).innerHTML = `<div class="page-vide"><span class="feuille vivant">${dessinCalendrier()}</span><h3>Aucune date pour ce groupe</h3><p>Revenez à l’accueil pour programmer cette équipe.</p></div>`;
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
  accueil: { html: accueil },
  groupe: { html: pageGroupe, apres: () => majGroupe() },
  parametres: { html: parametres },
  envoi: { html: envoi, apres: () => majEnvoi(true) },
};
const ADRESSES = { '': ['accueil'], lead: ['groupe', 'lead'], musiciens: ['groupe', 'musiciens'], media: ['groupe', 'media'], parametres: ['parametres'], envoi: ['envoi'] };

const lireAdresse = () => {
  const [e, g] = ADRESSES[location.hash.slice(1)] ?? ['accueil'];
  etat.ecran = e;
  if (g && (g !== etat.groupe || !etat.date)) {
    etat.groupe = g;
    etat.date = history.state?.date ?? '';
  }
  if (e === 'groupe' && (!etat.date || etat.date < aujourdhui())) {
    // On ouvre sur la première date qui n'est pas complète.
    const dates = D.datesProposees();
    etat.date = dates.find((d) => D.remplis(etat.groupe, d) < D.rolesDe(etat.groupe).length) ?? dates[0];
  }
};
const COULEURS_BARRE = { turquoise: '#125653', violet: '#57446c', orange: '#8f3d06', bleu: '#1f4968' };
const peindre = () => {
  const { html, apres } = ECRANS[etat.ecran];
  ecran.innerHTML = html();
  scrollTo(0, 0);
  const rubrique = etat.ecran === 'groupe' ? D.GROUPES[etat.groupe].rubrique : etat.ecran === 'envoi' ? 'bleu' : '';
  $('meta[name="theme-color"]').content = COULEURS_BARRE[rubrique] ?? (document.documentElement.dataset.theme === 'dark' ? '#18171b' : '#eef0f2');
  apres?.();
};
const rafraichir = () => {
  const y = scrollY;
  document.documentElement.classList.add('sans-arrivee');
  peindre();
  scrollTo(0, y);
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove('sans-arrivee')));
};
const afficher = (sens) => {
  document.documentElement.dataset.sens = sens;
  lireAdresse();
  if (!document.startViewTransition || calme.matches || document.hidden) return peindre();
  document.documentElement.classList.add('sans-arrivee');
  const v = document.startViewTransition(peindre);
  v.finished.finally(() => document.documentElement.classList.remove('sans-arrivee'));
};
const aller = (adresse, date) => {
  if (F.estOuverte()) F.fermer();
  // On retient la profondeur pour que « Accueil » ramène toujours à l'accueil, d'où que l'on vienne.
  history.pushState({ profondeur: (history.state?.profondeur ?? 0) + 1, date }, '', adresse ? `#${adresse}` : location.pathname + location.search);
  afficher('avant');
};
const retour = () => {
  if (history.state?.profondeur) return history.go(-history.state.profondeur);
  history.replaceState(null, '', location.pathname + location.search);
  afficher('retour');
};
addEventListener('popstate', () => {
  if (F.estOuverte()) F.fermer();
  recevoirEquipe();
  afficher('retour');
});

/* ---------- Actions ---------- */
const ACTIONS = {
  aller: (b) => aller(b.dataset.vers),
  retour,
  'ouvrir-groupe': (b) => aller(b.dataset.groupe),
  'choisir-date': (b) => choisirDate(b.dataset.date),
  'ouvrir-role': (b) => ouvrirChoix(b.dataset.role, false),
  principal: (b) => {
    if (b.dataset.faire === 'programmer') ouvrirChoix(D.premierVide(etat.groupe, etat.date).id, true);
    else if (b.dataset.faire === 'lead-suivante') {
      choisirDate(sansLead(etat.date));
      ouvrirChoix('lead', true);
    } else if (b.dataset.faire === 'proposer') {
      aller('musiciens', D.datesDuMois(etat.date.slice(0, 7)).find((d) => D.nomPour('lead', d, 'lead') && D.premierVide('musiciens', d)));
      setTimeout(ouvrirProposition, calme.matches ? 0 : 380);
    }
    else if (b.dataset.faire === 'suivante') choisirDate(b.dataset.suivante);
    else {
      etat.envoi = etat.groupe === 'media' ? 'media' : 'musiciens';
      aller('envoi');
    }
  },
  'choisir-lead': () => ouvrirChoix('lead', false),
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
    majGroupe();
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
  'aller-leads': () => aller('lead', prop.toutes[0]),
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
    D.garderProposition(groupe, plan);
    F.fermer();
    majGroupe();
    vibrer([12, 60, 18]);
    const complet = Object.keys(plan).every((d) => !D.premierVide(groupe, d));
    if (complet) setTimeout(papiers, 160);
    const n = Object.keys(plan).length;
    dire(`${n === 1 ? 'La date est' : `Les ${n} dates sont`} dans le planning.`);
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
  if (b) ACTIONS[b.dataset.action]?.(b);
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
  if (e.target.dataset.champ !== 'autre-date' || !estDate(e.target.value)) return;
  if (e.target.value < aujourdhui()) dire('Cette date est passée. Choisissez une date à venir.', 'erreur');
  else choisirDate(e.target.value);
  e.target.value = '';
});
// Sur ordinateur, un clic n'importe où sur « Autre date » ouvre le calendrier.
document.addEventListener('click', (e) => {
  if (e.target.dataset?.champ !== 'autre-date') return;
  try {
    e.target.showPicker();
  } catch {
    /* Le calendrier du téléphone s'ouvre de lui-même. */
  }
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
  const { groupe, date } = JSON.parse(memoire);
  Object.assign(etat, { groupe, date });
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
  avant: () => sessionStorage.setItem('nzr-reprise', JSON.stringify({ groupe: etat.groupe, date: etat.date })),
});
let jour = aujourdhui();
document.addEventListener('visibilitychange', () => {
  if (document.hidden || jour === aujourdhui() || F.estOuverte()) return;
  jour = aujourdhui();
  lireAdresse();
  peindre();
});
