import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';
const A = window.ASSETS;
const aud = document.getElementById('aud'); aud.src = A.audio;
const tapEl = document.getElementById('tap'), hero = document.getElementById('hero3d');
let analyser = null, data = null, level = 0;
function ensureAudio() {
  if (analyser) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const src = ctx.createMediaElementSource(aud); analyser = ctx.createAnalyser(); analyser.fftSize = 256;
    src.connect(analyser); analyser.connect(ctx.destination); data = new Uint8Array(analyser.frequencyBinCount);
    aud._ctx = ctx;
  } catch (e) { analyser = null; }
}
function toggle() {
  if (aud.paused) { ensureAudio(); if (aud._ctx && aud._ctx.state === 'suspended') aud._ctx.resume(); aud.play(); }
  else { aud.pause(); aud.currentTime = 0; }
}
hero.addEventListener('click', toggle);
hero.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
aud.onplay = () => { document.body.classList.add('talking'); tapEl.textContent = 'Tap to stop'; };
aud.onpause = aud.onended = () => { document.body.classList.remove('talking'); tapEl.textContent = 'Tap my photo'; };
function getLevelPeek() { return level; }
function getLevel() {
  if (aud.paused) { level *= 0.9; return level; }
  let v = 0;
  if (analyser) { analyser.getByteFrequencyData(data); let sum = 0; for (let i = 2; i < 40; i++) sum += data[i]; v = Math.min(1, sum / 40 / 140); }
  else v = 0.4 + 0.3 * Math.sin(performance.now() / 90);
  level += (v - level) * 0.35; return level;
}

document.querySelectorAll('.reveal').forEach(el => {
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { el.classList.add('in'); o.disconnect(); } }, { threshold: .15 }).observe(el);
});

// pointer / tilt input shared by 3D and fallback
let tx = 0, ty = 0;
const setT = (x, y) => { tx = (x / innerWidth) * 2 - 1; ty = (y / innerHeight) * 2 - 1; };
addEventListener('pointermove', e => setT(e.clientX, e.clientY));
addEventListener('deviceorientation', e => { if (e.gamma != null) { tx = Math.max(-1, Math.min(1, e.gamma / 30)); ty = Math.max(-1, Math.min(1, (e.beta - 45) / 30)); } });

let sc = 0, scS = 0;
const prog = document.getElementById('prog'), nav = document.querySelector('.nav');
function onScroll() { const m = document.documentElement.scrollHeight - innerHeight; prog.style.transform = `scaleX(${m > 0 ? scrollY / m : 0})`; sc = Math.min(1, scrollY / (innerHeight * 0.8)); nav.classList.toggle('sm', scrollY > 30);
  document.documentElement.style.setProperty('--sy', scrollY + 'px'); }
addEventListener('scroll', onScroll, { passive: true }); onScroll();
const roles = ['Computer science student \u00b7 Zagazig University', 'Learning Python & C++', 'Arabic \u2194 English translator', 'Builds small programs that work'];
const roleEl = document.getElementById('role'); let ri = 0;
setInterval(() => { roleEl.classList.add('out'); setTimeout(() => { ri = (ri + 1) % roles.length; roleEl.textContent = roles[ri]; roleEl.classList.remove('out'); }, 350); }, 3200);
document.querySelectorAll('.tilt').forEach(el => {
  el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; el.style.transform = `perspective(800px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg) translateY(-2px)`; });
  el.addEventListener('pointerleave', () => { el.style.transform = ''; });
});
const host = document.getElementById('scene');
function fallback() {
  const img = document.getElementById('fallback'); img.src = A.photo2 || A.photo; img.hidden = false; host.hidden = true;
  (function loop() { img.style.transform = `perspective(700px) rotateY(${tx * 14}deg) rotateX(${-ty * 8}deg)`; requestAnimationFrame(loop); })();
}
try {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50); camera.position.set(0, 0.1, 6);
  const loader = new THREE.TextureLoader();
  const photo = loader.load(A.photo2), depth = loader.load(A.depth2, () => {}, undefined, () => fallback());
  photo.colorSpace = THREE.SRGBColorSpace;
  const aspect = 518 / 728, h = 2.7, w = h * aspect;
  const geo = new THREE.PlaneGeometry(w, h, 200, 240);
  const mat = new THREE.MeshBasicMaterial({ map: photo, displacementMap: depth, displacementScale: 0.4, displacementBias: -0.22, transparent: true, alphaTest: 0.05 });
  const mesh = new THREE.Mesh(geo, mat); mesh.position.y = 0.2; scene.add(mesh);

  // Concept: his real skills orbit around him in true 3D, some behind him, some in front.
  const skills = [['Python', '#bfeee0'], ['C++', '#cfe8ff'], ['SQL', '#ffe3d1'], ['HTML', '#ffe3d1'], ['CSS', '#cfe8ff'], ['Git', '#bfeee0'], ['Excel', '#bfeee0'], ['AR \u2194 EN', '#cfe8ff']];
  function chip(label, color) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 112;
    const g = c.getContext('2d');
    g.shadowColor = 'rgba(47,120,110,.25)'; g.shadowBlur = 14; g.shadowOffsetY = 5;
    g.fillStyle = color; g.beginPath(); g.roundRect(14, 10, 228, 80, 40); g.fill();
    g.shadowColor = 'transparent'; g.fillStyle = '#1f3a3d'; g.font = '700 38px Segoe UI, Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 128, 51);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: true }));
    sp.scale.set(0.9, 0.39, 1); return sp;
  }
  const orbit = new THREE.Group(); scene.add(orbit);
  const items = skills.map(([l, col], i) => { const sp = chip(l, col); orbit.add(sp); return { sp, a: (i / skills.length) * Math.PI * 2, y: [0.9, 0.25, -0.35, 0.6, -0.1, 0.05, -0.5, 0.35][i] }; });
  // soft floating rings for depth
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x2fa88a, transparent: true, opacity: 0.18 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.012, 8, 120), ringMat); ring.rotation.x = 1.25; scene.add(ring);
  const ring2 = ring.clone(); ring2.scale.setScalar(1.15); ring2.rotation.set(1.1, 0.2, 0); scene.add(ring2);
  // soft pastel particles floating at different depths
  const N = 140, pp = new Float32Array(N * 3), pc = new Float32Array(N * 3), pal = [[.75,.93,.88],[.81,.91,1],[1,.89,.82]];
  for (let i = 0; i < N; i++) { pp[i*3] = (Math.random()-.5)*7; pp[i*3+1] = (Math.random()-.5)*4.2; pp[i*3+2] = -2.5 + Math.random()*4; const c = pal[i%3]; pc.set(c, i*3); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pc, 3));
  const dot = document.createElement('canvas'); dot.width = dot.height = 64; const dg = dot.getContext('2d'); const gr = dg.createRadialGradient(32,32,0,32,32,32); gr.addColorStop(0,'#fff'); gr.addColorStop(1,'rgba(255,255,255,0)'); dg.fillStyle = gr; dg.fillRect(0,0,64,64);
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.16, map: new THREE.CanvasTexture(dot), vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false }));
  scene.add(pts);
  // warm glow behind head
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(dot), color: 0xbfeee0, transparent: true, opacity: 0.8, depthWrite: false }));
  glow.scale.set(4.2, 4.2, 1); glow.position.set(0, 0.2, -1.2); scene.add(glow);
  let R = 1.5;
  const resize = () => { const r = host.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.fov = r.width / r.height < 0.8 ? 36 : 30; camera.updateProjectionMatrix(); R = camera.aspect < 0.9 ? 0.78 : 1.5; ring2.scale.setScalar(1.15 * R / 1.5); };
  resize(); addEventListener('resize', resize);
  let cx = 0, cy = 0; const t0 = performance.now();
  (function loop(t) {
    const s = (t - t0) / 1000;
    cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06; scS += (sc - scS) * 0.07;
    const pos = pg.attributes.position.array; for (let i = 0; i < N; i++) { pos[i*3+1] += 0.0025 + (i%5)*0.0008; if (pos[i*3+1] > 2.2) pos[i*3+1] = -2.2; pos[i*3] += Math.sin(s + i) * 0.0008; } pg.attributes.position.needsUpdate = true;
    pts.rotation.y = cx * 0.15 + scS * 0.8; glow.material.opacity = 0.65 + Math.sin(s * 1.3) * 0.1 + getLevelPeek() * 0.3;
    camera.position.z = 6 + scS * 2.2; camera.position.y = 0.1 - scS * 0.5;
    const lv = getLevel();
    mat.displacementScale = 0.4 + lv * 0.25;
    mesh.rotation.z = Math.sin(s * 9) * lv * 0.04;
    mesh.scale.setScalar(1 + lv * 0.035);
    mesh.rotation.y = cx * 0.55 + scS * 0.9 + Math.sin(s * 0.8) * 0.06 + Math.sin(s * 5) * lv * 0.05;
    mesh.rotation.x = cy * 0.25 - lv * 0.05;
    mesh.position.y = 0.2 + Math.sin(s * 1.2) * 0.02;
    orbit.rotation.y = 0; ring.scale.setScalar((R / 1.5) * (1 + lv * 0.12)); ring.rotation.z = s * 0.15; ring2.rotation.z = -s * 0.1;
    items.forEach(it => { const an = it.a + s * 0.35 + scS * 2.5, sn = Math.sin(an); it.sp.position.set(Math.cos(an) * R * (1 + scS * 0.5), 0.2 - 0.62 * sn + it.y * 0.25 + Math.sin(s + it.a) * 0.04, sn * 0.9 - 0.1); const k = 0.62 + 0.25 * (sn * 0.5 + 0.5); it.sp.scale.set(0.9 * k, 0.39 * k, 1); });
    ring.rotation.y = cx * 0.2; ring2.rotation.y = cx * 0.2; orbit.rotation.y = cx * 0.3;
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  })(t0);
} catch (e) { fallback(); }
