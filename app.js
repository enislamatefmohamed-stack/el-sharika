/* الشركة — تطبيق إسلام · آدم · آسر · إدريس
   واجهة + Firebase (Firestore + Auth) مع وضع محلي احتياطي. */

const ADMIN_EMAIL = 'keranlab2@gmail.com';

const firebaseConfig = {
  apiKey: "AIzaSyDTCD3xFkfgqmgICMRgTK1uDrXF1DUy8pk",
  authDomain: "majlis-codeai.firebaseapp.com",
  projectId: "majlis-codeai",
  storageBucket: "majlis-codeai.firebasestorage.app",
  messagingSenderId: "996973597267",
  appId: "1:996973597267:web:f18bad805e4976f69caca6"
};

/* ---------- البيانات الافتراضية ---------- */
const DIRECTORS = [
  { id: 'adam',  name: 'آدم',   role: 'الكود والذكاء الاصطناعي', color: '#2563eb' },
  { id: 'aser',  name: 'آسر',   role: 'التعليم والكورسات',        color: '#7c3aed' },
  { id: 'idris', name: 'إدريس', role: 'مساحة جديدة',              color: '#0ea5e9' }
];

const ST = {
  new:     { label: 'جديد',        cls: 'new' },
  working: { label: 'شغال',        cls: 'working' },
  done:    { label: 'تم التنفيذ',  cls: 'done' },
  fix:     { label: 'محتاج مراجعة', cls: 'fix' }
};

const ACCOUNTS_SEED = [
 {
  "id": "keranlab2",
  "name": "إسلام (الأدمن)",
  "email": "keranlab2@gmail.com",
  "kind": "admin",
  "directorId": "adam",
  "role": "صاحب الصلاحية الكاملة",
  "hasPassword": true
 },
 {
  "id": "adam",
  "name": "آدم",
  "email": "adam@elsherka.com",
  "kind": "director",
  "directorId": "adam",
  "role": "مدير قسم الكود والذكاء الاصطناعي",
  "hasPassword": false
 },
 {
  "id": "aser",
  "name": "آسر",
  "email": "aser@elsherka.com",
  "kind": "director",
  "directorId": "aser",
  "role": "مدير قسم التعليم والكورسات",
  "hasPassword": false
 },
 {
  "id": "idris",
  "name": "إدريس",
  "email": "idris@elsherka.com",
  "kind": "director",
  "directorId": "idris",
  "role": "مدير مساحة جديدة",
  "hasPassword": false
 }
];

/* ---------- الحالة ---------- */
const state = {
  mode: 'cloud',        // cloud | local | demo
  user: null,
  agents: [],
  cards: [],
  accounts: [],
  chat: [],
  route: { name: 'home', params: {} },
  filter: 'all',
  loaded: false
};

let fb = null; // { auth, db, api... }

/* ---------- أدوات ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const isAdmin = () => state.mode === 'demo' || (state.user && state.user.email === ADMIN_EMAIL);
const director = (id) => DIRECTORS.find(d => d.id === id) || DIRECTORS[0];
const agentById = (id) => state.agents.find(a => a.id === id);

const PALETTE = ['#2563eb', '#7c3aed', '#0ea5e9', '#0f766e', '#b45309', '#be185d', '#4338ca', '#15803d'];
const colorFor = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 997; return PALETTE[h % PALETTE.length]; };
const initialOf = (n) => (n || '؟').trim().charAt(0);
const ar2 = (x) => String(x).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

function fmtTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const y = new Date(now); y.setDate(now.getDate() - 1);
  const t = d.toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' });
  if (sameDay) return 'اليوم ' + t;
  if (d.toDateString() === y.toDateString()) return 'أمس ' + t;
  return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' }) + ' ' + t;
}

/* ---------- الساعة والتاريخ ---------- */
function tickClock() {
  const now = new Date();
  const d = $('#dateLine'), c = $('#clockLine');
  if (d) d.textContent = now.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });
  if (c) c.textContent = now.toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' });
}

/* ---------- Firebase ---------- */
async function initFirebase() {
  const [appMod, authMod, fsMod] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js'),
    import('https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js')
  ]);
  const app = appMod.initializeApp(firebaseConfig);
  const auth = authMod.getAuth(app);
  const db = fsMod.initializeFirestore(app, {
    localCache: fsMod.persistentLocalCache({ tabManager: fsMod.persistentMultipleTabManager() })
  });
  fb = { app, auth, db, authMod, fsMod };
  return fb;
}

/* ---------- مخزن محلي (احتياطي / عرض) ---------- */
const LS = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('sharika:' + k)) ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('sharika:' + k, JSON.stringify(v)); } catch (e) {} }
};

function localLoad() {
  state.agents = LS.get('agents', []);
  state.cards = LS.get('cards', []);
  state.chat = LS.get('chat', []);
}
function localSave() {
  LS.set('agents', state.agents); LS.set('cards', state.cards); LS.set('chat', state.chat);
}

/* ---------- عمليات البيانات ---------- */
async function loadCloud() {
  const { fsMod, db } = fb;
  const { collection, onSnapshot, query, orderBy } = fsMod;

  onSnapshot(query(collection(db, 'agents')), snap => {
    const list = [];
    snap.forEach(d => list.push({ id: d.id, ...d.data() }));
    state.agents = list.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
    render();
  }, err => console.warn('agents', err));

  onSnapshot(query(collection(db, 'cards'), orderBy('createdAt', 'desc')), snap => {
    const list = [];
    snap.forEach(d => list.push({ id: d.id, ...d.data() }));
    state.cards = list;
    render();
  }, err => console.warn('cards', err));

  onSnapshot(query(collection(db, 'accounts')), snap => {
    const list = [];
    snap.forEach(d => list.push({ id: d.id, ...d.data() }));
    if (list.length) {
      state.accounts = list.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    } else {
      state.accounts = ACCOUNTS_SEED.map(a => ({ ...a, createdAt: Date.now() }));
      seedAccounts();
    }
    render();
  }, err => console.warn('accounts', err));

  onSnapshot(query(collection(db, 'chat'), orderBy('at', 'asc')), snap => {
    const list = [];
    snap.forEach(d => list.push({ id: d.id, ...d.data() }));
    state.chat = list;
    renderChat();
  }, err => console.warn('chat', err));
}

async function seedAccounts() {
  if (!isAdmin() || !fb) return;
  const { fsMod, db } = fb;
  try {
    const batch = fsMod.writeBatch(db);
    ACCOUNTS_SEED.forEach(a => batch.set(fsMod.doc(db, 'accounts', a.id), { ...a, createdAt: Date.now() }));
    await batch.commit();
  } catch (e) { console.warn('seed accounts', e); }
}

async function touchAccount(email) {
  if (state.mode !== 'cloud' || !fb || !email) return;
  const local = email.split('@')[0];
  const { fsMod, db } = fb;
  try { await fsMod.setDoc(fsMod.doc(db, 'accounts', local), { email, lastSeenAt: Date.now() }, { merge: true }); } catch (e) {}
}

async function addCard(agentId, text) {
  const agent = agentById(agentId);
  const card = {
    agentId, agentName: agent ? agent.name : '', directorId: agent ? agent.directorId : '',
    order: text, status: 'new', agentNote: '', reviewNote: '',
    createdAt: Date.now(), updatedAt: Date.now(), createdBy: state.user ? state.user.email : 'demo'
  };
  if (state.mode === 'cloud' && fb) {
    const { fsMod, db } = fb;
    await fsMod.addDoc(fsMod.collection(db, 'cards'), card);
  } else {
    state.cards.unshift({ id: uid(), ...card }); localSave(); render();
  }
  closeSheet();
}

async function patchCard(id, patch) {
  if (state.mode === 'cloud' && fb) {
    const { fsMod, db } = fb;
    await fsMod.updateDoc(fsMod.doc(db, 'cards', id), { ...patch, updatedAt: Date.now(), updatedBy: state.user ? state.user.email : 'demo' });
  } else {
    const c = state.cards.find(x => x.id === id);
    if (c) { Object.assign(c, patch, { updatedAt: Date.now() }); localSave(); render(); }
  }
}

async function addAgent(directorId, name, role, current) {
  const a = { id: 'ag' + uid(), directorId, name, role, current: current || '', order: 999, createdAt: Date.now() };
  if (state.mode === 'cloud' && fb) {
    const { fsMod, db } = fb;
    await fsMod.setDoc(fsMod.doc(db, 'agents', a.id), a);
  } else {
    state.agents.push(a); localSave(); render();
  }
  closeSheet();
}

async function sendChat(text) {
  const msg = { text, from: state.user ? state.user.email : 'demo', name: isAdmin() ? 'إسلام' : (state.user ? state.user.email.split('@')[0] : 'أنا'), at: Date.now() };
  if (state.mode === 'cloud' && fb) {
    const { fsMod, db } = fb;
    await fsMod.addDoc(fsMod.collection(db, 'chat'), msg);
  } else {
    state.chat.push({ id: uid(), ...msg }); localSave(); renderChat();
  }
}

/* ---------- الرسم ---------- */
function setSubtitle(t) { const el = $('#subtitle'); if (el) el.textContent = t; }

function render() {
  if (!state.loaded) return;
  const main = $('#main');
  if (!main) return;
  const r = state.route;
  $$('.tab').forEach(t => t.classList.toggle('on', t.dataset.tab === (r.name === 'orders' ? 'orders' : r.name === 'status' ? 'status' : r.name === 'accounts' ? 'accounts' : r.name === 'room' ? 'room' : 'home')));

  if (r.name === 'home') renderHome(main);
  else if (r.name === 'director') renderDirector(main, r.params.id);
  else if (r.name === 'agent') renderAgent(main, r.params.id);
  else if (r.name === 'card') renderCard(main, r.params.id);
  else if (r.name === 'orders') renderOrders(main);
  else if (r.name === 'status') renderStatus(main);
  else if (r.name === 'accounts') renderAccounts(main);
  else if (r.name === 'room') renderRoom(main);
  else renderHome(main);
}

function directorStats(did) {
  const agents = state.agents.filter(a => a.directorId === did);
  const cards = state.cards.filter(c => c.directorId === did);
  const open = cards.filter(c => c.status === 'new' || c.status === 'working').length;
  const review = cards.filter(c => c.status === 'fix').length;
  return { agents, cards, open, review };
}

function renderHome(main) {
  setSubtitle('الرئيسية');
  main.innerHTML = `
    <div class="page-head"><div><h1 class="page-title">المديرين</h1><div class="page-sub">اختار المدير عشان تشوف وكلاءه وكروته</div></div></div>
    <div id="dirList"></div>`;
  const wrap = $('#dirList');
  DIRECTORS.forEach(d => {
    const s = directorStats(d.id);
    const openN = s.cards.filter(c => c.status === 'new' || c.status === 'working').length;
    const chip = s.review ? `<span class="chip fix"><i></i>${ar2(s.review)} للمراجعة</span>`
      : openN ? `<span class="chip working"><i></i>${ar2(openN)} شغال</span>`
      : `<span class="chip idle"><i></i>${ar2(s.agents.length)} وكيل</span>`;
    const el = document.createElement('a');
    el.className = 'card'; el.href = `#/d/${d.id}`;
    el.innerHTML = `
      <div class="avatar" style="background:${d.color}">${esc(d.name.trim().slice(0,2))}<span class="dot" style="background:${s.agents.length ? '#22c55e' : '#cbd5e1'}"></span></div>
      <div class="card-body">
        <div class="card-name">${esc(d.name)}</div>
        <div class="card-role">${esc(d.role)}</div>
      </div>
      <div class="card-meta">${chip}<span class="chev"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg></span></div>`;
    wrap.appendChild(el);
  });
}

function renderDirector(main, did) {
  const d = director(did);
  setSubtitle('وكلاء ' + d.name);
  const agents = state.agents.filter(a => a.directorId === did);
  main.innerHTML = `
    <div class="page-head"><div><h1 class="page-title">وكلاء ${esc(d.name)}</h1><div class="page-sub">${ar2(agents.length)} وكيل</div></div></div>
    <div id="agList"></div>
    ${isAdmin() ? `<button class="add-btn" id="addAgentBtn">+ إضافة وكيل</button>` : ''}`;
  const wrap = $('#agList');
  if (!agents.length) {
    wrap.innerHTML = `<div class="empty"><b>المساحة فاضية</b>لسه مفيش وكلاء هنا. ضيف وكيل وابدأ.</div>`;
  }
  agents.forEach(a => {
    const cards = state.cards.filter(c => c.agentId === a.id);
    const review = cards.filter(c => c.status === 'fix').length;
    const openN = cards.filter(c => c.status === 'new' || c.status === 'working').length;
    const chip = review ? `<span class="chip fix"><i></i>محتاج مراجعة</span>`
      : openN ? `<span class="chip working"><i></i>شغال</span>`
      : cards.length ? `<span class="chip done"><i></i>تمام</span>`
      : `<span class="chip idle"><i></i>فاضي</span>`;
    const el = document.createElement('a');
    el.className = 'card'; el.href = `#/a/${a.id}`;
    el.innerHTML = `
      <div class="avatar" style="background:${colorFor(a.name)}">${esc(initialOf(a.name))}<span class="dot" style="background:${openN ? '#f59e0b' : review ? '#ef4444' : '#22c55e'}"></span></div>
      <div class="card-body">
        <div class="card-name">${esc(a.name)}</div>
        <div class="card-role">${esc(a.role || '')}${a.current ? ' · ' + esc(a.current) : ''}</div>
      </div>
      <div class="card-meta">${chip}<span class="chev"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg></span></div>`;
    wrap.appendChild(el);
  });
  const btn = $('#addAgentBtn');
  if (btn) btn.onclick = () => openAddAgent(did);
}

function cardItem(c, showAgent) {
  const st = ST[c.status] || ST.new;
  return `<div class="oc" data-card="${esc(c.id)}">
    <div class="oc-top">
      <span class="oc-time">${fmtTime(c.createdAt)}</span>
      <span class="chip ${st.cls}"><i></i>${st.label}</span>
    </div>
    <p class="oc-text">${esc(c.order)}</p>
    ${showAgent && c.agentName ? `<div class="oc-agent">${esc(c.agentName)}</div>` : ''}
    ${c.agentNote ? `<div class="oc-note">${esc(c.agentNote)}</div>` : ''}
    ${c.reviewNote ? `<div class="oc-note bad">${esc(c.reviewNote)}</div>` : ''}
  </div>`;
}

function renderAgent(main, aid) {
  const a = agentById(aid);
  if (!a) { main.innerHTML = '<div class="empty">الوكيل مش موجود</div>'; return; }
  setSubtitle(a.name);
  const cards = state.cards.filter(c => c.agentId === aid);
  main.innerHTML = `
    <div class="page-head"><div><h1 class="page-title">كروت ${esc(a.name)}</h1><div class="page-sub">${esc(a.role || '')} · ${director(a.directorId).name}</div></div></div>
    <div id="cardsList">${cards.length ? cards.map(c => cardItem(c, false)).join('') : `<div class="empty"><b>المساحة فاضية</b>ضيف كارت واكتب فيه الأمر.</div>`}</div>
    ${isAdmin() ? `<button class="add-btn" id="addCardBtn">+ إضافة كارت</button>` : ''}`;
  $$('#cardsList .oc').forEach(el => el.onclick = () => location.hash = '#/c/' + el.dataset.card);
  const btn = $('#addCardBtn');
  if (btn) btn.onclick = () => openAddCard(aid);
}

function renderCard(main, cid) {
  const c = state.cards.find(x => x.id === cid);
  if (!c) { main.innerHTML = '<div class="empty">الكارت مش موجود</div>'; return; }
  const st = ST[c.status] || ST.new;
  setSubtitle('مراجعة الشغل');
  const canReview = isAdmin() && c.status !== 'new';
  main.innerHTML = `
    <div class="page-head"><div><h1 class="page-title">مراجعة الشغل</h1><div class="page-sub">${esc(c.agentName || '')} · ${esc(director(c.directorId).name)}</div></div>
      <span class="chip ${st.cls}"><i></i>${st.label}</span></div>

    <div class="oc" style="margin-bottom:12px">
      <div class="oc-top"><span class="oc-time">الأمر · ${fmtTime(c.createdAt)}</span></div>
      <p class="oc-text">${esc(c.order)}</p>
    </div>

    <div class="oc">
      <div class="oc-top"><span class="oc-time">اللي اتعمل</span></div>
      <p class="oc-text">${esc(c.agentNote || 'لسه الوكيل مكتبش حاجة')}</p>
      ${c.reviewNote ? `<div class="oc-note bad">${esc(c.reviewNote)}</div>` : ''}
      <div class="oc-actions">
        ${c.status === 'new' || c.status === 'fix' ? `<button class="btn soft" id="markDone">علّم «تم التنفيذ»</button>` : ''}
        ${canReview && c.status === 'done' ? `<button class="btn green" id="approve">تم</button><button class="btn red" id="needsFix">محتاج مراجعة</button>` : ''}
      </div>
    </div>`;

  const md = $('#markDone');
  if (md) md.onclick = () => patchCard(c.id, { status: 'done', agentNote: c.agentNote || 'تم التنفيذ' });
  const ap = $('#approve');
  if (ap) ap.onclick = () => patchCard(c.id, { status: 'done', reviewed: true });
  const nf = $('#needsFix');
  if (nf) nf.onclick = () => openNeedsFix(c);
}

function renderOrders(main) {
  setSubtitle('الطلبات');
  const f = state.filter;
  const list = state.cards.filter(c => f === 'all' ? true : c.status === f);
  const chips = [['all', 'الكل'], ['new', 'جديد'], ['working', 'شغال'], ['done', 'تم التنفيذ'], ['fix', 'محتاج مراجعة']];
  main.innerHTML = `
    <div class="page-head"><div><h1 class="page-title">الطلبات</h1><div class="page-sub">${ar2(state.cards.length)} كارت في الشركة</div></div></div>
    <div class="filters">${chips.map(([k, l]) => `<button class="filter ${f === k ? 'on' : ''}" data-f="${k}">${l}</button>`).join('')}</div>
    <div id="ordList">${list.length ? list.map(c => cardItem(c, true)).join('') : `<div class="empty"><b>مفيش حاجة هنا</b>جرّب فلتر تاني.</div>`}</div>`;
  $$('.filter').forEach(b => b.onclick = () => { state.filter = b.dataset.f; render(); });
  $$('#ordList .oc').forEach(el => el.onclick = () => location.hash = '#/c/' + el.dataset.card);
}

function accStatus(a) {
  if (a.existsInAuth === true) return { cls: 'done', label: 'متاح للدخول' };
  if (a.existsInAuth === false) return { cls: 'working', label: 'محتاج باسورد' };
  return { cls: 'idle', label: 'بيتحقق…' };
}

async function checkAccountExistence(acc) {
  if (state.mode !== 'cloud') return;
  const r = await authRest('signInWithPassword', { email: acc.email, password: 'x-' + Math.random().toString(36).slice(2) + '-check', returnSecureToken: true });
  const exists = !(r.code === 'EMAIL_NOT_FOUND');
  if (fb) {
    const { fsMod, db } = fb;
    try {
      await fsMod.setDoc(fsMod.doc(db, 'accounts', acc.id), {
        email: acc.email, name: acc.name, existsInAuth: exists, existsCheckedAt: Date.now()
      }, { merge: true });
    } catch (e) {}
  }
}

function renderAccounts(main) {
  setSubtitle('الحسابات');
  const accs = state.accounts.slice().sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  main.innerHTML = `
    <div class="page-head"><div><h1 class="page-title">الحسابات</h1>
      <div class="page-sub">${ar2(accs.length)} حساب على دومين elsherka.com</div></div></div>
    <div class="row-line" style="background:#eef4ff;box-shadow:none;font-size:12.5px;line-height:1.7;display:block">
      إنت اللي بتحط كلمة السر بنفسك. اضغط «تعيين كلمة سر» جنب أي حساب، واكتب الباسورد اللي تحبه — وبعدها احفظه في الخزنة.
    </div>
    <div id="accList"></div>
    ${isAdmin() ? `<button class="add-btn" id="newAccBtn" style="margin-top:6px">+ إضافة حساب</button>` : ''}`;

  const wrap = $('#accList');
  accs.forEach(a => {
    const st = accStatus(a);
    const el = document.createElement('div');
    el.className = 'card';
    el.style.flexDirection = 'column';
    el.style.alignItems = 'stretch';
    el.innerHTML = `
      <div style="display:flex;align-items:center;gap:13px">
        <div class="avatar" style="background:${a.kind === 'director' ? director(a.directorId).color : colorFor(a.name || a.email)}">${esc(initialOf(a.name || a.email))}</div>
        <div class="card-body">
          <div class="card-name">${esc(a.name || '')}</div>
          <div class="card-role" dir="ltr" style="text-align:right">${esc(a.email || '')}</div>
        </div>
        <div class="card-meta"><span class="chip ${st.cls}"><i></i>${st.label}</span></div>
      </div>
      ${isAdmin() ? `<button class="btn soft" data-setpass="${esc(a.id)}" style="margin-top:12px;padding:11px;font-size:13px">تعيين كلمة سر</button>` : ''}`;
    wrap.appendChild(el);
  });
  $$('[data-setpass]').forEach(b => b.onclick = () => {
    const acc = state.accounts.find(x => x.id === b.dataset.setpass);
    if (acc) openSetPassword(acc);
  });
  const nb = $('#newAccBtn');
  if (nb) nb.onclick = openNewAccount;

  // تحقق حقيقي من وجود كل حساب في Firebase Auth
  accs.forEach(a => {
    const stale = a.existsCheckedAt ? (Date.now() - a.existsCheckedAt > 86400000) : true;
    if (a.existsInAuth === undefined || stale) checkAccountExistence(a);
  });
  if (isAdmin() && !accs.find(a => a.id === 'keranlab2')) ensureAdminAccount();
}

async function ensureAdminAccount() {
  if (state.mode !== 'cloud' || !fb) return;
  const { fsMod, db } = fb;
  try {
    await fsMod.setDoc(fsMod.doc(db, 'accounts', 'keranlab2'), {
      id: 'keranlab2', name: 'إسلام (الأدمن)', email: ADMIN_EMAIL, kind: 'admin', createdAt: Date.now()
    }, { merge: true });
  } catch (e) {}
}

async function authRest(path, body) {
  const res = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:' + path + '?key=' + firebaseConfig.apiKey, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  const j = await res.json().catch(() => ({}));
  return { ok: res.ok, j, code: (j.error && j.error.message) || '' };
}

function openSetPassword(acc) {
  openSheet('تعيين كلمة سر — ' + acc.name, `
    <p class="page-sub" dir="ltr" style="text-align:right;margin:0 2px 12px">${esc(acc.email)}</p>
    <label class="fld"><span>كلمة السر</span><input id="pw1" type="password" dir="ltr" placeholder="••••••••" minlength="6"></label>
    <label class="fld"><span>تأكيد كلمة السر</span><input id="pw2" type="password" dir="ltr" placeholder="••••••••" minlength="6"></label>
    <button class="btn primary" id="savePw">احفظ كلمة السر</button>
    <div id="pwResult"></div>`);
  const btn = $('#savePw');
  btn.onclick = async () => {
    const p1 = $('#pw1').value, p2 = $('#pw2').value;
    const out = $('#pwResult');
    if (p1.length < 6) { out.innerHTML = '<p class="login-err">كلمة السر ٦ حروف على الأقل.</p>'; return; }
    if (p1 !== p2) { out.innerHTML = '<p class="login-err">كلمتين السر مش زي بعض.</p>'; return; }
    btn.disabled = true; btn.textContent = 'لحظة…';
    try {
      if (state.mode !== 'cloud') { await markHasPassword(acc, true); out.innerHTML = '<p class="login-note">تم في وضع العرض.</p>'; btn.remove(); return; }
      let r = await authRest('signUp', { email: acc.email, password: p1, returnSecureToken: true });
      if (!r.ok && r.code === 'EMAIL_EXISTS') {
        out.innerHTML = `<p class="login-err">الحساب ده متسجل قبل كده. عشان تغيّر الباسورد اكتب الباسورد القديم.</p>
          <label class="fld"><span>الباسورد القديم</span><input id="pwOld" type="password" dir="ltr"></label>
          <button class="btn red" id="rotatePw">غيّر الباسورد</button>`;
        btn.remove();
        $('#rotatePw').onclick = async () => {
          const old = $('#pwOld').value;
          const s1 = await authRest('signInWithPassword', { email: acc.email, password: old, returnSecureToken: true });
          if (!s1.ok) { out.innerHTML = '<p class="login-err">الباسورد القديم غلط.</p>'; return; }
          const d = await authRest('delete', { idToken: s1.j.idToken });
          if (!d.ok) { out.innerHTML = '<p class="login-err">مقدرتش أغيّر الباسورد.</p>'; return; }
          const s2 = await authRest('signUp', { email: acc.email, password: p1, returnSecureToken: true });
          if (!s2.ok) { out.innerHTML = '<p class="login-err">حصل خطأ: ' + esc(s2.code) + '</p>'; return; }
          await markHasPassword(acc, true);
          $('#sheetBody').innerHTML = '<div class="oc-note">تم تغيير كلمة السر ✓ — احفظها في الخزنة.</div>';
        };
        return;
      }
      if (!r.ok) throw new Error(r.code || 'ERROR');
      await markHasPassword(acc, true);
      $('#sheetBody').innerHTML = '<div class="oc-note">تم تعيين كلمة السر ✓ — الحساب بقى متاح للدخول. احفظ الباسورد في الخزنة.</div>';
    } catch (e) {
      out.innerHTML = '<p class="login-err">حصل خطأ: ' + esc(String(e.message || e)) + '</p>';
      btn.disabled = false; btn.textContent = 'احفظ كلمة السر';
    }
  };
}

async function markHasPassword(acc, val) {
  if (state.mode === 'cloud' && fb) {
    const { fsMod, db } = fb;
    await fsMod.setDoc(fsMod.doc(db, 'accounts', acc.id), { hasPassword: val, existsInAuth: val, existsCheckedAt: Date.now(), email: acc.email, name: acc.name }, { merge: true });
  } else {
    const a = state.accounts.find(x => x.id === acc.id);
    if (a) a.hasPassword = val;
    render();
  }
}

function openNewAccount() {
  openSheet('حساب جديد', `
    <label class="fld"><span>الاسم</span><input id="accName" placeholder="مثال: سارة"></label>
    <label class="fld"><span>الإيميل</span><input id="accEmail" dir="ltr" placeholder="sara@elsherka.com"></label>
    <label class="fld"><span>كلمة السر</span><input id="accPw" type="password" dir="ltr" minlength="6"></label>
    <button class="btn primary" id="createAcc">إنشاء الحساب</button>
    <div id="accResult"></div>`);
  const btn = $('#createAcc');
  btn.onclick = async () => {
    const name = $('#accName').value.trim();
    let email = $('#accEmail').value.trim().toLowerCase();
    const pw = $('#accPw').value;
    if (!name || !email || pw.length < 6) return;
    if (!email.includes('@')) email += '@elsherka.com';
    const id = email.split('@')[0];
    btn.disabled = true; btn.textContent = 'لحظة…';
    try {
      if (state.mode === 'cloud') {
        const r = await authRest('signUp', { email, password: pw, returnSecureToken: true });
        if (!r.ok) throw new Error(r.code === 'EMAIL_EXISTS' ? 'الإيميل ده متسجل قبل كده.' : r.code);
        const { fsMod, db } = fb;
        await fsMod.setDoc(fsMod.doc(db, 'accounts', id), { id, name, email, hasPassword: true, createdAt: Date.now(), createdBy: state.user ? state.user.email : '' }, { merge: true });
      } else {
        state.accounts.push({ id, name, email, hasPassword: true, createdAt: Date.now() });
        render();
      }
      closeSheet();
    } catch (e) {
      $('#accResult').innerHTML = '<p class="login-err">' + esc(String(e.message || e)) + '</p>';
      btn.disabled = false; btn.textContent = 'إنشاء الحساب';
    }
  };
}

function renderRoom(main) {
  setSubtitle('الغرفة');
  main.innerHTML = `
    <div class="page-head"><div><h1 class="page-title">الغرفة</h1></div></div>
    <div class="empty"><b>الغرفة</b>الصفحة جاهزة ومستنية التفاصيل.</div>`;
}

function renderStatus(main) {
  setSubtitle('الحالة');
  const total = state.cards.length;
  const review = state.cards.filter(c => c.status === 'fix').length;
  const openN = state.cards.filter(c => c.status === 'new' || c.status === 'working').length;
  const doneN = state.cards.filter(c => c.status === 'done').length;
  main.innerHTML = `
    <div class="page-head"><div><h1 class="page-title">الحالة</h1><div class="page-sub">${state.mode === 'cloud' ? 'متزامن مع Firebase' : 'وضع العرض التجريبي'}</div></div></div>
    <div class="stat-grid">
      <div class="stat"><b>${ar2(total)}</b><span>إجمالي الكروت</span></div>
      <div class="stat"><b>${ar2(openN)}</b><span>شغال دلوقتي</span></div>
      <div class="stat"><b>${ar2(doneN)}</b><span>تم التنفيذ</span></div>
      <div class="stat"><b>${ar2(review)}</b><span>محتاج مراجعة</span></div>
    </div>
    <div class="section-title">المديرين</div>
    <div id="stDirs"></div>
    <div class="section-title">الحساب</div>
    <div class="row-line"><span>${esc(state.user ? state.user.email : 'وضع العرض')}</span><span class="muted">${isAdmin() ? 'أدمن' : 'مشاهد'}</span></div>
    <div class="row-line"><span>نسخة التطبيق <b>${esc(window.APP_VERSION || '—')}</b></span>
      <button class="chip idle" id="checkUpdBtn" style="border:0">تحقق من التحديث</button></div>
    <button class="btn danger" id="logoutBtn" style="margin-top:12px">تسجيل خروج</button>
    <div style="height:14px"></div>`;
  const wrap = $('#stDirs');
  DIRECTORS.forEach(d => {
    const s = directorStats(d.id);
    const el = document.createElement('div');
    el.className = 'row-line';
    el.innerHTML = `<span><b>${esc(d.name)}</b> <span class="muted">· ${ar2(s.agents.length)} وكيل</span></span>
      <span class="muted">${ar2(s.cards.length)} كارت · ${ar2(s.review)} مراجعة</span>`;
    wrap.appendChild(el);
  });
  const cu = $('#checkUpdBtn');
  if (cu) cu.onclick = async () => {
    cu.textContent = 'بيتحقق…';
    const v = await checkUpdate();
    cu.textContent = v ? ('الأحدث: ' + v) : 'مفيش نت';
  };
  const lo = $('#logoutBtn');
  if (lo) lo.onclick = doLogout;
}

/* ---------- الشيت ---------- */
function openSheet(title, html) {
  $('#sheetTitle').textContent = title;
  $('#sheetBody').innerHTML = html;
  $('#sheetWrap').classList.remove('hidden');
}
function closeSheet() { $('#sheetWrap').classList.add('hidden'); $('#sheetBody').innerHTML = ''; }

function openAddCard(agentId) {
  openSheet('كارت جديد', `
    <textarea id="cardText" placeholder="اكتب الأمر هنا…"></textarea>
    <button class="btn primary" id="saveCard">احفظ الكارت</button>`);
  $('#saveCard').onclick = () => {
    const t = $('#cardText').value.trim();
    if (!t) return;
    addCard(agentId, t);
  };
}

function openAddAgent(did) {
  openSheet('وكيل جديد — ' + director(did).name, `
    <label class="fld"><span>الاسم</span><input id="agName" placeholder="اسم الوكيل"></label>
    <label class="fld"><span>القسم</span><input id="agRole" placeholder="مثال: المقالات"></label>
    <label class="fld"><span>شغال على إيه</span><input id="agCurrent" placeholder="مثال: ٣ مقالات للأسبوع الجاي"></label>
    <button class="btn primary" id="saveAgent">احفظ الوكيل</button>`);
  $('#saveAgent').onclick = () => {
    const n = $('#agName').value.trim(), r = $('#agRole').value.trim(), c = $('#agCurrent').value.trim();
    if (!n) return;
    addAgent(did, n, r, c);
  };
}

function openNeedsFix(card) {
  openSheet('محتاج مراجعة', `
    <textarea id="fixText" placeholder="اكتب الغلط اللي محتاج يتصلح…"></textarea>
    <button class="btn red" id="sendFix">ابعت للوكيل</button>`);
  $('#sendFix').onclick = () => {
    const t = $('#fixText').value.trim();
    if (!t) return;
    patchCard(card.id, { status: 'fix', reviewNote: t, reviewed: false });
    closeSheet();
  };
}

function openChat() {
  openSheet('الشات', `
    <div class="chat-list" id="chatList"></div>
    <div class="chat-input">
      <input id="chatInput" placeholder="اكتب رسالة…">
      <button class="chat-send" id="chatSend"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/></svg></button>
    </div>`);
  renderChat();
  $('#chatSend').onclick = () => {
    const v = $('#chatInput').value.trim();
    if (!v) return;
    $('#chatInput').value = '';
    sendChat(v);
  };
  $('#chatInput').onkeydown = (e) => { if (e.key === 'Enter') $('#chatSend').click(); };
}

function renderChat() {
  const el = $('#chatList');
  if (!el) return;
  el.innerHTML = state.chat.length ? state.chat.map(m => `
    <div class="msg ${m.from === (state.user ? state.user.email : 'demo') ? 'me' : 'them'}">
      <span class="who">${esc(m.name || '')}</span>${esc(m.text)}
    </div>`).join('') : '<div class="empty" style="padding:18px">مفيش رسايل لسه</div>';
  el.scrollTop = el.scrollHeight;
}

/* ---------- الدخول ---------- */
function authErrorText(code) {
  const map = {
    'auth/invalid-email': 'الإيميل مش مكتوب صح.',
    'auth/user-not-found': 'مفيش حساب بالإيميل ده.',
    'auth/wrong-password': 'كلمة السر غلط.',
    'auth/invalid-credential': 'كلمة السر غلط.',
    'auth/invalid-login-credentials': 'كلمة السر غلط.',
    'auth/too-many-requests': 'محاولات كتير. استنى شوية وجرّب تاني.',
    'auth/email-already-in-use': 'فيه حساب بالإيميل ده بالفعل — اكتب كلمة السر الصح، أو اضغط «نسيت كلمة السر؟».',
    'auth/weak-password': 'كلمة السر قصيرة — ٦ حروف على الأقل.',
    'auth/network-request-failed': 'مفيش نت. جرّب تاني.',
    'auth/operation-not-allowed': 'الدخول بالإيميل مش مفعّل في Firebase.',
    'auth/missing-password': 'اكتب كلمة السر.'
  };
  return map[code] || 'حصل خطأ في الدخول. جرّب تاني.';
}

function showLoginError(msg) {
  const el = $('#loginErr');
  el.textContent = msg;
  el.classList.remove('hidden');
}
function clearLoginError() {
  const el = $('#loginErr');
  el.textContent = '';
  el.classList.add('hidden');
}

let loginMode = 'signin';

function setLoginMode(mode) {
  loginMode = mode;
  clearLoginError();
  const btn = $('#loginBtn');
  const note = $('#loginNote');
  if (mode === 'create') {
    btn.textContent = 'اعمل الحساب';
    $('#createLink').textContent = 'رجوع للدخول';
    note.innerHTML = 'أول مرة: اكتب إيميلك وكلمة سر من عندك (٦ حروف على الأقل) وهيتعمل الحساب.';
  } else {
    btn.textContent = 'دخول';
    $('#createLink').textContent = 'أول مرة؟ اعمل حساب';
    note.innerHTML = 'الحساب الأدمن: <b>' + esc(ADMIN_EMAIL) + '</b>';
  }
}

async function doEmailLogin() {
  const email = $('#email').value.trim().toLowerCase();
  const pass = $('#pass').value;
  const btn = $('#loginBtn');
  if (!email || !pass) { showLoginError('اكتب الإيميل وكلمة السر.'); return; }
  clearLoginError();
  btn.disabled = true;
  const wasMode = loginMode;
  btn.textContent = 'لحظة…';
  const { auth, authMod } = fb;

  try {
    if (wasMode === 'create') {
      await authMod.createUserWithEmailAndPassword(auth, email, pass);
      return;
    }
    try {
      await authMod.signInWithEmailAndPassword(auth, email, pass);
      return;
    } catch (e) {
      const code = e.code || '';
      if (code === 'auth/user-not-found') {
        // الحساب مش موجود خالص — نعمله على طول
        await authMod.createUserWithEmailAndPassword(auth, email, pass);
        return;
      }
      throw e;
    }
  } catch (e) {
    const code = e.code || '';
    showLoginError(authErrorText(code));
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' ||
        code === 'auth/invalid-login-credentials' || code === 'auth/user-not-found') {
      setLoginMode('signin');
      showLoginError(authErrorText(code) + ' — لو أول مرة تعمل حساب اضغط «أول مرة؟ اعمل حساب».');
    }
  } finally {
    btn.disabled = false;
    btn.textContent = loginMode === 'create' ? 'اعمل الحساب' : 'دخول';
  }
}

async function doForgotPassword() {
  const email = $('#email').value.trim().toLowerCase() || ADMIN_EMAIL;
  try {
    const { auth, authMod } = fb;
    await authMod.sendPasswordResetEmail(auth, email);
    showLoginError('بعتنا رابط تغيير كلمة السر على ' + email + ' — افتح الإيميل واتبع الرابط، وبعدها ادخل بكلمة السر الجديدة.');
  } catch (e) {
    showLoginError(authErrorText(e.code || ''));
  }
}

async function doLogout() {
  try { if (fb) await fb.authMod.signOut(fb.auth); } catch (e) {}
  location.reload();
}

/* ---------- الراوتر ---------- */
function parseHash() {
  const h = location.hash.replace(/^#\/?/, '');
  const parts = h.split('/').filter(Boolean);
  if (!parts.length) return { name: 'home', params: {} };
  if (parts[0] === 'd') return { name: 'director', params: { id: parts[1] } };
  if (parts[0] === 'a') return { name: 'agent', params: { id: parts[1] } };
  if (parts[0] === 'c') return { name: 'card', params: { id: parts[1] } };
  if (parts[0] === 'orders') return { name: 'orders', params: {} };
  if (parts[0] === 'status') return { name: 'status', params: {} };
  if (parts[0] === 'accounts') return { name: 'accounts', params: {} };
  if (parts[0] === 'room') return { name: 'room', params: {} };
  return { name: 'home', params: {} };
}

function onRoute() {
  state.route = parseHash();
  render();
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
}

/* ---------- التحديث ---------- */
const UPDATE_URL = 'https://enislamatefmohamed-stack.github.io/el-sharika/version.json';

async function fetchLatestVersion() {
  const res = await fetch(UPDATE_URL + '?t=' + Date.now(), { cache: 'no-store' });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return res.json();
}

function showUpdateBar(info) {
  const bar = $('#updateBar');
  if (!bar) return;
  $('#updateText').textContent = 'فيه تحديث جديد — نسخة ' + info.version;
  const btn = $('#updateBtn');
  btn.href = info.apk || 'https://github.com/enislamatefmohamed-stack/el-sharika/releases/latest/download/el-sharika.apk';
  btn.onclick = (ev) => {
    const cap = window.Capacitor;
    if (cap && cap.isNativePlatform && cap.isNativePlatform()) { ev.preventDefault(); window.open(btn.href, '_system'); }
  };
  bar.classList.remove('hidden');
}

async function checkUpdate() {
  try {
    const info = await fetchLatestVersion();
    const cur = window.APP_VERSION || '0.0.0';
    window.LATEST_VERSION = info.version;
    if (cmpVersion(info.version, cur) > 0) showUpdateBar(info);
    return info.version;
  } catch (e) {
    console.warn('update check failed', e);
    return null;
  }
}

function cmpVersion(a, b) {
  const pa = String(a || '0').split('.').map(Number), pb = String(b || '0').split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] || 0, y = pb[i] || 0;
    if (x !== y) return x > y ? 1 : -1;
  }
  return 0;
}

/* ---------- التشغيل ---------- */
function hideSplash() {
  const s = $('#splash');
  if (s && !s.classList.contains('out')) { s.classList.add('out'); setTimeout(() => s.remove(), 600); }
}

async function boot() {
  tickClock(); setInterval(tickClock, 15000);
  window.addEventListener('hashchange', onRoute);

  const params = new URLSearchParams(location.search);
  const demo = params.get('demo') === '1';

  // سبلاش: ثانية على الأقل
  const minSplash = new Promise(r => setTimeout(r, 1100));

  if (demo) {
    state.mode = 'demo';
    state.user = { email: 'demo@sharika' };
    state.agents = [];
    state.accounts = ACCOUNTS_SEED.map(a => ({ ...a, createdAt: Date.now() }));
    state.cards = [
      { id: 'd1', agentId: 'sara', agentName: 'سارة', directorId: 'adam', order: 'اكتب مقال عن أدوات الذكاء الاصطناعي للمدرسين', status: 'fix', agentNote: 'كتبت المقال (٩٠٠ كلمة) وجهزت صورة الغلاف.', reviewNote: 'العنوان طويل والصورة مش مناسبة', createdAt: Date.now() - 86400000, updatedAt: Date.now() },
      { id: 'd2', agentId: 'sara', agentName: 'سارة', directorId: 'adam', order: 'نزّل ٣ مقالات الأسبوع الجاي، وابعتي العناوين قبل النشر.', status: 'working', agentNote: 'بدأت في ١٢ مقال، خلصت ٥.', createdAt: Date.now() - 7200000 },
      { id: 'd3', agentId: 'karim', agentName: 'كريم', directorId: 'adam', order: 'جهّز خطة ٤ فيديوهات للشهر الجاي', status: 'new', agentNote: '', createdAt: Date.now() - 3600000 }
    ];
    state.loaded = true;
    await minSplash;
    $('#login').classList.add('hidden');
    $('#app').classList.remove('hidden');
    hideSplash();
    onRoute(); checkUpdate();
    $('#chatFab').onclick = openChat;
    $('#tabAccounts').classList.remove('hidden');
    return;
  }

  try {
    await initFirebase();
  } catch (e) {
    console.warn('firebase load failed', e);
    state.mode = 'local';
    localLoad();
    state.loaded = true;
    await minSplash;
    $('#login').classList.add('hidden');
    $('#app').classList.remove('hidden');
    hideSplash();
    onRoute();
    return;
  }

  fb.authMod.onAuthStateChanged(fb.auth, async (user) => {
    state.user = user;
    if (user) {
      state.mode = 'cloud';
      state.loaded = true;
      await minSplash;
      $('#login').classList.add('hidden');
      $('#app').classList.remove('hidden');
      hideSplash();
      loadCloud();
      onRoute(); checkUpdate();
      $('#chatFab').onclick = openChat;
      touchAccount(user.email);
      $('#tabAccounts').classList.toggle('hidden', !isAdmin());
    } else {
      state.loaded = false;
      await minSplash;
      hideSplash();
      $('#app').classList.add('hidden');
      $('#login').classList.remove('hidden');
      const note = $('#loginNote');
      note.innerHTML = 'الحساب الأدمن: <b>' + esc(ADMIN_EMAIL) + '</b><br>لو أول مرة، اضغط «أول مرة؟ اعمل حساب» واكتب كلمة سر من عندك.';
    }
  });

  $('#loginForm').onsubmit = (e) => { e.preventDefault(); doEmailLogin(); };
  $('#createLink').onclick = () => setLoginMode(loginMode === 'create' ? 'signin' : 'create');
  $('#forgotLink').onclick = doForgotPassword;
  $('#sheetWrap').onclick = (e) => { if (e.target.dataset.close) closeSheet(); };
  $('#chatFab').onclick = openChat;

  // شبكة أمان: لو الحاجة اتأخرت أكتر من ٤ ثواني
  setTimeout(hideSplash, 4000);
}

boot();
