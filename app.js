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

const DEFAULT_AGENTS = [
  { id: 'karim',   directorId: 'adam', name: 'كريم',  role: 'يوتيوب' },
  { id: 'bilal',   directorId: 'adam', name: 'بلال',  role: 'فيسبوك' },
  { id: 'amr',     directorId: 'adam', name: 'عمرو',  role: 'تيليجرام' },
  { id: 'sara',    directorId: 'adam', name: 'سارة',  role: 'المقالات' },
  { id: 'yassin',  directorId: 'adam', name: 'ياسين', role: 'الأرشفة والـSEO' },
  { id: 'sameh',   directorId: 'adam', name: 'سامح',  role: 'البودكاست' },
  { id: 'mayar',   directorId: 'adam', name: 'ميار',  role: 'قصص الأطفال' },
  { id: 'medhat',  directorId: 'adam', name: 'مدحت',  role: 'مستقل' },
  { id: 'hesham',  directorId: 'adam', name: 'هشام',  role: 'أمازون' },
  { id: 'hatem',   directorId: 'adam', name: 'حاتم',  role: 'الشغل بره' },
  { id: 'amin',    directorId: 'adam', name: 'أمين',  role: 'المبادرات الحكومية' },
  { id: 'exams',   directorId: 'adam', name: 'مراقب الامتحانات', role: 'جداول امتحانات إدارة أكتوبر' },

  { id: 'ziad',    directorId: 'aser', name: 'زياد',   role: 'الهاكر' },
  { id: 'hoda',    directorId: 'aser', name: 'هدى',    role: 'لغة عربية' },
  { id: 'dina',    directorId: 'aser', name: 'دينا',   role: 'إنجليزي' },
  { id: 'tarek',   directorId: 'aser', name: 'طارق',   role: 'رياضيات' },
  { id: 'nour',    directorId: 'aser', name: 'نور',    role: 'علوم' },
  { id: 'rami',    directorId: 'aser', name: 'رامي',   role: 'دراسات اجتماعية' },
  { id: 'laila',   directorId: 'aser', name: 'ليلى',   role: 'الكورسات' },
  { id: 'hossam',  directorId: 'aser', name: 'حسام',   role: 'البرامج التعليمية' },
  { id: 'khaled',  directorId: 'aser', name: 'خالد',   role: 'التطبيقات' },
  { id: 'ibrahim', directorId: 'aser', name: 'إبراهيم', role: 'المواقع' },
  { id: 'fady',    directorId: 'aser', name: 'فادي',   role: 'البرامج' }
];

const ST = {
  new:     { label: 'جديد',        cls: 'new' },
  working: { label: 'شغال',        cls: 'working' },
  done:    { label: 'تم التنفيذ',  cls: 'done' },
  fix:     { label: 'محتاج مراجعة', cls: 'fix' }
};

const ACCOUNTS_SEED = [
 {
  "id": "adam",
  "name": "آدم",
  "email": "adam@elsherka.com",
  "kind": "director",
  "role": "مدير قسم الكود والذكاء الاصطناعي",
  "directorId": "adam"
 },
 {
  "id": "aser",
  "name": "آسر",
  "email": "aser@elsherka.com",
  "kind": "director",
  "role": "مدير قسم التعليم والكورسات",
  "directorId": "aser"
 },
 {
  "id": "idris",
  "name": "إدريس",
  "email": "idris@elsherka.com",
  "kind": "director",
  "role": "مدير مساحة جديدة",
  "directorId": "idris"
 },
 {
  "id": "karim",
  "name": "كريم",
  "email": "karim@elsherka.com",
  "kind": "agent",
  "role": "يوتيوب",
  "directorId": "adam"
 },
 {
  "id": "bilal",
  "name": "بلال",
  "email": "bilal@elsherka.com",
  "kind": "agent",
  "role": "فيسبوك",
  "directorId": "adam"
 },
 {
  "id": "amr",
  "name": "عمرو",
  "email": "amr@elsherka.com",
  "kind": "agent",
  "role": "تيليجرام",
  "directorId": "adam"
 },
 {
  "id": "sara",
  "name": "سارة",
  "email": "sara@elsherka.com",
  "kind": "agent",
  "role": "المقالات",
  "directorId": "adam"
 },
 {
  "id": "yassin",
  "name": "ياسين",
  "email": "yassin@elsherka.com",
  "kind": "agent",
  "role": "الأرشفة والـSEO",
  "directorId": "adam"
 },
 {
  "id": "sameh",
  "name": "سامح",
  "email": "sameh@elsherka.com",
  "kind": "agent",
  "role": "البودكاست",
  "directorId": "adam"
 },
 {
  "id": "mayar",
  "name": "ميار",
  "email": "mayar@elsherka.com",
  "kind": "agent",
  "role": "قصص الأطفال",
  "directorId": "adam"
 },
 {
  "id": "medhat",
  "name": "مدحت",
  "email": "medhat@elsherka.com",
  "kind": "agent",
  "role": "مستقل",
  "directorId": "adam"
 },
 {
  "id": "hesham",
  "name": "هشام",
  "email": "hesham@elsherka.com",
  "kind": "agent",
  "role": "أمازون",
  "directorId": "adam"
 },
 {
  "id": "hatem",
  "name": "حاتم",
  "email": "hatem@elsherka.com",
  "kind": "agent",
  "role": "الشغل بره",
  "directorId": "adam"
 },
 {
  "id": "amin",
  "name": "أمين",
  "email": "amin@elsherka.com",
  "kind": "agent",
  "role": "المبادرات الحكومية",
  "directorId": "adam"
 },
 {
  "id": "exams",
  "name": "مراقب الامتحانات",
  "email": "exams@elsherka.com",
  "kind": "agent",
  "role": "جداول امتحانات إدارة أكتوبر",
  "directorId": "adam"
 },
 {
  "id": "ziad",
  "name": "زياد",
  "email": "ziad@elsherka.com",
  "kind": "agent",
  "role": "الهاكر",
  "directorId": "aser"
 },
 {
  "id": "hoda",
  "name": "هدى",
  "email": "hoda@elsherka.com",
  "kind": "agent",
  "role": "لغة عربية",
  "directorId": "aser"
 },
 {
  "id": "dina",
  "name": "دينا",
  "email": "dina@elsherka.com",
  "kind": "agent",
  "role": "إنجليزي",
  "directorId": "aser"
 },
 {
  "id": "tarek",
  "name": "طارق",
  "email": "tarek@elsherka.com",
  "kind": "agent",
  "role": "رياضيات",
  "directorId": "aser"
 },
 {
  "id": "nour",
  "name": "نور",
  "email": "nour@elsherka.com",
  "kind": "agent",
  "role": "علوم",
  "directorId": "aser"
 },
 {
  "id": "rami",
  "name": "رامي",
  "email": "rami@elsherka.com",
  "kind": "agent",
  "role": "دراسات اجتماعية",
  "directorId": "aser"
 },
 {
  "id": "laila",
  "name": "ليلى",
  "email": "laila@elsherka.com",
  "kind": "agent",
  "role": "الكورسات",
  "directorId": "aser"
 },
 {
  "id": "hossam",
  "name": "حسام",
  "email": "hossam@elsherka.com",
  "kind": "agent",
  "role": "البرامج التعليمية",
  "directorId": "aser"
 },
 {
  "id": "khaled",
  "name": "خالد",
  "email": "khaled@elsherka.com",
  "kind": "agent",
  "role": "التطبيقات",
  "directorId": "aser"
 },
 {
  "id": "ibrahim",
  "name": "إبراهيم",
  "email": "ibrahim@elsherka.com",
  "kind": "agent",
  "role": "المواقع",
  "directorId": "aser"
 },
 {
  "id": "fady",
  "name": "فادي",
  "email": "fady@elsherka.com",
  "kind": "agent",
  "role": "البرامج",
  "directorId": "aser"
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
  state.agents = LS.get('agents', DEFAULT_AGENTS.slice());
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
    if (list.length) {
      state.agents = list.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
    } else {
      state.agents = DEFAULT_AGENTS.slice();
      seedAgents();
    }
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

async function seedAgents() {
  if (!isAdmin() || !fb) return;
  const { fsMod, db } = fb;
  const { doc, writeBatch } = fsMod;
  try {
    const batch = writeBatch(db);
    DEFAULT_AGENTS.forEach((a, i) => batch.set(doc(db, 'agents', a.id), { ...a, order: i, createdAt: Date.now() }));
    await batch.commit();
  } catch (e) { console.warn('seed', e); }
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

async function addAgent(directorId, name, role) {
  const a = { id: 'ag' + uid(), directorId, name, role, order: 999, createdAt: Date.now() };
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
  $$('.tab').forEach(t => t.classList.toggle('on', t.dataset.tab === (r.name === 'orders' ? 'orders' : r.name === 'status' ? 'status' : r.name === 'accounts' ? 'accounts' : 'home')));

  if (r.name === 'home') renderHome(main);
  else if (r.name === 'director') renderDirector(main, r.params.id);
  else if (r.name === 'agent') renderAgent(main, r.params.id);
  else if (r.name === 'card') renderCard(main, r.params.id);
  else if (r.name === 'orders') renderOrders(main);
  else if (r.name === 'status') renderStatus(main);
  else if (r.name === 'accounts') renderAccounts(main);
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
        <div class="card-role">${esc(a.role || '')}</div>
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
  if (!a.lastSeenAt) return { cls: 'idle', label: 'لسه ما دخلش' };
  const mins = (Date.now() - a.lastSeenAt) / 60000;
  if (mins < 15) return { cls: 'done', label: 'متصل' };
  if (mins < 1440) return { cls: 'working', label: 'آخر دخول ' + ar2(Math.round(mins / 60)) + ' ساعة' };
  return { cls: 'idle', label: 'آخر دخول ' + fmtTime(a.lastSeenAt) };
}

function renderAccounts(main) {
  setSubtitle('الحسابات');
  const accs = state.accounts.slice().sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  main.innerHTML = `
    <div class="page-head"><div><h1 class="page-title">الحسابات</h1>
      <div class="page-sub">${ar2(accs.length)} حساب على دومين elsherka.com</div></div></div>
    <div class="row-line" style="background:#eef4ff;box-shadow:none;font-size:12.5px;line-height:1.7;display:block">
      كل الحسابات بنفس المستوى دلوقتي: يقدر يقرأ كل حاجة ويكتب كروت وشات، ومفيش حذف. الصلاحيات هتتحدد بعدين.
    </div>
    ${isAdmin() ? `<button class="add-btn" id="newAccBtn">+ إنشاء حساب</button>` : ''}
    <div id="accList"></div>`;
  const wrap = $('#accList');
  if (!accs.length) wrap.innerHTML = '<div class="empty"><b>مفيش حسابات</b>اضغط «إنشاء حساب».</div>';
  accs.forEach(a => {
    const st = accStatus(a);
    const el = document.createElement('div');
    el.className = 'card';
    el.innerHTML = `
      <div class="avatar" style="background:${a.kind === 'director' ? director(a.directorId).color : colorFor(a.name || a.email)}">${esc(initialOf(a.name || a.email))}</div>
      <div class="card-body">
        <div class="card-name">${esc(a.name || '')}</div>
        <div class="card-role" dir="ltr" style="text-align:right">${esc(a.email || '')}</div>
      </div>
      <div class="card-meta"><span class="chip ${st.cls}"><i></i>${st.label}</span></div>`;
    wrap.appendChild(el);
  });
  const b = $('#newAccBtn');
  if (b) b.onclick = openNewAccount;
}

function genPassword(len) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*-_=+?';
  const u = new Uint32Array(len || 20);
  crypto.getRandomValues(u);
  return Array.from(u).map(x => chars[x % chars.length]).join('');
}

async function createAuthUser(email, password) {
  const res = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + firebaseConfig.apiKey, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true })
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((j.error && j.error.message) || 'ERROR');
  return j;
}

function openNewAccount() {
  openSheet('حساب جديد', `
    <label class="fld"><span>الاسم</span><input id="accName" placeholder="مثال: سارة"></label>
    <label class="fld"><span>الإيميل</span><input id="accEmail" dir="ltr" placeholder="sara@elsherka.com"></label>
    <button class="btn primary" id="createAcc">إنشاء الحساب</button>
    <div id="accResult"></div>`);
  const btn = $('#createAcc');
  btn.onclick = async () => {
    const name = $('#accName').value.trim();
    let email = $('#accEmail').value.trim().toLowerCase();
    if (!name || !email) return;
    if (!email.includes('@')) email += '@elsherka.com';
    if (!/^[a-z0-9._-]+@elsherka\.com$/.test(email)) {
      $('#accResult').innerHTML = '<p class="login-err">الإيميل لازم يكون على شكل اسم@elsherka.com بحروف إنجليزي.</p>';
      return;
    }
    btn.disabled = true; btn.textContent = 'لحظة…';
    const pass = genPassword(20);
    try {
      await createAuthUser(email, pass);
      const id = email.split('@')[0];
      const doc = { id, name, email, createdAt: Date.now(), createdBy: state.user ? state.user.email : '' };
      if (state.mode === 'cloud' && fb) {
        const { fsMod, db } = fb;
        await fsMod.setDoc(fsMod.doc(db, 'accounts', id), doc, { merge: true });
      } else {
        state.accounts.push(doc); render();
      }
      $('#accResult').innerHTML = `
        <div class="oc-note" style="margin-top:14px">
          <b>الحساب اتعمل.</b><br>الإيميل: <span dir="ltr">${esc(email)}</span><br>
          كلمة السر: <code dir="ltr" style="font-size:13px">${esc(pass)}</code><br>
          <span style="color:#b45309">انسخها وحفظها دلوقتي — مش هتظهر تاني.</span>
        </div>
        <button class="btn soft" id="copyPass" style="margin-top:10px">انسخ كلمة السر</button>`;
      $('#copyPass').onclick = () => {
        navigator.clipboard.writeText(pass).then(() => { $('#copyPass').textContent = 'اتنسخت ✓'; }).catch(() => {});
      };
      btn.remove();
    } catch (e) {
      const m = String(e.message || e);
      const msg = m === 'EMAIL_EXISTS' ? 'الإيميل ده متسجل قبل كده.' : ('حصل خطأ: ' + m);
      $('#accResult').innerHTML = `<p class="login-err">${esc(msg)}</p>`;
      btn.disabled = false; btn.textContent = 'إنشاء الحساب';
    }
  };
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
  openSheet('وكيل جديد', `
    <label class="fld"><span>الاسم</span><input id="agName" placeholder="اسم الوكيل"></label>
    <label class="fld"><span>الشغل</span><input id="agRole" placeholder="مثال: المقالات"></label>
    <button class="btn primary" id="saveAgent">احفظ الوكيل</button>`);
  $('#saveAgent').onclick = () => {
    const n = $('#agName').value.trim(), r = $('#agRole').value.trim();
    if (!n) return;
    addAgent(did, n, r);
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
    'auth/invalid-email': 'الإيميل مش صح.',
    'auth/user-not-found': 'مفيش حساب بالإيميل ده. اعمل حساب جديد.',
    'auth/wrong-password': 'كلمة السر غلط.',
    'auth/invalid-credential': 'الإيميل أو كلمة السر غلط.',
    'auth/too-many-requests': 'محاولات كتير. استنى شوية وجرّب تاني.',
    'auth/email-already-in-use': 'فيه حساب بالإيميل ده بالفعل — سجّل دخول.',
    'auth/weak-password': 'كلمة السر قصيرة (٦ حروف على الأقل).',
    'auth/network-request-failed': 'مفيش نت. جرّب تاني.',
    'auth/operation-not-allowed': 'الدخول بالإيميل مش مفعّل في Firebase لسه.',
    'auth/popup-blocked': 'المتصفح منع نافذة جوجل. جرّب بالإيميل.',
    'auth/unauthorized-domain': 'الدومين ده مش مسموح في Firebase Auth.'
  };
  return map[code] || ('حصل خطأ: ' + code);
}

function showLoginError(msg) {
  const el = $('#loginErr');
  el.textContent = msg; el.classList.remove('hidden');
}

async function doEmailLogin() {
  const email = $('#email').value.trim().toLowerCase();
  const pass = $('#pass').value;
  const btn = $('#loginBtn');
  if (!email || !pass) return;
  btn.disabled = true; btn.textContent = 'لحظة…';
  $('#loginErr').classList.add('hidden');
  try {
    const { auth, authMod } = fb;
    try {
      await authMod.signInWithEmailAndPassword(auth, email, pass);
    } catch (e) {
      if ((e.code === 'auth/user-not-found' || e.code === 'auth/invalid-credential' || e.code === 'auth/invalid-login-credentials') && email === ADMIN_EMAIL) {
        await authMod.createUserWithEmailAndPassword(auth, email, pass);
      } else throw e;
    }
  } catch (e) {
    showLoginError(authErrorText(e.code || e.message));
  } finally {
    btn.disabled = false; btn.textContent = 'دخول';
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
  return { name: 'home', params: {} };
}

function onRoute() {
  state.route = parseHash();
  render();
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
}

/* ---------- التحديث ---------- */
async function checkUpdate() {
  try {
    const res = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) return;
    const info = await res.json();
    const cur = window.APP_VERSION || '0.0.0';
    if (cmpVersion(info.version, cur) > 0) {
      $('#updateText').textContent = 'فيه تحديث جديد — نسخة ' + info.version;
      $('#updateBtn').href = info.apk || '#';
      $('#updateBtn').onclick = (ev) => {
        const cap = window.Capacitor;
        if (cap && cap.isNativePlatform && cap.isNativePlatform()) { ev.preventDefault(); window.open(info.apk, '_system'); }
      };
      $('#updateBar').classList.remove('hidden');
    }
  } catch (e) {}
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
    state.agents = DEFAULT_AGENTS.slice();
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
      note.innerHTML = 'الحساب الأدمن: <b>' + esc(ADMIN_EMAIL) + '</b><br>أول مرة: اكتب الإيميل وكلمة سر من عندك (٦ حروف على الأقل) وهيتعمل الحساب على طول.';
    }
  });

  $('#loginForm').onsubmit = (e) => { e.preventDefault(); doEmailLogin(); };
  $('#sheetWrap').onclick = (e) => { if (e.target.dataset.close) closeSheet(); };
  $('#chatFab').onclick = openChat;

  // شبكة أمان: لو الحاجة اتأخرت أكتر من ٤ ثواني
  setTimeout(hideSplash, 4000);
}

boot();
