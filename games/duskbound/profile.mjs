const KEY = 'scrapta.duskbound.v1';
const integer = (value, max = 100000000) => Number.isFinite(value) ? Math.max(0, Math.min(max, Math.floor(value))) : 0;
export const discoveryIds = (values, allowedIds) => [...new Set((Array.isArray(values) ? values : []).filter(id => allowedIds.includes(id)))];
function storedProfile(storage) {
  const current = storage?.getItem(KEY);
  if (current != null) return current;
  // Earlier releases used a site-specific prefix for the same profile format.
  for (let i = 0; i < (storage?.length || 0); i++) {
    const key = storage.key(i);
    if (!key?.endsWith('.duskbound.v1')) continue;
    const value = storage.getItem(key);
    if (value == null) continue;
    try { storage.setItem(KEY, value); } catch { /* Read-only storage can still load a profile. */ }
    return value;
  }
  return null;
}
export function readProfile(storage, allowedIds = []) {
  let saved = {};
  try { const value = JSON.parse(storedProfile(storage) || '{}'); if (value && typeof value === 'object' && !Array.isArray(value)) saved = value; } catch { /* A blocked or corrupt store must not prevent a new run. */ }
  return {
    bestScore: integer(saved.bestScore), bestKills: integer(saved.bestKills), bestTime: integer(saved.bestTime, 36000),
    wins: integer(saved.wins), runs: integer(saved.runs),
    hero: ['warden', 'witch', 'seer'].includes(saved.hero) ? saved.hero : 'witch',
    classId: ['scion','marauder','ranger','witch','duelist','templar','shadow'].includes(saved.classId) ? saved.classId : 'witch',
    sound: saved.sound === true, lowEffects: saved.lowEffects === true,
    discoveredUniqueIds: discoveryIds(saved.discoveredUniqueIds, allowedIds),
  };
}
export function saveProfile(storage, profile) {
  try { storage?.setItem(KEY, JSON.stringify(profile)); return Boolean(storage); } catch { return false; }
}
