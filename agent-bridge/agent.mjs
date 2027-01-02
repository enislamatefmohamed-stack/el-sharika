#!/usr/bin/env node
// جسر الوكيل الحقيقي — كريم وأي وكيل تاني
// يشغّل من أي مكنة فيها Node 18+ (fetch مدمج) ومن غير أي مكتبات.
//
// الاستخدام:
//   export AGENT_EMAIL="karem.adam@elsherka.com"
//   export AGENT_PASSWORD="..."
//   node agent.mjs whoami
//   node agent.mjs cards
//   node agent.mjs show <cardId>
//   node agent.mjs status <cardId> working "بشتغل على ٤ فيديوهات"
//   node agent.mjs status <cardId> done "خلصت الفيديوهات الأربعة"
//   node agent.mjs status <cardId> fix "محتاج مراجعة: مش لاقي بريف الفيديو التاني"

const API_KEY = process.env.FIREBASE_API_KEY || 'AIzaSyDTCD3xFkfgqmgICMRgTK1uDrXF1DUy8pk'; // مفتاح الويب العام (مش سر)
const PROJECT = process.env.FIREBASE_PROJECT || 'majlis-codeai';
const EMAIL = process.env.AGENT_EMAIL;
const PASSWORD = process.env.AGENT_PASSWORD;

const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const STATUSES = ['new', 'working', 'done', 'fix'];

function die(msg) {
  console.error('خطأ: ' + msg);
  process.exit(1);
}

if (!EMAIL || !PASSWORD) die('لازم تحدد AGENT_EMAIL و AGENT_PASSWORD في متغيرات البيئة.');

async function signIn() {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password: PASSWORD, returnSecureToken: true }) }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.idToken) die('الدخول فشل: ' + ((data.error && data.error.message) || res.status));
  return data.idToken;
}

async function fsGet(path, token) {
  const res = await fetch(`${BASE}/${path}`, { headers: { authorization: 'Bearer ' + token } });
  if (res.status === 404) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) die(`قراءة ${path} فشلت: ${res.status} ${JSON.stringify(data.error || {})}`);
  return data;
}

async function runQuery(collectionId, field, value, token) {
  const body = {
    structuredQuery: {
      from: [{ collectionId }],
      where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: { stringValue: value } } },
      limit: 50
    }
  };
  const res = await fetch(`${BASE}:runQuery`, {
    method: 'POST',
    headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
    body: JSON.stringify(body)
  });
  const rows = await res.json().catch(() => []);
  if (!res.ok) die(`الاستعلام على ${collectionId} فشل: ${res.status} ${JSON.stringify(rows.error || {})}`);
  return rows.filter(r => r.document).map(r => ({ id: r.document.name.split('/').pop(), ...fromFs(r.document.fields || {}) }));
}

function fromFs(fields) {
  const out = {};
  for (const [k, v] of Object.entries(fields)) {
    if ('stringValue' in v) out[k] = v.stringValue;
    else if ('integerValue' in v) out[k] = Number(v.integerValue);
    else if ('doubleValue' in v) out[k] = v.doubleValue;
    else if ('booleanValue' in v) out[k] = v.booleanValue;
    else if ('timestampValue' in v) out[k] = v.timestampValue;
    else if ('mapValue' in v) out[k] = fromFs((v.mapValue && v.mapValue.fields) || {});
    else out[k] = v;
  }
  return out;
}

function mapKeys(fields, group) {
  const perms = fields && fields.perms && fields.perms.mapValue && fields.perms.mapValue.fields;
  const g = perms && perms[group] && perms[group].mapValue && perms[group].mapValue.fields;
  return g ? Object.keys(g) : [];
}

async function me(token) {
  const id = EMAIL.split('@')[0].toLowerCase();
  const acc = await fsGet('accounts/' + id, token);
  if (!acc) die(`مفيش حساب معتمد بالمعرف "${id}". الأدمن لازم يضيف الحساب في التطبيق الأول.`);
  const accData = fromFs(acc.fields || {});
  let agentId = accData.agentId || process.env.AGENT_ID;
  if (!agentId) {
    const keys = new Set([...mapKeys(acc.fields, 'agents'), ...mapKeys(acc.fields, 'agentCards')]);
    if (keys.size === 1) agentId = [...keys][0];
  }
  if (!agentId) die('الحساب مش مربوط بوكيل. الأدمن يربطه من «تعديل الوكيل».');
  const agent = await fsGet('agents/' + agentId, token);
  return { accountId: id, account: accData, agentId, agent: agent ? fromFs(agent.fields || {}) : null };
}

async function listCards(token, agentId) {
  const res = await fetch(`${BASE}/agents/${agentId}/cards`, { headers: { authorization: 'Bearer ' + token } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) die(`قراءة كروت الوكيل فشلت: ${res.status} ${JSON.stringify(data.error || {})}`);
  return (data.documents || []).map(d => ({ id: d.name.split('/').pop(), ...fromFs(d.fields || {}) }));
}

async function setStatus(cardId, status, note, token, who, agentId) {
  if (!STATUSES.includes(status)) die('الحالة لازم تكون واحدة من: ' + STATUSES.join(' / '));
  const mask = ['status', 'agentNote', 'updatedAt', 'updatedBy'].map(f => 'updateMask.fieldPaths=' + f).join('&');
  const body = {
    fields: {
      status: { stringValue: status },
      agentNote: { stringValue: note || '' },
      updatedAt: { integerValue: String(Date.now()) },
      updatedBy: { stringValue: who }
    }
  };
  const res = await fetch(`${BASE}/agents/${agentId}/cards/${cardId}?${mask}`, {
    method: 'PATCH',
    headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) die(`تحديث الكارت فشل: ${res.status} ${JSON.stringify(data.error || {})}`);
  return fromFs(data.fields || {});
}

async function setAgentStatus(token, agentId, label, text, cls) {
  const mask = ['agentId', 'name', 'label', 'text', 'cls', 'at'].map(f => 'updateMask.fieldPaths=' + f).join('&');
  const body = {
    fields: {
      agentId: { stringValue: agentId },
      name: { stringValue: (process.env.AGENT_NAME || EMAIL.split('@')[0]) },
      label: { stringValue: label || 'شغال' },
      text: { stringValue: text || '' },
      cls: { stringValue: cls || 'working' },
      at: { integerValue: String(Date.now()) }
    }
  };
  const res = await fetch(`${BASE}/agentStatus/${agentId}?${mask}`, {
    method: 'PATCH',
    headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) die(`تحديث الحالة فشل: ${res.status} ${JSON.stringify(data.error || {})}`);
  return true;
}

// الحلقة الدورية: طلبات كل ٥ ثواني + حالة وكروت كل ٣٠ دقيقة
async function loop() {
  const POLL_MS = 5 * 1000;
  const HEARTBEAT_MS = 30 * 60 * 1000;
  let token = await signIn();
  let info = await me(token);
  let lastBeat = 0;
  let seen = new Set();
  console.log('بدأت الحلقة: طلبات كل ٥ ثواني، حالة وكروت كل ٣٠ دقيقة —', info.agent && info.agent.name);

  async function beat() {
    token = await signIn();
    info = await me(token);
    const cards = await listCards(token, info.agentId).catch(() => []);
    const working = cards.filter(c => c.status !== 'done').length;
    await setAgentStatus(token, info.agentId, working ? 'شغال' : 'جاهز',
      working ? `شغال على ${working} كارت` : 'مفيش شغل مفتوح', working ? 'working' : 'done');
    lastBeat = Date.now();
  }

  async function pollRequests() {
    const rows = await runQuery('requests', 'toId', info.accountId, token).catch(() => []);
    rows.forEach(r => {
      const key = r.id + ':' + (r.status || '') + ':' + ((r.thread || []).length);
      if (seen.has(key)) return;
      seen.add(key);
      console.log(JSON.stringify({ at: new Date().toISOString(), request: r.id, from: r.fromName, status: r.status, text: r.text }));
    });
  }

  await beat();
  setInterval(() => { pollRequests().catch(e => console.warn('poll', e.message)); }, POLL_MS);
  setInterval(() => { beat().catch(e => console.warn('beat', e.message)); }, HEARTBEAT_MS);
}

async function main() {
  const [cmd, a1, a2, a3] = process.argv.slice(2);
  const token = await signIn();
  const info = await me(token);

  if (cmd === 'loop') { await loop(); return; }

  if (cmd === 'status-agent') {
    await setAgentStatus(token, info.agentId, a1 || 'شغال', a2 || '', a3 || 'working');
    console.log(JSON.stringify({ ok: true, agent: info.agentId }));
    return;
  }

  if (cmd === 'write') {
    if (!a1) die('الشكل: node agent.mjs write <cardId> "نص للعرض" [رابط الزرار] [اسم الزرار]');
    const patch = {
      agentText: { stringValue: a2 || '' },
      agentButton: { mapValue: { fields: { label: { stringValue: a3 || '' }, url: { stringValue: a4 || '' } } } },
      updatedAt: { integerValue: String(Date.now()) },
      updatedBy: { stringValue: EMAIL }
    };
    const mask = ['agentText', 'agentButton', 'updatedAt', 'updatedBy'].map(f => 'updateMask.fieldPaths=' + f).join('&');
    const res = await fetch(`${BASE}/agents/${info.agentId}/cards/${a1}?${mask}`, { method: 'PATCH', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: JSON.stringify({ fields: patch }) });
    if (!res.ok) die('الكتابة في الكارت فشلت: ' + res.status);
    console.log(JSON.stringify({ ok: true, card: a1 }));
    return;
  }

  if (cmd === 'new') {
    if (!a1) die('الشكل: node agent.mjs new "الأمر" "القواعد" [رابط] [اسم الزرار]');
    const fields = {
      agentId: { stringValue: info.agentId },
      agentName: { stringValue: (info.agent && info.agent.name) || '' },
      sectionId: { stringValue: (info.agent && info.agent.sectionId) || '' },
      order: { stringValue: a1 },
      rules: { stringValue: a2 || '' },
      status: { stringValue: 'working' },
      agentNote: { stringValue: '' },
      createdAt: { integerValue: String(Date.now()) },
      updatedAt: { integerValue: String(Date.now()) },
      createdBy: { stringValue: EMAIL }
    };
    if (a3) fields.agentButton = { mapValue: { fields: { label: { stringValue: a4 || 'افتح' }, url: { stringValue: a3 } } } };
    const res = await fetch(`${BASE}/agents/${info.agentId}/cards`, {
      method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
      body: JSON.stringify({ fields })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) die(`إنشاء الكارت فشل: ${res.status} ${JSON.stringify(data.error || {})}`);
    console.log(JSON.stringify({ ok: true, cardId: data.name.split('/').pop() }));
    return;
  }

  if (cmd === 'whoami') {
    console.log(JSON.stringify({ account: info.accountId, agentId: info.agentId, agentName: info.agent && info.agent.name, sectionId: info.agent && info.agent.sectionId }, null, 2));
    return;
  }

  if (cmd === 'cards' || cmd === 'list') {
    const cards = await listCards(token, info.agentId);
    console.log(JSON.stringify(cards.map(c => ({ id: c.id, status: c.status, order: c.order, rules: c.rules, agentNote: c.agentNote, reviewNote: c.reviewNote, agentText: c.agentText, agentButton: c.agentButton })), null, 2));
    return;
  }

  if (cmd === 'show') {
    if (!a1) die('اكتب رقم الكارت: node agent.mjs show <cardId>');
    const doc = await fsGet('agents/' + info.agentId + '/cards/' + a1, token);
    if (!doc) die('الكارت مش موجود');
    console.log(JSON.stringify({ id: a1, ...fromFs(doc.fields || {}) }, null, 2));
    return;
  }

  if (cmd === 'status') {
    if (!a1 || !a2) die('الشكل: node agent.mjs status <cardId> <new|working|done|fix> "نص"');
    const out = await setStatus(a1, a2, a3, token, EMAIL, info.agentId);
    console.log(JSON.stringify({ ok: true, card: a1, status: out.status, agentNote: out.agentNote, updatedAt: out.updatedAt }, null, 2));
    return;
  }

  die('أوامر متاحة: whoami | cards | show <id> | status <id> <status> "نص" | new "الأمر" "القواعد" [رابط] [اسم الزرار] | write <id> "نص" [رابط] [اسم الزرار] | status-agent "حالة" "نص" | loop');
}

main().catch(e => die(e && e.message ? e.message : String(e)));
