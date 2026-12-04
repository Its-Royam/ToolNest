/* Register, log in, account page and contact form */
(function () {
  const { $, $$ } = TN;
  const box = $('#form-error');
  const message = (text, ok) => { if (!box) return TN.toast(text, !ok); box.textContent = text; box.className = 'alert py-2 ' + (ok ? 'alert-success' : 'alert-danger'); box.hidden = false; };
  const need = () => { if (!TN.db) { message('The database is not connected yet. Add your values to assets/js/config.js.'); return false; } return true; };
  const v = id => $('#' + id).value.trim();

  function onSubmit(id, handler) {
    const form = $('#' + id);
    if (!form) return;
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!need()) return;
      const button = form.querySelector('button');
      button.disabled = true;
      try { await handler(form); }
      catch (err) { message(err.message || 'Something went wrong.'); }
      button.disabled = false;
    });
  }

  onSubmit('register-form', async () => {
    if ($('#password').value !== $('#confirm').value) return message('The two passwords do not match.');
    const { data, error } = await TN.db.auth.signUp({ email: v('email'), password: $('#password').value, options: { data: { name: v('name') } } });
    if (error) throw error;
    if (data.session) location.href = '/my-account.html';
    else message('Account created. Check your email to confirm it, then log in.', true);
  });

  onSubmit('login-form', async () => {
    const { error } = await TN.db.auth.signInWithPassword({ email: v('email'), password: $('#password').value });
    if (error) throw error;
    location.href = '/my-account.html';
  });

  onSubmit('contact-form', async form => {
    if (v('website')) return;                       // hidden spam trap
    const { error } = await TN.db.from('contact_messages').insert({ name: v('name'), email: v('email'), message: v('message') });
    if (error) throw new Error('Your message could not be sent.');
    form.reset();
    message('Thank you. Your message has been received.', true);
  });

  if ($('#logout')) TN.ready.then(async () => {
    if (!TN.user) { location.replace('/login.html'); return; }
    $('#hello').textContent = 'Hello, ' + (TN.user.user_metadata?.name || 'there');
    $('#who').textContent = TN.user.email;
    for (const node of $$('[data-count]')) {
      const { count, error } = await TN.db.from(node.dataset.count).select('*', { count: 'exact', head: true });
      node.textContent = error ? '!' : count;
    }
    $('#logout').onclick = async () => { try { await TN.db.auth.signOut({ scope: 'local' }); } catch (e) { /* ignore */ } try { Object.keys(localStorage).filter(k => k.startsWith('sb-')).forEach(k => localStorage.removeItem(k)); } catch (e) { /* ignore */ } location.href = '/'; };
    $('#delete-account').onclick = async () => {
      if (!confirm('Delete your account and all saved data permanently?')) return;
      const { error } = await TN.db.rpc('delete_my_account');
      if (error) return TN.toast(error.message, true);
      await TN.db.auth.signOut({ scope: 'local' });
      location.href = '/index.html';
    };
  });
})();
