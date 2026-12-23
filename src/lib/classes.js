// Les classes à cours, semaines et évaluations (CE1, CM1, CM2), et ce qui change de l'une à l'autre.
// GS et CP sont des parcours en jeux (gs/programme.js, cp/programme.js).
export const isUpper = (level) => level === 'cm1' || level === 'cm2';
export const className = (level) => (isUpper(level) ? level.toUpperCase() : 'CE1');

// Au CM, « Questionner le monde » laisse la place à l'histoire, la géographie et les sciences.
export const mondeLabel = (level) => (isUpper(level) ? 'Histoire, géographie et sciences' : 'Questionner le monde');
