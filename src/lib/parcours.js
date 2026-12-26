// Ce qui est commun aux parcours en jeux (grande section et CP) : fabriquer une séance,
// enregistrer les étoiles, choisir le travail du jour.
//   key     : où ranger les résultats dans la progression de l'enfant (progress.gs, progress.cp).
//   domains : [{ id, title, emoji, color, modules: [{ id, title, emoji, make(stage, ctx), ready?(ctx) }] }]
//   after   : (facultatif) le jeu à réussir (2 étoiles) avant que celui-ci soit proposé en travail du jour.
//   lesson  : (facultatif) lesson(stage) donne une petite leçon animée (voir gs/Explain.jsx), montrée avant les questions.
//   ready   : faux tant que le jeu n'a pas assez de matière (ex. : pas assez de sons appris).
import { starsFor } from './storage.js';

// Le niveau monte quand l'enfant réussit : 0 au début, 1 après une séance à 3 étoiles, 2 après trois.
export function stageFor(result) {
  const wins = result?.wins ?? 0;
  return wins >= 3 ? 2 : wins >= 1 ? 1 : 0;
}

export function createParcours({ key, name, domains, sessionLength, written = false, retryMax = 0 }) {
  const modules = domains.flatMap((d) => d.modules.map((m) => ({ ...m, domain: d.id, color: d.color })));
  const result = (progress, moduleId) => progress?.[key]?.[moduleId] ?? null;
  const isReady = (module, ctx) => !module.ready || module.ready(ctx);

  function build(module, prev, ctx) {
    const stage = stageFor(prev);
    const items = [];
    const keys = new Set();
    for (let tries = 0; items.length < sessionLength && tries < 80; tries++) {
      const q = module.make(stage, ctx);
      if (keys.has(q.key)) continue;
      keys.add(q.key);
      items.push({ ...q, skill: module.id });
    }
    // Peu de questions possibles au début (ex. chiffres de 1 à 5) : on complète, sans répéter la précédente.
    for (let tries = 0; items.length < sessionLength && tries < 80; tries++) {
      const q = module.make(stage, ctx);
      if (!items[items.length - 1]?.key.startsWith(q.key)) items.push({ ...q, key: `${q.key}-${items.length}`, skill: module.id });
    }
    return items;
  }

  // Les questions ratées reviennent en fin de séance (retryMax au plus) : même notion, avec d'autres images ou nombres.
  function retries(module, prev, ctx, missed, items) {
    const stage = stageFor(prev);
    const keys = new Set(items.map((it) => it.key));
    return missed.slice(0, retryMax).map((old, n) => {
      let found = null;
      for (let tries = 0; !found && tries < 300; tries++) {
        const q = module.make(stage, ctx);
        // Une lettre ou un nombre à reconnaître : c'est forcément la même clé, seuls les autres choix changent.
        if (q.notion === old.notion && (!keys.has(q.key) || tries > 150)) found = q;
      }
      found ??= old;
      keys.add(found.key);
      return { ...found, key: `${found.key}-encore${n}`, skill: module.id, retry: true };
    });
  }

  // La leçon du jeu. auto : montrée d'elle-même au début, quand l'enfant change de palier ou n'a pas encore tout réussi.
  function lesson(module, prev) {
    const data = module.lesson?.(stageFor(prev));
    return data ? { data, auto: (prev?.lastStars ?? 0) < 3 || [1, 3].includes(prev.wins) } : null;
  }

  function record(progress, moduleId, answers) {
    const ok = answers.filter((a) => a.ok).length;
    const total = answers.length;
    const stars = starsFor(ok, total);
    const prev = result(progress, moduleId) ?? {};
    return {
      ...progress,
      [key]: {
        ...(progress[key] ?? {}),
        [moduleId]: {
          stars: Math.max(stars, prev.stars ?? 0),
          lastStars: stars,
          lastScore: ok,
          lastTotal: total,
          attempts: (prev.attempts ?? 0) + 1,
          wins: (prev.wins ?? 0) + (stars === 3 ? 1 : 0),
          date: new Date().toISOString(),
        },
      },
    };
  }

  // « Mon travail du jour » : le domaine travaillé il y a le plus longtemps,
  // et dedans le jeu le moins réussi.
  function daily(progress, ctx) {
    const lastDate = (domain) => modules.filter((m) => m.domain === domain).map((m) => result(progress, m.id)?.date ?? '').sort().at(-1);
    const ready = modules.filter((m) => isReady(m, ctx));
    const prepared = ready.filter((m) => !m.after || (result(progress, m.after)?.stars ?? 0) >= 2);
    const open = prepared.length ? prepared : ready;
    const domainIds = domains.map((d) => d.id).filter((id) => open.some((m) => m.domain === id));
    const domain = domainIds.sort((a, b) => lastDate(a).localeCompare(lastDate(b)))[0];
    const score = (m) => (result(progress, m.id)?.stars ?? 0) * 10 + (result(progress, m.id)?.attempts ?? 0);
    return open.filter((m) => m.domain === domain).sort((a, b) => score(a) - score(b))[0];
  }

  function doneToday(progress) {
    const today = new Date().toDateString();
    return Object.values(progress?.[key] ?? {}).some((r) => r?.date && new Date(r.date).toDateString() === today);
  }

  const totalStars = (progress) => Object.values(progress?.[key] ?? {}).reduce((sum, r) => sum + (r?.stars ?? 0), 0);

  return { key, name, domains, modules, sessionLength, written, result, isReady, build, lesson, retries, record, daily, doneToday, totalStars };
}
