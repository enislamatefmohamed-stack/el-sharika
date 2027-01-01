/* المجلس — طبقة البيانات
 *
 * النسخة الأولى: تخزين محلي على الجهاز (localStorage) بنفس شكل البيانات
 * اللي هيتزامن مع Firebase لاحقًا، فمفيش تغيير في الواجهة لما نربط.
 *
 * شكل البيانات (هو نفسه المخطط في firestore.rules):
 *   commands/{id}  { text, assignee, status, createdAt, updatedAt, createdBy,
 *                    updates:[{id, by, text, at}], log:[{at, by, action, detail}] }
 *   messages/{id}  { from, text, at }
 *   agents/{id}    { name, role, kind, status, note, updatedAt }
 *   audit/{id}     { actor, action, target, at }
 *
 * قواعد ثابتة في الكود:
 *   - مفيش حذف نهائيًا من التطبيق (كل حاجة بتتسجل وتفضل).
 *   - كل تغيير في الحالة بيتسجل في log الأمر.
 */

const Store = (() => {
  const KEY = 'majlis.v1';
  const STATUS = {
    new:     { label: 'جديد',      cls: 'new' },
    working: { label: 'شغال',      cls: 'working' },
    done:    { label: 'خلص',       cls: 'done' },
    waiting: { label: 'مستني مني', cls: 'waiting' }
  };
  const PEOPLE = {
    islam: { name: 'إسلام', short: 'إ' },
    adam:  { name: 'آدم',   short: 'آ' },
    aser:  { name: 'آسر',   short: 'س' },
    both:  { name: 'آدم وآسر', short: 'آ' }
  };

  const COMPANY_AGENTS = [
    { id: 'karim',   name: 'كريم',  role: 'يوتيوب' },
    { id: 'bilal',   name: 'بلال',  role: 'فيسبوك' },
    { id: 'amr',     name: 'عمرو',  role: 'تيليجرام' },
    { id: 'sara',    name: 'سارة',  role: 'المقالات' },
    { id: 'yassin',  name: 'ياسين', role: 'SEO والفهرسة' },
    { id: 'sameh',   name: 'سامح',  role: 'البودكاست' },
    { id: 'mayar',   name: 'ميار',  role: 'قصص الأطفال' },
    { id: 'medhat',  name: 'مدحت',  role: 'مستقل (مستقل/خمسات)' },
    { id: 'hesham',  name: 'هشام',  role: 'أمازون و KDP' },
    { id: 'hatem',   name: 'حاتم',  role: 'البحث عن عمل' },
    { id: 'amin',    name: 'أمين',  role: 'المبادرات الحكومية' },
    { id: 'watcher', name: 'مراقب الامتحانات', role: 'جدول امتحانات أكتوبر' }
  ];

  const DEFAULT_STATE = () => ({
    version: 1,
    commands: [],
    messages: [],
    agents: [
      { id: 'adam', name: 'آدم', role: 'المدير التنفيذي — Instinct بتاعك', kind: 'director',
        status: 'idle', note: 'جاهز يستقبل الأوامر.', updatedAt: null },
      { id: 'aser', name: 'آسر', role: 'شريك تنفيذي — زوقلة', kind: 'director',
        status: 'idle', note: 'جاهز يستقبل الأوامر.', updatedAt: null },
      ...COMPANY_AGENTS.map(a => ({ ...a, kind: 'agent', status: 'idle', note: '', updatedAt: null }))
    ],
    audit: []
  });

  let state = load();
  const listeners = new Set();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return DEFAULT_STATE();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.commands)) return DEFAULT_STATE();
      // أي وكيل جديد نضيفه في نسخة أحدث يظهر حتى لو الجهاز عنده بيانات قديمة
      const known = new Set((parsed.agents || []).map(a => a.id));
      const missing = DEFAULT_STATE().agents.filter(a => !known.has(a.id));
      parsed.agents = [...(parsed.agents || []), ...missing];
      parsed.messages = parsed.messages || [];
      parsed.audit = parsed.audit || [];
      return parsed;
    } catch (e) {
      console.warn('تعذر قراءة البيانات المحلية', e);
      return DEFAULT_STATE();
    }
  }

  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('تعذر حفظ البيانات محليًا', e);
    }
    listeners.forEach(fn => { try { fn(state); } catch (e) { console.warn(e); } });
  }

  const uid = () =>
    (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(16).slice(2));

  function logAudit(actor, action, target) {
    state.audit.unshift({ id: uid(), actor, action, target, at: new Date().toISOString() });
    state.audit = state.audit.slice(0, 500);
  }

  return {
    STATUS,
    PEOPLE,
    get mode() { return 'local'; },
    get state() { return state; },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },

    commands() { return state.commands; },
    messages() { return state.messages; },
    agents() { return state.agents; },

    addCommand(text, assignee = 'adam', by = 'islam') {
      const now = new Date().toISOString();
      const cmd = {
        id: uid(),
        text: text.trim(),
        assignee,
        status: 'new',
        createdAt: now,
        updatedAt: now,
        createdBy: by,
        updates: [],
        log: [{ at: now, by, action: 'created', detail: 'أمر جديد' }]
      };
      state.commands.unshift(cmd);
      logAudit(by, 'command.created', cmd.id);
      persist();
      return cmd;
    },

    setStatus(id, status, by = 'islam') {
      const cmd = state.commands.find(c => c.id === id);
      if (!cmd || !STATUS[status]) return null;
      const now = new Date().toISOString();
      const from = cmd.status;
      cmd.status = status;
      cmd.updatedAt = now;
      cmd.log.push({ at: now, by, action: 'status', detail: `${STATUS[from].label} ← ${STATUS[status].label}` });
      logAudit(by, 'command.status', id);
      persist();
      return cmd;
    },

    addUpdate(id, text, by = 'islam') {
      const cmd = state.commands.find(c => c.id === id);
      if (!cmd || !text.trim()) return null;
      const now = new Date().toISOString();
      const update = { id: uid(), by, text: text.trim(), at: now };
      cmd.updates.push(update);
      cmd.updatedAt = now;
      logAudit(by, 'command.update', id);
      persist();
      return update;
    },

    addMessage(text, from = 'islam') {
      if (!text.trim()) return null;
      const msg = { id: uid(), from, text: text.trim(), at: new Date().toISOString() };
      state.messages.push(msg);
      logAudit(from, 'message.sent', msg.id);
      persist();
      return msg;
    },

    setAgent(agentId, patch) {
      const agent = state.agents.find(a => a.id === agentId);
      if (!agent) return null;
      Object.assign(agent, patch, { updatedAt: new Date().toISOString() });
      persist();
      return agent;
    },

    exportJSON() {
      return JSON.stringify({ exportedAt: new Date().toISOString(), ...state }, null, 2);
    }
  };
})();
