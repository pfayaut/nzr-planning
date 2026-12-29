// Propose une répartition pour plusieurs dates : un poste par personne et par jour, des tours équitables,
// et de préférence les musiciens qui ont déjà joué avec la lead.
import * as D from './donnees.js';

const signature = (plan) => JSON.stringify(plan);

/** Combien de fois chacun a déjà servi avec chaque lead. */
export const habitudes = (groupe) => {
  const h = {};
  if (groupe !== 'musiciens') return h;
  for (const [date, a] of Object.entries(D.programme('musiciens'))) {
    const lead = D.affectations('lead', date).lead;
    if (lead) for (const id of Object.values(a)) (h[lead] ??= {})[id] = (h[lead][id] ?? 0) + 1;
  }
  return h;
};

const melanger = (l) => {
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
};

/**
 * Renvoie { 'AAAA-MM-JJ': { role: personneId | null } }.
 * `remplacer` : refaire aussi les places déjà prises. `vues` : propositions déjà montrées, à éviter.
 */
export const proposer = ({ groupe, dates, remplacer = false, vues = new Set() }) => {
  const roles = D.rolesDe(groupe);
  const liens = habitudes(groupe);
  const jours = [...dates].sort();
  const mois = new Set(jours.map((d) => d.slice(0, 7)));

  const fixes = {};
  const pris = {};
  const depart = {};
  const compter = (id) => (depart[id] = (depart[id] ?? 0) + 1);
  for (const d of jours) {
    fixes[d] = Object.fromEntries(roles.filter((r) => !remplacer && D.nomPour(groupe, d, r.id)).map((r) => [r.id, D.affectations(groupe, d)[r.id]]));
    pris[d] = new Set(Object.values(fixes[d]));
    pris[d].forEach(compter);
  }
  // Ce qui est déjà programmé ailleurs compte aussi : autres groupes, et autres dates du même mois.
  for (const g of Object.keys(D.GROUPES)) {
    for (const [d, a] of Object.entries(D.programme(g))) {
      if (!mois.has(d.slice(0, 7)) || (g === groupe && fixes[d])) continue;
      for (const id of Object.values(a)) {
        compter(id);
        pris[d]?.add(id);
      }
    }
  }

  const essai = () => {
    const tours = { ...depart };
    const parRole = {};
    const plan = {};
    let veille = new Set();
    let note = 0;
    for (const d of jours) {
      const lead = D.affectations('lead', d).lead;
      const vides = melanger(roles.filter((r) => !fixes[d][r.id]));
      const choix = vides.map((r) =>
        D.personnesPour(r.id)
          .filter((p) => !pris[d].has(p.id) && !D.absent(p.id, d))
          .map((p) => ({
            id: p.id,
            cout: 10 * (tours[p.id] ?? 0) + 4 * (parRole[`${r.id} ${p.id}`] ?? 0) + (veille.has(p.id) ? 3 : 0) - 2 * Math.min(3, liens[lead]?.[p.id] ?? 0) + Math.random() * 4,
          })),
      );
      // Toutes les combinaisons du jour : on garde la moins coûteuse, et surtout la plus complète.
      let mieux = { cout: Infinity, ids: [] };
      const chercher = (i, ids, cout) => {
        if (cout >= mieux.cout) return;
        if (i === vides.length) {
          mieux = { cout, ids: [...ids] };
          return;
        }
        for (const c of choix[i]) if (!ids.includes(c.id)) chercher(i + 1, [...ids, c.id], cout + c.cout + 100);
        chercher(i + 1, [...ids, null], cout + 10000);
      };
      chercher(0, [], 0);
      const jour = { ...fixes[d] };
      vides.forEach((r, i) => {
        const id = mieux.ids[i];
        jour[r.id] = id;
        if (!id) {
          note += 10000;
          return;
        }
        tours[id] = (tours[id] ?? 0) + 1;
        const cle = `${r.id} ${id}`;
        parRole[cle] = (parRole[cle] ?? 0) + 1;
        note -= Math.min(3, liens[lead]?.[id] ?? 0);
      });
      plan[d] = Object.fromEntries(roles.map((r) => [r.id, jour[r.id] ?? null]));
      const present = new Set(Object.values(plan[d]).filter(Boolean));
      for (const id of present) if (veille.has(id)) note += 1;
      veille = present;
    }
    for (const n of Object.values(tours)) note += 4 * n * n;
    for (const n of Object.values(parRole)) note += n * n;
    return { plan, note };
  };

  const essais = Array.from({ length: 60 }, essai).sort((a, b) => a.note - b.note);
  const { plan } = essais.find((e) => !vues.has(signature(e.plan))) ?? essais[0];
  vues.add(signature(plan));
  return plan;
};
