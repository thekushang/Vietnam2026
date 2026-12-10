/* Important docs: password login, then decrypts the vouchers / e-visas in the browser.
   Files on the server are AES-256-GCM encrypted (see tools/lock_docs.py). */
(function () {
  const D = window.DOCS_DATA;
  const STORE = 'vn2026-docs-key';
  const mode = document.body.dataset.docs; // hub | vouchers | evisa
  const box = document.getElementById('docs');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fromB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const toB64 = b => btoa(String.fromCharCode.apply(null, new Uint8Array(b)));

  async function derive(pw) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: fromB64(D.salt), iterations: D.iter, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, true, ['decrypt']);
  }
  async function unseal(key, url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error('missing ' + url);
    const buf = new Uint8Array(await r.arrayBuffer());
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, key, buf.slice(12));
  }
  async function loadList(key) {
    return JSON.parse(new TextDecoder().decode(await unseal(key, D.list)));
  }
  function forget() { localStorage.removeItem(STORE); sessionStorage.removeItem(STORE); }
  async function savedKey() {
    const raw = localStorage.getItem(STORE) || sessionStorage.getItem(STORE);
    if (!raw) return null;
    try {
      const s = JSON.parse(raw);
      if (s.salt !== D.salt) { forget(); return null; } // documents were re-locked
      return await crypto.subtle.importKey('raw', fromB64(s.k), 'AES-GCM', false, ['decrypt']);
    } catch (e) { forget(); return null; }
  }

  function showLogin(msg) {
    box.innerHTML = '<form class="lock" autocomplete="on">' +
      '<div class="lk-ic" aria-hidden="true">🔒</div>' +
      '<h2>Password needed</h2>' +
      '<p>Hotel vouchers and e-visas are locked. Use the password shared in the family group.</p>' +
      '<input type="text" name="username" value="Vietnam 2026" autocomplete="username" hidden>' +
      '<input type="password" id="pw" autocomplete="current-password" placeholder="Password" required aria-label="Password">' +
      '<label class="rem"><input type="checkbox" id="rem" checked> Remember on this phone</label>' +
      '<button type="submit" id="go">Unlock</button>' +
      '<p class="err" id="err" role="alert">' + (msg || '') + '</p></form>';
    const f = box.querySelector('form'), pw = f.querySelector('#pw'), go = f.querySelector('#go'), err = f.querySelector('#err');
    if (!window.crypto || !crypto.subtle) { err.textContent = 'This browser can’t unlock files here. Open the site link in Safari or Chrome.'; go.disabled = true; return; }
    f.addEventListener('submit', async e => {
      e.preventDefault();
      go.disabled = true; go.textContent = 'Unlocking…'; err.textContent = '';
      try {
        const key = await derive(pw.value);
        const list = await loadList(key);
        const k = JSON.stringify({ salt: D.salt, k: toB64(await crypto.subtle.exportKey('raw', key)) });
        (f.querySelector('#rem').checked ? localStorage : sessionStorage).setItem(STORE, k);
        render(key, list);
      } catch (ex) {
        go.disabled = false; go.textContent = 'Unlock';
        err.textContent = ex instanceof TypeError || /missing/.test(ex.message) ? 'Couldn’t reach the files. Check your internet and try again.' : 'Wrong password. Try again.';
        pw.select();
      }
    });
    pw.focus();
  }

  // two buttons per document, filled in once the file is decrypted
  const btns = d => '<div class="acts" data-id="' + d.id + '" data-save="' + esc(d.save) + '">' +
    '<a class="b open" aria-disabled="true">Loading…</a><a class="b save" aria-disabled="true">Save</a></div>';

  function render(key, list) {
    const lockBtn = '<button type="button" class="lockout" id="lockout">🔒 Lock</button>';
    if (mode === 'hub') {
      const nv = list.evisa.reduce((n, g) => n + g.items.length, 0);
      box.innerHTML = '<div class="hubs">' +
        '<a class="hubcard" href="Vouchers.html"><i>🏨</i><b>Hotel vouchers</b><span>' + list.vouchers.length + ' vouchers · Hanoi to Ba Na Hills</span><em>Open ›</em></a>' +
        '<a class="hubcard" href="Evisa.html"><i>🛂</i><b>E-visas</b><span>' + nv + ' e-visas · by family</span><em>Open ›</em></a>' +
        '</div>' + lockBtn;
    } else if (mode === 'vouchers') {
      box.innerHTML = '<div class="docs">' + list.vouchers.map(v =>
        '<div class="doc"><div class="dh"><span class="city">' + esc(v.city) + '</span><span class="when">' + esc(v.when) + '</span></div>' +
        '<b class="t">' + esc(v.hotel) + '</b><p class="who">' + esc(v.who) + '</p>' + btns(v) + '</div>').join('') + '</div>' +
        '<p class="note">Saigon (27–30 Dec): no voucher added yet.</p>' + lockBtn;
    } else {
      box.innerHTML = list.evisa.map(g => '<section class="fam"><h2>' + esc(g.family) + '</h2><div class="people">' +
        g.items.map(p => '<div class="person"><b>' + esc(p.name) + '</b>' + btns(p) + '</div>').join('') + '</div></section>').join('') + lockBtn;
    }
    document.getElementById('lockout').addEventListener('click', () => { forget(); location.reload(); });
    fill(key);
  }

  // decrypt each file a few at a time and turn its buttons into real links
  async function fill(key) {
    const rows = Array.from(box.querySelectorAll('.acts'));
    const work = async row => {
      const [open, save] = row.querySelectorAll('a');
      try {
        const pdf = await unseal(key, 'docs/' + row.dataset.id + '.bin');
        const url = URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }));
        open.href = url; open.target = '_blank'; open.textContent = 'Open PDF';
        save.href = url; save.download = row.dataset.save;
        open.removeAttribute('aria-disabled'); save.removeAttribute('aria-disabled');
      } catch (e) {
        open.textContent = 'Offline: retry'; open.removeAttribute('aria-disabled'); open.href = '#';
        open.onclick = ev => { ev.preventDefault(); open.onclick = null; open.textContent = 'Loading…'; work(row); };
      }
    };
    let i = 0;
    const lane = async () => { while (i < rows.length) await work(rows[i++]); };
    await Promise.all([lane(), lane(), lane()]);
  }

  (async () => {
    const key = await savedKey();
    if (!key) return showLogin();
    try { render(key, await loadList(key)); }
    catch (e) {
      // offline with nothing cached: keep the saved key, just say so
      if (e instanceof TypeError || /missing/.test(e.message)) { box.innerHTML = '<p class="note">Couldn’t reach the files. Open this page once with internet, then it works offline. <a href="">Retry</a></p>'; return; }
      forget(); showLogin();
    }
  })();
})();
