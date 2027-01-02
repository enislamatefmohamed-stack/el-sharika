// تصحيح إيميلات الدرايف + إضافة وكلاء آسر الـ١١
import { readFileSync, writeFileSync, chmodSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

const API_KEY = 'AIzaSyDTCD3xFkfgqmgICMRgTK1uDrXF1DUy8pk';
const B = 'https://firestore.googleapis.com/v1/projects/majlis-codeai/databases/(default)/documents';
const KAREM_PW = readFileSync('/home/sandbox/.vault/karem-adam-elsherka-com-000ff1/password', 'utf8').trim();

const PROD = 'secmyeb0gs1al45l9';
const EDU = 'secmyeb0t18pzmycl';
const CODE = 'secmyeb0zxgc9jw18';
const EN = 'en.islam.atef.mohamed@gmail.com';
const SEC = 'islam.sec@gmail.com';
const AYA = 'ayaallam274@gmail.com';
const MG = 'm.giohist@gmail.com';

const FIX = ['agmayar2601', 'agsameh2601', 'aginit2601', 'aghesh2601', 'agmedh2601', 'aghatem2601'];

const NEW = [
  { id: 'agmostafa01', name: 'مصطفى', role: 'الحكايات وسلسلة العلماء', sectionId: PROD, order: 200, drive: SEC, login: 'mostafa.aser@elsherka.com' },
  { id: 'aglaila01', name: 'ليلى', role: 'الكورسات', sectionId: PROD, order: 201, drive: SEC, login: 'laila.aser@elsherka.com' },
  { id: 'agziad01', name: 'زياد', role: 'الهاكر', sectionId: PROD, order: 202, drive: AYA, login: 'ziad.aser@elsherka.com' },
  { id: 'agyasmin01', name: 'ياسمين', role: 'الإنجليزي', sectionId: EDU, order: 210, drive: MG, login: 'yasmin.aser@elsherka.com' },
  { id: 'agmaryam01', name: 'مريم', role: 'مراجعات ودروس العربي', sectionId: EDU, order: 211, drive: MG, login: 'maryam.aser@elsherka.com' },
  { id: 'agmohamed01', name: 'محمد', role: 'العلوم', sectionId: EDU, order: 212, drive: MG, login: 'mohamed.aser@elsherka.com' },
  { id: 'agahmed01', name: 'أحمد', role: 'الرياضة', sectionId: EDU, order: 213, drive: MG, login: 'ahmed.aser@elsherka.com' },
  { id: 'agnabil01', name: 'نبيل', role: 'الدراسات', sectionId: EDU, order: 214, drive: MG, login: 'nabil.aser@elsherka.com' },
  { id: 'agfady01', name: 'فادي', role: 'البرامج', sectionId: CODE, order: 220, drive: AYA, login: 'fady.aser@elsherka.com' },
  { id: 'agkhaled01', name: 'خالد', role: 'التطبيقات', sectionId: CODE, order: 221, drive: AYA, login: 'khaled.aser@elsherka.com' },
  { id: 'agibrahim01', name: 'إبراهيم', role: 'المواقع', sectionId: CODE, order: 222, drive: AYA, login: 'ibrahim.aser@elsherka.com' }
];

function newPassword() {
  const letters = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits = '23456789';
  const all = letters + digits;
  const buf = randomBytes(16);
  let out = letters[buf[0] % letters.length];
  for (let i = 1; i < 14; i++) out += all[buf[i] % all.length];
  out += digits[buf[14] % digits.length];
  return out;
}

const karem = await (await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email: 'karem.adam@elsherka.com', password: KAREM_PW, returnSecureToken: true })
})).json();
if (!karem.idToken) { console.log('karem signin failed'); process.exit(1); }
const KH = { authorization: 'Bearer ' + karem.idToken, 'content-type': 'application/json' };

// ١) تصحيح إيميل الدرايف
for (const id of FIX) {
  const res = await fetch(`${B}/agents/${id}?updateMask.fieldPaths=driveEmail`, {
    method: 'PATCH', headers: KH, body: JSON.stringify({ fields: { driveEmail: { stringValue: EN } } })
  });
  console.log('drive fix', id, res.status);
}

// ٢) وكلاء آسر
for (const ag of NEW) {
  const fields = {
    id: { stringValue: ag.id },
    name: { stringValue: ag.name },
    role: { stringValue: ag.role },
    sectionId: { stringValue: ag.sectionId },
    directorId: { stringValue: 'aser' },
    order: { integerValue: String(ag.order) },
    driveEmail: { stringValue: ag.drive },
    loginEmail: { stringValue: ag.login },
    createdAt: { integerValue: String(Date.now()) }
  };
  const res = await fetch(`${B}/agents?documentId=${ag.id}`, { method: 'POST', headers: KH, body: JSON.stringify({ fields }) });
  console.log(ag.name, '| agent doc:', res.status);

  const pw = newPassword();
  const pwPath = `/downloads/.pw-${ag.login.split('@')[0].replace(/[^a-z0-9]/gi, '-')}.txt`;
  writeFileSync(pwPath, pw, { mode: 0o600 });
  try { chmodSync(pwPath, 0o600); } catch (e) {}
  const su = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${API_KEY}`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: ag.login, password: pw, returnSecureToken: true })
  }).then(r => r.json());
  if (!su.idToken) { console.log(ag.name, '| auth FAILED:', JSON.stringify(su.error && su.error.message), '| pwFile:', pwPath); continue; }

  const accId = ag.login.split('@')[0].toLowerCase();
  const acc = await fetch(`${B}/accounts?documentId=${accId}`, {
    method: 'POST',
    headers: { authorization: 'Bearer ' + su.idToken, 'content-type': 'application/json' },
    body: JSON.stringify({ fields: {
      email: { stringValue: ag.login },
      name: { stringValue: ag.name },
      kind: { stringValue: 'agent' },
      agentId: { stringValue: ag.id },
      existsInAuth: { booleanValue: true },
      createdAt: { integerValue: String(Date.now()) }
    } })
  });
  console.log(ag.name, '| auth ok | account doc:', acc.status, '| pwFile:', pwPath);
}
