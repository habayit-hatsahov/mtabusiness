// "ניחש 2:1": התוצאה, או הכיוון אם לא מולאה תוצאה. משותף לשרת ולאפליקציה
export const guessOf = (p) => (p?.m != null ? `${p.m}:${p.o}` : ['W', 'D', 'L'].includes(p?.dir) ? p.dir : null);
