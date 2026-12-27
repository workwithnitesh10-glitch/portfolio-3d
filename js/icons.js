/* Background: twenty soft, blurred line icons that float behind the page and ease away from the pointer,
   plus a faint light that follows the pointer. Glyphs are generic (play, heart, comment ...), not any platform's logo. */
(function () {
  const layer = document.getElementById('icons'), glow = document.getElementById('glow'); if (!layer) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G = [
    'M9 6.5v11l9-5.5z', 'M12 19.5c-4.2-3-7.5-5.8-7.5-9.3A4 4 0 0 1 12 8a4 4 0 0 1 7.5 2.2c0 3.5-3.3 6.3-7.5 9.3z',
    'M5 6h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-7l-4 3.5V16H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z', 'M12 4.5a5 5 0 0 0-5 5V13l-1.8 3h13.6L17 13V9.5a5 5 0 0 0-5-5zM10.2 17.5a1.8 1.8 0 0 0 3.6 0',
    'M9.5 5L8 19M16 5l-1.5 14M5 9.5h14.5M4.5 14.5H19', 'M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0v1.2a2 2 0 0 0 4 0V12a7.5 7.5 0 1 0-3 6',
    'M12 4.5l2.3 4.8 5.2.7-3.8 3.6.9 5.2L12 16.3l-4.6 2.5.9-5.2-3.8-3.6 5.2-.7z', 'M4.5 8.5h3l1.3-2h6.4l1.3 2h3v10h-15zM12 10.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
    'M3 12s3.2-6 9-6 9 6 9 6-3.2 6-9 6-9-6-9-6zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', 'M4 11.5L20 4.5l-4.5 15-3.5-6zM12 13.5l8-9',
    'M7.5 4.5h9v15L12 15.8 7.5 19.5z', 'M12 8v8M8 12h8M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z',
    'M8.5 10.5l3-6c1.2 0 2 .9 2 2v3h4.2c1 0 1.7.9 1.5 1.9l-1 5.6c-.2.9-.9 1.5-1.8 1.5H8.5zM4.5 10.5H7v8H4.5z', 'M13 5l7 6.5-7 6.5v-4c-4.5 0-7.5 1.5-9.5 4.5C4.5 13 7.5 9.5 13 9z',
    'M9 17.500V6l10-2v11.500M9 17.500a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 15.500a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z', 'M12 4a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V7a3 3 0 0 0-3-3zM6.5 11.500a5.5 5.5 0 0 0 11 0M12 17v3',
    'M4.5 7.500h10a1 1 0 0 1 1 1v2l4-2.500v8l-4-2.500v2a1 1 0 0 1-1 1h-10a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1z', 'M4.5 6h15v12h-15zM8.5 8.500a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM5 16.500l5-5 3 3 2-2 4 4',
    'M10 13.500a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.700l-1 1M14 10.500a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.700l1-1', 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM9 10h.01M15 10h.01M8.5 14a4 4 0 0 0 7 0'
  ];
  const TINT = ['var(--lime)'];
  let seed = 4721; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let W = innerWidth, H = innerHeight, px = -9999, py = -9999, gx = 0, gy = 0, list = [], raf = 0; const t0 = performance.now();
  const small = W < 700, n = small ? 12 : G.length, cols = small ? 3 : 5, rows = Math.ceil(n / cols);
  for (let i = 0; i < n; i++) { const d = .22 + rnd() * .78, s = Math.round((small ? 46 : 62) + d * (small ? 30 : 68)), tint = i % 4 === 1 ? TINT[0] : '';
    const el = document.createElement('span'); el.className = 'ic' + (tint ? ' tint' : '');
    el.style.cssText = '--s:' + s + 'px;--b:' + (.6 + (1 - d) * 5).toFixed(1) + 'px;--o:' + (.2 + d * .34).toFixed(2) + (tint ? ';--k:' + tint : '');
    el.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + G[i] + '"/></svg>'; layer.appendChild(el);
    const fx = ((i % cols) + .12 + rnd() * .76) / cols, fy = (Math.floor(i / cols) + .1 + rnd() * .8) / rows;
    list.push({ el, s, d, fx, fy, x: fx * W, y: fy * H, vx: 0, vy: 0, r: (rnd() - .5) * 26, ph: rnd() * 40 }); }
  function draw(now) { const t = (now - t0) / 1000, sy = scrollY, span = H + 220;
    for (const o of list) { const hx = o.fx * W + (reduce ? 0 : Math.sin(t * .28 + o.ph) * 14), hy = ((o.fy * span - sy * o.d * .12) % span + span) % span - 110 + (reduce ? 0 : Math.cos(t * .22 + o.ph) * 12);
      if (reduce) { o.x = hx; o.y = hy; } else { let dy = hy - o.y; if (Math.abs(dy) > span / 2) { o.y += Math.sign(dy) * span; dy = hy - o.y; }
        o.vx += (hx - o.x) * .01; o.vy += dy * .01; const cx = o.x + o.s / 2 - px, cy = o.y + o.s * .32 - py, dist = Math.hypot(cx, cy), R = 150 + o.s;
        if (dist < R) { const f = Math.pow(1 - dist / R, 2) * 2.4, a = Math.atan2(cy, cx); o.vx += Math.cos(a) * f; o.vy += Math.sin(a) * f; }
        o.vx *= .9; o.vy *= .9; o.x += o.vx; o.y += o.vy; }
      o.el.style.transform = 'translate3d(' + o.x.toFixed(1) + 'px,' + o.y.toFixed(1) + 'px,0) rotate(' + (o.r + o.vx * 1.5).toFixed(1) + 'deg)'; }
    if (glow && px > -999) { gx += (px - gx) * .12; gy += (py - gy) * .12; glow.style.setProperty('--mx', gx.toFixed(0) + 'px'); glow.style.setProperty('--my', gy.toFixed(0) + 'px'); } }
  function loop(now) { raf = 0; if (document.hidden) return; draw(now); raf = requestAnimationFrame(loop); }
  const wake = () => { if (!reduce && !raf) raf = requestAnimationFrame(loop); };
  addEventListener('resize', () => { W = innerWidth; H = innerHeight; if (reduce) draw(performance.now()); });
  if (reduce) { draw(t0); addEventListener('scroll', () => draw(performance.now()), { passive: true }); return; }
  addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; if (px < -999) { gx = e.clientX; gy = e.clientY; if (glow) glow.classList.add('on'); } px = e.clientX; py = e.clientY; }, { passive: true });
  document.addEventListener('pointerleave', () => { px = py = -9999; if (glow) glow.classList.remove('on'); }); document.addEventListener('visibilitychange', wake); wake();
})();
