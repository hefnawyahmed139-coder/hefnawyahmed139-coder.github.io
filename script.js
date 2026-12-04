import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';
const A = window.ASSETS;
const aud = document.getElementById('aud'); aud.src = A.audio;
const play = document.getElementById('play');
play.onclick = () => { if (aud.paused) aud.play(); else { aud.pause(); aud.currentTime = 0; } };
aud.onplay = () => { document.body.classList.add('talking'); play.lastChild.textContent = ' Stop'; };
aud.onpause = aud.onended = () => { document.body.classList.remove('talking'); play.lastChild.textContent = ' Hear my intro'; };
play.innerHTML = '<span class="ico">&#9654;</span> Hear my intro';

document.querySelectorAll('.reveal').forEach(el => {
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { el.classList.add('in'); o.disconnect(); } }, { threshold: .15 }).observe(el);
});

// pointer / tilt input shared by 3D and fallback
let tx = 0, ty = 0;
const setT = (x, y) => { tx = (x / innerWidth) * 2 - 1; ty = (y / innerHeight) * 2 - 1; };
addEventListener('pointermove', e => setT(e.clientX, e.clientY));
addEventListener('deviceorientation', e => { if (e.gamma != null) { tx = Math.max(-1, Math.min(1, e.gamma / 30)); ty = Math.max(-1, Math.min(1, (e.beta - 45) / 30)); } });

const host = document.getElementById('scene');
function fallback() {
  const img = document.getElementById('fallback'); img.src = A.photo; img.hidden = false; host.hidden = true;
  (function loop() { img.style.transform = `perspective(700px) rotateY(${tx * 14}deg) rotateX(${-ty * 8}deg)`; requestAnimationFrame(loop); })();
}
try {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50); camera.position.set(0, 0, 6);
  const loader = new THREE.TextureLoader();
  const photo = loader.load(A.photo), depth = loader.load(A.depth, () => {}, undefined, () => fallback());
  photo.colorSpace = THREE.SRGBColorSpace;
  const aspect = 518 / 620, h = 3.2, w = h * aspect;
  const geo = new THREE.PlaneGeometry(w, h, 200, 240);
  const mat = new THREE.MeshBasicMaterial({ map: photo, displacementMap: depth, displacementScale: 0.55, displacementBias: -0.3, transparent: true, alphaTest: 0.05 });
  const mesh = new THREE.Mesh(geo, mat); mesh.position.y = 0.1; scene.add(mesh);
  const resize = () => { const r = host.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.fov = r.width / r.height < 0.8 ? 36 : 30; camera.updateProjectionMatrix(); };
  resize(); addEventListener('resize', resize);
  let cx = 0, cy = 0; const t0 = performance.now();
  (function loop(t) {
    const s = (t - t0) / 1000;
    cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
    mesh.rotation.y = cx * 0.55 + Math.sin(s * 0.8) * 0.06;
    mesh.rotation.x = cy * 0.25;
    mesh.position.y = 0.1 + Math.sin(s * 1.2) * 0.02;
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  })(t0);
} catch (e) { fallback(); }
