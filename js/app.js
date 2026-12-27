/* Renders the content panels from js/content.js and js/videos.js. Plain script, no build step. */
(function () {
  const D = window.SF, V = window.SF_VIDEOS || [], $ = s => document.querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, hover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
  const drive = id => 'https://drive.google.com/file/d/' + id + '/view';

  /* a row that slides forever: slows under the pointer, holds still while a link inside has keyboard focus */
  function marquee(track, speed) { if (reduce) return; const box = track.parentElement; let x = 0, cur = speed, want = speed, half = 0, hold = false, vis = false, last = 0, raf = 0;
    const measure = () => { half = track.scrollWidth / 2; };
    function step(now) { raf = 0; if (!vis || document.hidden) return; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; cur += (want - cur) * Math.min(1, dt * 5);
      if (!hold && half) { x -= cur * dt; if (x <= -half) x += half; else if (x > 0) x -= half; track.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0)'; } raf = requestAnimationFrame(step); }
    const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
    if (hover) { box.addEventListener('pointerenter', () => { want = speed * .2; }); box.addEventListener('pointerleave', () => { want = speed; }); }
    track.addEventListener('focusin', e => { const el = e.target.closest('li'); if (!el || !half) return; hold = true; x = -Math.min(Math.max(0, el.offsetLeft - 24), half); track.style.transform = 'translate3d(' + x + 'px,0,0)'; box.scrollLeft = 0; });
    track.addEventListener('focusout', () => { hold = false; });
    new ResizeObserver(measure).observe(track); new IntersectionObserver(es => { vis = es[0].isIntersecting; wake(); }).observe(box); document.addEventListener('visibilitychange', wake); measure(); }
  /* items are written 2 x reps times; every copy after the first is hidden from assistive tech and the tab order */
  function fill(track, items, make, reps) { let h = ''; for (let i = 0; i < reps * 2; i++) h += items.map(it => make(it, i > 0)).join(''); track.innerHTML = h; }
  const dupLi = dup => dup ? ' aria-hidden="true"' : '', dupA = dup => dup ? ' tabindex="-1"' : '';

  /* channels: the channel, its count and its link */
  $('#channelGrid').innerHTML = D.channels.map(c => '<a class="ch card" href="' + c.url + '" target="_blank" rel="noopener" data-slug="' + c.slug + '"><b>' + esc(c.name) + '</b><span class="ch-stat"><strong>' + esc(c.stat) + '</strong><small>' + esc(c.label.split(' ·')[0]) + '</small></span></a>').join('');
  $$('.ch').forEach(el => { const im = new Image(); im.onload = () => { im.alt = ''; im.className = 'shot'; el.prepend(im); }; im.src = 'assets/channels/' + el.dataset.slug + '.jpg'; });

  /* video editing: two rows of every video that has a thumbnail first, sliding in opposite directions */
  const vids = V.filter(v => v.img), bare = V.filter(v => !v.img); bare.forEach((v, i) => vids.splice(Math.min(vids.length, 9 + i * 8), 0, v));   /* the few without a thumbnail are spread out, not bunched */
  const vItem = (v, dup) => '<li' + dupLi(dup) + '><a class="vt' + (v.img ? '' : ' bare') + '" href="' + drive(v.id) + '" target="_blank" rel="noopener" aria-label="' + esc(v.t) + ', ' + esc(v.c) + '. Opens on Google Drive" title="' + esc(v.t) + '"' + dupA(dup) + '>' + (v.img ? '<img src="' + v.img + '" alt="" width="360" height="640">' : '') + '<span class="play">' + PLAY + '</span></a></li>';
  fill($('#vrow1'), vids.filter((v, i) => i % 2 === 0), vItem, 1); fill($('#vrow2'), vids.filter((v, i) => i % 2 === 1), vItem, 1); marquee($('#vrow1'), 30); marquee($('#vrow2'), -30);

  /* team and worked with: both slide without stopping; each person opens their LinkedIn profile */
  fill($('#teamTrack'), D.team, (m, dup) => '<li' + dupLi(dup) + '><a class="person card" href="' + m.linkedin + '" target="_blank" rel="noopener" aria-label="' + esc(m.name) + ', ' + esc(m.role) + '. Opens LinkedIn"' + dupA(dup) + '><span class="face">' + (m.photo ? '<img src="' + m.photo + '" alt="" width="640" height="640">' : '<span class="initials" aria-hidden="true">' + esc(m.name.split(' ').slice(0, 2).map(w => w.charAt(0)).join('')) + '</span>') + '</span><b>' + esc(m.name) + '</b><small>' + esc(m.role) + '</small></a></li>', 2);
  marquee($('#teamTrack'), 26);
  fill($('#workedTrack'), D.workedWith, (w, dup) => '<li' + dupLi(dup) + '><img src="assets/logos/' + w[0] + '.png" alt="' + (dup ? '' : esc(w[1])) + '" data-n="' + esc(w[1]) + '" width="128" height="51"></li>', 1);
  $$('#workedTrack img').forEach(im => im.addEventListener('error', () => { const s = document.createElement('span'); s.textContent = im.dataset.n; im.replaceWith(s); }));
  marquee($('#workedTrack'), -34);

  const mail = $('#mail'), phone = $('#phone'); mail.textContent = D.contact.email; mail.href = 'mailto:' + D.contact.email; phone.textContent = D.contact.phone; phone.href = 'tel:' + D.contact.tel;
})();
