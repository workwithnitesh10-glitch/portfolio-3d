/* The scroll story, in real 3D (Three.js r149, loaded from jsDelivr; without it or without WebGL a still drawing shows instead).
   How far each chapter has scrolled (0..1) drives the skeleton, the props and the camera.
   On wide screens the picture is shifted so the action sits centre, left, right, left, centre, and the content sits in the other half. */
(function () {
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s)), html = document.documentElement;
  const clamp = (v, a, b) => Math.min(b === undefined ? 1 : b, Math.max(a === undefined ? 0 : a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const seg = (p, a, b) => clamp((p - a) / (b - a)), ease = t => t * t * (3 - 2 * t), bump = (p, c, w) => clamp(1 - Math.abs(p - c) / w), sin = Math.sin, cos = Math.cos, abs = Math.abs, PI = Math.PI, D = PI / 180;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, wide = matchMedia('(min-width: 900px)');
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let T = reduce ? 9 : 0, scrolling = false, lastScroll = -999, pokeT = -9; const ptr = { on: false, x: 0, y: 0 };

  /* ---------- the 3D scene ---------- */
  function build(canvas) { const T3 = window.THREE, renderer = new T3.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setClearColor(0x000000, 0); renderer.outputEncoding = T3.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T3.PCFSoftShadowMap;
    const scene = new T3.Scene(), cam = new T3.PerspectiveCamera(30, 1, .1, 90); scene.fog = new T3.Fog(0x080A09, 12, 30);
    const mat = (c, o) => new T3.MeshStandardMaterial(Object.assign({ color: c, roughness: .55, metalness: 0 }, o || {})), basic = (c, o) => new T3.MeshBasicMaterial(Object.assign({ color: c }, o || {}));
    const BONE = mat(0xF5F5F0, { roughness: .5 }), DARK = mat(0x090B0A, { roughness: .95 }), LIME = mat(0x8FB800, { emissive: 0xC6FF00, emissiveIntensity: .42, roughness: .4 }), PAPER = mat(0xE9EBE0, { roughness: .8 }), SHADE = mat(0xB9BCB0, { roughness: .85 }), GLOW = basic(0xC6FF00), INK = basic(0x050706);
    const add = (geo, m, parent, x, y, z) => { const o = new T3.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = true; parent.add(o); return o; };
    const grp = (parent, x, y, z) => { const g = new T3.Group(); g.position.set(x || 0, y || 0, z || 0); parent.add(g); return g; };
    const sph = (r, w, h) => new T3.SphereGeometry(r, w || 24, h || 16), cyl = (r, h, s) => new T3.CylinderGeometry(r, r, h, s || 14), box = (w, h, d) => new T3.BoxGeometry(w, h, d), plane = (w, h) => new T3.PlaneGeometry(w, h);

    /* light: a warm key with shadows, a lime rim from behind, a soft fill */
    scene.add(new T3.HemisphereLight(0xF2F5EA, 0x1B201B, .5));
    const key = new T3.DirectionalLight(0xFFF4E2, .78); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0006; key.shadow.radius = 4; Object.assign(key.shadow.camera, { left: -5, right: 5, top: 6, bottom: -2, near: .5, far: 30 }); scene.add(key, key.target);
    const rim = new T3.DirectionalLight(0xC6FF00, 1.25); scene.add(rim, rim.target); const fill = new T3.PointLight(0xFFFFFF, .22, 20); scene.add(fill);
    const floor = new T3.Mesh(plane(60, 60), new T3.ShadowMaterial({ opacity: .45 })); floor.rotation.x = -PI / 2; floor.receiveShadow = true; scene.add(floor);
    const bc = document.createElement('canvas'); bc.width = bc.height = 128; { const c = bc.getContext('2d'), g = c.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }
    const blob = new T3.Mesh(plane(1.5, 1.1), new T3.MeshBasicMaterial({ map: new T3.CanvasTexture(bc), transparent: true, depthWrite: false })); blob.rotation.x = -PI / 2; scene.add(blob); let baseY = 0;   /* soft contact shadow under his feet */

    /* ---- the skeleton: a jointed rig built from simple shapes ---- */
    const sk = grp(scene), body = grp(sk);
    add(sph(.16), BONE, body, 0, .64, 0).scale.set(1.2, .6, .8); add(cyl(.035, .3), BONE, body, 0, .8, 0); [.74, .82, .9].forEach(y => add(sph(.055, 12, 8), BONE, body, 0, y, 0));
    const chest = grp(body, 0, 1.08, 0); chest.scale.z = .78; add(sph(.165), DARK, chest).scale.y = 1.08;
    [[.125, .168], [.03, .186], [-.07, .172]].forEach(r => { add(new T3.TorusGeometry(r[1], .036, 10, 32), BONE, chest, 0, r[0], 0).rotation.x = PI / 2; }); add(box(.055, .27, .05), BONE, chest, 0, .02, .19);
    add(cyl(.034, .5), BONE, body, 0, 1.235, 0).rotation.z = PI / 2; add(cyl(.045, .14), BONE, body, 0, 1.3, 0);
    const head = grp(body, 0, 1.36, 0); add(sph(.37, 40, 28), BONE, head, 0, .36, 0).scale.set(1, .95, .95); add(sph(.23, 28, 18), BONE, head, 0, .1, .07).scale.set(1.02, .7, .9);
    [-1, 1].forEach(s => { add(sph(.108, 20, 14), DARK, head, s * .145, .37, .285).scale.set(1, 1.18, .55); });
    const pupils = grp(head, 0, .37, .348); [-1, 1].forEach(s => { add(sph(.036, 12, 8), GLOW, pupils, s * .145, 0, 0).castShadow = false; });
    add(new T3.ConeGeometry(.036, .06, 3), DARK, head, 0, .245, .352).rotation.set(PI, PI / 6, 0);
    const smile = grp(head, 0, .2, .3), arc = add(new T3.TorusGeometry(.105, .014, 6, 20, PI * .62), DARK, smile); arc.rotation.z = PI + PI * .19; [-.046, 0, .046].forEach(x => add(box(.013, .05, .013), DARK, smile, x, -.085 + abs(x) * .3, .005));
    const open = add(sph(.08, 16, 10), DARK, head, 0, .135, .262); open.scale.set(1.15, .8, .5); const oh = add(sph(.052, 16, 10), DARK, head, 0, .14, .28); oh.scale.z = .5;
    const flat = add(box(.15, .016, .016), DARK, head, 0, .14, .285);
    add(new T3.TorusGeometry(.4, .03, 10, 40, PI), LIME, head, 0, .34, 0); [-1, 1].forEach(s => { add(cyl(.108, .09, 22), LIME, head, s * .385, .33, 0).rotation.z = PI / 2; add(cyl(.075, .1, 18), DARK, head, s * .385, .33, 0).rotation.z = PI / 2; });
    function limb(x, y, up, lo, r, foot) { const a = grp(body, x, y, 0); add(sph(r * 1.3, 14, 10), BONE, a); add(cyl(r, up), BONE, a, 0, -up / 2, 0); const b = grp(a, 0, -up, 0); add(sph(r * 1.25, 14, 10), BONE, b); add(cyl(r * .9, lo), BONE, b, 0, -lo / 2, 0);
      if (foot) add(sph(.085, 16, 10), BONE, b, 0, -lo - .01, .06).scale.set(.85, .55, 1.5); else add(sph(.072, 16, 10), BONE, b, 0, -lo - .03, 0); return { a, b }; }
    const aL = limb(-.27, 1.22, .25, .23, .04), aR = limb(.27, 1.22, .25, .23, .04), lL = limb(-.11, .6, .28, .27, .048, true), lR = limb(.11, .6, .28, .27, .048, true);
    const parts = []; sk.traverse(o => { if (o.isMesh) parts.push(o); });

    /* pose: joint angles in degrees. ra = raise sideways, sw = swing forward, el/kn = bend */
    function pose(n, t, f, go) { const o = { aLra: 9 + 2 * sin(t * 1.6), aLsw: 0, aLel: 10, aRra: 9 + 2 * sin(t * 1.6 + 1), aRsw: 0, aRel: 10, lLsw: 0, lLkn: 0, lLra: 2, lRsw: 0, lRkn: 0, lRra: 2, yaw: 0, lean: 0, hp: 0, bob: reduce ? 0 : sin(t * 2.1) * .012 };
      switch (n) {
        case 'walk': case 'run': { const r = n === 'run'; o.yaw = f * (r ? 62 : 50); o.aLel = o.aRel = r ? 82 : 28; o.lean = r ? 13 : 4;
          if (go) { const ph = t * (r ? 14 : 9), w = sin(ph), L = r ? 44 : 26, A = r ? 52 : 26, K = r ? 64 : 30, k0 = r ? 20 : 8; o.lLsw = L * w; o.lRsw = -L * w; o.lLkn = k0 + K * Math.max(0, cos(ph)); o.lRkn = k0 + K * Math.max(0, -cos(ph)); o.aLsw = -A * w; o.aRsw = A * w; o.bob = abs(cos(ph)) * (r ? .07 : .03); } break; }
        case 'jump': o.aLra = o.aRra = 150; o.lLra = o.lRra = 14; o.lLkn = o.lRkn = 40; o.lLsw = o.lRsw = 14; break;
        case 'reach': if (f > 0) { o.aRra = 160; o.aLra = 26; } else { o.aLra = 160; o.aRra = 26; } o.yaw = f * 24; o.hp = -14; break;
        case 'wave': o.aRra = 142 + 20 * sin(t * 9); o.aRel = 18; break;
        case 'think': o.aRsw = 40; o.aRel = 134; o.aRra = 4; o.hp = 9; break;
        case 'hold': o.aLra = o.aRra = 154; o.aLel = o.aRel = 6; o.bob = reduce ? 0 : abs(sin(t * 7)) * .12; break;
        case 'sit': o.yaw = f * 78; o.lLsw = o.lRsw = 86; o.lLkn = o.lRkn = 84; o.aLsw = 46; o.aRsw = 50; o.aLel = 52 + (go ? 9 * sin(t * 13) : 0); o.aRel = 56 + (go ? 9 * sin(t * 13 + 2) : 0); o.lean = 6; o.hp = 4; break;
        case 'sitUp': o.yaw = f * 70; o.lLsw = o.lRsw = 86; o.lLkn = o.lRkn = 84; o.aLra = 158; o.aRra = 150; o.aLel = o.aRel = 8; o.hp = -16; break;
        case 'tired': o.yaw = f * 34; o.lean = 24; o.aLra = o.aRra = 5; o.aLsw = o.aRsw = 12; o.hp = 20; o.bob = reduce ? 0 : sin(t * 5) * .015; break;
      } return o; }
    const J = pose('idle', 0, 1, false), look = { x: 0, y: 0 }, at = new T3.Vector3(0, 6, 0); let moodNow = '', squash = 0;
    function drawSK(S, dt) { const k = S.snap ? 1 : clamp(dt * 9), kk = S.snap ? 1 : clamp(dt * 13), n = S.pose || 'idle', gait = n === 'walk' || n === 'run', go = S.gait === undefined ? (gait ? scrolling : !reduce) : S.gait, o = pose(n, T, S.face || 1, go);
      for (const key in o) J[key] = lerp(J[key], o[key], key === 'yaw' ? clamp(dt * 7) + (S.snap ? 1 : 0) : kk);
      at.x = lerp(at.x, S.x, k); at.y = lerp(at.y, S.y + (S.lift || 0), S.snap ? 1 : clamp(dt * 16)); at.z = lerp(at.z, S.z || 0, k); squash = lerp(squash, S.squash || 0, clamp(dt * 18));
      baseY = lerp(baseY, S.y, k); const air = Math.max(0, at.y - baseY); blob.position.set(at.x, baseY + .006, at.z); blob.scale.setScalar(Math.max(.25, 1 - air * .35)); blob.material.opacity = S.hide || S.noBlob ? 0 : .6 * Math.max(.2, 1 - air * .3);
      sk.position.set(at.x, at.y + J.bob, at.z); sk.rotation.y = J.yaw * D; sk.visible = !S.hide; body.rotation.x = J.lean * D; body.scale.set(1 + squash * .5, 1 - squash, 1 + squash * .5);
      aL.a.rotation.set(-J.aLsw * D, 0, -J.aLra * D); aL.b.rotation.x = -J.aLel * D; aR.a.rotation.set(-J.aRsw * D, 0, J.aRra * D); aR.b.rotation.x = -J.aRel * D;
      lL.a.rotation.set(-J.lLsw * D, 0, -J.lLra * D); lL.b.rotation.x = J.lLkn * D; lR.a.rotation.set(-J.lRsw * D, 0, J.lRra * D); lR.b.rotation.x = J.lRkn * D;
      let lx = 0, ly = 0; if (S.look) { lx = S.look[0]; ly = S.look[1]; } else if (ptr.on) { lx = clamp(ptr.x * 1.3 - Math.sin(J.yaw * D), -1, 1); ly = clamp(ptr.y, -1, 1); }
      look.x = lerp(look.x, lx, kk); look.y = lerp(look.y, ly, kk); head.rotation.set(J.hp * D + look.y * .22, look.x * .42, look.x * -.05); pupils.position.set(look.x * .03, .37 - look.y * .032, .348);
      const blink = !reduce && (T % 3.9) < .13 ? .12 : 1, big = S.mood === 'wow' ? 1.4 : 1; pupils.scale.set(big, big * blink, 1);
      const m = S.mood || 'smile'; if (m !== moodNow) { moodNow = m; smile.visible = m === 'smile'; open.visible = m === 'happy'; oh.visible = m === 'wow'; flat.visible = m === 'flat'; } }

    /* ---- props ---- */
    const tag = grp(scene); tag.scale.setScalar(.6); const rr = new T3.Shape(), tw = .66, th = .22, tr = .15; rr.moveTo(-tw + tr, -th); rr.lineTo(tw - tr, -th); rr.quadraticCurveTo(tw, -th, tw, -th + tr); rr.lineTo(tw, th - tr); rr.quadraticCurveTo(tw, th, tw - tr, th); rr.lineTo(-tw + tr, th); rr.quadraticCurveTo(-tw, th, -tw, th - tr); rr.lineTo(-tw, -th + tr); rr.quadraticCurveTo(-tw, -th, -tw + tr, -th);
    add(new T3.ExtrudeGeometry(rr, { depth: .06, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 2, curveSegments: 8 }), mat(0xF5F5F0, { roughness: .6 }), tag, 0, 0, -.04);
    const cv = document.createElement('canvas'); cv.width = 528; cv.height = 176; const tex = new T3.CanvasTexture(cv); tex.encoding = T3.sRGBEncoding; tex.anisotropy = 4;
    function label() { const c = cv.getContext('2d'); c.clearRect(0, 0, 528, 176); c.fillStyle = '#080A09'; c.beginPath(); c.arc(84, 88, 30, 0, 7); c.fill(); c.fillStyle = '#C6FF00'; c.beginPath(); c.arc(84, 88, 21, 0, 7); c.fill(); c.fillStyle = '#080A09'; c.font = '800 82px Manrope, "Segoe UI", system-ui, sans-serif'; c.textBaseline = 'middle'; c.fillText('1M views', 138, 94); tex.needsUpdate = true; }
    label(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(label); add(plane(1.32, .44), basic(0xffffff, { map: tex, transparent: true }), tag, 0, 0, .042).castShadow = false; const tg = new T3.Vector3(6, 4, 0);
    const lane = grp(scene), LANE = basic(0x1D231C, { transparent: true, opacity: 0 }); for (let i = 0; i < 16; i++) add(box(.46, .014, .1), LANE, lane, i * .95 - 7, .008, i % 2 ? .74 : -.74).castShadow = false;
    const desk = grp(scene, -.75, 0, 0); add(box(1.5, .06, .8), PAPER, desk, 0, .86, 0); [[-.68, -.32], [-.68, .32], [.68, -.32], [.68, .32]].forEach(q => add(cyl(.03, .83), SHADE, desk, q[0], .415, q[1])); add(box(.42, .025, .17), SHADE, desk, .46, .903, 0); add(cyl(.21, .36, 24), PAPER, desk, 1.05, .18, 0); add(cyl(.215, .03, 24), SHADE, desk, 1.05, .35, 0);
    const mon = grp(desk, -.18, 0, 0); mon.rotation.y = 1.12; add(cyl(.035, .2), SHADE, mon, 0, .98, 0); add(box(.34, .025, .22), SHADE, mon, 0, .9, 0); add(box(.94, .6, .05), PAPER, mon, 0, 1.36, 0);
    const scr = grp(mon, 0, 1.36, .027), ui = (w, h, m, x, y) => { const o = add(plane(w, h), m, scr, x, y, .003); o.castShadow = false; return o; }; ui(.86, .52, INK, 0, 0).position.z = 0;
    ui(.7, .028, basic(0x262C25), 0, .18); const kg = plane(.7, .028); kg.translate(.35, 0, 0); const keep = add(kg, GLOW, scr, -.35, .18, .005); keep.castShadow = false; ui(.7, .22, basic(0x131713), 0, .02);
    const tri = new T3.Shape(); tri.moveTo(-.035, -.05); tri.lineTo(.05, 0); tri.lineTo(-.035, .05); add(new T3.ShapeGeometry(tri), GLOW, scr, 0, .02, .006).castShadow = false;
    ui(.27, .07, GLOW, -.215, -.17); const dullM = basic(0x8E9388, { transparent: true }), dull = ui(.17, .07, dullM, .01, -.17), clip3 = ui(.22, .07, GLOW, .24, -.17), playhead = ui(.012, .13, basic(0xF5F5F0), -.35, -.17); playhead.position.z = .008;
    const cutM = basic(0xF5F5F0, { transparent: true, opacity: 0 }), cut = grp(scr, .01, -.17, .01); [-1, 1].forEach(s => { const o = add(plane(.012, .15), cutM, cut); o.rotation.z = s * .6; o.castShadow = false; });
    const screenGlow = new T3.PointLight(0xC6FF00, 0, 3.4); screenGlow.position.set(.3, 1.36, .5); mon.add(screenGlow);
    const stairs = grp(scene), steps = [], TOP = k => [.3 + .55 * k, .4 * (k + 1)]; for (let k = 0; k < 6; k++) { const h = .4 * (k + 1), g = grp(stairs, .3 + .55 * k, 0, 0); add(box(.53, h, 1), k % 2 ? SHADE : PAPER, g, 0, h / 2, 0).receiveShadow = true; add(box(.53, .035, 1), LIME, g, 0, h + .017, 0); g.scale.y = .0001; steps.push(g); }
    const conf = [], cA = basic(0xC6FF00, { side: T3.DoubleSide }), cB = basic(0xF5F5F0, { side: T3.DoubleSide }), party = grp(scene); for (let i = 0; i < 90; i++) { const o = add(plane(.1, .055), i % 3 ? cA : cB, party, (rnd() - .5) * 7, rnd() * 6, (rnd() - .5) * 3.4); o.castShadow = false; conf.push({ o, y: o.position.y, x: o.position.x, v: .7 + rnd() * 1.1, w: 2 + rnd() * 5, ph: rnd() * 6 }); }

    /* ---- the five chapters: what he does, where the props are, where the camera goes ---- */
    let intro = reduce ? 1 : 0, P0 = .27, quality = 1, slow = 0; const camP = new T3.Vector3(0, 1.6, 11), camT = new T3.Vector3(0, 1.2, 0), wantP = new T3.Vector3(), wantT = new T3.Vector3(), tmp = new T3.Vector3(), ray = new T3.Raycaster();
    function chapter(i, p, dt, snap) { const S = { x: 0, y: 0, z: 0, face: 1, pose: 'idle', mood: 'smile' }, t = { x: 6, y: 4.2, z: 0, on: 0 }, bob = reduce ? 0 : sin(T * 2.2) * .06; let laneO = 0, deskK = 0, nSteps = 0, fun = false, glow = 0;
      if (i === 0) {   /* hello: he drops in and waves; scrolling brings the views tag, which he cannot catch */
        if (intro < 1) intro = Math.min(1, intro + dt / 1.7); const fall = seg(intro, .25, .62), sp = seg(p, P0 + .03, 1); S.y = 6 * (1 - fall * fall); S.hide = intro < .25; S.squash = bump(intro, .68, .09) * .22; if (fall < 1) { S.pose = 'jump'; S.mood = 'wow'; S.look = [0, .6]; }
        else S.pose = sp < .12 && intro > .9 && (T < 5 || (T % 8) < 1.7) ? 'wave' : 'idle';
        const a = ease(seg(sp, .12, .38)), d = seg(sp, .48, .8), hop = d > 0 && d < 1 ? abs(sin(d * PI * 2)) : 0; t.on = a > 0 ? 1 : 0; t.x = lerp(4.6, 1.42, a) + .14 * ease(d); t.y = lerp(3.4, 2.35, a) + bob + .42 * ease(d) + hop * .12; t.z = .25;
        if (a > 0) { S.look = [.75, -.55]; S.mood = sp < .5 ? 'wow' : 'happy'; } if (d > 0) { S.lift = hop * .42; S.pose = hop > .12 ? 'reach' : 'idle'; } if (sp > .82) { S.pose = 'run'; S.mood = 'flat'; S.gait = !reduce; S.look = [.4, 0]; }
        wantP.set(sin(sp * 1.5) * 1.5, lerp(2.4, 1.4, ease(seg(intro, 0, .8))) - sp * .2, lerp(11, 6.6, ease(seg(intro, 0, .9))) - sp * .5); wantT.set(sp * .25, 1.2, 0);
      } else if (i === 1) {   /* the chase: running after views gets him nowhere */
        const j = Math.max(bump(p, .3, .07), bump(p, .47, .07), bump(p, .64, .07)), tired = p > .78; S.pose = tired ? 'tired' : 'run'; S.mood = tired ? 'flat' : 'happy'; S.look = [.2, -.3]; laneO = 1; lane.position.x = -((p * 30) % 1.9);
        if (!tired && j > .05) { S.lift = sin(j * PI / 2) * .45; S.pose = 'jump'; S.mood = 'wow'; S.face = 1; } t.on = 1; t.x = 1.15; t.y = (tired ? 2.4 : 2.12) + bob + ease(j) * .34; t.z = .1;
        wantP.set(2.75, 1.44 + (scrolling && !reduce ? sin(T * 19) * .012 : 0), lerp(6, 5.5, ease(seg(p, .78, 1)))); wantT.set(.36, 1.42, 0);
      } else if (i === 2) {   /* the edit: cut the dull part, people stay, and the views come closer on their own */
        const w = seg(p, 0, .2), h = seg(p, .2, .26), bar = seg(p, .3, .8), c = seg(p, .44, .6), away = ease(seg(p, .88, 1)); S.face = -1; deskK = ease(seg(p, .02, .16)) * (1 - ease(seg(p, .94, 1))); glow = deskK * (.5 + bar);
        if (w < 1) { S.x = lerp(1.9, .72, w); S.pose = 'walk'; S.look = [0, 0]; } else { S.x = lerp(.72, .3, h); S.y = lerp(0, -.19, h); S.lift = h < 1 ? sin(h * PI) * .3 : 0; S.pose = h < 1 ? 'jump' : 'sit'; S.gait = !reduce && bar < 1; S.look = [0, .1]; }
        keep.scale.x = lerp(.3, 1, ease(bar)); playhead.position.x = -.35 + .7 * (reduce ? bar : (T * .22) % 1); cutM.opacity = sin(c * PI); const drop = seg(c, .5, 1); dull.position.y = -.17 - drop * drop * .3; dull.rotation.z = drop * .5; dullM.opacity = 1 - drop; clip3.position.x = lerp(.24, .035, ease(seg(p, .6, .7)));
        t.on = bar > .05 ? 1 : 0; t.x = lerp(-.93, -2, away); t.y = lerp(4.4, 2.12, ease(bar)) + (bar >= 1 ? bob * .5 : 0) + 3 * away; t.z = .2; if (bar >= 1) { S.mood = 'happy'; S.look = [0, -.7]; if (p > .84) S.pose = 'sitUp'; }
        const push = lerp(1, .95, ease(bar)); wantP.set(-.3 + 2.3 * push, 1.1 + .8 * push, 5.7 * push); wantT.set(-.3, 1.1 + away * .3, 0);
      } else if (i === 3) {   /* the team: six steps, one for each person, get him up to it */
        const n = seg(p, .18, .72) * 6, c = Math.floor(n + 1e-6), h = seg(n - c, 0, .4), up = n / 6; nSteps = n; S.x = -.5; S.look = [.5, -.8];
        if (c > 0) { const q = TOP(c - 1); S.x = q[0]; S.y = q[1]; if (c < 6 && h < 1 && n > c) { S.lift = sin(h * PI) * .22; S.pose = 'jump'; } } else if (p > .08) S.pose = 'think'; if (c >= 6) { S.pose = 'reach'; S.mood = 'wow'; }
        t.on = 1; t.x = 3.75; t.y = 4.72 + bob; t.z = 0; const tx = lerp(.6, 1.7, ease(up)), ty = lerp(1.3, 2.75, ease(up)); wantP.set(tx - 1.5, ty + .35, lerp(7.6, 10.1, ease(up))); wantT.set(tx, ty, 0);
      } else {   /* he gets it: jumps, catches the tag, lands in the middle */
        const j = ease(seg(p, .02, .22)), a = TOP(5); nSteps = 6 * (1 - ease(seg(p, .02, .2))); S.x = lerp(a[0], 0, j); S.y = lerp(a[1], 0, j); S.lift = j < 1 ? sin(j * PI) * .7 : 0; S.pose = j < 1 ? 'jump' : 'hold'; S.mood = 'happy'; S.look = j < 1 ? [0, -.8] : null; fun = j >= 1; S.squash = bump(seg(p, .02, .22), 1, .08) * .16;
        const g = ease(seg(j, .25, .5)); t.on = 1; t.x = lerp(3.75, S.x, g); t.y = lerp(4.72 + bob, S.y + S.lift + 2.46 + (fun && !reduce ? abs(sin(T * 7)) * .12 : 0), g); t.z = lerp(0, .1, g);
        wantP.set(lerp(0, reduce ? 0 : sin(T * .25) * 1.1, j), lerp(2.9, 1.15, j), lerp(10.1, 6.3, j)); wantT.set(lerp(1.7, 0, j), lerp(2.75, 1.45, j) + S.lift * .5, 0);
      }
      LANE.opacity = lerp(LANE.opacity, laneO, clamp(dt * 6) + (snap ? 1 : 0)); lane.visible = LANE.opacity > .02; desk.visible = deskK > .002; desk.scale.setScalar(Math.max(.001, deskK)); screenGlow.intensity = glow * 1.1;
      steps.forEach((g, k) => { g.scale.y = Math.max(.0001, ease(clamp(nSteps - k))); g.visible = nSteps - k > .001; }); party.visible = fun; if (fun) conf.forEach(q => { q.o.position.set(q.x + (reduce ? 0 : sin(T * q.w * .4 + q.ph) * .15), reduce ? q.y : 6 - ((6 - q.y + T * q.v) % 6.4), q.o.position.z); if (!reduce) q.o.rotation.set(T * q.w, T * q.w * .7, q.ph); });
      tmp.set(t.x, t.y, t.z); tg.lerp(tmp, snap ? 1 : clamp(dt * 8)); tag.position.copy(tg); tag.visible = !!t.on; tag.quaternion.copy(cam.quaternion); tag.rotateZ((reduce ? 0 : sin(T * 1.7) * .05) + .04); return S; }

    let W = 0, H = 0, frac = .5;
    function size() { const r = canvas.parentElement.getBoundingClientRect(), w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height)); if (w === W && h === H) return; W = w; H = h; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality > .9 ? 1.75 : 1)); renderer.setSize(w, h, false); }
    function update(i, p, dt, f, snap) { snap = snap || reduce; size(); const S = chapter(i, p, dt, snap); S.snap = snap; if (T - pokeT < 1.1 && !S.hide && !S.lift) { S.pose = 'hold'; S.mood = 'happy'; S.gait = true; } drawSK(S, dt);
      /* the camera glides to where the chapter wants it; narrow screens stand further back so everything stays in frame */
      const aspect = W / H, fit = wide.matches ? Math.max(1, 1.78 / aspect) : Math.max(1, 1.2 / aspect), k = snap ? 1 : 1 - Math.exp(-dt * 3.2); wantP.sub(wantT).multiplyScalar(fit).add(wantT); if (!reduce) { wantP.x += sin(T * .31) * .1 + (ptr.on ? ptr.x * .35 : 0); wantP.y += sin(T * .23) * .05 - (ptr.on ? ptr.y * .16 : 0); }   /* a slow drift, plus a little parallax from the pointer */
      camP.lerp(wantP, k); camT.lerp(wantT, k); cam.position.copy(camP); cam.lookAt(camT); cam.aspect = aspect; frac = snap ? f : lerp(frac, f, clamp(dt * 12));
      if (wide.matches && abs(frac - .5) > .002) cam.setViewOffset(W, H, (.5 - frac) * W, 0, W, H); else cam.clearViewOffset(); cam.updateProjectionMatrix();
      key.position.set(sk.position.x + 3.2, 6.5, 5); key.target.position.set(sk.position.x, .8, 0); rim.position.set(sk.position.x - 4, 3.6, -5); rim.target.position.copy(key.target.position); fill.position.set(sk.position.x - 3, 2.2, 3.2);
      renderer.render(scene, cam);
      if (!reduce && quality > .9) { slow = dt > .045 ? slow + 1 : Math.max(0, slow - 1); if (slow > 50) { quality = .5; renderer.shadowMap.enabled = false; key.castShadow = false; W = 0; } } }   /* a slow device gets a lighter picture */
    function hit(cx, cy) { const r = canvas.getBoundingClientRect(); tmp.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1, .5); ray.setFromCamera(tmp, cam); return ray.intersectObjects(parts, false).length > 0; }
    return { update, hit, setP0: v => { P0 = v; } }; }

  /* ---------- the page: chapters, panels, the loop ---------- */
  const canvas = $('#gl'), chaps = $$('.chap'), panes = $$('.pane'), box = $('#stageBox'), links = $$('.pill a'), POS = [.5, .25, .75, .25, .5], LAST = chaps.length - 1;   /* where the action sits across the screen, per chapter */
  let gl = null; try { if (window.THREE && canvas && canvas.getContext) gl = build(canvas); } catch (e) { gl = null; } if (!gl) html.classList.add('no3d');
  let active = -1, raf = 0, last = 0, snapNext = true;
  /* Wide screens: the panels move into one pinned layer and cross-fade in place. Phones (or no script): each panel stays in its own chapter. */
  const layer = document.createElement('div'); layer.className = 'panes'; $('#story').insertBefore(layer, $('.chaps'));
  function place() { const pin = wide.matches; html.classList.toggle('pinned', pin); panes.forEach((pn, i) => { const home = pin ? layer : chaps[i]; if (pn.parentNode !== home) home.appendChild(pn); if (!pin) { pn.style.opacity = ''; pn.style.transform = ''; } }); if (!pin) box.style.transform = ''; snapNext = true; }
  wide.addEventListener('change', () => { place(); kick(); }); place();
  panes.forEach((pn, i) => pn.addEventListener('focusin', () => { if (i !== active && wide.matches) chaps[i].scrollIntoView(); }));
  function measure() { const vh = innerHeight, ref = vh * (wide.matches ? .35 : .62); let idx = 0, p = 0; for (let i = 0; i < chaps.length; i++) { const r = chaps[i].getBoundingClientRect(), h = i === LAST ? r.height - (vh - ref) : r.height; if (i === 0 && gl) gl.setP0(clamp(ref / h, 0, .6)); if (r.top <= ref) { idx = i; p = clamp((ref - r.top) / h); } } return { idx, p }; }
  function frame(now) { raf = 0; const dt = reduce ? .016 : Math.min(.05, (now - last) / 1000 || .016); last = now; if (!reduce) T += dt; scrolling = now - lastScroll < 150;
    const m = measure(), i = m.idx; if (i !== active) { active = i; links.forEach(a => a.classList.toggle('cur', a.getAttribute('href') === '#' + chaps[active].id)); }
    const f = wide.matches ? lerp(POS[Math.max(0, i - 1)], POS[i], i ? ease(seg(m.p, 0, .2)) : 1) : .5;
    if (wide.matches) { box.style.transform = 'translate3d(' + ((f - .25) * 100).toFixed(2) + 'vw,0,0)'; panes.forEach((pn, k) => { const o = k !== i ? 0 : i === 0 ? 1 - seg(m.p, .78, .94) : seg(m.p, .1, .24) * (i === LAST ? 1 : 1 - seg(m.p, .9, 1)); pn.style.opacity = o.toFixed(2); pn.style.transform = 'translate3d(0,' + ((1 - o) * 22).toFixed(1) + 'px,0)'; pn.classList.toggle('cur', k === i && o > .5); }); }
    if (gl) gl.update(i, m.p, dt, f, snapNext); snapNext = false; if (!reduce && !document.hidden) raf = requestAnimationFrame(frame); }
  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  addEventListener('scroll', () => { lastScroll = performance.now(); if (reduce) kick(); }, { passive: true }); addEventListener('resize', kick); document.addEventListener('visibilitychange', kick);
  addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; ptr.on = true; ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = e.clientY / innerHeight * 2 - 1; if (!reduce) { html.style.setProperty('--px', ptr.x.toFixed(3)); html.style.setProperty('--py', ptr.y.toFixed(3)); } }, { passive: true });
  addEventListener('click', e => { if (!gl || e.target.closest('a,button,.half,.side,.nav')) return; if (gl.hit(e.clientX, e.clientY)) { pokeT = T; kick(); } });
  kick();
})();
