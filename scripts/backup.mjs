// نسخة احتياطية JSON كاملة من Firestore — بتشتغل من GitHub Actions يوميًا
// المطلوب: FIREBASE_BACKUP_EMAIL و FIREBASE_BACKUP_PASSWORD في متغيرات البيئة (من GitHub Secrets)
import { mkdirSync, writeFileSync } from 'node:fs';

const API_KEY = process.env.FIREBASE_API_KEY || 'AIzaSyDTCD3xFkfgqmgICMRgTK1uDrXF1DUy8pk';
const PROJECT = process.env.FIREBASE_PROJECT || 'majlis-codeai';
const EMAIL = process.env.FIREBASE_BACKUP_EMAIL || 'backup@elsherka.com';
const PASSWORD = process.env.FIREBASE_BACKUP_PASSWORD;
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;

if (!PASSWORD) { console.error('مفيش FIREBASE_BACKUP_PASSWORD'); process.exit(1); }

const day = new Date().toISOString().slice(0, 10);
const outDir = `backup/${day}`;
mkdirSync(outDir, { recursive: true });

function fromFs(fields) {
  const out = {};
  for (const [k, v] of Object.entries(fields || {})) {
    if ('stringValue' in v) out[k] = v.stringValue;
    else if ('integerValue' in v) out[k] = Number(v.integerValue);
    else if ('doubleValue' in v) out[k] = v.doubleValue;
    else if ('booleanValue' in v) out[k] = v.booleanValue;
    else if ('timestampValue' in v) out[k] = v.timestampValue;
    else if ('nullValue' in v) out[k] = null;
    else if ('mapValue' in v) out[k] = fromFs(v.mapValue.fields);
    else if ('arrayValue' in v) out[k] = (v.arrayValue.values || []).map(x => fromFs({ x }).x);
    else out[k] = v;
  }
  return out;
}

const signIn = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email: EMAIL, password: PASSWORD, returnSecureToken: true })
}).then(r => r.json());
if (!signIn.idToken) { console.error('الدخول فشل:', JSON.stringify(signIn.error)); process.exit(1); }

async function listDocs(path) {
  const rows = [];
  let pageToken = '';
  do {
    const url = `${BASE}/${path}?pageSize=300${pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : ''}`;
    const res = await fetch(url, { headers: { authorization: 'Bearer ' + signIn.idToken } });
    if (!res.ok) throw new Error(`${path}: ${res.status}`);
    const data = await res.json();
    (data.documents || []).forEach(d => rows.push({ id: d.name.split('/').pop(), ...fromFs(d.fields) }));
    pageToken = data.nextPageToken || '';
  } while (pageToken);
  return rows;
}

const COLLECTIONS = ['sections', 'agents', 'accounts', 'members', 'requests', 'chat', 'agentStatus', 'cards'];
const dump = { exportedAt: new Date().toISOString(), project: PROJECT };

for (const c of COLLECTIONS) {
  try { dump[c] = await listDocs(c); }
  catch (e) { dump[c] = { error: String(e.message || e) }; }
}

// كروت كل وكيل (subcollection)
const cardsByAgent = {};
for (const ag of Array.isArray(dump.agents) ? dump.agents : []) {
  try { cardsByAgent[ag.id] = await listDocs(`agents/${ag.id}/cards`); }
  catch (e) { cardsByAgent[ag.id] = { error: String(e.message || e) }; }
}
dump.agentCards = cardsByAgent;

writeFileSync(`${outDir}/firestore.json`, JSON.stringify(dump, null, 2));
const counts = Object.fromEntries(Object.entries(dump).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.length]));
console.log('backup ok', day, JSON.stringify(counts));
