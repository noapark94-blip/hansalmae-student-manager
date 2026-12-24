// The renewal is never allowed to connect to either existing operating project.
const protectedProjects = new Set(['dngxryzhlbeiqpbdzndm', 'qlcgoqcuaenveargxcsa']);
export function validateRenewalBackend({url, key, approvedProject}) {
  if (!url || !key || !approvedProject) return {ok:false, reason:'상업용 전용 데이터베이스 연결이 아직 설정되지 않았습니다.'};
  try {
    const endpoint = new URL(url);
    const project = endpoint.hostname.split('.')[0];
    if (protectedProjects.has(project)) return {ok:false, reason:'기존 운영 데이터베이스 연결은 차단됩니다.'};
    if (endpoint.protocol !== 'https:' || endpoint.hostname !== `${approvedProject}.supabase.co` || endpoint.pathname !== '/' || endpoint.username || endpoint.password || endpoint.search || endpoint.hash) return {ok:false, reason:'승인된 상업용 프로젝트 주소와 일치하지 않습니다.'};
    return {ok:true,reason:''};
  } catch { return {ok:false,reason:'데이터베이스 주소를 확인해 주세요.'}; }
}
