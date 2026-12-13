// «Мій запис» (site/my-booking.html): code + last 4 phone digits → POST /api/my-booking → the booking.
// The code can come in the address after # (never sent to the server or to other sites). Data is shown with
// textContent only.
(function () {
  const $ = (id) => document.getElementById(id);
  const form = $('mb-form');
  if (!form) return;
  const code = $('mb-code'), phone = $('mb-phone'), btn = $('mb-submit'), err = $('mb-error');
  const fromHash = decodeURIComponent(location.hash.slice(1) || '').trim().toUpperCase();
  if (/^[A-HJ-NP-Z2-9]{4,6}(-\d{1,3})?$/.test(fromHash)) { code.value = fromHash; phone.focus(); }

  const months = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
  const days = ['неділя', 'понеділок', 'вівторок', 'середа', 'четвер', "п’ятниця", 'субота'];
  const dateText = (iso) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return iso || '';
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12));
    return `${+m[3]} ${months[+m[2] - 1]} ${m[1]} (${days[d.getUTCDay()]})`;
  };
  const money = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' грн';
  const showError = (text) => { err.textContent = text; err.hidden = !text; };

  function render(b) {
    $('mb-r-code').textContent = b.code;
    const st = $('mb-r-status');
    st.textContent = b.statusText;
    st.className = 'mb-status s-' + String(b.status).replace(/[^a-z_]/g, '');
    // «Результат готовий» (12.12.2026): only the state of the result after a done visit, never its content.
    const res = $('mb-r-result'), r = b.result && typeof b.result === 'object' ? b.result : null;
    res.hidden = !r;
    res.textContent = r ? r.text + (r.progress ? ` (${r.progress})` : '') : '';
    res.className = 'mb-status mb-res' + (r ? ' r-' + String(r.state).replace(/[^a-z]/g, '') : '');
    $('mb-r-hint').textContent = (r && r.hint) || b.statusHint || '';
    $('mb-r-date').textContent = dateText(b.date);
    $('mb-r-time').textContent = b.time || '—';
    const ul = $('mb-r-items');
    ul.replaceChildren(...(b.items || []).map((t) => { const li = document.createElement('li'); li.textContent = t; return li; }));
    $('mb-r-total').textContent = b.military ? 'безкоштовно (військовослужбовцю)' : money(b.total || 0);
    $('mb-result').hidden = false;
    const memo = $('mb-memo-list');
    memo.replaceChildren();
    for (const m of b.memo || []) {
      const h = document.createElement('h3'); h.textContent = m.title; memo.append(h);
      if (m.text) { const p = document.createElement('p'); p.textContent = m.text; memo.append(p); }
      if (m.link && /^\/[a-z0-9/._#-]*$/i.test(m.link.href)) {
        const p = document.createElement('p'), a = document.createElement('a');
        a.href = m.link.href; a.textContent = m.link.text + ' →'; p.append(a); memo.append(p);
      }
    }
    $('mb-memo').hidden = !(b.memo || []).length;
    $('mb-result').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const c = code.value.trim().toUpperCase().replace(/^№\s*/, '');
    const p = phone.value.replace(/\D/g, '');
    if (!c) { showError('Введіть код заявки.'); code.focus(); return; }
    if (p.length !== 4) { showError('Введіть останні 4 цифри телефону.'); phone.focus(); return; }
    showError(''); btn.disabled = true; btn.textContent = 'Шукаємо…';
    $('mb-result').hidden = true; $('mb-memo').hidden = true;
    try {
      const r = await fetch('/api/my-booking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: c, phone4: p }), cache: 'no-store' });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.booking) render(d.booking);
      else if (r.status === 429) showError('Забагато спроб. Спробуйте через годину або зателефонуйте у відділення.');
      else if (r.status === 503) showError('Сервер відділення зараз недоступний. Спробуйте пізніше або зателефонуйте.');
      else showError(d.message || 'Заявку не знайдено. Перевірте код заявки й останні 4 цифри телефону.');
    } catch {
      showError('Немає зв’язку. Перевірте інтернет і спробуйте ще раз.');
    } finally {
      btn.disabled = false; btn.textContent = 'Показати запис';
    }
  });
})();
