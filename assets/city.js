/* Renders a city guide page from window.CITY */
(function () {
  const CITIES = [
    { file: 'Hanoi.html', name: 'Hanoi', img: 'images/hanoi_lake.jpg', when: '15–17 & 19–20 Dec' },
    { file: 'Sapa.html', name: 'Sapa', img: 'images/sapa_fansipan.jpg', when: '17–19 Dec' },
    { file: 'PhuQuoc.html', name: 'Phu Quoc', img: 'images/pq_cable.jpg', when: '20–23 Dec' },
    { file: 'DaNang_HoiAn.html', name: 'Da Nang & Hoi An', img: 'images/hoian.jpg', when: '23–26 Dec' },
    { file: 'BaNaHills.html', name: 'Ba Na Hills', img: 'images/bana_bridge.jpg', when: '26–27 Dec' },
    { file: 'Saigon.html', name: 'Saigon', img: 'images/sg_skyline.jpg', when: '27–30 Dec' },
    { file: 'Flights.html', name: 'Flights', img: 'images/pq_beach.jpg', when: 'All flights, by date and family' },
    { file: 'Phrasebook.html', name: 'Phrases', img: 'images/hanoi_hat.jpg', when: 'Show-and-tell cards in Vietnamese' },
    { file: 'Tools.html', name: 'Tools', img: 'images/sg_benthanh.jpg', when: 'Converter, weather, cash & SIM' },
    { file: 'Docs.html', name: 'Important docs', img: 'images/pq_island.jpg', when: 'Hotel vouchers & e-visas (password)' }
  ];

  // save the site for offline use (works on the published https site; ignored on local files)
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
  window.VN_CITIES = CITIES;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const recBadge = it => it.rec ? '<span class="recbadge">⭐ Recommended by ' + esc(it.rec) + '</span>' : '';
  const gmaps = (q) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);

  // ---------- shared top bar ----------
  window.renderTopbar = function (current) {
    const bar = document.createElement('header');
    bar.className = 'topbar';
    bar.innerHTML = '<div class="wrap"><a class="brand" href="Vietnam_Trip_Things_To_Do.html"><span class="star">★</span>Vietnam 2026</a><nav class="citynav">' +
      CITIES.map(c => '<a href="' + c.file + '"' + (c.file === current ? ' class="on"' : '') + '>' + c.name + '</a>').join('') + '</nav></div>';
    // phone menu: a ☰ button that opens a list of every page
    const here = CITIES.find(c => c.file === current);
    const items = [{ file: 'Vietnam_Trip_Things_To_Do.html', name: 'Trip overview', img: 'images/bana_bridge.jpg', when: 'The whole route on one page' }].concat(CITIES);
    const isHome = !here;
    const btn = document.createElement('button');
    btn.className = 'menubtn'; btn.type = 'button';
    btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'menupanel');
    btn.innerHTML = '<span class="ham" aria-hidden="true"><i></i><i></i><i></i></span><span>Menu</span>';
    const panel = document.createElement('nav');
    panel.className = 'menupanel'; panel.id = 'menupanel'; panel.hidden = true;
    panel.innerHTML = '<div class="mp-title">Go to page</div>' + items.map((c, i) => {
      const on = c.file === current || (isHome && i === 0);
      return '<a href="' + c.file + '"' + (on ? ' class="on" aria-current="page"' : '') + '><img src="' + c.img + '" alt=""><span><b>' + c.name + '</b><small>' + c.when + '</small></span>' + (on ? '<em>You are here</em>' : '<em>›</em>') + '</a>';
    }).join('');
    bar.querySelector('.wrap').appendChild(btn);
    bar.appendChild(panel);
    const close = () => { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); btn.classList.remove('open'); };
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const open = panel.hidden;
      panel.hidden = !open; btn.setAttribute('aria-expanded', String(open)); btn.classList.toggle('open', open);
    });
    document.addEventListener('click', e => { if (!panel.hidden && !panel.contains(e.target)) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    document.body.prepend(bar);
  };

  // Adds the Esri light-grey basemap. If tiles can't load (e.g. a host that blocks
  // external images), removes them and shows a plain background with a note.
  window.addBasemap = function (map, el) {
    const esri = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/';
    const base = L.tileLayer(esri + 'World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', { maxNativeZoom: 16, maxZoom: 18, attribution: 'Tiles © Esri — Esri, HERE, Garmin, OpenStreetMap contributors' }).addTo(map);
    const ref = L.tileLayer(esri + 'World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}', { maxNativeZoom: 16, maxZoom: 18 }).addTo(map);
    let failed = false;
    base.on('tileerror', () => {
      if (failed) return; failed = true;
      map.removeLayer(base); map.removeLayer(ref);
      el.classList.add('nobase');
      const n = document.createElement('div');
      n.className = 'nobase-note';
      n.textContent = 'Street map unavailable here. Pins show where things are relative to each other. Tap ↗ for Google Maps.';
      el.appendChild(n);
    });
  };

  window.setupReveal = function () {
    const els = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -40px 0px' });
    els.forEach(e => io.observe(e));
  };

  window.renderCity = function () {
    const C = window.CITY;
    const root = document.getElementById('app');
    const me = CITIES.findIndex(c => c.file === C.file);
    renderTopbar(C.file);

    // defaults per type
    const TYPES = {
      tour: { prefix: 'G', color: '#0f766e', title: 'Tour stops', kicker: 'Included in your tour', heading: 'Guided tour stops' },
      todo: { prefix: 'T', color: '#1d5fa8', title: 'Things to do', kicker: 'In your free time', heading: 'Things to do' },
      shop: { prefix: 'S', color: '#c62828', title: 'Shopping', kicker: 'Shopping', heading: 'Where to shop' },
      spa: { prefix: 'M', color: '#8e24aa', title: 'Massage', kicker: 'Massage & spa', heading: 'Relax & recharge' },
      indian: { prefix: 'I', color: '#e65100', title: 'Indian food', kicker: 'Indian & veg-friendly', heading: 'Indian restaurants' },
      cafe: { prefix: 'C', color: '#6d4c41', title: 'Cafés', kicker: 'Coffee culture', heading: 'Cafés worth the stop' },
      extra: { prefix: 'E', color: '#0e7490', title: 'Paid extras', kicker: 'At your own cost', heading: 'Worth paying for' },
      food: { prefix: 'F', color: '#e65100', title: 'Food', kicker: 'Eating on the hill', heading: 'Where to eat' },
      lunch: { prefix: 'L', color: '#15803d', title: 'Lunch stops', kicker: 'Lunch is not included in the tour', heading: 'Lunch & dinner near the tour' },
      adventure: { prefix: 'A', color: '#db2777', title: 'Adventures', kicker: 'Adventure & thrills', heading: 'Adventure activities' }
    };
    const ORDER = ['tour', 'adventure', 'lunch', 'food', 'extra', 'todo', 'shop', 'spa', 'indian', 'cafe'];
    C.groups.sort((x, y) => ORDER.indexOf(x.type) - ORDER.indexOf(y.type));
    C.groups.forEach(g => { const d = TYPES[g.type] || {}; for (const k in d) if (g[k] == null) g[k] = d[k]; if (!g.key) g.key = g.type; });
    // codes
    C.groups.forEach(g => g.items.forEach((it, i) => { it.code = g.prefix + (i + 1); it.color = g.color; }));
    const city = C.mapsSuffix || C.name;
    const q = it => it.q || (it.name + ', ' + (it.address || '') + ', ' + city);

    let h = '';
    // hero
    h += '<div class="hero"><img class="bg" src="' + C.hero + '" alt="">' +
      '<div class="wrap"><div class="eyebrow">' + esc(C.days) + ' · ' + esc(C.dates) + '</div><h1>' + esc(C.name) + '</h1>' +
      '<p class="lead">' + esc(C.tagline) + '</p><div class="chips">' +
      '<a class="chip" target="_blank" href="' + gmaps(C.hotel.name + ', ' + C.hotel.address) + '">🏨 ' + esc(C.hotel.name) + '</a>' +
      '<span class="chip">🌡️ ' + esc(C.temp) + '</span>' + (C.chips || []).map(c => '<span class="chip">' + esc(c) + '</span>').join('') +
      '</div></div><span class="credit">Photo: Wikimedia Commons</span></div>';

    // section nav
    const secs = [['plan', 'Tour days']].concat(C.costs ? [['costs', 'Included / extra']] : [], [['mapsec', 'Map']]).concat(C.groups.filter(g => !g.hideSection).map(g => [g.key, g.title]), [['tips', 'Tips']]);
    h += '<nav class="secnav" aria-label="On this page"><button class="secbtn" type="button" aria-expanded="false" aria-controls="seclist"><span>On this page</span><b>' + esc(secs[0][1]) + '</b><i aria-hidden="true">▾</i></button><div class="wrap" id="seclist">' + secs.map(s => '<a href="#' + s[0] + '">' + esc(s[1]) + '</a>').join('') + '</div></nav>';
    h += '<main class="wrap">';

    // alerts
    if (C.alerts && C.alerts.length) {
      h += '<div class="alerts">' + C.alerts.map(a => '<div class="alert' + (a.level === 'red' ? ' red' : a.level === 'new' ? ' upd' : '') + '"><span class="ic">' + (a.level === 'red' ? '⚠️' : a.level === 'new' ? '✨' : '💡') + '</span><div>' + a.html + '</div></div>').join('') + '</div>';
    }

    // plan
    h += '<section id="plan"><div class="sec-head"><div><div class="kicker">Itinerary</div><h2>Your days in <span class="em">' + esc(C.name) + '</span></h2></div></div><div class="days">';
    C.plan.forEach(d => {
      h += '<article class="day reveal"><div class="pic"><img loading="lazy" src="' + d.img + '" alt=""></div><div class="body"><div class="when">' + esc(d.when) + (d.free ? '<span class="free">FREE TIME</span>' : '') + (d.isNew ? '<span class="new">NEW</span>' : '') + '</div><h3>' + esc(d.title) + '</h3><p>' + d.text + '</p>' +
        (d.schedule ? '<ol class="sched">' + d.schedule.map(r => '<li' + (r[2] ? ' class="' + r[2] + '"' : '') + '><time>' + r[0] + '</time><span>' + r[1] + '</span></li>').join('') + '</ol>' : '') +
        '</div></article>';
    });
    h += '</div></section>';

    // included vs extra
    if (C.costs) {
      h += '<section id="costs"><div class="sec-head"><div><div class="kicker">From the final tour programme · 6 Dec</div><h2>Included vs <span class="em">pay extra</span></h2><p class="sec-sub">So nobody is surprised at the ticket counter.</p></div></div><div class="costs">' +
        '<div class="card costcol inc reveal"><h4>✅ Included in the tour</h4><ul>' + C.costs.included.map(x => '<li>' + x + '</li>').join('') + '</ul></div>' +
        '<div class="card costcol ext reveal"><h4>💳 Not included · pay on the spot</h4><ul>' + C.costs.extra.map(x => '<li>' + x + '</li>').join('') + '</ul></div></div></section>';
    }

    // map
    h += ('<section id="mapsec"><div class="sec-head"><div><div class="kicker">Everything on one map</div><h2>Find it fast</h2><p class="sec-sub">Each pin has a code. Tap a name in the list to zoom to it, or ↗ to open Google Maps.</p></div></div>' +
      (C.views ? '<div class="views">' + C.views.map((v, i) => '<button data-v="' + i + '"' + (i === 0 ? ' class="on"' : '') + '>' + esc(v.label) + '</button>').join('') + '</div>' : '') +
      '<div class="mapwrap"><div class="mapbox"><div id="map"></div></div><div id="legend"></div></div></section>');

    // groups
    C.groups.filter(g => !g.hideSection).forEach(g => {
      h += '<section id="' + g.key + '"><div class="sec-head"><div><div class="kicker" style="color:' + g.color + '">' + esc(g.kicker || g.title) + '</div><h2>' + esc(g.heading || g.title) + '</h2>' + (g.sub ? '<p class="sec-sub">' + g.sub + '</p>' : '') + '</div></div><div class="grid">';
      g.items.forEach(it => {
        h += '<div class="card place reveal' + (it.rec ? ' rec' : '') + '">' + recBadge(it) + '<div class="top"><span class="code" style="background:' + g.color + '">' + it.code + '</span><h4>' + esc(it.name) + '</h4></div>' +
          (it.address ? '<div class="addr">' + esc(it.address) + '</div>' : '') +
          ((it.when || it.veg || it.price) ? '<div class="tags">' + (it.when ? '<span class="tg when">🕒 ' + esc(it.when) + '</span>' : '') + (it.price ? '<span class="tg">💵 ' + esc(it.price) + '</span>' : '') + (it.veg ? '<span class="tg veg-' + esc(it.veg) + '">🥗 veg: ' + esc(it.veg) + '</span>' : '') + '</div>' : '') +
          '<p class="note">' + esc(it.note || '') + '</p>' +
          '<div class="meta">' + (it.rating ? '<span class="rating">★ ' + esc(it.rating) + '</span>' : '<span></span>') +
          '<a class="mapbtn" target="_blank" href="' + gmaps(q(it)) + '">Google Maps ↗</a></div></div>';
      });
      h += '</div></section>';
    });

    // tips
    h += '<section id="tips"><div class="sec-head"><div><div class="kicker">Good to know</div><h2>Tips</h2></div></div>';
    if (C.weather) h += '<div class="weather reveal"><div class="big">' + esc(C.temp) + '</div><div>' + esc(C.weather) + '</div></div>';
    h += '<ul class="tips">' + C.tips.map(t => '<li class="reveal">' + t + '</li>').join('') + '</ul></section>';

    // pager
    const prev = CITIES[me - 1], next = CITIES[me + 1];
    h += '<div class="pager">' +
      (prev ? '<a href="' + prev.file + '"><img loading="lazy" src="' + prev.img + '" alt=""><span><small>← Previous</small><b>' + prev.name + '</b></span></a>' : '<a href="Vietnam_Trip_Things_To_Do.html"><img loading="lazy" src="images/bana_bridge.jpg" alt=""><span><small>← Back to</small><b>Trip overview</b></span></a>') +
      (next ? '<a class="next" href="' + next.file + '"><img loading="lazy" src="' + next.img + '" alt=""><span><small>Next →</small><b>' + next.name + '</b></span></a>' : '<a class="next" href="Vietnam_Trip_Things_To_Do.html"><img loading="lazy" src="images/bana_bridge.jpg" alt=""><span><small>Back to →</small><b>Trip overview</b></span></a>') +
      '</div>';
    h += '<footer>Pins are approximate. Check opening hours and reviews on Google Maps before you go. Ratings are from public listings at research time (Nov 2026). Photos: Wikimedia Commons (CC licences). Maps: Esri, OpenStreetMap contributors.</footer></main>';
    root.innerHTML = h;

    // phones: the section links fold into one slim bar that shows where you are
    const sn = root.querySelector('.secnav'), sb = sn.querySelector('.secbtn');
    const setOpen = o => { sn.classList.toggle('open', o); sb.setAttribute('aria-expanded', String(o)); };
    sb.addEventListener('click', () => setOpen(!sn.classList.contains('open')));
    document.addEventListener('click', e => { if (!sb.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
    const links = [...sn.querySelectorAll('a')], targets = secs.map(s => document.getElementById(s[0]));
    let queued = false;
    const spy = () => {
      queued = false;
      let at = 0;
      targets.forEach((t, i) => { if (t && t.getBoundingClientRect().top < 140) at = i; });
      sb.querySelector('b').textContent = secs[at][1];
      links.forEach((a, i) => a.classList.toggle('on', i === at));
    };
    addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(spy); } }, { passive: true });
    spy();

    // ---------- map ----------
    try {
      const map = L.map('map', { scrollWheelZoom: false });
      addBasemap(map, document.getElementById('map'));
      const legend = document.getElementById('legend');
      const all = [];
      const addPin = (it, color, code, big) => {
        const s = big || it.rec ? 34 : 28;
        const m = L.marker([it.lat, it.lng], {
          icon: L.divIcon({ className: '', iconSize: [s, s], html: '<div class="pin' + (it.rec ? ' recpin' : '') + '" style="width:' + s + 'px;height:' + s + 'px;background:' + color + '">' + code + (it.rec ? '<i>⭐</i>' : '') + '</div>' }),
          zIndexOffset: it.rec ? 2000 : big ? 1000 : 0
        }).addTo(map).bindPopup((it.rec ? recBadge(it) + '<br>' : '') + '<b>' + code + ' · ' + esc(it.name) + '</b><br>' + esc(it.note || '') + '<br><a target="_blank" href="' + gmaps(q(it)) + '">Google Maps ↗</a>');
        all.push([it.lat, it.lng]);
        return m;
      };
      const row = (it, color, code, m) => {
        const r = document.createElement('div');
        r.className = 'row';
        r.innerHTML = '<span class="code" style="background:' + color + '">' + code + '</span><span class="nm">' + esc(it.short || it.name) + (it.rec ? ' <span title="Recommended by ' + esc(it.rec) + '">⭐</span>' : '') + '</span><a target="_blank" href="' + gmaps(q(it)) + '" title="Google Maps">↗</a>';
        r.addEventListener('click', e => {
          if (e.target.closest('a')) return;
          if (!m) return;
          map.setView([it.lat, it.lng], 16); m.openPopup();
          document.getElementById('map').scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
        return r;
      };
      // hotel
      const hg = document.createElement('div'); hg.className = 'grp';
      hg.innerHTML = '<h5 style="color:#d99a1e">Hotel</h5>';
      const hm = addPin(C.hotel, '#d99a1e', 'H', true);
      hg.appendChild(row(C.hotel, '#d99a1e', 'H', hm));
      legend.appendChild(hg);
      C.groups.forEach(g => {
        const gd = document.createElement('div'); gd.className = 'grp';
        gd.innerHTML = '<h5 style="color:' + g.color + '">' + esc(g.title) + '</h5>';
        g.items.forEach(it => {
          const m = (typeof it.lat === 'number') ? addPin(it, g.color, it.code) : null;
          gd.appendChild(row(it, g.color, it.code, m));
        });
        legend.appendChild(gd);
      });
      const fit = () => {
        if (C.views && C.views.length) { const v = C.views[0]; map.setView(v.center, v.zoom); }
        else map.fitBounds(all, { padding: [24, 24] });
      };
      fit();
      window.addEventListener('load', () => { map.invalidateSize(); fit(); });
      document.querySelectorAll('.views button').forEach(b => b.addEventListener('click', () => {
        document.querySelectorAll('.views button').forEach(x => x.classList.remove('on'));
        b.classList.add('on');
        const v = C.views[+b.dataset.v];
        if (v.all) map.fitBounds(all, { padding: [24, 24] }); else map.setView(v.center, v.zoom);
      }));
      map.on('click', () => map.scrollWheelZoom.enable());
    } catch (e) {
      document.getElementById('map').innerHTML = '<p style="padding:20px">Map could not load. Use the Google Maps links in the list.</p>';
    }
    setupReveal();
  };
})();
