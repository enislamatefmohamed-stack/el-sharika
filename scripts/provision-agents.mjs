// إنشاء حسابات دخول الوكلاء: Firebase Auth + مستند accounts (بدون أي باسورد في الكود أو المخرجات)
// الاستخدام: node scripts/provision-agents.mjs
import { writeFileSync, chmodSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

const API_KEY = 'AIzaSyDTCD3xFkfgqmgICMRgTK1uDrXF1DUy8pk';
const PROJECT = 'majlis-codeai';
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;

const AGENTS = [
  { id: 'agmyea67gysmktaq', name: 'بلال', email: 'blal.adam@elsherka.com' },
  { id: 'agmyea8vs0xzmxm4', name: 'عمرو', email: 'aomer.adam@elsherka.com' },
  { id: 'agmyed7g7tnz08h3', name: 'ياسين', email: 'yasin.adam@elsherka.com' }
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

async function signUp(email, password) {
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${API_KEY}`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true })
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, code: data.error && data.error.message, token: data.idToken };
}

async function createAccountDoc(id, fields, token) {
  const body = { fields };
  const res = await fetch(`${BASE}/accounts?documentId=${encodeURIComponent(id)}`, {
    method: 'POST',
    headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
    body: JSON.stringify(body)
  });
  const text = await res.text();
  return { status: res.status, body: text.slice(0, 200) };
}

for (const ag of AGENTS) {
  const password = newPassword();
  const slug = ag.email.split('@')[0].replace(/[^a-z0-9]/gi, '-');
  const pwPath = `/downloads/.pw-${slug}.txt`;
  writeFileSync(pwPath, password, { mode: 0o600 });
  try { chmodSync(pwPath, 0o600); } catch (e) {}

  const su = await signUp(ag.email, password);
  if (!su.ok) {
    console.log(JSON.stringify({ agent: ag.name, email: ag.email, signup: 'failed', code: su.code, pwFile: pwPath }));
    continue;
  }
  const id = ag.email.split('@')[0].toLowerCase();
  const doc = await createAccountDoc(id, {
    email: { stringValue: ag.email },
    name: { stringValue: ag.name },
    kind: { stringValue: 'agent' },
    agentId: { stringValue: ag.id },
    existsInAuth: { booleanValue: true },
    createdAt: { integerValue: String(Date.now()) }
  }, su.token);
  console.log(JSON.stringify({ agent: ag.name, email: ag.email, signup: 'ok', accountDoc: doc.status, pwFile: pwPath }));
}
