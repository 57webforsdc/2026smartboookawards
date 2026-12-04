import { readFile } from 'node:fs/promises';
import { neon } from '@neondatabase/serverless';
if (!process.env.DATABASE_URL) throw new Error('Neon 데이터베이스를 이 프로젝트에 연결하고 DATABASE_URL을 확인한 후 다시 배포하세요.');
const sql = neon(process.env.DATABASE_URL);
const ddl = await readFile(new URL('./lib/schema.sql',import.meta.url),'utf8');
await sql.query(ddl, []);
console.log('투표 테이블 준비 완료');
