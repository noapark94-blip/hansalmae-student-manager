import React,{useState,useEffect,useCallback} from 'react';
import {createRoot} from 'react-dom/client';
import {cloudService,localService} from './service.mjs';
import {roleLabels,capabilities} from './access.mjs';
import './style.css';

const errorText=e=>{
  if(e?.message==='Invalid login credentials')return '이메일 또는 비밀번호를 확인해 주세요.';
  if(e?.message==='Email not confirmed')return '이메일 인증을 먼저 완료해 주세요.';
  if(e?.message?.includes('last active owner'))return '마지막 원장은 권한을 해제할 수 없습니다. 다른 원장을 먼저 지정해 주세요.';
  if(e?.code==='42501')return /[가-힣]/.test(e.message)?e.message:'권한이 없거나 소속이 변경되었습니다. 학원 목록을 새로 확인해 주세요.';
  return /[가-힣]/.test(e?.message??'')?e.message:'처리하지 못했습니다. 연결 상태를 확인하고 다시 시도해 주세요.';
};
const date=value=>new Date(value).toLocaleString('ko-KR',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
const Brand=()=> <div className="brand"><span className="brand-symbol">A</span><span>학원 관리<small>ACADEMY WORKSPACE</small></span></div>;
const Notice=({error,children})=><div role={error?'alert':'status'} className={'notice '+(error?'error':'')}>{children}</div>;
function useLoad(loader,deps,scope=null) {
  const [state,set]=useState({loading:true,data:null,error:null});
  useEffect(()=>{let alive=true;set(prev=>({loading:true,data:scope&&prev.scope===scope?prev.data:null,error:null,scope}));loader().then(data=>alive&&set({loading:false,data,error:null,scope})).catch(error=>alive&&set({loading:false,data:null,error,scope}));return()=>{alive=false;};},deps);
  return scope&&state.scope!==scope?{loading:true,data:null,error:null}:state;
}

function Login({service}) {
  const [mode,setMode]=useState('login'),[email,setEmail]=useState(service.local?service.users[0].email:''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
  async function submit(e){e.preventDefault();setBusy(true);setError('');setMessage('');try{
    if(mode==='signup'){await service.signUp(email,password);setMessage('인증 메일을 확인해 주세요. 인증을 마친 뒤 로그인하면 됩니다.');}
    else await service.signIn(email,password);
  }catch(err){setError(errorText(err));}finally{setBusy(false);}}
  return <main className="auth-layout"><section className="auth-story"><Brand/><div><p className="eyebrow">매일의 학원 운영을 한곳에서</p><h1>우리 학원에 맞는<br/>업무 공간.</h1><p>학원마다 독립된 공간에서<br/>선생님과 함께 수업을 준비하세요.</p><div className="story-pills"><span>학원별 공간</span><span>직원별 권한</span><span>담당 반 관리</span></div></div><small>상업용 개발 버전 · 기존 학원 프로그램과 별도 운영</small></section><section className="auth-panel"><form onSubmit={submit}><p className="eyebrow">시작하기</p><h2>{service.local?'가상 계정으로 둘러보기':mode==='login'?'로그인':'계정 만들기'}</h2><p className="muted">{service.local?'이 화면은 로컬 DB의 가상 학원만 사용합니다.':'학원에 소속된 본인의 계정을 사용해 주세요.'}</p>
    {service.local?<label>체험할 계정<select value={email} onChange={e=>setEmail(e.target.value)}>{service.users.map(u=><option key={u.id} value={u.email}>{u.name}</option>)}</select></label>:<><label>이메일<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>비밀번호<input type="password" autoComplete={mode==='signup'?'new-password':'current-password'} minLength={mode==='signup'?12:undefined} required value={password} onChange={e=>setPassword(e.target.value)}/></label></>}
    {error&&<Notice error>{error}</Notice>}{message&&<Notice>{message}</Notice>}<button className="primary full" disabled={busy}>{busy?'확인 중…':service.local?'가상 학원 들어가기':mode==='login'?'로그인':'인증 메일 받기'}</button>
    {!service.local&&<button type="button" className="text-button full" onClick={()=>{setMode(mode==='login'?'signup':'login');setError('');setMessage('');}}>{mode==='login'?'처음이라면 계정 만들기':'이미 계정이 있다면 로그인'}</button>}
    {service.local&&<p className="footnote">실제 회원가입이나 이메일 발송은 이루어지지 않습니다.<br/>변경 내용은 이 개발 환경의 로컬 DB에 저장됩니다.</p>}
  </form></section></main>;
}

function AcademyPicker({service,academies,onSelect,onRefresh,loading,error}) {
  const [create,setCreate]=useState(false),[busy,setBusy]=useState(false),[problem,setProblem]=useState('');
  async function submit(e){e.preventDefault();const form=new FormData(e.currentTarget);setBusy(true);setProblem('');try{await service.call('create_my_academy',{p_name:form.get('academy'),p_display_name:form.get('name')});setCreate(false);onRefresh();}catch(err){setProblem(errorText(err));}finally{setBusy(false);}}
  return <main className="picker"><div className="page-heading"><div><p className="eyebrow">MY WORKSPACE</p><h1>학원을 선택해 주세요</h1><p className="muted">소속된 학원과 맡은 역할을 확인할 수 있어요.</p></div><button onClick={onRefresh} disabled={loading}>새로고침</button></div>
    {error&&<Notice error>{errorText(error)}</Notice>}{loading?<div className="empty">소속 학원을 확인하고 있어요…</div>:<div className="academy-grid">{academies.map((a,i)=><button key={a.id} className="academy-card" onClick={()=>onSelect(a.id)}><span className={'academy-avatar tone'+i%3}>{a.name[0]}</span><span className="tag">{roleLabels[a.role]}</span><h2>{a.name}</h2><p>{a.display_name}</p><span className="card-link">학원 관리 열기 <b>↗</b></span></button>)}
    {!academies.length&&<div className="empty">아직 소속된 학원이 없어요.<br/>원장에게 받은 초대 링크를 열거나 새 학원을 개설해 주세요.</div>}</div>}
    {!academies.some(a=>a.role==='owner')&&<section className="create-strip"><div><b>새 학원을 시작하시나요?</b><p>학원 이름과 원장 이름으로 독립된 공간을 만드세요.</p></div><button onClick={()=>setCreate(!create)}>학원 개설</button></section>}
    {create&&<section className="card narrow"><h2>학원 개설</h2><form onSubmit={submit}><label>학원 이름<input name="academy" required maxLength={100} placeholder="예: 시엔입시전문학원"/></label><label>원장 이름<input name="name" required maxLength={80}/></label>{problem&&<Notice error>{problem}</Notice>}<div className="actions"><button type="button" onClick={()=>setCreate(false)}>닫기</button><button className="primary" disabled={busy}>{busy?'만드는 중…':'학원 만들기'}</button></div></form></section>}
  </main>;
}

function InviteAcceptance({service,token,onDone}) {
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  async function accept(){setBusy(true);setError('');try{await service.call('accept_staff_invitation',{p_token:token});onDone();}catch(e){setError(errorText(e));}finally{setBusy(false);}}
  return <main className="picker"><section className="card narrow"><p className="eyebrow">STAFF INVITATION</p><h1>직원 초대가 도착했어요</h1><p className="muted">초대받은 이메일로 로그인했는지 확인해 주세요.<br/>수락하면 원장이 지정한 권한으로 학원에 참여합니다.</p>{error&&<Notice error>{error}</Notice>}<div className="actions"><button onClick={onDone}>나중에</button><button className="primary" disabled={busy} onClick={accept}>{busy?'확인 중…':'초대 수락'}</button></div></section></main>;
}

function MemberRow({member,owner,classes,onChange,onAssign,busy}) {
  const [role,setRole]=useState(member.role),[active,setActive]=useState(member.active);
  const changed=role!==member.role||active!==member.active;
  return <tr><td><div className="person"><span className="avatar">{member.display_name[0]}</span><div><b>{member.display_name}</b><small>{member.email}</small></div></div></td><td>{owner?<select aria-label={`${member.display_name} 권한`} value={role} onChange={e=>setRole(e.target.value)} disabled={busy}>{Object.entries(roleLabels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>:<span>{roleLabels[member.role]}</span>}</td><td>{owner?<select aria-label={`${member.display_name} 상태`} value={String(active)} onChange={e=>setActive(e.target.value==='true')} disabled={busy}><option value="true">활성</option><option value="false">비활성</option></select>:<span className={'status '+(active?'':'inactive')}>{active?'활성':'비활성'}</span>}</td><td><div className="class-chips">{member.classes?.map(c=><span key={c.id}>{c.name}</span>)}{!member.classes?.length&&<span className="muted plain">미배정</span>}</div></td><td><div className="row-actions">{owner&&<button className={changed?'primary small':'small'} disabled={!changed||busy} onClick={()=>onChange(member,role,active)}>저장</button>}{member.active&&['teacher','assistant'].includes(member.role)&&<button className="small" disabled={busy||!classes.length} onClick={()=>onAssign(member)}>반 배정</button>}</div></td></tr>;
}

function Workspace({service,academy,onBack,onRefresh}) {
  const can=capabilities(academy.role),management=['owner','manager'].includes(academy.role);
  const [tab,setTab]=useState(management?'staff':'students'),[version,setVersion]=useState(0),[busy,setBusy]=useState(false),[notice,setNotice]=useState(null),[invite,setInvite]=useState(false),[link,setLink]=useState(''),[assignment,setAssignment]=useState(null);
  const reload=()=>setVersion(v=>v+1);
  const load=useLoad(async()=>{
    const [students,classes,staff,invitations]=await Promise.all([
      service.call('students',{academy_id:academy.id}),service.call('classes',{academy_id:academy.id}),
      management?service.call('staff_directory',{p_academy_id:academy.id}):Promise.resolve([]),
      can.manageStaff?service.call('list_staff_invitations',{p_academy_id:academy.id}):Promise.resolve([]),
    ]);return {students,classes,staff,invitations};
  },[academy.id,academy.role,version]);
  const audit=useLoad(()=>tab==='audit'?service.call('audit',{academy_id:academy.id}):Promise.resolve([]),[tab,version,academy.id]);
  useEffect(()=>{const refresh=()=>reload();const timer=setInterval(refresh,30000);window.addEventListener('focus',refresh);return()=>{clearInterval(timer);window.removeEventListener('focus',refresh);};},[]);
  async function action(fn,message){setBusy(true);setNotice(null);try{await fn();setNotice({message});reload();onRefresh();return true;}catch(e){setNotice({error:true,message:errorText(e)});return false;}finally{setBusy(false);}}
  const change=(m,role,active)=>action(()=>service.call('set_staff_membership',{p_academy_id:academy.id,p_user_id:m.user_id,p_role:role,p_active:active}),'직원 권한을 저장했어요.');
  async function inviteSubmit(e){e.preventDefault();const f=new FormData(e.currentTarget);await action(async()=>{
    const result=await service.call('create_staff_invitation',{p_academy_id:academy.id,p_email:f.get('email'),p_display_name:f.get('name'),p_role:f.get('role')});
    setLink(window.location.origin+window.location.pathname+'#invite='+result[0].token);setInvite(false);
  },'초대 링크를 만들었어요. 직원에게 직접 전달해 주세요.');}
  async function copy(){try{await navigator.clipboard.writeText(link);setNotice({message:'초대 링크를 복사했어요.'});}catch{setNotice({error:true,message:'아래 링크를 선택해 직접 복사해 주세요.'});}}
  return <div className="workspace"><aside className="sidebar"><button className="switch-academy" onClick={onBack}><span className="academy-avatar">{academy.name[0]}</span><span><b>{academy.name}</b><small>{roleLabels[academy.role]} · 학원 변경</small></span><span>⌄</span></button><p className="nav-caption">학원 운영</p><nav>{management&&<button className={tab==='staff'?'selected':''} onClick={()=>setTab('staff')}>직원 관리 <span>↗</span></button>}<button className={tab==='students'?'selected':''} onClick={()=>setTab('students')}>학생 명단 <span>↗</span></button>{can.readAudit&&<button className={tab==='audit'?'selected':''} onClick={()=>setTab('audit')}>변경 이력 <span>↗</span></button>}</nav><div className="sidebar-note"><b>각자의 역할에 맞게</b><p>학원과 담당 반에 따라<br/>조회·수정 범위가 달라집니다.</p></div></aside>
  <main className="workspace-main"><div className="page-heading"><div><p className="eyebrow">{academy.name} / {roleLabels[academy.role]}</p><h1>{tab==='staff'?'함께하는 선생님':tab==='audit'?'변경 이력':'학생 명단'}</h1><p className="muted">{tab==='staff'?'직원의 역할과 담당 반을 한눈에 관리하세요.':tab==='audit'?'누가 어떤 항목을 변경했는지 확인하세요.':'현재 권한으로 볼 수 있는 학생을 표시합니다.'}</p></div><div className="actions"><button disabled={load.loading||busy} onClick={reload}>새로고침</button>{tab==='staff'&&can.manageStaff&&<button className="primary" disabled={busy} onClick={()=>{setInvite(true);setLink('');}}>＋ 직원 초대</button>}</div></div>
    {notice&&<Notice error={notice.error}>{notice.message}</Notice>}{load.error&&<Notice error>{errorText(load.error)}</Notice>}
    {load.loading?<div className="empty">학원 정보를 불러오는 중이에요…</div>:load.data&&<>
      <div className="stats"><section><span>조회 가능한 학생</span><strong>{load.data.students.length}<small>명</small></strong></section><section><span>조회 가능한 반</span><strong>{load.data.classes.length}<small>개</small></strong></section>{management&&<section><span>활성 직원</span><strong>{load.data.staff.filter(m=>m.active).length}<small>명</small></strong></section>}{can.manageStaff&&<section><span>초대 대기</span><strong>{load.data.invitations.length}<small>명</small></strong></section>}</div>
      {tab==='staff'&&management&&<><section className="card"><div className="section-heading"><h2>직원 목록 <span>{load.data.staff.length}</span></h2><span className="muted">{can.manageStaff?'권한 변경 시 담당 반 배정이 초기화됩니다.':'권한 변경은 원장만 할 수 있습니다.'}</span></div><div className="table-scroll"><table className="staff-table"><thead><tr><th>직원</th><th>권한</th><th>상태</th><th>담당 반</th><th>관리</th></tr></thead><tbody>{load.data.staff.map(m=><MemberRow key={m.user_id+':'+m.role+':'+m.active} member={m} owner={can.manageStaff} classes={load.data.classes} onChange={change} onAssign={m=>setAssignment({...m,availableClasses:load.data.classes})} busy={busy}/>)}</tbody></table></div></section>
      {can.manageStaff&&load.data.invitations.length>0&&<section className="card"><div className="section-heading"><h2>초대 대기</h2><span className="muted">링크 유효기간 7일</span></div>{load.data.invitations.map(i=><div className="invitation-row" key={i.id}><div><b>{i.display_name}</b><small>{i.email} · {roleLabels[i.role]} · {date(i.expires_at)}까지</small></div><button disabled={busy} onClick={()=>action(()=>service.call('revoke_staff_invitation',{p_academy_id:academy.id,p_invitation_id:i.id}),'초대를 취소했어요.')}>초대 취소</button></div>)}</section>}
      <section className="role-guide"><h3>권한 안내</h3><p><b>원장</b> 학원·직원 권한 관리　 <b>운영관리자</b> 학생·반 관리　 <b>수납담당</b> 명단·연락처 조회</p><p><b>강사</b> 담당 반 학생·출결·학습 기록　 <b>조교</b> 담당 반 학생·출결 관리</p><small>수납 기능은 후속 개발 단계입니다. 현재 화면에서 결제나 문자 발송은 이루어지지 않습니다.</small></section></>}
      {tab==='students'&&<section className="card"><div className="section-heading"><h2>학생 목록</h2><span className="tag">{['teacher','assistant'].includes(academy.role)?'담당 반만 표시':'소속 학원만 표시'}</span></div><div className="table-scroll"><table><thead><tr><th>학생명</th><th>학교</th><th>학년</th><th>상태</th></tr></thead><tbody>{load.data.students.map(s=><tr key={s.id}><td><b>{s.name}</b></td><td>{s.school||'—'}</td><td>{s.grade||'—'}</td><td><span className={'status '+(s.active?'':'inactive')}>{s.active?'활성':'비활성'}</span></td></tr>)}</tbody></table>{!load.data.students.length&&<div className="empty">표시할 학생이 없습니다.</div>}</div></section>}
      {tab==='audit'&&<section className="card"><div className="section-heading"><h2>최근 변경 내역</h2><span className="muted">최근 30건</span></div>{audit.error&&<Notice error>{errorText(audit.error)}</Notice>}{audit.loading?<div className="empty">확인 중…</div>:audit.data?.map(a=><div className="audit-row" key={a.id}><span className="audit-dot"/><div><b>{({memberships:'직원 소속',class_staff:'담당 반',staff_invitations:'직원 초대',academies:'학원',students:'학생',classes:'반',enrollments:'수강 배정'})[a.entity]??'학원 정보'}</b><small>{({INSERT:'등록',UPDATE:'변경',DELETE:'해제',INVITE_CREATED:'초대 생성',INVITE_REVOKED:'초대 취소'})[a.action]??'처리'} · {load.data.staff.find(m=>m.user_id===a.actor_id)?.display_name??'시스템'}</small></div><time>{date(a.created_at)}</time></div>)}</section>}
    </>}
    {link&&<section className="card link-result"><h2>직원에게 초대 링크를 전달해 주세요</h2><p className="muted">초대받은 이메일로 로그인해야 수락할 수 있어요. 링크는 이 화면에서만 확인할 수 있습니다.</p><label>초대 링크<input readOnly value={link} onFocus={e=>e.target.select()}/></label><div className="actions"><button onClick={()=>setLink('')}>닫기</button><button className="primary" onClick={copy}>링크 복사</button></div></section>}
  </main>
  {invite&&<div className="modal-backdrop"><section className="modal" role="dialog" aria-modal="true" aria-labelledby="invite-title"><form onSubmit={inviteSubmit}><div className="section-heading"><h2 id="invite-title">직원 초대</h2><button type="button" disabled={busy} onClick={()=>setInvite(false)} aria-label="닫기">×</button></div><p className="muted">이메일을 지정해 안전하게 초대하세요.<br/>초대 링크는 직접 복사해 전달합니다.</p><label>이름<input name="name" required maxLength={80} autoFocus/></label><label>이메일<input name="email" type="email" required maxLength={254} placeholder={service.local?'new-staff@example.test':'teacher@example.com'}/></label><label>권한<select name="role" defaultValue="teacher">{Object.entries(roleLabels).filter(([k])=>k!=='owner').map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>{notice?.error&&<Notice error>{notice.message}</Notice>}<div className="actions"><button type="button" disabled={busy} onClick={()=>setInvite(false)}>취소</button><button className="primary" disabled={busy}>{busy?'만드는 중…':'초대 링크 만들기'}</button></div></form></section></div>}
  {assignment&&<div className="modal-backdrop"><section className="modal" role="dialog" aria-modal="true" aria-labelledby="assign-title"><div className="section-heading"><h2 id="assign-title">담당 반 배정</h2><button disabled={busy} onClick={()=>setAssignment(null)} aria-label="닫기">×</button></div><p className="muted">{assignment.display_name} 선생님의 담당 반을 선택하세요.<br/>변경하면 바로 저장됩니다.</p>{assignment.availableClasses?.map(c=>{const checked=assignment.classes?.some(v=>v.id===c.id)??false;return <label className="check-row" key={c.id}><input type="checkbox" checked={checked} disabled={busy} onChange={async e=>{const assigned=e.target.checked;const previous=assignment;setAssignment({...assignment,classes:assigned?[...(assignment.classes??[]),c]:(assignment.classes??[]).filter(v=>v.id!==c.id)});const ok=await action(()=>service.call('assign_class_staff',{p_academy_id:academy.id,p_class_id:c.id,p_user_id:previous.user_id,p_assigned:assigned}),'담당 반을 저장했어요.');if(!ok)setAssignment(previous);}}/><span>{c.name}</span></label>;})}{notice?.error&&<Notice error>{notice.message}</Notice>}<button className="primary full" disabled={busy} onClick={()=>setAssignment(null)}>완료</button></section></div>}
  </div>;
}

function App({service}) {
  const [user,setUser]=useState(null),[ready,setReady]=useState(false),[selected,setSelected]=useState(null),[version,setVersion]=useState(0),[authError,setAuthError]=useState('');
  const [token,setToken]=useState(()=>new URLSearchParams(window.location.hash.slice(1)).get('invite'));
  useEffect(()=>{const update=()=>setToken(new URLSearchParams(window.location.hash.slice(1)).get('invite'));window.addEventListener('hashchange',update);return()=>window.removeEventListener('hashchange',update);},[]);
  useEffect(()=>{let alive=true,revision=0;const unsubscribe=service.subscribe(u=>{revision++;if(alive){setUser(u);setSelected(null);setReady(true);}});service.session().then(u=>{if(alive&&revision===0){setUser(u);setReady(true);}}).catch(()=>{if(alive){setAuthError('로그인 정보를 확인하지 못했습니다. 다시 시도해 주세요.');setReady(true);}});return()=>{alive=false;unsubscribe();};},[]);
  const refresh=useCallback(()=>setVersion(v=>v+1),[]);
  const academies=useLoad(()=>user?service.call('my_academies'):Promise.resolve([]),[user?.id,version],user?.id);
  useEffect(()=>{if(!user)return;const handler=()=>refresh();const timer=setInterval(handler,30000);window.addEventListener('focus',handler);return()=>{clearInterval(timer);window.removeEventListener('focus',handler);};},[user?.id]);
  const current=academies.data?.find(a=>a.id===selected);
  const done=()=>{setToken(null);history.replaceState(null,'',location.pathname);refresh();};
  const [loggingOut,setLoggingOut]=useState(false);
  async function logout(){setLoggingOut(true);setAuthError('');try{await service.signOut();setUser(null);setSelected(null);}catch(e){setAuthError(errorText(e));}finally{setLoggingOut(false);}}
  return <>{service.local&&<div className="local-banner"><b>로컬 개발 모드</b><span>가상 데이터 · 외부 DB 연결 없음 · 실제 개인정보를 입력하지 마세요.</span></div>}{user&&<header className="topbar"><Brand/><div><span className="account-email">{user.email}</span><button disabled={loggingOut} onClick={logout}>{service.local?'계정 바꾸기':'로그아웃'}</button></div></header>}{authError&&<Notice error>{authError}</Notice>}{!ready?<div className="empty">로그인 상태 확인 중…</div>:!user?<Login service={service}/>:token?<InviteAcceptance key={user.id+token} service={service} token={token} onDone={done}/>:current?<Workspace key={current.id+':'+user.id+':'+current.role} service={service} academy={current} onBack={()=>setSelected(null)} onRefresh={refresh}/>:<AcademyPicker service={service} academies={academies.data??[]} onSelect={setSelected} onRefresh={refresh} loading={academies.loading} error={academies.error}/>}</>;
}

let service,problem;
try{service=__LOCAL_DEMO__?localService():cloudService(__COMMERCIAL_ENV__);}catch(e){problem=e.message;}
createRoot(document.getElementById('root')).render(service?<App service={service}/>:<main className="setup"><Brand/><h1>전용 DB 연결을 준비 중입니다</h1><p>기존 학원 데이터에는 연결하지 않습니다.</p><Notice>{problem}</Notice><p className="muted">로컬 개발 환경은 <code>npm run demo</code>로 실행할 수 있습니다.</p></main>);
