export const key='amlGardenSeedV1';
export function read() {
  const raw=localStorage.getItem(key);
  if (raw===null) return null;
  const seed=JSON.parse(raw);
  if (!seed || typeof seed.id!=='string' || !/^[0-9a-f]{32}$/.test(seed.id) ||
      typeof seed.name!=='string' || !Number.isSafeInteger(seed.bornAt) ||
      seed.bornAt<0 || seed.bornAt>8640000000000000) throw Error('Invalid seed');
  return seed;
}
