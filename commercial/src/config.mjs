const forbiddenHosts = new Set([
  'dngxryzhlbeiqpbdzndm.supabase.co', // Existing academy production
  'qlcgoqcuaenveargxcsa.supabase.co', // Existing vocabulary production
]);

// No fallback to NEXT_PUBLIC_SUPABASE_* or inherited production credentials.
export function commercialConfig(env) {
  const raw = env.COMMERCIAL_SUPABASE_URL;
  const key = env.COMMERCIAL_SUPABASE_PUBLISHABLE_KEY;
  if (!raw || !key) throw new Error('상업용 전용 DB 설정이 필요합니다.');
  const url = new URL(raw);
  if (forbiddenHosts.has(url.hostname) || url.username || url.password || url.search || url.hash) {
    throw new Error('기존 운영 DB는 상업용 개발에 연결할 수 없습니다.');
  }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) throw new Error('HTTPS가 필요합니다.');
  if (key.startsWith('sb_secret_')) throw new Error('브라우저에는 공개 키만 사용할 수 있습니다.');
  // Legacy JWT keys are not accepted in this new commercial client.
  if (!key.startsWith('sb_publishable_')) throw new Error('상업용 프로젝트의 publishable 키가 필요합니다.');
  return Object.freeze({url: url.origin, key, schema: 'commercial'});
}
