/* Shared helpers used by every page */
(function () {
  const TN = window.TN;

  TN.$ = (s, root = document) => root.querySelector(s);
  TN.$$ = (s, root = document) => [...root.querySelectorAll(s)];

  // Create elements safely (user text is never treated as HTML)
  TN.el = (tag, attrs = {}, ...children) => {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else if (v !== null && v !== false) node.setAttribute(k, v === true ? '' : v);
    }
    node.append(...children.filter(c => c !== null && c !== undefined));
    return node;
  };

  // Local date as YYYY-MM-DD
  TN.date = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  TN.daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return TN.date(d); };
  TN.niceDate = s => new Date(s + 'T00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  TN.money = n => Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });

  let toastTimer;
  TN.toast = (msg, isError) => {
    const t = TN.$('#toast');
    t.textContent = msg;
    t.className = 'tn-toast show' + (isError ? ' error' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.className = 'tn-toast'; }, 3200);
  };

  // Browser storage that never crashes the page
  TN.local = {
    get(key, fallback = []) { try { return JSON.parse(localStorage.getItem('tn_' + key)) ?? fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem('tn_' + key, JSON.stringify(value)); return true; } catch { TN.toast('This browser could not save the data.', true); return false; } }
  };

  const cfg = window.TN_CONFIG || {};
  let client = null;
  try { if (cfg.SUPABASE_URL && cfg.SUPABASE_KEY) client = supabase.createClient(cfg.SUPABASE_URL.trim(), cfg.SUPABASE_KEY.trim()); }
  catch (err) { console.warn('Check assets/js/config.js', err); }
  TN.db = client;
  TN.user = null;

  // Finds out who is logged in, then updates the menu and notes
  TN.ready = (async () => {
    if (!client) return;
    try {
      const { data } = await client.auth.getSession();
      TN.user = data.session?.user || null;
    } catch { return; }
    if (!TN.user) return;
    TN.loggedIn = true;
    TN.userId = TN.user.id;
    TN.$$('[data-auth-link]').forEach(a => { a.textContent = 'My account'; a.href = '/my-account.html'; });
    TN.$$('[data-auth-link]').forEach(a => {
      const li = a.closest('li');
      if (!li || li.parentNode.querySelector('[data-logout-link]')) return;
      const out = document.createElement('li');
      out.className = 'nav-item';
      out.innerHTML = '<button type="button" class="btn btn-outline-tn btn-sm ms-lg-2 mt-2 mt-lg-0" data-logout-link>Log out</button>';
      li.after(out);
      out.querySelector('button').addEventListener('click', async () => {
        try { await client.auth.signOut({ scope: 'local' }); } catch (e) { /* ignore */ }
        try { Object.keys(localStorage).filter(k => k.startsWith('sb-')).forEach(k => localStorage.removeItem(k)); } catch (e) { /* ignore */ }
        location.href = '/';
      });
    });
    TN.$$('.save-note').forEach(p => { p.textContent = 'You are logged in. Saved items are stored in your account.'; });
  })();

  const check = ({ data, error }) => { if (error) throw new Error(error.message || 'Something went wrong.'); return data; };
  const tables = { invoices: ['invoices', 'invoice_date'], budgets: ['budgets', 'budget_month'], habits: ['habits', 'entry_date'],
    appointments: ['appointments', 'appt_date'], gifts: ['gift_items', 'id'] };

  /*
   * TN.store(type) gives list / save / remove.
   * Logged in  -> Supabase database (Row Level Security keeps users separate)
   * Guest      -> this browser only
   * uniqueKey: saving the same date or month again replaces the old entry.
   */
  TN.store = (type, uniqueKey) => ({
    async list() {
      await TN.ready;
      if (!TN.loggedIn) return TN.local.get(type);
      const [table, order] = tables[type];
      return check(await client.from(table).select('*').order(order, { ascending: false }).limit(500));
    },
    async save(item) {
      await TN.ready;
      if (TN.loggedIn) {
        const query = client.from(tables[type][0]);
        return check(uniqueKey ? await query.upsert(item, { onConflict: 'user_id,' + uniqueKey }) : await query.insert(item));
      }
      let items = TN.local.get(type);
      if (uniqueKey) items = items.filter(i => i[uniqueKey] !== item[uniqueKey]);
      items.push({ ...item, id: Date.now() });
      if (!TN.local.set(type, items)) throw new Error('Could not save in this browser.');
    },
    async remove(id) {
      await TN.ready;
      if (TN.loggedIn) return check(await client.from(tables[type][0]).delete().eq('id', id));
      TN.local.set(type, TN.local.get(type).filter(i => String(i.id) !== String(id)));
    }
  });

  // Run an action and show any error as a message
  TN.run = async (fn, successMsg) => {
    try { await fn(); if (successMsg) TN.toast(successMsg); }
    catch (err) { TN.toast(err.message || 'Something went wrong.', true); }
  };

  // <li> with a delete button
  TN.row = (content, onDelete) => TN.el('li', {}, TN.el('div', {}, ...content),
    TN.el('button', { type: 'button', class: 'btn-del', onclick: () => { if (confirm('Delete this item?')) onDelete(); } }, 'Delete'));

  /* ---------- Appointment reminders (work on any page while the site is open) ---------- */
  const settingsKey = () => 'remind_' + TN.userId, firedKey = () => 'fired_' + TN.userId;
  TN.reminder = {
    get: () => TN.local.get(settingsKey(), { on: false, leads: [1440, 60, 0] }),
    set: s => TN.local.set(settingsKey(), s),
    beep() {
      try {
        const ctx = new AudioContext(), osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.frequency.value = 880; gain.gain.value = 0.08;
        osc.connect(gain).connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + 0.35);
      } catch { /* sound is optional */ }
    },
    // On-screen alert always; system notification too when the browser allows it
    show(title, body) {
      let area = TN.$('#reminders');
      if (!area) document.body.append(area = TN.el('div', { id: 'reminders', class: 'tn-reminders', 'aria-live': 'assertive' }));
      const card = TN.el('div', { class: 'tn-reminder', role: 'alert' }, TN.el('strong', {}, '🔔 ' + title), TN.el('div', {}, body),
        TN.el('button', { type: 'button', class: 'btn btn-tn btn-sm mt-2', onclick: () => card.remove() }, 'OK'));
      area.append(card);
      this.beep();
      try { if (window.Notification && Notification.permission === 'granted') new Notification(title, { body, icon: TN.base + '/assets/img/favicon.svg' }); }
      catch { /* some phone browsers do not allow this; the on-screen alert is enough */ }
    },
    async check() {
      await TN.ready;
      const settings = this.get();
      if (!settings.on) return;
      let list;
      try { list = await TN.store('appointments').list(); } catch { return; }
      const fired = TN.local.get(firedKey());
      let changed = false;
      for (const a of list) {
        const time = a.appt_time.slice(0, 5);
        const minutes = (new Date(`${a.appt_date}T${time}`) - Date.now()) / 60000;
        if (minutes < -10) continue;                       // long past
        const due = settings.leads.filter(l => minutes <= l);
        const keys = due.map(l => `${a.id}|${a.appt_date}|${time}|${l}`).filter(k => !fired.includes(k));
        if (!keys.length) continue;
        // one message even if several reminder times were passed together
        if (keys.some(k => k.endsWith('|' + Math.min(...due)))) {
          this.show('Appointment reminder', `${a.doctor}: ${TN.niceDate(a.appt_date)} at ${time}`);
        }
        fired.push(...keys);
        changed = true;
      }
      if (changed) TN.local.set(firedKey(), fired.slice(-300));
    }
  };
  setTimeout(() => TN.reminder.check(), 800);
  setInterval(() => TN.reminder.check(), 20000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) TN.reminder.check(); });

  // Live search on the home page
  const q = TN.$('#q'), box = TN.$('#suggest'), index = TN.$('#tool-index');
  if (q && box && index) {
    const tools = JSON.parse(index.textContent);
    q.addEventListener('input', () => {
      const words = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
      box.replaceChildren();
      if (!words.length) return;
      const hits = tools.filter(t => words.every(w => t.words.includes(w))).slice(0, 6);
      box.append(...(hits.length ? hits.map(t => TN.el('a', { href: t.url }, t.name)) : [TN.el('span', {}, 'No matching tool')]));
    });
    document.addEventListener('click', e => { if (!e.target.closest('.search-box')) box.replaceChildren(); });
    q.addEventListener('keydown', e => { if (e.key === 'Escape') box.replaceChildren(); });
  }
})();
