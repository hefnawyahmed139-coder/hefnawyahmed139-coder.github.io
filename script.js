import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';
const A = window.ASSETS;
const aud = document.getElementById('aud'); aud.src = A.audio;
const ph = document.getElementById('ph'); ph.src = A.photo; const frame = document.getElementById('frame'), hroot = document.documentElement;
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
function frameLoop() {
  let cx = 0, cy = 0, sS = 0, t0 = performance.now();
  (function loop(t) {
    const s = (t - t0) / 1000, lv = getLevel();
    cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06; sS += (sc - sS) * 0.07;
    frame.style.transform = `perspective(900px) rotateY(${cx * 11 + sS * 18 + Math.sin(s * 0.7) * 1.2}deg) rotateX(${-cy * 7 - sS * 4}deg) rotateZ(${Math.sin(s * 9) * lv * 1.2}deg) scale(${1 + lv * 0.03 - sS * 0.08}) translateY(${Math.sin(s * 1.2) * 4}px)`;
    ph.style.transform = `translate(${-cx * 8}px, ${-cy * 6}px) scale(1.06)`;
    hroot.style.setProperty('--lv', lv.toFixed(3));
    hroot.style.setProperty('--sx', (cx * 50).toFixed(1) + '%');
    window.__f = { cx, cy, sS, lv, s };
    requestAnimationFrame(loop);
  })(t0);
}
frameLoop();
const host = document.getElementById('scene');
try {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50); camera.position.set(0, 0, 6);
  const dot = document.createElement('canvas'); dot.width = dot.height = 64; const dg = dot.getContext('2d'); const gr = dg.createRadialGradient(32,32,0,32,32,32); gr.addColorStop(0,'#fff'); gr.addColorStop(1,'rgba(255,255,255,0)'); dg.fillStyle = gr; dg.fillRect(0,0,64,64);
  const dotTex = new THREE.CanvasTexture(dot);
  const N = 120, pp = new Float32Array(N * 3), pc = new Float32Array(N * 3), pal = [[.37,.92,.83],[.48,.65,1],[1,.7,.54]];
  for (let i = 0; i < N; i++) { pp[i*3] = (Math.random()-.5)*7; pp[i*3+1] = (Math.random()-.5)*4.4; pp[i*3+2] = -2.5 + Math.random()*4; pc.set(pal[i%3], i*3); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pc, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.13, map: dotTex, vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(pts);
  const skills = [['Python', '#5eead4'], ['C++', '#7aa7ff'], ['SQL', '#ffb38a'], ['HTML', '#ffb38a'], ['CSS', '#7aa7ff'], ['Git', '#5eead4'], ['Excel', '#5eead4'], ['AR \u2194 EN', '#7aa7ff']];
  function chip(label, color) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 112; const g = c.getContext('2d');
    g.shadowColor = color; g.shadowBlur = 16;
    g.fillStyle = 'rgba(14,22,42,.92)'; g.strokeStyle = color; g.lineWidth = 3; g.beginPath(); g.roundRect(16, 14, 224, 76, 38); g.fill(); g.stroke();
    g.shadowColor = 'transparent'; g.fillStyle = '#e8f1ff'; g.font = '700 36px Segoe UI, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 128, 53);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true }));
  }
  const items = skills.map(([l, col], i) => { const sp = chip(l, col); scene.add(sp); return { sp, a: (i / skills.length) * Math.PI * 2, y: [0.9, 0.25, -0.35, 0.6, -0.1, 0.05, -0.5, 0.35][i] }; });
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.35 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.01, 8, 140), ringMat); ring.rotation.x = 1.25; scene.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.01, 8, 140), new THREE.MeshBasicMaterial({ color: 0x7aa7ff, transparent: true, opacity: 0.3 })); ring2.rotation.set(1.1, 0.2, 0); scene.add(ring2);
  let R = 1.5;
  const resize = () => { const r = host.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.fov = camera.aspect < 0.9 ? 36 : 30; camera.updateProjectionMatrix(); R = camera.aspect < 0.9 ? 0.98 : 1.5; ring.scale.setScalar(R / 1.5); ring2.scale.setScalar(1.12 * R / 1.5); };
  resize(); addEventListener('resize', resize);
  const t0 = performance.now();
  (function loop(t) {
    const s = (t - t0) / 1000, f = window.__f || { cx: 0, cy: 0, sS: 0, lv: 0 };
    const pos = pg.attributes.position.array; for (let i = 0; i < N; i++) { pos[i*3+1] += 0.0025 + (i%5)*0.0008; if (pos[i*3+1] > 2.3) pos[i*3+1] = -2.3; pos[i*3] += Math.sin(s + i) * 0.0008; } pg.attributes.position.needsUpdate = true;
    pts.rotation.y = f.cx * 0.15 + f.sS * 0.8;
    const k = R / 1.5 * (1 + f.lv * 0.1);
    ring.scale.setScalar(k); ring2.scale.setScalar(1.12 * k); ring.rotation.z = s * 0.15; ring2.rotation.z = -s * 0.1; ring.rotation.y = ring2.rotation.y = f.cx * 0.25;
    items.forEach(it => { const an = it.a + s * 0.35 + f.sS * 2.2, sn = Math.sin(an); it.sp.position.set(Math.cos(an) * R * (1 + f.sS * 0.4), -1.1 * sn + it.y * 0.1 + Math.sin(s + it.a) * 0.04, sn * 0.9); const q = 0.6 + 0.28 * (sn * 0.5 + 0.5); it.sp.scale.set(0.9 * q, 0.39 * q, 1); it.sp.material.opacity = sn < -0.15 ? 0.4 : 1; });
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  })(t0);
} catch (e) { host.hidden = true; }
