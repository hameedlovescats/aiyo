// AIYO v032 isolated integration assertions against the actual changed Pages functions.
// Uses _build/test022/server.mjs with FAKE Supabase, fake R2 and fake Turnstile.
// Does not exercise production Cloudflare, real Supabase, or legal corroboration.
// Run with AIYO_SITE=D:\\AIYO\\site AIYO_FN=D:\\AIYO\\pages\\functions
// and the test server listening at 127.0.0.1:8032.
const B = 'http://127.0.0.1:8032';
if (!B.startsWith('http://127.0.0.1:')) throw new Error('Refusing non-local test host');
let assertions = 0;
let failed = 0;
function check(cond, msg, details = '') { ++assertions; console.log((cond ? 'PASS ' : 'FAIL ') + msg + (details ? ' | ' + details : '')); if (!cond) ++failed; }
function form(reason = '', detail = '', files = [], withVoice = false) {
  const fd = new FormData();
  fd.append('what','INTERNAL TEST ONLY: fictitious streetlight issue for local QA; no real location or person.');
  fd.append('where','TEST DATA ONLY');
  fd.append('contact','');
  fd.append('true','on');
  fd.append('cf-turnstile-response','tok');
  if (reason) fd.append('evidence_reason', reason);
  if (detail) fd.append('evidence_detail', detail);
  files.forEach(([name, bytes, mime]) => fd.append('proof',new Blob([bytes],{type:mime}),name));
  if (withVoice) {
    const wav = new Uint8Array(64);wav.set([82,73,70,70,0,0,0,0,87,65,86,69],0);
    fd.append('voice',new Blob([wav],{type:'audio/wav'}),'reporter-voice.wav');
  }
  return fd;
}
async function send(fd){let r=await fetch(B+'/api/complaint',{method:'POST',headers:{Origin:B},body:fd});let b=await r.json();return {status:r.status,body:b};}
async function postJson(path,payload,extra={}) {return fetch(B+path,{method:'POST',headers:{Origin:B,'content-type':'application/json',...extra},body:JSON.stringify(payload)});}
async function db(){return (await fetch(B+'/__db')).json();}
const invalid=await send(form());
check(invalid.status===400,'Missing evidence or absence reason rejected',JSON.stringify(invalid.body));
const invalidOther=await send(form('other','short'));
check(invalidOther.status===400,'Other reason with inadequate detail rejected',JSON.stringify(invalidOther.body));
const without=await send(form('event_passed','',[],true));
check(without.status===200 && without.body.ok && without.body.reviewed===false && without.body.status==='new',
  'Reporter account and voice note accepted for private review',JSON.stringify(without));
check(without.body.evidence_basis==='statement_only','Voice note does not earn evidence-backed label');
let state=await db();let rec=state.complaints.find(x=>x.ref===without.body.ref);
check(!!rec && rec.evidence_basis==='statement_only' && rec.evidence_absence_reason==='event_passed','Evidence-free reason recorded privately');
const pdf=new TextEncoder().encode('%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF');
const withFile=await send(form('', '', [['test-reference.pdf', pdf, 'application/pdf']]));
check(withFile.status===200 && withFile.body.ok,'Document-backed report accepted',JSON.stringify(withFile));
state=await db();rec=state.complaints.find(x=>x.ref===withFile.body.ref);
check(!!rec && rec.evidence_basis==='attachment_submitted' && withFile.body.evidence_basis==='attachment_submitted',
  'Only successfully stored supporting file earns attachment_submitted');
check(state.complaint_media.some(x=>x.complaint_id===rec.id && x.kind==='document'),'Document reference exists in private media table');
const unsigned=await send(form('identity_concern'));
check(unsigned.status===200 && unsigned.body.ok && unsigned.body.reviewed===false,'Identity-concern reason accepted without file');
await postJson('/api/auth/email',{email:'reviewer-v032@example.invalid',turnstile:'tok'});
const login=await postJson('/api/auth/verify',{email:'reviewer-v032@example.invalid',code:'123456'});
const cookies=(login.headers.getSetCookie?login.headers.getSetCookie():[]).map(x=>x.split(';')[0]).join('; ');
check(login.status===200 && cookies.length>5,'Test reviewer authenticated to isolated server');
await fetch(B+'/__role?email=reviewer-v032%40example.invalid&role=team');
const ref=without.body.ref;
const reject=await postJson('/api/team/complaint/'+ref,{status:'posted',review_assessment:'unreviewed',review_source_note:''},{cookie:cookies});
const rejBody=await reject.json();
check(reject.status===400,'Unreviewed complaint cannot be published',JSON.stringify(rejBody));
const weak=await postJson('/api/team/complaint/'+ref,{status:'approved',review_assessment:'limited_support',review_source_note:'Image only, no independent source.'},{cookie:cookies});
check(weak.status===400,'Limited-support complaint cannot be marked approved');
const approved=await postJson('/api/team/complaint/'+ref,{status:'approved',review_assessment:'corroborated',review_source_note:'Isolated QA simulation only. Independent checks must be real in production.'},{cookie:cookies});
check(approved.status===200,'Structured corroboration rationale lets reviewer approve in test backend',String(approved.status));
state=await db();const changed=state.complaints.find(x=>x.ref===ref);
check(changed?.status==='approved' && changed?.review_assessment==='corroborated' && !!state.complaint_events.find(x=>x.complaint_id===changed.id&&x.status==='approved'),
  'Review result and event saved in fake database');
console.log('V032_ISOLATED_TEST_RESULT '+JSON.stringify({assertions,failed,testServer:B}));
if(failed)process.exitCode=1;
