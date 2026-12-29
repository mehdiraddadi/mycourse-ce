// Ce qui est commun aux parcours en jeux (grande section et CP) : fabriquer une séance,
// enregistrer les étoiles, choisir le travail du jour.
//   key     : où ranger les résultats dans la progression de l'enfant (progress.gs, progress.cp).
//   domains : [{ id, title, emoji, color, modules: [{ id, title, emoji, make(stage, ctx), ready?(ctx) }] }]
//   after   : (facultatif) le jeu à réussir (2 étoiles) avant que celui-ci soit proposé en travail du jour.
//   pool    : (facultatif) pool(ctx) donne les nombres choisis par le parent, ou null. Chacun revient alors aussi souvent
//             (make reçoit ctx.number et ctx.pool), le niveau ne monte plus tout seul, et le travail du jour commence par ces jeux.
//   lesson  : (facultatif) lesson(stage, pool) donne une petite leçon animée (voir gs/Explain.jsx), montrée avant les questions.
//   ready   : faux tant que le jeu n'a pas assez de matière (ex. : pas assez de sons appris).
import { shuffle } from './random.js';
import { starsFor } from './storage.js';

// Le niveau monte quand l'enfant réussit : 0 au début, 1 après une séance à 3 étoiles, 2 après trois.
export function stageFor(result) {
  const wins = result?.wins ?? 0;
  return wins >= 3 ? 2 : wins >= 1 ? 1 : 0;
}

// « count » nombres pris dans la liste, chacun aussi souvent que possible et jamais deux fois de suite.
function deal(pool, count) {
  const list = [];
  while (list.length < count) {
    const round = shuffle(pool);
    if (round.length > 1 && round[0] === list.at(-1)) round.push(round.shift());
    list.push(...round);
  }
  return list.slice(0, count);
}

const isToday = (date) => Boolean(date) && new Date(date).toDateString() === new Date().toDateString();

export function createParcours({ key, name, domains, sessionLength, written = false, retryMax = 0 }) {
  const modules = domains.flatMap((d) => d.modules.map((m) => ({ ...m, domain: d.id, color: d.color })));
  const result = (progress, moduleId) => progress?.[key]?.[moduleId] ?? null;
  const isReady = (module, ctx) => !module.ready || module.ready(ctx);

  function build(module, prev, ctx) {
    const stage = stageFor(prev);
    const pool = module.pool?.(ctx);
    if (pool) {
      return deal(pool, sessionLength).map((number, i) => {
        const q = module.make(stage, { ...ctx, pool, number });
        return { ...q, key: `${q.key}-${i}`, skill: module.id, number, pool };
      });
    }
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
      // Nombres choisis par le parent : on repose le nombre raté.
      if (old.number) {
        const q = module.make(stage, { ...ctx, pool: old.pool, number: old.number });
        return { ...q, key: `${q.key}-encore${n}`, skill: module.id, number: old.number, pool: old.pool, retry: true };
      }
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
  // Avec des nombres choisis par le parent : quand il les a changés, ou si tout n'est pas encore réussi.
  function lesson(module, prev, ctx) {
    const pool = module.pool?.(ctx);
    const data = module.lesson?.(stageFor(prev), pool);
    if (!data) return null;
    const isNew = pool ? prev?.chosen !== pool.join('-') : [1, 3].includes(prev?.wins);
    return { data, auto: (prev?.lastStars ?? 0) < 3 || isNew };
  }

  function record(progress, moduleId, answers) {
    const ok = answers.filter((a) => a.ok).length;
    const total = answers.length;
    const stars = starsFor(ok, total);
    const prev = result(progress, moduleId) ?? {};
    const pool = answers[0]?.item.pool;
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
          wins: (prev.wins ?? 0) + (stars === 3 && !pool ? 1 : 0),
          ...(pool && { chosen: pool.join('-') }),
          date: new Date().toISOString(),
        },
      },
    };
  }

  // « Mon travail du jour » : le domaine travaillé il y a le plus longtemps,
  // et dedans le jeu le moins réussi. Si le parent a choisi des nombres, un de ces jeux passe d'abord, une fois par jour.
  function daily(progress, ctx) {
    const lastDate = (domain) => modules.filter((m) => m.domain === domain).map((m) => result(progress, m.id)?.date ?? '').sort().at(-1);
    const ready = modules.filter((m) => isReady(m, ctx));
    const date = (m) => result(progress, m.id)?.date ?? '';
    const chosen = ready.filter((m) => m.pool?.(ctx));
    if (chosen.length && !modules.some((m) => m.pool && isToday(date(m)))) {
      // Le parent a décidé : seul compte l'ordre entre ces jeux. On prend le moins récent, pour varier.
      const inOrder = chosen.filter((m) => !chosen.some((x) => x.id === m.after) || (result(progress, m.after)?.stars ?? 0) >= 2);
      return (inOrder.length ? inOrder : chosen).sort((a, b) => date(a).localeCompare(date(b)))[0];
    }
    const prepared = ready.filter((m) => !m.after || (result(progress, m.after)?.stars ?? 0) >= 2);
    const open = prepared.length ? prepared : ready;
    const domainIds = domains.map((d) => d.id).filter((id) => open.some((m) => m.domain === id));
    const domain = domainIds.sort((a, b) => lastDate(a).localeCompare(lastDate(b)))[0];
    const score = (m) => (result(progress, m.id)?.stars ?? 0) * 10 + (result(progress, m.id)?.attempts ?? 0);
    return open.filter((m) => m.domain === domain).sort((a, b) => score(a) - score(b))[0];
  }

  function doneToday(progress) {
    return Object.values(progress?.[key] ?? {}).some((r) => isToday(r?.date));
  }

  const totalStars = (progress) => Object.values(progress?.[key] ?? {}).reduce((sum, r) => sum + (r?.stars ?? 0), 0);

  return { key, name, domains, modules, sessionLength, written, result, isReady, build, lesson, retries, record, daily, doneToday, totalStars };
}
