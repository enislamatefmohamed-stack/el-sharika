/* المجلس — الواجهة */

(() => {
  const $ = sel => document.querySelector(sel);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  const TZ = 'Africa/Cairo';
  const timeFmt = new Intl.DateTimeFormat('ar-EG', { hour: 'numeric', minute: '2-digit', timeZone: TZ });
  const dayFmt = new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ });
  const shortFmt = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', timeZone: TZ });

  function fmtTime(iso) { return iso ? timeFmt.format(new Date(iso)) : ''; }
  function fmtDay(iso) { return iso ? dayFmt.format(new Date(iso)) : ''; }
  function fmtWhen(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    const today = new Date();
    const sameDay = d.toDateString() === today.toDateString();
    const yest = new Date(today); yest.setDate(today.getDate() - 1);
    if (sameDay) return 'اليوم ' + fmtTime(iso);
    if (d.toDateString() === yest.toDateString()) return 'أمس ' + fmtTime(iso);
    return shortFmt.format(d) + ' · ' + fmtTime(iso);
  }
  function dayKey(iso) { return new Date(iso).toDateString(); }

  let filter = 'all';
  let activeView = 'commands';
  let statusTargetId = null;

  /* ---------------- toast ---------------- */
  let toastEl = null, toastTimer = null;
  function toast(msg) {
    if (!toastEl) { toastEl = el('div', 'toast'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg;
    requestAnimationFrame(() => toastEl.classList.add('show'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  /* ---------------- commands ---------------- */
  function renderCommands() {
    const list = $('#commandList');
    list.innerHTML = '';
    const all = Store.commands();
    const shown = filter === 'all' ? all : all.filter(c => c.status === filter);
    $('#commandsEmpty').hidden = shown.length > 0;
    if (!shown.length) {
      $('#commandsEmpty').textContent = filter === 'all'
        ? 'لسه مفيش أوامر. اكتب أول أمر فوق وابدأ.'
        : 'مفيش أوامر بالحالة دي.';
      return;
    }
    shown.forEach(cmd => list.appendChild(commandCard(cmd)));
  }

  function commandCard(cmd) {
    const card = el('article', 'cmd');
    card.dataset.id = cmd.id;

    const top = el('div', 'cmd-top');
    const status = el('button', 'status ' + Store.STATUS[cmd.status].cls, Store.STATUS[cmd.status].label);
    status.dataset.action = 'status';
    status.setAttribute('aria-label', 'تغيير حالة الأمر');
    top.appendChild(status);
    top.appendChild(el('span', 'time', fmtWhen(cmd.createdAt)));
    card.appendChild(top);

    card.appendChild(el('p', 'cmd-text', cmd.text));

    const meta = el('div', 'cmd-meta');
    const person = Store.PEOPLE[cmd.assignee] || Store.PEOPLE.adam;
    const av = el('span', 'avatar ' + cmd.assignee, person.short);
    meta.appendChild(av);
    meta.appendChild(el('span', null, 'لـ ' + person.name));
    card.appendChild(meta);

    const updates = el('div', 'updates');
    cmd.updates.forEach(u => updates.appendChild(updateRow(u)));
    cmd.log.filter(l => l.action === 'status').forEach(l => {
      const who = Store.PEOPLE[l.by] ? Store.PEOPLE[l.by].name : l.by;
      const sys = el('div', 'sys', `${who} غيّر الحالة: ${l.detail} · ${fmtWhen(l.at)}`);
      updates.appendChild(sys);
    });
    card.appendChild(updates);

    const actions = el('div', 'cmd-actions');
    const addBtn = el('button', 'mini', 'إضافة تحديث');
    addBtn.dataset.action = 'toggle-update';
    actions.appendChild(addBtn);
    card.appendChild(actions);

    const form = el('div', 'update-form');
    const ta = el('textarea');
    ta.rows = 2;
    ta.placeholder = 'إيه اللي اتعمل؟';
    const row = el('div', 'row');
    const send = el('button', 'btn primary', 'حفظ');
    send.dataset.action = 'save-update';
    row.appendChild(send);
    form.appendChild(ta);
    form.appendChild(row);
    card.appendChild(form);

    return card;
  }

  function updateRow(u) {
    const wrap = el('div', 'update');
    const person = Store.PEOPLE[u.by] || { name: u.by, short: '؟' };
    wrap.appendChild(el('span', 'avatar ' + u.by, person.short));
    const body = el('div', 'update-body');
    const head = el('div', 'update-head');
    head.appendChild(el('b', null, person.name));
    head.appendChild(el('span', null, '· ' + fmtWhen(u.at)));
    body.appendChild(head);
    body.appendChild(el('div', 'update-text', u.text));
    wrap.appendChild(body);
    return wrap;
  }

  $('#commandForm').addEventListener('submit', e => {
    e.preventDefault();
    const ta = $('#commandText');
    const text = ta.value.trim();
    if (!text) { ta.focus(); return; }
    const cmd = Store.addCommand(text, $('#commandAssignee').value, 'islam');
    ta.value = '';
    filter = 'all';
    document.querySelectorAll('#filters .chip').forEach(c => c.classList.toggle('active', c.dataset.filter === 'all'));
    renderCommands();
    toast('الأمر اتسجل — ' + Store.STATUS[cmd.status].label);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  $('#filters').addEventListener('click', e => {
    const btn = e.target.closest('.chip');
    if (!btn) return;
    filter = btn.dataset.filter;
    document.querySelectorAll('#filters .chip').forEach(c => c.classList.toggle('active', c === btn));
    renderCommands();
  });

  $('#commandList').addEventListener('click', e => {
    const card = e.target.closest('.cmd');
    if (!card) return;
    const id = card.dataset.id;
    const action = e.target.closest('[data-action]')?.dataset.action;

    if (action === 'status') { openStatusSheet(id); return; }

    if (action === 'toggle-update') {
      const form = card.querySelector('.update-form');
      form.classList.toggle('open');
      if (form.classList.contains('open')) form.querySelector('textarea').focus();
      return;
    }

    if (action === 'save-update') {
      const form = card.querySelector('.update-form');
      const ta = form.querySelector('textarea');
      if (!ta.value.trim()) { ta.focus(); return; }
      Store.addUpdate(id, ta.value, 'islam');
      renderCommands();
      toast('التحديث اتسجل');
    }
  });

  /* ---------------- status sheet ---------------- */
  function openStatusSheet(id) {
    statusTargetId = id;
    const cmd = Store.commands().find(c => c.id === id);
    const opts = $('#statusOptions');
    opts.innerHTML = '';
    Object.entries(Store.STATUS).forEach(([key, s]) => {
      const b = el('button', key === cmd.status ? 'current' : '');
      const left = el('span', 'status ' + s.cls, s.label);
      b.appendChild(left);
      if (key === cmd.status) b.appendChild(el('span', null, '✓'));
      b.addEventListener('click', () => {
        Store.setStatus(id, key, 'islam');
        closeSheet();
        renderCommands();
        toast('الحالة بقت: ' + s.label);
      });
      opts.appendChild(b);
    });
    $('#statusSheet').hidden = false;
  }
  function closeSheet() { $('#statusSheet').hidden = true; statusTargetId = null; }
  $('#statusCancel').addEventListener('click', closeSheet);
  $('#statusSheet').addEventListener('click', e => { if (e.target.id === 'statusSheet') closeSheet(); });

  /* ---------------- chat ---------------- */
  function renderChat() {
    const list = $('#chatList');
    list.innerHTML = '';
    const msgs = Store.messages();
    $('#chatEmpty').hidden = msgs.length > 0;
    let lastDay = null;
    msgs.forEach(m => {
      const k = dayKey(m.at);
      if (k !== lastDay) {
        list.appendChild(el('div', 'daysep', fmtDay(m.at)));
        lastDay = k;
      }
      const wrap = el('div', 'msg ' + (m.from === 'islam' ? 'mine' : m.from));
      if (m.from !== 'islam') {
        const who = Store.PEOPLE[m.from]?.name || m.from;
        wrap.appendChild(el('div', 'who', who));
      }
      wrap.appendChild(el('div', 'bubble', m.text));
      wrap.appendChild(el('div', 'stamp', fmtTime(m.at)));
      list.appendChild(wrap);
    });
    const scroller = $('#chatScroll');
    scroller.scrollTop = scroller.scrollHeight;
  }

  $('#chatForm').addEventListener('submit', e => {
    e.preventDefault();
    const ta = $('#chatText');
    if (!ta.value.trim()) { ta.focus(); return; }
    Store.addMessage(ta.value, 'islam');
    ta.value = '';
    ta.style.height = 'auto';
    renderChat();
  });

  $('#chatText').addEventListener('input', e => {
    const ta = e.target;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 120) + 'px';
  });

  $('#chatText').addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      $('#chatForm').requestSubmit();
    }
  });

  /* ---------------- agents ---------------- */
  const STATE_LABEL = { idle: 'جاهز', working: 'شغال', waiting: 'مستني', done: 'خلص' };

  function renderAgents() {
    const agents = Store.agents();
    const directors = agents.filter(a => a.kind === 'director');
    const company = agents.filter(a => a.kind !== 'director');

    const dWrap = $('#directorList');
    dWrap.innerHTML = '';
    directors.forEach(a => {
      const card = el('article', 'director');
      const top = el('div', 'top');
      top.appendChild(el('span', 'avatar big ' + a.id, Store.PEOPLE[a.id]?.short || a.name[0]));
      const nameWrap = el('div');
      nameWrap.appendChild(el('h3', null, a.name));
      nameWrap.appendChild(el('div', 'role', a.role));
      top.appendChild(nameWrap);
      card.appendChild(top);
      card.appendChild(el('p', 'note', a.note || 'مفيش تحديث لسه.'));
      const foot = el('div', 'foot');
      foot.appendChild(el('span', 'state ' + (a.status || 'idle'), STATE_LABEL[a.status] || 'جاهز'));
      foot.appendChild(el('span', 'time', a.updatedAt ? fmtWhen(a.updatedAt) : '—'));
      card.appendChild(foot);
      dWrap.appendChild(card);
    });

    const aWrap = $('#agentList');
    aWrap.innerHTML = '';
    company.forEach(a => {
      const row = el('div', 'agent');
      row.appendChild(el('span', 'avatar ' + (a.kind === 'director' ? a.id : 'adam'), (a.name || '؟')[0]));
      const info = el('div', 'info');
      info.appendChild(el('div', 'name', a.name));
      info.appendChild(el('div', 'job', a.note || a.role || ''));
      row.appendChild(info);
      row.appendChild(el('span', 'state ' + (a.status || 'idle'), STATE_LABEL[a.status] || 'جاهز'));
      aWrap.appendChild(row);
    });
  }

  /* ---------------- views ---------------- */
  function show(view) {
    activeView = view;
    ['commands', 'chat', 'agents'].forEach(v => {
      $('#view-' + v).hidden = v !== view;
    });
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.view === view));
    if (view === 'chat') renderChat();
    if (view === 'agents') renderAgents();
    window.scrollTo({ top: 0 });
  }

  $('#tabbar').addEventListener('click', e => {
    const tab = e.target.closest('.tab');
    if (tab) show(tab.dataset.view);
  });

  /* ---------------- sync badge ---------------- */
  function renderSync() {
    const badge = $('#syncBadge');
    const online = Store.mode === 'firestore';
    badge.classList.toggle('online', online);
    $('#syncText').textContent = online ? 'متزامن' : 'محلي';
    badge.title = online ? 'البيانات متزامنة مع Firebase' : 'البيانات على الجهاز ده لحد ما نربط Firebase';
  }

  /* ---------------- demo data (بس مع ?demo=1) ---------------- */
  function seedDemo() {
    if (Store.commands().length || Store.messages().length) return;
    const now = Date.now();
    const iso = ms => new Date(ms).toISOString();
    const c1 = Store.addCommand('نزّل ٣ مقالات الأسبوع الجاي وابعتلي العناوين قبل النشر', 'adam');
    Store.addUpdate(c1.id, 'كتبت العناوين التلاتة وجهزت الصور، محتاج موافقتك قبل النشر.', 'adam');
    Store.setStatus(c1.id, 'waiting', 'adam');
    const c2 = Store.addCommand('راجع صفحة الوكلاء على الموقع وقوللي فيه إيه ناقص', 'both');
    Store.setStatus(c2.id, 'working', 'aser');
    Store.addUpdate(c2.id, 'بمر على الصفحة وكتبت ملاحظتين: صورة ناقصة لوكيلين، وزرار مش شغال.', 'aser');
    Store.addCommand('جهز خطة فيسبوك لشهر فبراير', 'aser');
    Store.addMessage('الخطة وصلت للمراجعة، ابعتلي رأيك.', 'adam');
    Store.addMessage('تمام، هراجعها بالليل وأرد عليك.', 'islam');
    Store.addMessage('أنا خلصت مراجعة الصفحة، فاضل بس الصور.', 'aser');
    Store.setAgent('adam', { status: 'working', note: 'شغال على مقالات الأسبوع الجاي.' });
    Store.setAgent('aser', { status: 'working', note: 'بيراجع صفحة الوكلاء على الموقع.' });
    Store.setAgent('sara', { status: 'working', note: '٣ مقالات قيد الكتابة.' });
    void now; void iso;
  }

  /* ---------------- boot ---------------- */
  const params = new URLSearchParams(location.search);
  if (params.get('demo') === '1') {
    seedDemo();
    const banner = el('div', 'sys', 'وضع تجربة — البيانات دي أمثلة للعرض بس، وبتتمسح بتحديث الصفحة من غير ?demo=1');
    banner.style.margin = '0 14px 10px';
    $('#main').prepend(banner);
  }

  renderSync();
  renderCommands();
  renderAgents();
  show('commands');

  Store.subscribe(() => {
    renderSync();
    if (activeView === 'commands') renderCommands();
    if (activeView === 'agents') renderAgents();
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }
})();
