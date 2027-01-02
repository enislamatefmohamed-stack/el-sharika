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

const PAGES = [
  { id: 'home',     label: 'الرئيسية' },
  { id: 'orders',   label: 'الطلبات' },
  { id: 'status',   label: 'الحالة' },
  { id: 'accounts', label: 'الحسابات' },
  { id: 'room',     label: 'الغرفة' }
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
  sections: [],
  agents: [],
  cards: [],
  accounts: [],
  chat: [],
  requests: [],
  members: [],
  agentStatus: [],
  route: { name: 'home', params: {} },
  filter: 'all',
  perms: null,          // { pages:[], sectionsAll:bool, sections:[] } — للأدمن null = كل حاجة
  loaded: false
};

let fb = null; // { auth, db, api... }

/* ---------- أدوات ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const isAdmin = () => state.mode === 'demo' || (state.user && state.user.email === ADMIN_EMAIL);

/* ---------- الصلاحيات ---------- */
const ALL_PAGES = () => PAGES.map(p => p.id);
const LV = { none: 0, read: 1, write: 2 };
function normLevel(v) {
  if (v === 'write' || v === 'read' || v === 'none') return v;
  if (v === true) return 'write';
  return 'none';
}
function myPerms() {
  if (isAdmin()) {
    const pages = {}; ALL_PAGES().forEach(k => pages[k] = 'write');
    return { pages, sectionsAll: 'write', sections: {}, agents: {}, agentCards: {} };
  }
  const p = state.perms || {};
  const pages = {};
  if (Array.isArray(p.pages)) p.pages.forEach(k => pages[k] = 'write');
  else if (p.pages && typeof p.pages === 'object') Object.keys(p.pages).forEach(k => pages[k] = normLevel(p.pages[k]));
  const sections = {};
  if (Array.isArray(p.sections)) p.sections.forEach(k => sections[k] = 'write');
  else if (p.sections && typeof p.sections === 'object') Object.keys(p.sections).forEach(k => sections[k] = normLevel(p.sections[k]));
  const agents = {};
  if (p.agents && typeof p.agents === 'object') Object.keys(p.agents).forEach(k => agents[k] = normLevel(p.agents[k]));
  const agentCards = {};
  if (p.agentCards && typeof p.agentCards === 'object') Object.keys(p.agentCards).forEach(k => agentCards[k] = normLevel(p.agentCards[k]));
  // افتراضي لحساب الوكيل: الرئيسية/الغرفة/الحالة قراءة، الطلبات قراءة وكتابة، الحسابات ممنوع، وكروته زي وكيله
  const agentKeys = Object.keys(agents);
  if (agentKeys.length || Object.keys(agentCards).length) {
    ALL_PAGES().forEach(k => {
      if (!pages[k] || pages[k] === 'none') pages[k] = k === 'orders' ? 'write' : (k === 'accounts' ? 'none' : 'read');
    });
    agentKeys.forEach(k => { if (!agentCards[k] || agentCards[k] === 'none') agentCards[k] = agents[k]; });
  }
  return { pages, sectionsAll: normLevel(p.sectionsAll === true ? 'write' : p.sectionsAll), sections, agents, agentCards };
}
function pageLevel(page) { return myPerms().pages[page] || 'none'; }
function can(page) { return isAdmin() || pageLevel(page) !== 'none'; }
function canWrite(page) { return isAdmin() || pageLevel(page) === 'write'; }
function sectionLevel(sid) {
  if (isAdmin()) return 'write';
  const p = myPerms();
  const own = p.sections[sid] || 'none';
  if (own === 'write') return 'write';
  if (p.sectionsAll === 'write') return 'write';
  if (own === 'read' || p.sectionsAll === 'read') return 'read';
  return 'none';
}
function agentLevel(aid) {
  if (isAdmin()) return 'write';
  const p = myPerms();
  return (p.agents && p.agents[aid]) || 'none';
}
function agentCardLevel(aid) {
  if (isAdmin()) return 'write';
  const p = myPerms();
  return (p.agentCards && p.agentCards[aid]) || 'none';
}
function canAgent(aid) { return isAdmin() || agentLevel(aid) !== 'none'; }
function canAgentWrite(aid) { return isAdmin() || agentLevel(aid) === 'write'; }
function canAgentCards(aid) { return isAdmin() || agentCardLevel(aid) !== 'none'; }
function canSection(sid) { return isAdmin() || sectionLevel(sid) !== 'none'; }
function canSectionWrite(sid) { return isAdmin() || sectionLevel(sid) === 'write'; }
function visibleSections() { return state.sections.filter(s => canSection(s.id)); }
function visibleAgents() { return state.agents.filter(a => canSection(a.sectionId) || canAgent(a.id)); }
function visibleCards() { return state.cards.filter(c => canSection(c.sectionId) || canAgentCards(c.agentId)); }
function pageOfRoute(r) {
  if (r.name === 'orders') return 'orders';
  if (r.name === 'status') return 'status';
  if (r.name === 'accounts') return 'accounts';
  if (r.name === 'room') return 'room';
  return 'home';
}
function applyTabs() {
  $$('.tab').forEach(t => {
    const pg = t.dataset.tab === 'home' ? 'home' : t.dataset.tab;
    t.classList.toggle('hidden', !can(pg));
  });
  const fab = $('#chatFab');
  if (fab) fab.classList.toggle('hidden', !can('room'));
}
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
  state.sections = LS.get('sections', []);
  state.agents = LS.get('agents', []);
  state.cards = LS.get('cards', []);
  state.chat = LS.get('chat', []);
}
function localSave() {
  LS.set('sections', state.sections); LS.set('agents', state.agents); LS.set('cards', state.cards); LS.set('chat', state.chat);
}

/* ---------- عمليات البيانات ---------- */
let secSubs = {};                 // مشتركات الأقسام للحسابات المحدودة
const secData = { agents: {}, cards: {} };

function applySecData() {
  state.agents = Object.values(secData.agents).sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  state.cards = Object.values(secData.cards).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  render();
}

function syncSectionSubs() {
  if (!fb) return;
  const { fsMod, db } = fb;
  const { collection, collectionGroup, doc, onSnapshot, query, where } = fsMod;
  const p = myPerms();
  const secIds = visibleSections().map(x => x.id);
  const want = {};

  secIds.forEach(id => { want['sec:' + id] = () => {
    const unsubs = [];
    unsubs.push(onSnapshot(query(collection(db, 'agents'), where('sectionId', '==', id)), snap => {
      snap.forEach(d => { secData.agents[d.id] = { id: d.id, ...d.data() }; });
      snap.docChanges().forEach(ch => { if (ch.type === 'removed') delete secData.agents[ch.doc.id]; });
      applySecData();
    }, err => console.warn('agents', err)));
    if (isAdmin()) unsubs.push(onSnapshot(query(collectionGroup(db, 'cards'), where('sectionId', '==', id)), snap => {
      snap.forEach(d => { secData.cards[d.id] = { id: d.id, ...d.data() }; });
      snap.docChanges().forEach(ch => { if (ch.type === 'removed') delete secData.cards[ch.doc.id]; });
      applySecData();
    }, err => console.warn('cards', err)));
    return unsubs;
  }; });

  Object.keys(p.agents || {}).forEach(aid => {
    if (p.agents[aid] === 'none' || want['ag:' + aid]) return;
    want['ag:' + aid] = () => [onSnapshot(doc(db, 'agents', aid), snap => {
      if (snap.exists()) { secData.agents[aid] = { id: aid, ...snap.data() }; applySecData(); }
    }, err => console.warn('agent', err))];
  });

  visibleAgents().forEach(ag => {
    if (want['cd:' + ag.id]) return;
    want['cd:' + ag.id] = () => [onSnapshot(collection(db, 'agents', ag.id, 'cards'), snap => {
      snap.forEach(d => { secData.cards[d.id] = { id: d.id, ...d.data(), agentId: ag.id }; });
      snap.docChanges().forEach(ch => { if (ch.type === 'removed') delete secData.cards[ch.doc.id]; });
      applySecData();
    }, err => console.warn('cards', err))];
  });

  Object.keys(p.agentCards || {}).forEach(aid => {
    if (p.agentCards[aid] === 'none' || want['cd:' + aid]) return;
    want['cd:' + aid] = () => [onSnapshot(collection(db, 'agents', aid, 'cards'), snap => {
      snap.forEach(d => { secData.cards[d.id] = { id: d.id, ...d.data(), agentId: aid }; });
      snap.docChanges().forEach(ch => { if (ch.type === 'removed') delete secData.cards[ch.doc.id]; });
      applySecData();
    }, err => console.warn('cards', err))];
  });

  Object.keys(secSubs).forEach(k => {
    if (!want[k]) { secSubs[k].forEach(u => u()); delete secSubs[k]; }
  });
  Object.keys(want).forEach(k => {
    if (!secSubs[k]) secSubs[k] = want[k]();
  });
}

// ترحيل الكروت القديمة (مجموعة cards العليا) لمجموعة كل وكيل — مرة واحدة للأدمن
async function migrateLegacyCards() {
  if (!isAdmin() || state.mode !== 'cloud' || !fb) return;
  const { fsMod, db } = fb;
  try {
    if (localStorage.getItem('cardsMigrated2')) return;
    const snap = await fsMod.getDocs(fsMod.collection(db, 'cards'));
    let moved = 0;
    for (const d of snap.docs) {
      const data = d.data();
      const aid = data.agentId;
      if (!aid) continue;
      await fsMod.setDoc(fsMod.doc(db, 'agents', aid, 'cards', d.id), { ...data, migratedAt: Date.now() }, { merge: true });
      await fsMod.deleteDoc(fsMod.doc(db, 'cards', d.id));
      moved++;
    }
    localStorage.setItem('cardsMigrated2', '1');
    console.log('cards migrated:', moved);
  } catch (e) { console.warn('migrate cards', e); }
}

async function loadCloud() {
  const { fsMod, db } = fb;
  const { collection, onSnapshot, query } = fsMod;

  onSnapshot(query(collection(db, 'sections')), snap => {
    const list = [];
    snap.forEach(d => list.push({ id: d.id, ...d.data() }));
    state.sections = list.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
    render();
    if (!isAdmin()) syncSectionSubs();
  }, err => console.warn('sections', err));

  if (isAdmin()) {
    onSnapshot(query(collection(db, 'agents')), snap => {
      const list = [];
      snap.forEach(d => list.push({ id: d.id, ...d.data() }));
      state.agents = list.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
      render();
    }, err => console.warn('agents', err));

    onSnapshot(query(fsMod.collectionGroup(db, 'cards')), snap => {
      const list = [];
      snap.forEach(d => list.push({ id: d.id, ...d.data() }));
      state.cards = list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      render();
    }, err => console.warn('cards', err));
    migrateLegacyCards();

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
  }

  // الأعضاء (اسم بس) — يشوفها أي حساب معتمد
  onSnapshot(query(collection(db, 'members')), snap => {
    const list = [];
    snap.forEach(d => list.push({ id: d.id, ...d.data() }));
    state.members = list.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'ar'));
    if (isAdmin()) syncMembers();
    render();
  }, err => console.warn('members', err));

  // حالة الوكلاء — كل وكيل بيحدّثها كل ٣٠ دقيقة
  onSnapshot(query(collection(db, 'agentStatus')), snap => {
    const list = [];
    snap.forEach(d => list.push({ id: d.id, ...d.data() }));
    state.agentStatus = list;
    if (location.hash.indexOf('/room') < 0) render();
  }, err => console.warn('agentStatus', err));

  // الطلبات — مستمع لايف على الوارد والصادر
  if (can('orders') || isAdmin()) {
    const me = myAccountId();
    const mergeReq = (list) => {
      const map = new Map(state.requests.map(r => [r.id, r]));
      list.forEach(r => map.set(r.id, r));
      state.requests = Array.from(map.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      checkNewRequests();
      render();
    };
    onSnapshot(query(collection(db, 'requests'), where('toId', '==', me)), snap => {
      const list = [];
      snap.forEach(d => list.push({ id: d.id, ...d.data() }));
      mergeReq(list);
    }, err => console.warn('requests-in', err));
    onSnapshot(query(collection(db, 'requests'), where('fromId', '==', me)), snap => {
      const list = [];
      snap.forEach(d => list.push({ id: d.id, ...d.data() }));
      mergeReq(list);
    }, err => console.warn('requests-out', err));
    if (!window.__reqPoll) {
      window.__reqPoll = setInterval(() => { checkNewRequests(); }, 5000);
    }
  }

  if (can('room')) {
    onSnapshot(query(collection(db, 'chat')), snap => {
      const list = [];
      snap.forEach(d => list.push({ id: d.id, ...d.data() }));
      state.chat = list.sort((a, b) => (a.at || 0) - (b.at || 0));
      renderChat();
    }, err => console.warn('chat', err));
  }
}

async function loadMyPerms(user) {
  state.perms = null;
  if (state.mode !== 'cloud' || !fb || !user) return;
  if (isAdmin()) return;
  const { fsMod, db } = fb;
  const id = user.email.split('@')[0];
  try {
    const snap = await fsMod.getDoc(fsMod.doc(db, 'accounts', id));
    if (snap.exists()) {
      const d = snap.data();
      state.perms = (d.perms && typeof d.perms === 'object') ? d.perms : { pages: {}, sectionsAll: 'none', sections: {} };
      state.accounts = [{ id, ...d }];
    } else {
      state.perms = { pages: {}, sectionsAll: 'none', sections: {} };
    }
  } catch (e) {
    console.warn('perms', e);
    state.perms = { pages: {}, sectionsAll: 'none', sections: {} };
  }
}

let lastMembersSync = 0;
async function syncMembers() {
  if (!isAdmin() || !fb || state.mode !== 'cloud') return;
  if (Date.now() - lastMembersSync < 60000) return;
  lastMembersSync = Date.now();
  const { fsMod, db } = fb;
  try {
    const rows = accountRows();
    for (const r of rows) {
      const name = r.name || r.agentName || String(r.email || r.id).split('@')[0];
      await fsMod.setDoc(fsMod.doc(db, 'members', r.id), { id: r.id, name }, { merge: true });
    }
  } catch (e) { console.warn('members sync', e); }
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

async function addCard(agentId, text, rules) {
  const agent = agentById(agentId);
  const card = {
    agentId, agentName: agent ? agent.name : '', directorId: agent ? agent.directorId : '',
    sectionId: agent ? agent.sectionId : '',
    order: text, rules: rules || '', status: 'new', agentNote: '', reviewNote: '',
    createdAt: Date.now(), updatedAt: Date.now(), createdBy: state.user ? state.user.email : 'demo'
  };
  if (state.mode === 'cloud' && fb) {
    const { fsMod, db } = fb;
    await fsMod.addDoc(fsMod.collection(db, 'agents', agentId, 'cards'), card);
  } else {
    state.cards.unshift({ id: uid(), ...card }); localSave(); render();
  }
  closeSheet();
}

async function patchCard(id, patch) {
  if (state.mode === 'cloud' && fb) {
    const { fsMod, db } = fb;
    const card = state.cards.find(x => x.id === id);
    await fsMod.updateDoc(fsMod.doc(db, 'agents', card ? card.agentId : '', 'cards', id), { ...patch, updatedAt: Date.now(), updatedBy: state.user ? state.user.email : 'demo' });
  } else {
    const c = state.cards.find(x => x.id === id);
    if (c) { Object.assign(c, patch, { updatedAt: Date.now() }); localSave(); render(); }
  }
}

async function addSection(directorId, name) {
  const sec = { id: 'sec' + uid(), directorId, name, order: 999, createdAt: Date.now() };
  if (state.mode === 'cloud' && fb) {
    const { fsMod, db } = fb;
    await fsMod.setDoc(fsMod.doc(db, 'sections', sec.id), sec);
  } else {
    state.sections.push(sec); localSave(); render();
  }
  closeSheet();
}

async function addAgent(sectionId, data) {
  const sec = state.sections.find(x => x.id === sectionId);
  const a = {
    id: 'ag' + uid(),
    directorId: sec ? sec.directorId : '',
    sectionId,
    name: data.name, role: data.role || '', photo: data.photo || '',
    driveEmail: data.driveEmail || '', loginEmail: data.loginEmail || '',
    passwordInVault: !!data.password,
    order: 999, createdAt: Date.now()
  };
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
  applyTabs();
  if (!can(pageOfRoute(r))) {
    if (location.hash !== '#/home') { location.replace('#/home'); return; }
    state.route = { name: 'home', params: {} };
  }
  const r2 = state.route;
  $$('.tab').forEach(t => t.classList.toggle('on', t.dataset.tab === pageOfRoute(r2)));

  if (r.name === 'home') renderHome(main);
  else if (r.name === 'director') renderDirector(main, r.params.id);
  else if (r.name === 'section') renderSection(main, r.params.id);
  else if (r.name === 'agent') renderAgent(main, r.params.id);
  else if (r.name === 'card') renderCard(main, r.params.id);
  else if (r.name === 'orders') renderOrders(main);
  else if (r.name === 'status') renderStatus(main);
  else if (r.name === 'accounts') renderAccounts(main);
  else if (r.name === 'room') renderRoom(main);
  else renderHome(main);
}

function directorStats(did) {
  const vis = visibleSections().map(s => s.id);
  const sections = state.sections.filter(x => x.directorId === did && vis.indexOf(x.id) >= 0);
  const agents = state.agents.filter(a => a.directorId === did && vis.indexOf(a.sectionId) >= 0);
  const cards = visibleCards().filter(c => c.directorId === did);
  const open = cards.filter(c => c.status === 'new' || c.status === 'working').length;
  const review = cards.filter(c => c.status === 'fix').length;
  return { sections, agents, cards, open, review };
}

function renderHome(main) {
  setSubtitle('الرئيسية');
  main.innerHTML = `
    <div class="page-head"><div><h1 class="page-title">المديرين</h1><div class="page-sub">اختار المدير عشان تشوف وكلاءه وكروته</div></div></div>
    <div id="dirList"></div>`;
  const wrap = $('#dirList');
  DIRECTORS.forEach(d => {
    const s = directorStats(d.id);
    if (!isAdmin() && myPerms().sectionsAll === 'none' && !s.sections.length) return;
    const chip = `<span class="chip idle"><i></i>${ar2(s.agents.length)} وكيل</span>`;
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
  setSubtitle('أقسام ' + d.name);
  const secs = visibleSections().filter(x => x.directorId === did);
  const agents = state.agents.filter(a => a.directorId === did && canSection(a.sectionId));
  main.innerHTML = `
    <div class="page-head"><div><h1 class="page-title">أقسام ${esc(d.name)}</h1><div class="page-sub">${ar2(secs.length)} قسم · ${ar2(agents.length)} وكيل</div></div></div>
    <div id="secList"></div>
    ${isAdmin() ? `<button class="add-btn" id="addSecBtn">+ إنشاء قسم</button>` : ''}`;
  const wrap = $('#secList');
  if (!secs.length) {
    wrap.innerHTML = `<div class="empty"><b>مفيش أقسام</b>ابدأ بـ«إنشاء قسم»، وبعدها تضيف جواه الوكلاء.</div>`;
  }
  secs.forEach(sec => {
    const secAgents = state.agents.filter(a => a.sectionId === sec.id);
    const cards = state.cards.filter(c => c.sectionId === sec.id);
    const review = cards.filter(c => c.status === 'fix').length;
    const chip = review ? `<span class="chip fix"><i></i>${ar2(review)} للمراجعة</span>`
      : secAgents.length ? `<span class="chip idle"><i></i>${ar2(secAgents.length)} وكيل</span>`
      : `<span class="chip working"><i></i>فاضي</span>`;
    const el = document.createElement('a');
    el.className = 'card'; el.href = `#/s/${sec.id}`;
    el.innerHTML = `
      <div class="avatar" style="background:${d.color}">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
      </div>
      <div class="card-body">
        <div class="card-name">${esc(sec.name)}</div>
        <div class="card-role">${ar2(secAgents.length)} وكيل · ${ar2(cards.length)} كارت</div>
      </div>
      <div class="card-meta">${chip}<span class="chev"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg></span></div>`;
    wrap.appendChild(el);
  });
  const b = $('#addSecBtn');
  if (b) b.onclick = () => openNewSection(did);
}

function renderSection(main, sid) {
  const sec = state.sections.find(x => x.id === sid);
  if (!sec) { main.innerHTML = '<div class="empty">القسم مش موجود</div>'; return; }
  if (!canSection(sid)) { main.innerHTML = '<div class="empty"><b>مش مسموح</b>مفيش صلاحية على القسم ده.</div>'; return; }
  const d = director(sec.directorId);
  setSubtitle(sec.name);
  const agents = visibleAgents().filter(a => a.sectionId === sid);
  main.innerHTML = `
    <div class="page-head"><div><h1 class="page-title">${esc(sec.name)}</h1><div class="page-sub">${esc(d.name)} · ${ar2(agents.length)} وكيل</div></div></div>
    ${isAdmin() ? `<div class="adm-row"><button class="btn soft sm" id="editSecBtn">تعديل القسم</button><button class="btn red sm" id="delSecBtn">حذف القسم</button></div>` : ''}
    <div id="agList"></div>
    ${isAdmin() ? `<button class="add-btn" id="addAgentBtn">+ إنشاء وكيل</button>` : ''}`;
  const wrap = $('#agList');
  if (!agents.length) wrap.innerHTML = `<div class="empty"><b>مفيش وكلاء في القسم ده</b>اضغط «إنشاء وكيل» واكتب بياناته.</div>`;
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
    const av = a.photo
      ? `<img src="${esc(a.photo)}" alt="" style="width:48px;height:48px;border-radius:50%;object-fit:cover;flex:0 0 auto">`
      : `<div class="avatar" style="background:${colorFor(a.name)}">${esc(initialOf(a.name))}</div>`;
    el.innerHTML = `
      ${av}
      <div class="card-body">
        <div class="card-name">${esc(a.name || 'وكيل')}</div>
        <div class="card-role">${esc(a.role || '')}</div>
      </div>
      <div class="card-meta">${chip}<span class="chev"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg></span></div>`;
    wrap.appendChild(el);
  });
  const b = $('#addAgentBtn');
  if (b) b.onclick = () => openNewAgent(sid);
  const es = $('#editSecBtn'); if (es) es.onclick = () => openEditSection(sec);
  const ds = $('#delSecBtn'); if (ds) ds.onclick = () => confirmDeleteSection(sec);
}

function cardItem(c, showAgent) {
  const st = ST[c.status] || ST.new;
  return `<div class="oc" data-card="${esc(c.id)}">
    <div class="oc-top">
      <span class="oc-time">${fmtTime(c.createdAt)}</span>
      <span class="chip ${st.cls}"><i></i>${st.label}</span>
    </div>
    <p class="oc-text">${esc(c.order)}</p>
    ${c.agentText ? `<div class="oc-note agent-text" style="background:#eef4ff;color:#1e3a8a">${esc(c.agentText)}</div>` : ''}
    ${c.agentButton && c.agentButton.label ? `<a class="agent-btn" href="${esc(c.agentButton.url || '#')}" target="_blank" rel="noopener">${esc(c.agentButton.label)}</a>` : ''}
    ${showAgent && c.agentName ? `<div class="oc-agent">${esc(c.agentName)}</div>` : ''}
    ${c.agentNote ? `<div class="oc-note" style="white-space:pre-line">${esc(c.agentNote)}</div>` : ''}
    ${c.reviewNote ? `<div class="oc-note bad">${esc(c.reviewNote)}</div>` : ''}
  </div>`;
}

function renderAgent(main, aid) {
  const a = agentById(aid);
  if (!a) { main.innerHTML = '<div class="empty">الوكيل مش موجود</div>'; return; }
  if (!canSection(a.sectionId) && !canAgent(a.id)) { main.innerHTML = '<div class="empty"><b>مش مسموح</b>مفيش صلاحية على الوكيل ده.</div>'; return; }
  const sec = state.sections.find(x => x.id === a.sectionId);
  setSubtitle(a.name);
  const cards = state.cards.filter(c => c.agentId === aid);
  main.innerHTML = `
    <div class="page-head">
      <div style="display:flex;align-items:center;gap:12px">
        ${a.photo ? `<img src="${esc(a.photo)}" alt="" style="width:52px;height:52px;border-radius:50%;object-fit:cover">`
                  : `<div class="avatar" style="background:${colorFor(a.name)}">${esc(initialOf(a.name))}</div>`}
        <div><h1 class="page-title">${esc(a.name)}</h1>
          <div class="page-sub">${esc(sec ? sec.name : '')}${a.role ? ' · ' + esc(a.role) : ''}</div></div>
      </div>
    </div>
    ${a.driveEmail || a.loginEmail ? `<div class="row-line" style="display:block;font-size:12.5px;line-height:1.9">
      ${a.driveEmail ? `<div>درايف: <span dir="ltr">${esc(String(a.driveEmail).split('@')[0])}</span></div>` : ''}
    </div>` : ''}
    <div id="cardsList">${cards.length ? cards.map(c => cardItem(c, false)).join('') : `<div class="empty"><b>مفيش كروت</b>ضيف كارت واكتب الأمر وقواعده.</div>`}</div>
    ${isAdmin() ? `<button class="add-btn" id="addCardBtn">+ إنشاء كارت</button>` : ''}
    ${isAdmin() ? `<div class="adm-row" style="margin-top:26px;margin-bottom:86px"><button class="btn soft sm" id="editAgBtn">تعديل الوكيل</button><button class="btn red sm" id="delAgBtn">حذف الوكيل</button></div>` : ''}
    <div style="height:96px"></div>`;
  $$('#cardsList .oc').forEach(el => el.onclick = (ev) => { if (ev.target.closest('.rules-toggle') || ev.target.closest('.agent-btn')) return; location.hash = '#/c/' + el.dataset.card; });
  $$('.rules-toggle').forEach(b => b.onclick = (ev) => { ev.stopPropagation(); const box = document.getElementById('rules-' + b.dataset.rules); if (box) box.classList.toggle('hidden'); });
  const btn = $('#addCardBtn');
  if (btn) btn.onclick = () => openNewCard(aid);
  const ea = $('#editAgBtn'); if (ea) ea.onclick = () => openEditAgent(a);
  const da = $('#delAgBtn'); if (da) da.onclick = () => confirmDeleteAgent(a);
}

function renderCard(main, cid) {
  const c = state.cards.find(x => x.id === cid);
  if (!c) { main.innerHTML = '<div class="empty">الكارت مش موجود</div>'; return; }
  if (!canSection(c.sectionId) && !canAgentCards(c.agentId)) { main.innerHTML = '<div class="empty"><b>مش مسموح</b>مفيش صلاحية على الكارت ده.</div>'; return; }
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
      ${c.agentText ? `<div class="oc-note agent-text" style="background:#eef4ff;color:#1e3a8a">${esc(c.agentText)}</div>` : ''}
      ${c.agentButton && c.agentButton.label ? `<a class="agent-btn" href="${esc(c.agentButton.url || '#')}" target="_blank" rel="noopener">${esc(c.agentButton.label)}</a>` : ''}
      ${isAdmin() ? `<div class="adm-row" style="margin-top:10px"><button class="btn soft sm" id="editCardBtn">تعديل الكارت</button><button class="btn red sm" id="delCardBtn">حذف الكارت</button></div>` : ''}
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
  const ec = $('#editCardBtn'); if (ec) ec.onclick = () => openEditCard(c);
  const dc = $('#delCardBtn'); if (dc) dc.onclick = () => confirmDeleteCard(c);
}

function myAccountId() {
  if (!state.user || !state.user.email) return 'demo';
  return String(state.user.email).split('@')[0].toLowerCase();
}

const REQ_ST = {
  sent:    { label: 'اتبعت',          cls: 'idle' },
  seen:    { label: 'شافه',           cls: 'working' },
  working: { label: 'شغال عليه',      cls: 'working' },
  done:    { label: 'تم',             cls: 'done' },
  fix:     { label: 'محتاج مراجعة',   cls: 'fix' }
};

function reqStatus(r) {
  return REQ_ST[r.status] || REQ_ST.sent;
}

function reqTimeline(r) {
  const bits = [];
  if (r.seenAt) bits.push('شافه ' + fmtTime(r.seenAt));
  if (r.startedAt) bits.push('بدأ ' + fmtTime(r.startedAt));
  if (r.doneAt) bits.push('تم ' + fmtTime(r.doneAt));
  if (!bits.length) return 'لسه ما وصلوش';
  return bits.join(' · ');
}

function reqThread(r) {
  const list = Array.isArray(r.thread) ? r.thread : [];
  if (!list.length) return '';
  return `<div class="req-thread">${list.map(m => `
    <div class="req-msg ${m.by === r.toId ? 'them' : 'me'}"><span class="req-msg-who">${esc(m.name || '')}</span>${esc(m.text || '')}<span class="req-msg-at">${fmtTime(m.at)}</span></div>`).join('')}</div>`;
}

function requestItem(r, mine) {
  const st = reqStatus(r);
  const me = myAccountId();
  const isReceiver = r.toId === me;
  return `<div class="oc req-item" data-req="${esc(r.id)}">
    <div class="oc-top"><span class="oc-time">${fmtTime(r.createdAt)}</span>
      <span class="chip ${st.cls}"><i></i>${st.label}</span></div>
    <div class="oc-agent">${mine ? 'إلى: ' + esc(r.toName || '') : 'من: ' + esc(r.fromName || '')}</div>
    <p class="oc-text">${esc(r.text || '')}</p>
    <div class="req-time">${esc(reqTimeline(r))}</div>
    ${r.fixNote ? `<div class="oc-note bad">${esc(r.fixNote)}</div>` : ''}
    ${reqThread(r)}
    ${isReceiver && !mine ? `<div class="req-actions">
      ${r.status === 'sent' ? `<button class="btn soft sm" data-act="seen">استلمت</button>` : ''}
      ${r.status !== 'working' && r.status !== 'done' ? `<button class="btn soft sm" data-act="working">بدأت</button>` : ''}
      ${r.status !== 'done' ? `<button class="btn green sm" data-act="done">خلصت</button>` : ''}
    </div>` : ''}
    <div class="req-reply">
      <input class="inp" data-reply="${esc(r.id)}" placeholder="${isReceiver ? 'تعقيب للمرسل…' : 'رد على التعقيب…'}">
      <button class="btn primary sm" data-send="${esc(r.id)}">إرسال</button>
    </div>
  </div>`;
}

async function patchRequest(id, patch) {
  if (state.mode === 'cloud' && fb) {
    await fb.fsMod.updateDoc(fb.fsMod.doc(fb.db, 'requests', id), { ...patch, updatedAt: Date.now() });
  } else {
    const r = state.requests.find(x => x.id === id);
    if (r) Object.assign(r, patch, { updatedAt: Date.now() });
  }
}

async function markSeen(list) {
  const todo = list.filter(r => r.status === 'sent' || !r.seenAt);
  for (const r of todo) {
    try { await patchRequest(r.id, { status: r.status === 'sent' ? 'seen' : r.status, seenAt: Date.now() }); } catch (e) { console.warn('seen', e); }
  }
}

const MEMBER_NAMES = {
  adam: 'آدم', aser: 'آسر', idris: 'إدريس', keranlab2: 'إسلام',
  'initiatives.adam': 'رمضان'
};

function memberLabel(m) {
  const id = String(m.id || '');
  if (MEMBER_NAMES[id]) return MEMBER_NAMES[id];
  const name = String(m.name || '').trim();
  if (name && name !== id) return name;
  const base = id.split('.')[0];
  return base ? base.charAt(0).toUpperCase() + base.slice(1) : id;
}

function renderOrders(main) {
  setSubtitle('الطلبات');
  const me = myAccountId();
  const members = (state.members || []).filter(m => m.id !== me);
  const incoming = state.requests.filter(r => r.toId === me);
  const outgoing = state.requests.filter(r => r.fromId === me);
  const pendingIn = incoming.filter(r => r.status !== 'done');

  main.innerHTML = `
    <div class="page-head"><div><h1 class="page-title">الطلبات</h1>
      <div class="page-sub">${ar2(pendingIn.length)} طلب عندك لسه ما خلصش</div></div></div>

    <div class="section-title">الأعضاء</div>
    <div id="memList">
      ${members.length ? members.map(m => `
        <button class="card member-row" data-mem="${esc(m.id)}">
          <div class="avatar" style="background:${colorFor(m.name || m.id)}">${esc(initialOf(m.name || m.id))}</div>
          <div class="card-body"><div class="card-name">${esc(memberLabel(m))}</div></div>
          <span class="chev">طلب ←</span>
        </button>`).join('') : '<div class="empty"><b>مفيش أعضاء تانيين</b>لسه مفيش حساب تاني متسجل.</div>'}
    </div>

    ${incoming.length ? `<div class="section-title">وارد ليك</div><div id="inList">${incoming.map(r => requestItem(r, false)).join('')}</div>` : ''}

    ${outgoing.length ? `<div class="section-title">طلباتك <span class="req-count">${ar2(outgoing.filter(r => r.seenAt).length)} اتشافت · ${ar2(outgoing.filter(r => !r.seenAt).length)} لسه</span></div><div id="outList">${outgoing.map(r => requestItem(r, true)).join('')}</div>` : ''}
    <div style="height:14px"></div>`;

  $$('[data-mem]').forEach(b => b.onclick = () => {
    const m = members.find(x => x.id === b.dataset.mem);
    if (m) openNewRequest(m);
  });

  const byId = id => state.requests.find(r => r.id === id);

  $$('[data-act]').forEach(b => b.onclick = async (ev) => {
    ev.stopPropagation();
    const card = b.closest('.req-item');
    const r = byId(card.dataset.req);
    if (!r) return;
    const act = b.dataset.act;
    const now = Date.now();
    const patch = act === 'seen' ? { status: 'seen', seenAt: r.seenAt || now }
      : act === 'working' ? { status: 'working', seenAt: r.seenAt || now, startedAt: r.startedAt || now }
      : { status: 'done', seenAt: r.seenAt || now, startedAt: r.startedAt || now, doneAt: now };
    b.disabled = true;
    try { await patchRequest(r.id, patch); Object.assign(r, patch); render(); }
    catch (e) { b.disabled = false; alert('مش اتبعت: ' + String(e.message || e)); }
  });

  $$('[data-send]').forEach(b => b.onclick = async (ev) => {
    ev.stopPropagation();
    const id = b.dataset.send;
    const r = byId(id);
    const inp = document.querySelector('[data-reply="' + id + '"]');
    const text = inp ? inp.value.trim() : '';
    if (!r || !text) return;
    const meName = (state.members.find(m => m.id === me) || {}).name || (state.user ? state.user.email.split('@')[0] : 'أنا');
    const thread = (Array.isArray(r.thread) ? r.thread : []).concat([{ by: me, name: meName, text, at: Date.now() }]);
    b.disabled = true;
    try { await patchRequest(r.id, { thread }); r.thread = thread; render(); }
    catch (e) { b.disabled = false; alert('مش اتبعت: ' + String(e.message || e)); }
  });

  // «شافه» بيتسجل أول ما المستقبِل يفتح صفحة الطلبات
  if (state.mode === 'cloud' && incoming.some(r => !r.seenAt)) markSeen(incoming);
}

function openNewRequest(member) {
  openSheet('طلب لـ ' + (member.name || member.id), `
    <label class="fld"><span>اكتب الطلب</span><textarea id="reqText" placeholder="اكتب اللي محتاجه من العضو…"></textarea></label>
    <button class="btn primary" id="sendReq">إرسال</button>
    <div id="reqRes"></div>`);
  const btn = $('#sendReq');
  btn.onclick = async () => {
    const t = $('#reqText').value.trim();
    if (!t) return;
    btn.disabled = true; btn.textContent = 'بيبعت…';
    const me = myAccountId();
    const myName = (state.members.find(m => m.id === me) || {}).name || (state.user ? state.user.email.split('@')[0] : 'أنا');
    const req = { fromId: me, fromName: myName, toId: member.id, toName: member.name || member.id, text: t, status: 'sent', thread: [], createdAt: Date.now() };
    try {
      if (state.mode === 'cloud' && fb) {
        await fb.fsMod.addDoc(fb.fsMod.collection(fb.db, 'requests'), req);
      } else {
        state.requests.unshift({ id: uid(), ...req });
      }
      closeSheet(); render();
    } catch (e) {
      $('#reqRes').innerHTML = '<p class="login-err">' + esc(String(e.message || e)) + '</p>';
      btn.disabled = false; btn.textContent = 'إرسال';
    }
  };
}

function openReplyRequest(r) {
  const st = reqStatus(r);
  openSheet('طلب من ' + (r.fromName || ''), `
    <div class="oc" style="margin-bottom:12px"><div class="oc-top"><span class="oc-time">${fmtTime(r.createdAt)}</span><span class="chip ${st.cls}"><i></i>${st.label}</span></div><p class="oc-text">${esc(r.text || '')}</p><div class="req-time">${esc(reqTimeline(r))}</div></div>
    <label class="fld"><span>تعقيب / سؤال</span><textarea id="repText" placeholder="اكتب ملاحظتك…"></textarea></label>
    <button class="btn primary" id="sendRep">إرسال</button>
    <div id="repRes"></div>`);
  const btn = $('#sendRep');
  btn.onclick = async () => {
    const t = $('#repText').value.trim();
    if (!t) return;
    btn.disabled = true; btn.textContent = 'بيبعت…';
    const me = myAccountId();
    const meName = (state.members.find(m => m.id === me) || {}).name || me;
    const thread = (Array.isArray(r.thread) ? r.thread : []).concat([{ by: me, name: meName, text: t, at: Date.now() }]);
    try { await patchRequest(r.id, { thread }); r.thread = thread; closeSheet(); render(); }
    catch (e) {
      $('#repRes').innerHTML = '<p class="login-err">' + esc(String(e.message || e)) + '</p>';
      btn.disabled = false; btn.textContent = 'إرسال';
    }
  };
}

const seenReq = new Set();
function notifyRequest(r) {
  let el = document.getElementById('reqToast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'reqToast';
    el.className = 'req-toast';
    document.body.appendChild(el);
  }
  el.innerHTML = `<div>طلب جديد من <b>${esc(r.fromName || '')}</b></div><button id="reqToastBtn">افتح</button>`;
  el.classList.add('on');
  const b = el.querySelector('#reqToastBtn');
  if (b) b.onclick = () => { el.classList.remove('on'); location.hash = '#/orders'; };
  setTimeout(() => el.classList.remove('on'), 15000);
}

function checkNewRequests() {
  const me = myAccountId();
  state.requests.forEach(r => {
    if (r.toId !== me || r.status !== 'sent') return;
    if (seenReq.has(r.id)) return;
    seenReq.add(r.id);
    notifyRequest(r);
    render();
  });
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

function accountRows() {
  const rows = state.accounts.map(a => ({ ...a }));
  const seen = new Set(rows.map(r => String(r.email || '').toLowerCase()));
  const byId = new Map(rows.map(r => [r.id, r]));
  state.agents.forEach(ag => {
    const mail = String(ag.loginEmail || '').trim().toLowerCase();
    if (!mail) return;
    const id = mail.split('@')[0];
    const linked = byId.get(id);
    if (linked) {
      linked.agentId = ag.id;
      linked.agentName = ag.name;
      linked.kind = linked.kind || 'agent';
      return;
    }
    if (seen.has(mail)) return;
    rows.push({
      id, email: mail, name: ag.name, kind: 'agent', agentId: ag.id, agentName: ag.name,
      hasPassword: true, existsInAuth: true, createdAt: ag.createdAt || 0
    });
    seen.add(mail);
  });
  return rows.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
}

function renderAccounts(main) {
  setSubtitle('الحسابات');
  const accs = accountRows();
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
          <div class="card-name">${esc(a.name || '')}${a.agentName ? ' <span class="chip agent-badge">حساب وكيل</span>' : ''}</div>
          <div class="card-role" dir="ltr" style="text-align:right">${esc(a.email || '')}</div>
          ${a.agentId ? `<div class="card-role" style="text-align:right">الوكيل: ${esc(a.agentName || '')}${(state.agents.find(x => x.id === a.agentId) ? ' · ' + esc((state.sections.find(sec => sec.id === (state.agents.find(x => x.id === a.agentId) || {}).sectionId) || {}).name || '') : '')}</div>` : ''}
        </div>
        <div class="card-meta"><span class="chip ${st.cls}"><i></i>${st.label}</span></div>
      </div>
      ${isAdmin() ? `<div style="display:flex;gap:8px;margin-top:12px">
        <button class="btn soft" data-setpass="${esc(a.id)}" style="flex:1;padding:11px;font-size:13px">تعيين كلمة سر</button>
        <button class="btn soft" data-perms="${esc(a.id)}" style="flex:1;padding:11px;font-size:13px">الصلاحيات</button>
      </div>` : ''}`;
    wrap.appendChild(el);
  });
  $$('[data-setpass]').forEach(b => b.onclick = () => {
    const acc = state.accounts.find(x => x.id === b.dataset.setpass);
    if (acc) openSetPassword(acc);
  });
  $$('[data-perms]').forEach(b => b.onclick = () => {
    const acc = state.accounts.find(x => x.id === b.dataset.perms);
    if (acc) openPerms(acc);
  });
  const nb = $('#newAccBtn');
  if (nb) nb.onclick = openNewAccount;

  // تحقق حقيقي من وجود كل حساب في Firebase Auth
  if (isAdmin()) accs.forEach(a => {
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

function openPerms(acc) {
  const isTheAdmin = acc.email === ADMIN_EMAIL;
  const p = acc.perms && typeof acc.perms === 'object' ? acc.perms : {};
  const lvl = (v) => normLevel(v === true ? 'write' : v);
  const pagesMap = {};
  if (Array.isArray(p.pages)) p.pages.forEach(k => pagesMap[k] = 'write');
  else if (p.pages && typeof p.pages === 'object') Object.keys(p.pages).forEach(k => pagesMap[k] = lvl(p.pages[k]));
  const secsMap = {};
  if (Array.isArray(p.sections)) p.sections.forEach(k => secsMap[k] = 'write');
  else if (p.sections && typeof p.sections === 'object') Object.keys(p.sections).forEach(k => secsMap[k] = lvl(p.sections[k]));
  const allLevel = lvl(p.sectionsAll);
  const agentsMap = {};
  if (p.agents && typeof p.agents === 'object') Object.keys(p.agents).forEach(k => agentsMap[k] = lvl(p.agents[k]));
  const cardsMap = {};
  if (p.agentCards && typeof p.agentCards === 'object') Object.keys(p.agentCards).forEach(k => cardsMap[k] = lvl(p.agentCards[k]));

  const seg = (attr, val) => `
    <div class="lv-seg" data-lv="${attr}">
      <button type="button" data-v="none" class="${val === 'none' ? 'on' : ''}">ممنوع</button>
      <button type="button" data-v="read" class="${val === 'read' ? 'on' : ''}">قراءة</button>
      <button type="button" data-v="write" class="${val === 'write' ? 'on' : ''}">قراءة وكتابة</button>
    </div>`;

  const pageRows = PAGES.map(pg => `
    <div class="perm-item">
      <div class="perm-name">${pg.label}</div>
      ${seg('page:' + pg.id, isTheAdmin ? 'write' : (pagesMap[pg.id] || 'none'))}
    </div>`).join('');

  const secRows = state.sections.map(sc => `
    <div class="perm-item">
      <div class="perm-name">${esc(sc.name)} <span class="muted">· ${esc(director(sc.directorId).name)}</span></div>
      ${seg('sec:' + sc.id, isTheAdmin ? 'write' : (secsMap[sc.id] || 'none'))}
    </div>`).join('');

  const agentRows = state.agents.map(ag => {
    const sc = state.sections.find(x => x.id === ag.sectionId);
    return `<div class="perm-item">
      <div class="perm-name">${esc(ag.name)} <span class="muted">· ${esc(sc ? sc.name : '')}</span></div>
      ${seg('agent:' + ag.id, isTheAdmin ? 'write' : (agentsMap[ag.id] || 'none'))}
      <div class="perm-sub">كروت الوكيل</div>
      ${seg('card:' + ag.id, isTheAdmin ? 'write' : (cardsMap[ag.id] || 'none'))}
    </div>`;
  }).join('');

  openSheet('صلاحيات — ' + (acc.name || acc.email), `
    <p class="page-sub" dir="ltr" style="text-align:right;margin:0 2px 12px">${esc(acc.email || '')}</p>
    ${isTheAdmin ? '<div class="oc-note" style="margin-bottom:12px">الأدمن عنده كل الصفحات وكل الأقسام «قراءة وكتابة» دايمًا، ومينفعش تتقفل.</div>' : ''}
    <div class="perm-title">الصفحات</div>
    <div class="perm-group">${pageRows}</div>
    <div class="perm-title">الأقسام</div>
    <div class="perm-group">
      <div class="perm-item">
        <div class="perm-name">كل الأقسام <span class="muted">(وأي قسم جديد)</span></div>
        ${seg('all', isTheAdmin ? 'write' : allLevel)}
      </div>
      <div class="perm-secs">${secRows || '<div class="muted" style="padding:10px 6px">مفيش أقسام لسه</div>'}</div>
    </div>
    <div class="perm-title">الوكلاء وكروتهم</div>
    <div class="perm-group">${agentRows || '<div class="muted" style="padding:10px 6px">مفيش وكلاء لسه</div>'}</div>
    <button class="btn primary" id="savePerms" style="margin-top:14px" ${isTheAdmin ? 'disabled' : ''}>احفظ الصلاحيات</button>
    <div id="permsRes"></div>`);

  const state_ = {};
  $$('.lv-seg').forEach(sg => {
    const key = sg.dataset.lv;
    state_[key] = (sg.querySelector('.on') || {}).dataset ? sg.querySelector('.on').dataset.v : 'none';
    sg.querySelectorAll('button').forEach(b => b.onclick = () => {
      if (isTheAdmin) return;
      sg.querySelectorAll('button').forEach(x => x.classList.remove('on'));
      b.classList.add('on');
      state_[key] = b.dataset.v;
    });
  });

  const btn = $('#savePerms');
  if (!btn || isTheAdmin) return;
  btn.onclick = async () => {
    const pages = {}, sections = {}, agents = {}, agentCards = {};
    PAGES.forEach(pg => { const v = state_['page:' + pg.id] || 'none'; if (v !== 'none') pages[pg.id] = v; });
    state.sections.forEach(sc => { const v = state_['sec:' + sc.id] || 'none'; if (v !== 'none') sections[sc.id] = v; });
    state.agents.forEach(ag => {
      const va = state_['agent:' + ag.id] || 'none';
      if (va !== 'none') agents[ag.id] = va;
      const vc = state_['card:' + ag.id] || 'none';
      if (vc !== 'none') agentCards[ag.id] = vc;
    });
    const perms = { pages, sectionsAll: state_['all'] || 'none', sections, agents, agentCards, updatedAt: Date.now(), updatedBy: state.user ? state.user.email : '' };
    btn.disabled = true; btn.textContent = 'بيحفظ…';
    try {
      if (state.mode === 'cloud' && fb) {
        await fb.fsMod.setDoc(fb.fsMod.doc(fb.db, 'accounts', acc.id), { perms }, { merge: true });
      }
      acc.perms = perms;
      $('#permsRes').innerHTML = '<div class="oc-note" style="margin-top:12px">تم حفظ الصلاحيات ✓ — هتتنفذ أول ما الحساب يدخل.</div>';
      btn.textContent = 'تم ✓';
    } catch (e) {
      $('#permsRes').innerHTML = '<p class="login-err">مقدرتش أحفظ: ' + esc(e.message || '') + '</p>';
      btn.disabled = false; btn.textContent = 'احفظ الصلاحيات';
    }
  };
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
        if (!r.ok && r.code === 'EMAIL_EXISTS') {
          $('#accResult').innerHTML = '<div class="oc-note" style="margin-top:10px">الإيميل <b dir="ltr">' + esc(email) + '</b> متسجل بالفعل وحسابه موجود في القائمة تحت — افتحه من هناك وغيّر كلمة السر أو الصلاحيات.</div>';
          btn.disabled = false; btn.textContent = 'إنشاء الحساب';
          if (state.mode === 'cloud' && fb) {
            await fb.fsMod.setDoc(fb.fsMod.doc(fb.db, 'accounts', id), { email, existsInAuth: true, existsCheckedAt: Date.now() }, { merge: true });
          }
          return;
        }
        if (!r.ok) throw new Error(r.code);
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

/* ---------- الغرفة: مشهد مكتب لايف ---------- */
let room = null;

function agentStatusText(a) {
  const cards = state.cards.filter(c => c.agentId === a.id);
  const fix = cards.find(c => c.status === 'fix');
  if (fix) return { kind: 'fix', text: 'محتاج مراجعة: ' + (fix.reviewNote || fix.order) };
  const working = cards.find(c => c.status === 'working') || cards.find(c => c.status === 'new');
  if (working) return { kind: 'working', text: 'شغال على: ' + working.order };
  const done = cards.find(c => c.status === 'done');
  if (done) return { kind: 'done', text: 'خلص: ' + done.order };
  return { kind: 'idle', text: 'مكتبه فاضي — مفيش شغل' };
}

function roomLayout() {
  const agents = state.agents.slice();
  const roomAgents = visibleAgents();
  const desks = [];
  // مكاتب المديرين فوق
  DIRECTORS.forEach((d, i) => {
    desks.push({ kind: 'director', id: d.id, name: d.name, color: d.color, x: 62 + i * 118, y: 300, w: 108, h: 64 });
  });
  // مكاتب الوكلاء في صفوف (عمودين عشان الموبايل)
  const cols = 2, gapX = 176, gapY = 215, startX = 90, startY = 560;
  roomAgents.forEach((a, i) => {
    const c = i % cols, r = Math.floor(i / cols);
    desks.push({ kind: 'agent', id: a.id, agent: a, x: startX + c * gapX, y: startY + r * gapY, w: 158, h: 90 });
  });
  return desks;
}

function rrect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function renderRoom(main) {
  setSubtitle('الغرفة');
  main.innerHTML = `
    <div class="page-head" style="margin-bottom:6px">
      <div><h1 class="page-title">الغرفة</h1>
        <div class="page-sub">اسحب بإيدك عشان تمشي — ولما تقرب من وكيل هيقولك شغال في إيه</div></div>
    </div>
    <div id="roomWrap" style="position:relative;border-radius:24px;overflow:hidden;box-shadow:var(--shadow-sm);background:#0f172a">
      <canvas id="roomCanvas" style="display:block;width:100%;touch-action:none"></canvas>
      <div id="roomBubble" class="room-bubble hidden"></div>
      <div id="roomHint" class="room-hint">اسحب عشان تتحرك</div>
    </div>
    ${(state.agentStatus || []).length ? `<div class="section-title">حالة الوكلاء</div>${state.agentStatus.map(x => `
      <div class="oc" style="padding:12px 14px">
        <div class="oc-top"><span class="oc-time">${fmtTime(x.at)}</span><span class="chip ${x.cls || 'working'}"><i></i>${esc(x.label || 'شغال')}</span></div>
        <div class="oc-agent">${esc(x.name || '')}</div>
        <p class="oc-text" style="font-size:13px;white-space:pre-line">${esc(x.text || '')}</p>
      </div>`).join('')}` : ''}`;

  const canvas = $('#roomCanvas');
  const wrap = $('#roomWrap');
  const desks = roomLayout();
  const lastDeskY = desks.length ? Math.max.apply(null, desks.map(d => d.y)) : 560;
  const world = { w: 360, h: Math.max(1220, lastDeskY + 320) };
  const zoom = 1;
  // «إنت» يبدأ في المساحة الفاضية تحت صف المديرين — مش فوق أي مكتب
  const player = { x: 180, y: 400, r: 15 };

  function size() {
    const w = wrap.clientWidth;
    const top = wrap.getBoundingClientRect().top + (window.scrollY || 0);
    const avail = window.innerHeight - (wrap.getBoundingClientRect().top) - 104;
    const h = Math.max(300, Math.min(avail, 620));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.height = h + 'px';
    canvas.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    room = { w, h, dpr };
    draw();
  }

  function cam() {
    const vw = room.w / zoom, vh = room.h / zoom;
    const ax = (t, total, view) => (total <= view ? (total - view) / 2 : Math.max(0, Math.min(total - view, t)));
    return { x: ax(player.x - vw / 2, world.w, vw), y: ax(player.y - vh / 2, world.h, vh), vw, vh };
  }

  function draw() {
    const ctx = canvas.getContext('2d');
    const { w, h } = room;
    const c = cam();
    ctx.clearRect(0, 0, w, h);

    // أرضية
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#1b2438'); g.addColorStop(1, '#0e1626');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

    // بلاط الأرضية
    ctx.save();
    ctx.scale(zoom, zoom);
    ctx.translate(-c.x, -c.y);
    ctx.strokeStyle = 'rgba(255,255,255,.045)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= world.w; x += 100) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, world.h); ctx.stroke(); }
    for (let y = 0; y <= world.h; y += 100) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(world.w, y); ctx.stroke(); }

    // حيطة علوية
    ctx.fillStyle = '#16203a';
    ctx.fillRect(c.x - 4, 0, c.vw + 8, 150);
    ctx.fillStyle = 'rgba(255,255,255,.06)';
    ctx.fillRect(c.x - 4, 148, c.vw + 8, 3);
    // لوحة الشركة على الحيطة
    ctx.fillStyle = 'rgba(255,255,255,.07)';
    ctx.fillRect(world.w / 2 - 74, 46, 148, 46);
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.font = '800 20px Cairo, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('الشركة', world.w / 2, 70);
    // سجادة
    ctx.fillStyle = 'rgba(56,189,248,.06)';
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(24, 300, world.w - 48, world.h - 340, 26) : ctx.rect(24, 300, world.w - 48, world.h - 340);
    ctx.fill();
    // نباتات على الأطراف
    [150, 250, 330].forEach((py, i) => {
      const px = i % 2 ? world.w - 20 : 20;
      ctx.fillStyle = '#0f2a22'; ctx.fillRect(px - 9, py + 8, 18, 16);
      ctx.fillStyle = '#1f6f52';
      ctx.beginPath(); ctx.ellipse(px, py, 13, 17, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(px - 9, py - 8, 8, 11, .5, 0, Math.PI * 2); ctx.fill();
    });

    // المكاتب
    desks.forEach(d => drawDesk(ctx, d, c));

    // اللاعب
    drawPlayer(ctx, player, c);
    ctx.restore();
  }

  function drawDesk(ctx, d, c) {
    const x = d.x, y = d.y, w = d.w, h = d.h;
    // ظل
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    ctx.beginPath(); ctx.ellipse(x, y + h * 0.58, w * 0.46, h * 0.26, 0, 0, Math.PI * 2); ctx.fill();
    // سطح المكتب (شبه منحرف خفيف)
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y + h / 2);
    ctx.lineTo(x + w / 2, y + h / 2);
    ctx.lineTo(x + w / 2 - 12, y - h / 2);
    ctx.lineTo(x - w / 2 + 12, y - h / 2);
    ctx.closePath();
    ctx.fillStyle = d.kind === 'director' ? '#22304d' : '#1e2a42';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 1.5; ctx.stroke();
    // وجه المكتب
    ctx.fillStyle = '#141d30';
    ctx.fillRect(x - w / 2, y + h / 2, w, 14);

    // شاشة صغيرة على المكتب
    ctx.fillStyle = 'rgba(37,99,235,.55)';
    ctx.fillRect(x - 18, y - 6, 36, 22);
    ctx.fillStyle = 'rgba(147,197,253,.9)';
    ctx.fillRect(x - 15, y - 3, 30, 2.5);

    // الشخص — أفاتار كامل
    const px = x, py = y - h * 0.66;
    const bodyColor = d.kind === 'director' ? d.color : colorFor(d.agent.name || d.agent.id || 'وكيل');
    const hr = d.kind === 'director' ? 13 : 14;      // نص قطر الراس
    const bw = hr * 2.1, bh = hr * 2.9;              // عرض وطول الجسم
    const topY = py + hr * 0.75;

    // ظل تحت الشخص
    ctx.fillStyle = 'rgba(0,0,0,.3)';
    ctx.beginPath(); ctx.ellipse(px, topY + bh + 4, bw * 0.55, 5, 0, 0, Math.PI * 2); ctx.fill();

    // دراعات
    ctx.fillStyle = bodyColor;
    rrect(ctx, px - bw / 2 - 7, topY + 4, 7, bh * 0.55, 3.5); ctx.fill();
    rrect(ctx, px + bw / 2, topY + 4, 7, bh * 0.55, 3.5); ctx.fill();

    // الجسم
    ctx.fillStyle = bodyColor;
    rrect(ctx, px - bw / 2, topY, bw, bh, hr * 0.55); ctx.fill();
    // ياقة
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    rrect(ctx, px - bw * 0.16, topY, bw * 0.32, 5, 2.5); ctx.fill();

    // الرقبة
    ctx.fillStyle = '#e8b98f';
    ctx.fillRect(px - hr * 0.28, py + hr * 0.6, hr * 0.56, hr * 0.55);

    // الراس (صورة الوكيل لو موجودة)
    const img = d.kind === 'agent' ? roomImages[d.agent.id] : null;
    if (img && img.complete) {
      ctx.save();
      ctx.beginPath(); ctx.arc(px, py, hr, 0, Math.PI * 2); ctx.clip();
      ctx.drawImage(img, px - hr, py - hr, hr * 2, hr * 2);
      ctx.restore();
    } else {
      ctx.beginPath(); ctx.arc(px, py, hr, 0, Math.PI * 2);
      ctx.fillStyle = '#f0c9a6'; ctx.fill();
      // شعر
      ctx.beginPath();
      ctx.arc(px, py - hr * 0.18, hr * 0.98, Math.PI * 1.05, Math.PI * 1.95);
      ctx.lineTo(px + hr * 0.9, py - hr * 0.2);
      ctx.lineTo(px - hr * 0.9, py - hr * 0.2);
      ctx.closePath();
      ctx.fillStyle = 'rgba(30,41,59,.85)'; ctx.fill();
      // عينين
      ctx.fillStyle = 'rgba(30,41,59,.85)';
      ctx.beginPath(); ctx.arc(px - hr * 0.34, py + hr * 0.1, 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(px + hr * 0.34, py + hr * 0.1, 1.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(px, py, hr, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.6; ctx.stroke();

    // الاسم
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    ctx.font = '700 13px Cairo, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 6;
    ctx.fillText(d.kind === 'director' ? d.name + ' · مدير' : (d.agent.name || 'وكيل'), x, y + h / 2 + 30);
    ctx.shadowBlur = 0;

    // نقطة الحالة
    if (d.kind === 'agent') {
      const st = agentStatusText(d.agent);
      ctx.beginPath(); ctx.arc(x + 20, py - 14, 6, 0, Math.PI * 2);
      ctx.fillStyle = st.kind === 'working' ? '#f59e0b' : st.kind === 'fix' ? '#ef4444' : st.kind === 'done' ? '#22c55e' : '#64748b';
      ctx.fill();
    }
  }

  function drawPlayer(ctx, p, c) {
    const hr = 12, bw = hr * 2.1, bh = hr * 2.6;
    const topY = p.y + hr * 0.75;
    ctx.beginPath(); ctx.ellipse(p.x, topY + bh + 4, bw * 0.55, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill();
    ctx.fillStyle = '#0ea5e9';
    rrect(ctx, p.x - bw / 2 - 6, topY + 4, 6, bh * 0.5, 3); ctx.fill();
    rrect(ctx, p.x + bw / 2, topY + 4, 6, bh * 0.5, 3); ctx.fill();
    rrect(ctx, p.x - bw / 2, topY, bw, bh, hr * 0.55); ctx.fill();
    ctx.fillStyle = '#e8b98f';
    ctx.fillRect(p.x - hr * 0.28, p.y + hr * 0.6, hr * 0.56, hr * 0.5);
    ctx.beginPath(); ctx.arc(p.x, p.y, hr, 0, Math.PI * 2);
    ctx.fillStyle = '#f0c9a6'; ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x, p.y - hr * 0.18, hr * 0.98, Math.PI * 1.05, Math.PI * 1.95);
    ctx.lineTo(p.x + hr * 0.9, p.y - hr * 0.2);
    ctx.lineTo(p.x - hr * 0.9, p.y - hr * 0.2);
    ctx.closePath(); ctx.fillStyle = 'rgba(30,41,59,.85)'; ctx.fill();
    ctx.fillStyle = 'rgba(30,41,59,.85)';
    ctx.beginPath(); ctx.arc(p.x - hr * 0.34, p.y + hr * 0.1, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(p.x + hr * 0.34, p.y + hr * 0.1, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(p.x, p.y, hr, 0, Math.PI * 2);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    ctx.font = '700 11px Cairo, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('إنت', p.x, topY + bh + 8);
  }

  // صور الوكلاء
  const roomImages = {};
  state.agents.forEach(a => {
    if (a.photo) { const img = new Image(); img.src = a.photo; roomImages[a.id] = img; img.onload = () => draw(); }
  });

  // السحب
  let dragging = false, last = null;
  const onDown = (e) => { dragging = true; last = pt(e); $('#roomHint').classList.add('hidden'); };
  const onMove = (e) => {
    if (!dragging) return;
    const p = pt(e);
    const dx = p.x - last.x, dy = p.y - last.y;
    player.x = Math.max(30, Math.min(world.w - 30, player.x - dx * 1.15));
    player.y = Math.max(180, Math.min(world.h - 40, player.y - dy * 1.15));
    last = p;
    draw(); nearest();
    e.preventDefault();
  };
  const onUp = () => { dragging = false; last = null; nearest(); };
  function pt(e) {
    const t = e.touches ? e.touches[0] : e;
    const r = canvas.getBoundingClientRect();
    return { x: t.clientX - r.left, y: t.clientY - r.top };
  }
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);

  let currentId = null;
  function nearest() {
    let best = null, bd = 1e9;
    desks.forEach(d => {
      if (d.kind !== 'agent') return;
      const dist = Math.hypot(d.x - player.x, (d.y - player.y) * 1.15);
      if (dist < bd) { bd = dist; best = d; }
    });
    const bubble = $('#roomBubble');
    if (best && bd < 135) {
      if (currentId !== best.id) {
        currentId = best.id;
        const a = best.agent;
        const st = agentStatusText(a);
        const sec = state.sections.find(x => x.id === a.sectionId);
        bubble.innerHTML = `
          <div class="rb-head">
            <div class="rb-av">${a.photo ? `<img src="${esc(a.photo)}" alt="">` : esc(initialOf(a.name))}</div>
            <div>
              <div class="rb-name">${esc(a.name)}</div>
              <div class="rb-sub">${esc(sec ? sec.name : '')}${a.role ? ' · ' + esc(a.role) : ''}</div>
            </div>
          </div>
          <div class="rb-status ${st.kind}">${esc(st.text)}</div>`;
        bubble.classList.remove('hidden');
      }
    } else if (currentId) {
      currentId = null;
      bubble.classList.add('hidden');
    }
  }

  size();
  window.addEventListener('resize', size);
  setTimeout(() => $('#roomHint') && $('#roomHint').classList.add('hidden'), 3500);
  nearest();
}

function renderStatus(main) {
  setSubtitle('الحالة');
  const vc = visibleCards();
  const total = vc.length;
  const review = vc.filter(c => c.status === 'fix').length;
  const openN = vc.filter(c => c.status === 'new' || c.status === 'working').length;
  const doneN = vc.filter(c => c.status === 'done').length;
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

function openNewCard(agentId) {
  openSheet('كارت جديد', `
    <label class="fld"><span>الأمر</span><input id="cardOrder" placeholder="اكتب الأمر هنا…"></label>
    <label class="fld"><span>قواعد الكارت</span>
      <textarea id="cardRules" placeholder="القواعد اللي الوكيل يمشي عليها وهو بيكتب (مثال: المقال ٩٠٠ كلمة، عنوان قصير، صورة واحدة، ممنوع كلام دعائي…)"></textarea>
    </label>
    <button class="btn primary" id="saveCard">احفظ الكارت</button>`);
  $('#saveCard').onclick = () => {
    const t = $('#cardOrder').value.trim();
    const r = $('#cardRules').value.trim();
    if (!t) return;
    addCard(agentId, t, r);
  };
}

function openNewSection(did) {
  openSheet('قسم جديد — ' + director(did).name, `
    <label class="fld"><span>اسم القسم</span><input id="secName" placeholder="مثال: السوشيال"></label>
    <button class="btn primary" id="saveSec">احفظ القسم</button>`);
  $('#saveSec').onclick = () => {
    const n = $('#secName').value.trim();
    if (!n) return;
    addSection(did, n);
  };
}

function openNewAgent(sectionId) {
  openSheet('وكيل جديد', `
    <label class="fld"><span>الاسم</span><input id="agName" placeholder="اسم الوكيل"></label>
    <label class="fld"><span>صورة الوكيل</span>
      <input id="agPhoto" type="file" accept="image/*" style="padding:10px">
    </label>
    <div id="photoPreview" style="margin:-4px 0 10px"></div>
    <label class="fld"><span>وصف شغله</span>
      <textarea id="agRole" placeholder="الوكيل ده بيعمل إيه بالظبط"></textarea>
    </label>
    <label class="fld"><span>إيميل الدرايف اللي هيشتغل عليه</span>
      <input id="agDrive" dir="ltr" placeholder="agent@gmail.com">
    </label>
    <label class="fld"><span>إيميل الدخول</span>
      <input id="agLogin" dir="ltr" placeholder="agent@elsherka.com">
    </label>
    <label class="fld"><span>كلمة السر</span>
      <input id="agPass" type="text" dir="ltr" placeholder="اكتب كلمة سر للوكيل">
    </label>
    <button class="btn primary" id="saveAgent">احفظ الوكيل</button>
    <div id="agResult"></div>`);

  let photo = '';
  $('#agPhoto').onchange = (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const img = new Image();
    const reader = new FileReader();
    reader.onload = () => {
      img.onload = () => {
        const size = 256;
        const c = document.createElement('canvas');
        c.width = size; c.height = size;
        const ctx = c.getContext('2d');
        const m = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, size, size);
        photo = c.toDataURL('image/jpeg', 0.82);
        $('#photoPreview').innerHTML = `<img src="${photo}" style="width:64px;height:64px;border-radius:50%;object-fit:cover">`;
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(f);
  };

  $('#saveAgent').onclick = async () => {
    const name = $('#agName').value.trim();
    const role = $('#agRole').value.trim();
    const drive = $('#agDrive').value.trim();
    let login = $('#agLogin').value.trim().toLowerCase();
    const pass = $('#agPass').value.trim();
    const out = $('#agResult');
    const btn = $('#saveAgent');
    if (!name) { out.innerHTML = '<p class="login-err">اكتب اسم الوكيل.</p>'; return; }
    if (login && !login.includes('@')) login += '@elsherka.com';
    btn.disabled = true; btn.textContent = 'لحظة…';
    try {
      if (login && pass) {
        if (pass.length < 6) throw new Error('كلمة السر ٦ حروف على الأقل.');
        if (state.mode === 'cloud') {
          const r = await authRest('signUp', { email: login, password: pass, returnSecureToken: true });
          if (!r.ok && r.code !== 'EMAIL_EXISTS') throw new Error('مقدرتش أعمل حساب الدخول: ' + r.code);
        }
      }
      await addAgent(sectionId, { name, role, photo, driveEmail: drive, loginEmail: login, password: pass });
    } catch (e) {
      out.innerHTML = '<p class="login-err">' + esc(String(e.message || e)) + '</p>';
      btn.disabled = false; btn.textContent = 'احفظ الوكيل';
    }
  };
}

/* ---------- تعديل وحذف (أدمن بس) ---------- */
function wirePhoto(inputSel, previewSel, setter) {
  const inp = $(inputSel);
  if (!inp) return;
  inp.onchange = (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const img = new Image();
    const reader = new FileReader();
    reader.onload = () => {
      img.onload = () => {
        const size = 256;
        const c = document.createElement('canvas');
        c.width = size; c.height = size;
        const ctx = c.getContext('2d');
        const m = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, size, size);
        const data = c.toDataURL('image/jpeg', 0.82);
        setter(data);
        const pv = $(previewSel);
        if (pv) pv.innerHTML = `<img src="${data}" style="width:64px;height:64px;border-radius:50%;object-fit:cover">`;
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(f);
  };
}

async function delDoc(coll, id, coll2, id2) {
  if (state.mode === 'cloud' && fb) {
    if (coll2) await fb.fsMod.deleteDoc(fb.fsMod.doc(fb.db, coll, id, coll2, id2));
    else await fb.fsMod.deleteDoc(fb.fsMod.doc(fb.db, coll, id));
  }
}

async function delAccountDoc(email) {
  if (!email || state.mode !== 'cloud' || !fb) return;
  const id = String(email).split('@')[0].toLowerCase();
  try { await fb.fsMod.deleteDoc(fb.fsMod.doc(fb.db, 'accounts', id)); } catch (e) { console.warn('acc del', e); }
}

function openEditSection(sec) {
  openSheet('تعديل القسم', `
    <label class="fld"><span>اسم القسم</span><input id="edSecName" value="${esc(sec.name)}"></label>
    <button class="btn primary" id="saveSecEdit">احفظ التعديل</button>
    <div id="edSecRes"></div>`);
  $('#saveSecEdit').onclick = async () => {
    const n = $('#edSecName').value.trim();
    if (!n) return;
    const btn = $('#saveSecEdit'); btn.disabled = true; btn.textContent = 'بيحفظ…';
    try {
      if (state.mode === 'cloud' && fb) {
        await fb.fsMod.updateDoc(fb.fsMod.doc(fb.db, 'sections', sec.id), { name: n, updatedAt: Date.now() });
      } else {
        const x = state.sections.find(y => y.id === sec.id);
        if (x) x.name = n;
      }
      closeSheet(); render();
    } catch (e) {
      $('#edSecRes').innerHTML = '<p class="login-err">' + esc(String(e.message || e)) + '</p>';
      btn.disabled = false; btn.textContent = 'احفظ التعديل';
    }
  };
}

function confirmDeleteSection(sec) {
  const ags = state.agents.filter(a => a.sectionId === sec.id);
  const cards = state.cards.filter(c => c.sectionId === sec.id);
  openSheet('حذف القسم', `
    <div class="oc-note bad" style="margin-bottom:12px">
      هتحذف قسم «${esc(sec.name)}» وكل اللي جواه:
      <b>${ar2(ags.length)} وكيل</b> و<b>${ar2(cards.length)} كارت</b>، وحسابات الدخول بتاعة الوكلاء دول.
      الحذف مفيش رجوع فيه.
    </div>
    <button class="btn red" id="doDelSec">أيوه، احذف القسم وكل اللي جواه</button>
    <button class="btn soft" data-close="1" style="margin-top:8px">إلغاء</button>
    <div id="delSecRes"></div>`);
  const btn = $('#doDelSec');
  btn.onclick = async () => {
    btn.disabled = true; btn.textContent = 'بيحذف…';
    try {
      for (const c of cards) await delDoc('agents', c.agentId || a.id, 'cards', c.id);
      for (const a of ags) { await delDoc('agents', a.id); if (a.loginEmail) await delAccountDoc(a.loginEmail); }
      await delDoc('sections', sec.id);
      if (state.mode !== 'cloud') {
        state.cards = state.cards.filter(c => c.sectionId !== sec.id);
        state.agents = state.agents.filter(a => a.sectionId !== sec.id);
        state.sections = state.sections.filter(x => x.id !== sec.id);
      }
      closeSheet();
      location.hash = '#/d/' + sec.directorId;
    } catch (e) {
      $('#delSecRes').innerHTML = '<p class="login-err">' + esc(String(e.message || e)) + '</p>';
      btn.disabled = false; btn.textContent = 'أيوه، احذف القسم وكل اللي جواه';
    }
  };
}

function openEditAgent(a) {
  openSheet('تعديل الوكيل', `
    <label class="fld"><span>الاسم</span><input id="eaName" value="${esc(a.name || '')}"></label>
    <label class="fld"><span>صورة الوكيل</span><input id="eaPhoto" type="file" accept="image/*" style="padding:10px"></label>
    <div id="eaPrev" style="margin:-4px 0 10px">${a.photo ? `<img src="${esc(a.photo)}" style="width:64px;height:64px;border-radius:50%;object-fit:cover">` : ''}</div>
    <label class="fld"><span>وصف شغله</span><textarea id="eaRole">${esc(a.role || '')}</textarea></label>
    <label class="fld"><span>إيميل الدرايف</span><input id="eaDrive" dir="ltr" value="${esc(a.driveEmail || '')}"></label>
    <label class="fld"><span>إيميل الدخول</span><input id="eaLogin" dir="ltr" value="${esc(a.loginEmail || '')}"></label>
    <label class="fld"><span>كلمة السر</span><input id="eaPass" type="text" dir="ltr" placeholder="سيبها فاضية لو مش عايز تغيّرها"><small style="color:#6b7280;font-size:11.5px;display:block;margin-top:6px">بتتحفظ في الخزنة بس — مش بتتخزن في الداتابيز.</small></label>
    <button class="btn primary" id="saveAgEdit">احفظ التعديل</button>
    <div id="eaRes"></div>`);
  let photo = a.photo || '';
  wirePhoto('#eaPhoto', '#eaPrev', (d) => { photo = d; });
  $('#saveAgEdit').onclick = async () => {
    const name = $('#eaName').value.trim();
    const role = $('#eaRole').value.trim();
    const drive = $('#eaDrive').value.trim();
    let login = $('#eaLogin').value.trim().toLowerCase();
    const pass = $('#eaPass').value.trim();
    if (login && !login.includes('@')) login += '@elsherka.com';
    if (!name) return;
    const btn = $('#saveAgEdit'); btn.disabled = true; btn.textContent = 'بيحفظ…';
    try {
      if (login && pass && state.mode === 'cloud') {
        const r = await authRest('signUp', { email: login, password: pass, returnSecureToken: true });
        if (!r.ok && r.code !== 'EMAIL_EXISTS') throw new Error('مقدرتش أعمل حساب الدخول: ' + r.code);
      }
      const patch = { name, role, photo, driveEmail: drive, loginEmail: login, updatedAt: Date.now() };
      if (state.mode === 'cloud' && fb) {
        await fb.fsMod.updateDoc(fb.fsMod.doc(fb.db, 'agents', a.id), patch);
      } else {
        Object.assign(a, patch);
      }
      closeSheet(); render();
    } catch (e) {
      $('#eaRes').innerHTML = '<p class="login-err">' + esc(String(e.message || e)) + '</p>';
      btn.disabled = false; btn.textContent = 'احفظ التعديل';
    }
  };
}

function confirmDeleteAgent(a) {
  const cards = state.cards.filter(c => c.agentId === a.id);
  openSheet('حذف الوكيل', `
    <div class="oc-note bad" style="margin-bottom:12px">
      هتحذف الوكيل «${esc(a.name)}» و<b>${ar2(cards.length)} كارت</b> بتاعه${a.loginEmail ? '، وكمان حسابه في التطبيق (' + esc(a.loginEmail) + ') هيتقفل' : ''}.
      الحذف مفيش رجوع فيه.
    </div>
    <button class="btn red" id="doDelAg">أيوه، احذف الوكيل</button>
    <button class="btn soft" data-close="1" style="margin-top:8px">إلغاء</button>
    <div id="delAgRes"></div>`);
  const btn = $('#doDelAg');
  btn.onclick = async () => {
    btn.disabled = true; btn.textContent = 'بيحذف…';
    try {
      for (const c of cards) await delDoc('agents', c.agentId || a.id, 'cards', c.id);
      if (a.loginEmail) await delAccountDoc(a.loginEmail);
      await delDoc('agents', a.id);
      if (state.mode !== 'cloud') {
        state.cards = state.cards.filter(c => c.agentId !== a.id);
        state.agents = state.agents.filter(x => x.id !== a.id);
      }
      closeSheet();
      location.hash = '#/s/' + a.sectionId;
    } catch (e) {
      $('#delAgRes').innerHTML = '<p class="login-err">' + esc(String(e.message || e)) + '</p>';
      btn.disabled = false; btn.textContent = 'أيوه، احذف الوكيل';
    }
  };
}

function openEditCard(c) {
  openSheet('تعديل الكارت', `
    <label class="fld"><span>الأمر</span><input id="ecOrder" value="${esc(c.order || '')}"></label>
    <label class="fld"><span>قواعد الكارت</span><textarea id="ecRules">${esc(c.rules || '')}</textarea></label>
    <button class="btn primary" id="saveCardEdit">احفظ التعديل</button>
    <div id="ecRes"></div>`);
  $('#saveCardEdit').onclick = async () => {
    const o = $('#ecOrder').value.trim();
    const r = $('#ecRules').value.trim();
    if (!o) return;
    const btn = $('#saveCardEdit'); btn.disabled = true; btn.textContent = 'بيحفظ…';
    try { await patchCard(c.id, { order: o, rules: r }); closeSheet(); render(); }
    catch (e) { $('#ecRes').innerHTML = '<p class="login-err">' + esc(String(e.message || e)) + '</p>'; btn.disabled = false; btn.textContent = 'احفظ التعديل'; }
  };
}

function confirmDeleteCard(c) {
  openSheet('حذف الكارت', `
    <div class="oc-note bad" style="margin-bottom:12px">
      هتحذف الكارت «${esc((c.order || '').slice(0, 60))}» نهائيًا. مفيش رجوع.
    </div>
    <button class="btn red" id="doDelCard">أيوه، احذف الكارت</button>
    <button class="btn soft" data-close="1" style="margin-top:8px">إلغاء</button>
    <div id="delCardRes"></div>`);
  const btn = $('#doDelCard');
  btn.onclick = async () => {
    btn.disabled = true; btn.textContent = 'بيحذف…';
    try {
      if (state.mode === 'cloud' && fb) {
        await fb.fsMod.deleteDoc(fb.fsMod.doc(fb.db, 'agents', c.agentId || '', 'cards', c.id));
      } else {
        state.cards = state.cards.filter(x => x.id !== c.id);
      }
      closeSheet();
      if (history.length > 1) history.back(); else location.hash = '#/orders';
    } catch (e) {
      $('#delCardRes').innerHTML = '<p class="login-err">' + esc(String(e.message || e)) + '</p>';
      btn.disabled = false; btn.textContent = 'أيوه، احذف الكارت';
    }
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
    ${canWrite('room') ? `<div class="chat-input">
      <input id="chatInput" placeholder="اكتب رسالة…">
      <button class="chat-send" id="chatSend"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/></svg></button>
    </div>` : '<div class="oc-note">الغرفة للقراءة بس.</div>'}`);
  renderChat();
  if (!$('#chatSend')) return;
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
  if (parts[0] === 's') return { name: 'section', params: { id: parts[1] } };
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
    state.user = { email: 'keranlab2@demo' };
    state.members = [
      { id: 'keranlab2', name: 'إسلام' }, { id: 'adam', name: 'آدم' }, { id: 'aser', name: 'آسر' },
      { id: 'idris', name: 'إدريس' }, { id: 'karem.adam', name: 'كريم' }, { id: 'blal.adam', name: 'بلال' }
    ];
    state.requests = [
      { id: 'r1', fromId: 'adam', fromName: 'آدم', toId: 'keranlab2', toName: 'إسلام', text: 'محتاج مراجعة خطة المحتوى قبل النشر', status: 'sent', thread: [], createdAt: Date.now() - 420000 },
      { id: 'r2', fromId: 'keranlab2', fromName: 'إسلام', toId: 'karem.adam', toName: 'كريم', text: 'جهّز ٤ فيديوهات الأسبوع الجاي', status: 'working', seenAt: Date.now() - 800000, startedAt: Date.now() - 600000, createdAt: Date.now() - 900000,
        thread: [{ by: 'karem.adam', name: 'كريم', text: 'تمام، هبدأ النهاردة وأبعتلك الخطة', at: Date.now() - 590000 }] },
      { id: 'r3', fromId: 'keranlab2', fromName: 'إسلام', toId: 'aser', toName: 'آسر', text: 'راجع كروت قسم الإنتاج', status: 'done', seenAt: Date.now() - 3000000, startedAt: Date.now() - 2400000, doneAt: Date.now() - 600000, createdAt: Date.now() - 3600000,
        thread: [] }
    ];
    state.sections = [
      { id: 's1', directorId: 'adam', name: 'السوشيال', order: 1, createdAt: 1 },
      { id: 's2', directorId: 'adam', name: 'الموقع', order: 2, createdAt: 2 },
      { id: 's3', directorId: 'aser', name: 'التعليم', order: 3, createdAt: 3 }
    ];
    state.agents = [
      { id: 'a1', directorId: 'adam', sectionId: 's1', name: 'كريم', role: 'يوتيوب', order: 1, driveEmail: 'karem.yt@gmail.com', loginEmail: 'karem.adam@elsherka.com' },
      { id: 'a2', directorId: 'adam', sectionId: 's1', name: 'بلال', role: 'فيسبوك', order: 2 },
      { id: 'a3', directorId: 'adam', sectionId: 's2', name: 'سارة', role: 'المقالات', order: 3 },
      { id: 'a4', directorId: 'adam', sectionId: 's2', name: 'ياسين', role: 'SEO', order: 4 },
      { id: 'a5', directorId: 'aser', sectionId: 's3', name: 'هدى', role: 'لغة عربية', order: 5 }
    ];
    state.accounts = ACCOUNTS_SEED.map(a => ({ ...a, createdAt: Date.now() }));
    state.cards = [
      { id: 'd1', agentId: 'a3', agentName: 'سارة', directorId: 'adam', sectionId: 's2', order: 'اكتب مقال عن أدوات الذكاء الاصطناعي للمدرسين', status: 'fix', agentNote: 'كتبت المقال (٩٠٠ كلمة) وجهزت صورة الغلاف.', reviewNote: 'العنوان طويل والصورة مش مناسبة', createdAt: Date.now() - 86400000, updatedAt: Date.now() },
      { id: 'd2', agentId: 'a3', agentName: 'سارة', directorId: 'adam', sectionId: 's2', order: 'نزّل ٣ مقالات الأسبوع الجاي، وابعتي العناوين قبل النشر.', status: 'working', agentNote: 'بدأت في ١٢ مقال، خلصت ٥.', createdAt: Date.now() - 7200000 },
      { id: 'd3', agentId: 'a1', agentName: 'كريم', directorId: 'adam', sectionId: 's1', order: 'جهّز خطة ٤ فيديوهات للشهر الجاي', status: 'working', rules: 'الفيديو ٦٠ ثانية، العنوان أقل من ٦٠ حرف، وممنوع موسيقى محمية.', agentNote: 'المشتركين: 142\nالمشاهدات: 17,682\nساعات المشاهدة: 81.9\nأعلى فيديو: جامعة الطفل 2026 — 4.9 ألف مشاهدة', agentText: 'خطة الشهر جاهزة: ٤ فيديوهات عن الذكاء الاصطناعي — أول واحد السبت.', agentButton: { label: 'افتح القناة', url: 'https://www.youtube.com/@EslamAtefCodeAI' }, createdAt: Date.now() - 3600000 }
    ];
    state.agentStatus = [
      { id: 'a1', agentId: 'a1', name: 'كريم', label: 'شغال', cls: 'working', text: 'شغال على ٢ كارت · آخر تحديث دلوقتي', at: Date.now() - 120000 },
      { id: 'a2', agentId: 'a2', name: 'بلال', label: 'جاهز', cls: 'done', text: 'مفيش شغل مفتوح', at: Date.now() - 900000 },
      { id: 'a3', agentId: 'a3', name: 'سارة', label: 'محتاج مراجعة', cls: 'fix', text: 'مستنية ردك على عنوان المقال', at: Date.now() - 400000 }
    ];
    state.loaded = true;
    await minSplash;
    $('#login').classList.add('hidden');
    $('#app').classList.remove('hidden');
    hideSplash();
    onRoute(); checkUpdate();
    $('#chatFab').onclick = openChat;
    applyTabs();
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
      await loadMyPerms(user);
      loadCloud();
      onRoute(); checkUpdate();
      $('#chatFab').onclick = openChat;
      touchAccount(user.email);
      applyTabs();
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
