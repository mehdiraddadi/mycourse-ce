export const randInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

export const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function shuffle(list) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// n éléments différents pris au hasard.
export const sample = (list, n) => shuffle(list).slice(0, n);
