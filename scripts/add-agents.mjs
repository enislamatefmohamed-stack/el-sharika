// إضافة وكلاء آدم الناقصين (٧ وكلاء) من بيانات اللوحة القديمة
import { readFileSync, writeFileSync, chmodSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

const API_KEY = 'AIzaSyDTCD3xFkfgqmgICMRgTK1uDrXF1DUy8pk';
const B = 'https://firestore.googleapis.com/v1/projects/majlis-codeai/databases/(default)/documents';
const KAREM_PW = readFileSync('/home/sandbox/.vault/karem-adam-elsherka-com-000ff1/password', 'utf8').trim();

const SOCIAL = 'secmye8gk2wrc02e0';
const SITE = 'secmyea9bn3ayo5k1';
const CONTENT = 'secmyeb2karqyrzpk';
const FREELANCE = 'secmyeb33ub44qhui';

const NEW = [
  { id: 'agsara2601', name: 'سارة', role: 'المقالات', sectionId: SITE, order: 100, drive: 'islambrins2@gmail.com', login: 'sara.adam@elsherka.com', img: '/tmp/uri_sara.txt' },
  { id: 'agmayar2601', name: 'ميار', role: 'القصص', sectionId: CONTENT, order: 101, drive: 'en.islam@gmail.com', login: 'mayar.adam@elsherka.com', img: '/tmp/uri_mayar.txt' },
  { id: 'agsameh2601', name: 'سامح', role: 'البودكاست', sectionId: CONTENT, order: 102, drive: 'en.islam@gmail.com', login: 'sameh.adam@elsherka.com', img: '/tmp/uri_sameh.txt' },
  { id: 'aginit2601', name: 'وكيل المبادرات', role: 'المبادرات', sectionId: CONTENT, order: 103, drive: 'en.islam@gmail.com', login: 'initiatives.adam@elsherka.com', img: '/tmp/uri_initiatives.txt' },
  { id: 'aghesh2601', name: 'هشام', role: 'أمازون', sectionId: FREELANCE, order: 104, drive: 'en.islam@gmail.com', login: 'hesham.adam@elsherka.com', img: '/tmp/uri_hesham.txt' },
  { id: 'agmedh2601', name: 'مدحت', role: 'مستقل', sectionId: FREELANCE, order: 105, drive: 'en.islam@gmail.com', login: 'medhat.adam@elsherka.com', img: '/tmp/uri_medhat.txt' },
  { id: 'aghatem2601', name: 'حاتم', role: 'صيد الشغل', sectionId: FREELANCE, order: 106, drive: 'en.islam@gmail.com', login: 'hatem.adam@elsherka.com', img: '/tmp/uri_jobs.txt' }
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

const signIn = async (email, password) => (await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email, password, returnSecureToken: true })
})).json();

const karem = await signIn('karem.adam@elsherka.com', KAREM_PW);
if (!karem.idToken) { console.log('karem signin failed'); process.exit(1); }
const KH = { authorization: 'Bearer ' + karem.idToken, 'content-type': 'application/json' };

for (const ag of NEW) {
  const photo = readFileSync(ag.img, 'utf8').trim();
  const fields = {
    id: { stringValue: ag.id },
    name: { stringValue: ag.name },
    role: { stringValue: ag.role },
    sectionId: { stringValue: ag.sectionId },
    directorId: { stringValue: 'adam' },
    order: { integerValue: String(ag.order) },
    photo: { stringValue: photo },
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
