// تحويل حساب الدراسات من nabil.aser إلى mahmoud.aser
import { readFileSync, writeFileSync, chmodSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

const API_KEY = 'AIzaSyDTCD3xFkfgqmgICMRgTK1uDrXF1DUy8pk';
const B = 'https://firestore.googleapis.com/v1/projects/majlis-codeai/databases/(default)/documents';
const KAREM_PW = readFileSync('/home/sandbox/.vault/karem-adam-elsherka-com-000ff1/password', 'utf8').trim();
const AGENT_ID = 'agnabil01';
const NEW_EMAIL = 'mahmoud.aser@elsherka.com';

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
const KH = { authorization: 'Bearer ' + karem.idToken, 'content-type': 'application/json' };

// ١) تغيير loginEmail في مستند الوكيل
const up = await fetch(`${B}/agents/${AGENT_ID}?updateMask.fieldPaths=loginEmail`, {
  method: 'PATCH', headers: KH, body: JSON.stringify({ fields: { loginEmail: { stringValue: NEW_EMAIL } } })
});
console.log('1. agent loginEmail:', up.status);

// ٢) إنشاء حساب Auth جديد
const pw = newPassword();
const pwPath = '/downloads/.pw-mahmoud-aser.txt';
writeFileSync(pwPath, pw, { mode: 0o600 });
try { chmodSync(pwPath, 0o600); } catch (e) {}
const su = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${API_KEY}`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email: NEW_EMAIL, password: pw, returnSecureToken: true })
}).then(r => r.json());
console.log('2. auth signup:', su.idToken ? 'ok' : JSON.stringify(su.error && su.error.message));

// ٣) مستند الحساب الجديد بحساب محمود نفسه (قاعدة التزويد الذاتي)
const acc = await fetch(`${B}/accounts?documentId=mahmoud.aser`, {
  method: 'POST',
  headers: { authorization: 'Bearer ' + su.idToken, 'content-type': 'application/json' },
  body: JSON.stringify({ fields: {
    email: { stringValue: NEW_EMAIL },
    name: { stringValue: 'محمود' },
    kind: { stringValue: 'agent' },
    agentId: { stringValue: AGENT_ID },
    existsInAuth: { booleanValue: true },
    createdAt: { integerValue: String(Date.now()) }
  } })
});
console.log('3. new account doc:', acc.status);

// ٤) التأكد إن الحساب الجديد بيدخل ويقرا
const signin = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email: NEW_EMAIL, password: pw, returnSecureToken: true })
}).then(r => r.json());
console.log('4. new signin:', signin.idToken ? 'ok' : 'FAILED');
if (signin.idToken) {
  const me = await fetch(`${B}/accounts/mahmoud.aser`, { headers: { authorization: 'Bearer ' + signin.idToken } });
  const ag = await fetch(`${B}/agents/${AGENT_ID}`, { headers: { authorization: 'Bearer ' + signin.idToken } });
  console.log('5. reads own account:', me.status, '| own agent:', ag.status);
  // ٥) مسح مستند الحساب القديم
  const del = await fetch(`${B}/accounts/nabil.aser`, { method: 'DELETE', headers: KH });
  console.log('6. delete old account doc:', del.status);
  const chk = await fetch(`${B}/accounts/nabil.aser`, { headers: KH });
  console.log('7. old account doc now:', chk.status, '(404 = اتمسح)');
}
