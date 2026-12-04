import { randomUUID } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import { places, record, snapshot } from '../lib/ballots.js';

const cookieName='__Host-sj_ballot_2026';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function votes(request) {
  const headers={'Cache-Control':'private, no-store','Vary':'Cookie'};
  const reply=(body,status=200)=>Response.json(body,{status,headers});
  const raw=(request.headers.get('cookie') ?? '').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookieName+'='));
  const value=raw?.slice(cookieName.length+1);
  let browser=value && uuid.test(value) ? value : null;
  const deadline=process.env.VOTING_END_AT?.trim();
  if (deadline && !Number.isFinite(Date.parse(deadline))) return reply({error:'투표 마감 설정을 확인해 주세요.'},503);
  const closed=Boolean(deadline && Date.now()>=Date.parse(deadline));
  let id;
  if (request.method==='POST') {
    if (closed) return reply({error:'투표가 마감되었습니다.'},409);
    if (!browser) return reply({error:'쿠키를 허용한 후 다시 열어주세요.'},401);
    if (request.headers.get('origin')!==new URL(request.url).origin) return reply({error:'요청 주소를 확인해 주세요.'},403);
    if (request.headers.get('content-type')?.split(';')[0]!=='application/json') return reply({error:'JSON 형식으로 요청해 주세요.'},415);
    const input=await request.json().catch(()=>null);
    id=input?.bookId;
    if (!places.has(id)) return reply({error:'후보 도서를 확인해 주세요.'},400);
  } else if (request.method!=='GET') return reply({error:'허용되지 않는 요청입니다.'},405);
  if (!browser) {
    browser=randomUUID();
    headers['Set-Cookie']=cookieName+'='+browser+'; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax; Secure';
  }
  try {
    const sql=neon(process.env.DATABASE_URL);
    if (id) await record(sql,browser,id);
    return reply({...await snapshot(sql,browser),closed});
  } catch (error) {
    console.error('Vote database unavailable',error?.code ?? error?.name);
    return reply({error:'투표 저장소에 연결하지 못했습니다.'},503);
  }
}
export default {fetch:votes};
