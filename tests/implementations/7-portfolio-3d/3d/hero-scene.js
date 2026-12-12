// Hero 3D scene: an easing curve made solid, the way a motion designer sees it in a graph editor.
// Tube = cubic-bezier(.77, 0, .175, 1) (the "ease-in-out" used on this site), octahedra = keyframes,
// thin lines = bezier handles, sphere = a playhead moving along the curve at the curve's own timing.
// Decorative: all meaning lives in the DOM text. Loaded lazily by the page.
import * as THREE from 'three';

const P = [[0, 0], [0.77, 0], [0.175, 1], [1, 1]];                        // x,y control points
const bez = (t, a, b, c, d) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;
const bx = (t) => bez(t, P[0][0], P[1][0], P[2][0], P[3][0]);
const by = (t) => bez(t, P[0][1], P[1][1], P[2][1], P[3][1]);
function yAtTime(x) { let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; bx(m) < x ? (lo = m) : (hi = m); } return by((lo + hi) / 2); }

export const RESTING_POSE = { rx: -0.28, ry: -0.55, playhead: 0.62 };      // hand-chosen still frame (reduced motion / poster)

export function mount(canvas, { reduced = false, onLost = () => {}, onFrame = () => {} } = {}) {
  const coarse = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60); camera.position.set(0, 0, 10);
  const W = 4.4, H = 3.2;                                                    // curve box in world units
  const toWorld = (x, y) => new THREE.Vector3((x - 0.5) * W, (y - 0.5) * H, 0);

  const group = new THREE.Group(); scene.add(group);
  const orange = new THREE.MeshStandardMaterial({ color: 0xff4f1f, roughness: 0.38, metalness: 0.1 });
  const cream = new THREE.MeshStandardMaterial({ color: 0xf2efe9, roughness: 0.5, metalness: 0 });
  const geos = [], mats = [orange, cream];

  const pts = []; for (let i = 0; i <= 160; i++) pts.push(toWorld(bx(i / 160), by(i / 160)));
  const narrow = canvas.clientWidth < 500;
  const tubeGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), coarse ? 160 : 280, narrow ? 0.14 : 0.085, coarse ? 8 : 14, false); geos.push(tubeGeo);
  group.add(new THREE.Mesh(tubeGeo, orange));

  const diaGeo = new THREE.OctahedronGeometry(0.2); geos.push(diaGeo);
  for (const i of [0, 3]) { const m = new THREE.Mesh(diaGeo, cream); m.position.copy(toWorld(...P[i])); m.rotation.z = Math.PI / 4; group.add(m); }
  const lineMat = new THREE.LineBasicMaterial({ color: 0x8c8a84 }); mats.push(lineMat);
  const knobGeo = new THREE.SphereGeometry(0.07, 16, 12); geos.push(knobGeo);
  for (const [a, b] of [[0, 1], [3, 2]]) {
    const g = new THREE.BufferGeometry().setFromPoints([toWorld(...P[a]), toWorld(...P[b])]); geos.push(g); group.add(new THREE.Line(g, lineMat));
    const k = new THREE.Mesh(knobGeo, cream); k.position.copy(toWorld(...P[b])); group.add(k);
  }
  // timeline baseline + time ticks
  const base = new THREE.BufferGeometry().setFromPoints([toWorld(0, -0.14), toWorld(1, -0.14)]); geos.push(base); group.add(new THREE.Line(base, lineMat));
  const tickPts = []; for (let i = 0; i <= 10; i++) { const x = i / 10; tickPts.push(toWorld(x, -0.14), toWorld(x, i % 5 === 0 ? -0.2 : -0.17)); }
  const ticks = new THREE.BufferGeometry().setFromPoints(tickPts); geos.push(ticks); group.add(new THREE.LineSegments(ticks, lineMat));
  // playhead
  const headGeo = new THREE.SphereGeometry(0.17, 24, 16); geos.push(headGeo);
  const head = new THREE.Mesh(headGeo, cream); group.add(head);
  const stemMat = new THREE.LineBasicMaterial({ color: 0xf2efe9 }); mats.push(stemMat);
  const stemGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 1, 0)]); geos.push(stemGeo);
  const stem = new THREE.Line(stemGeo, stemMat); group.add(stem);
  function setPlayhead(tau) {
    const y = yAtTime(tau), p = toWorld(tau, y), b = toWorld(tau, -0.14);
    head.position.copy(p); stem.position.copy(b); stem.scale.set(1, p.y - b.y, 1);
  }

  scene.add(new THREE.HemisphereLight(0xf2efe9, 0x1a1a1f, 0.7));
  const key = new THREE.DirectionalLight(0xfff0e0, 2.2); key.position.set(3, 4, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0x6aa0ff, 1.2); rim.position.set(-5, -2, -3); scene.add(rim);

  const target = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  const onMove = (e) => { target.x = (e.clientX / innerWidth - 0.5) * 2; target.y = (e.clientY / innerHeight - 0.5) * 2; };
  if (!reduced && !coarse) addEventListener('pointermove', onMove, { passive: true });

  function size() {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    renderer.setSize(w, h, false); camera.aspect = w / h;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const needW = W * 1.28, needH = H * 1.7;                                // room for rotation + handles
    camera.position.z = Math.max(needH / (2 * tan), needW / (2 * tan * camera.aspect));
    camera.updateProjectionMatrix();
  }
  size();
  const ro = new ResizeObserver(() => { size(); draw(); }); ro.observe(canvas.parentElement);

  let frames = 0, running = false, visible = true, disposed = false;
  const clock = new THREE.Clock();
  function draw() {
    const t = clock.getElapsedTime();
    if (reduced) { group.rotation.set(RESTING_POSE.rx, RESTING_POSE.ry, 0); setPlayhead(RESTING_POSE.playhead); }
    else {
      cur.x += (target.x - cur.x) * 0.06; cur.y += (target.y - cur.y) * 0.06;
      const scroll = Math.min(scrollY / Math.max(1, innerHeight), 1.5);
      group.rotation.set(RESTING_POSE.rx + cur.y * 0.2 + scroll * 0.25, RESTING_POSE.ry + Math.sin(t * 0.35) * 0.25 + cur.x * 0.35 + scroll * 0.5, 0);
      const cycle = (t % 5) / 5;                                              // 5s loop: run, then hold
      setPlayhead(cycle < 0.7 ? yAtTimeSafe(cycle / 0.7) : 1);
    }
    renderer.render(scene, camera); frames++; onFrame(frames);
  }
  const yAtTimeSafe = (u) => u;                                              // playhead time is linear; its height follows the curve
  function start() { if (running || reduced || disposed) return; running = true; renderer.setAnimationLoop(draw); }
  function stop() { if (!running) return; running = false; renderer.setAnimationLoop(null); }

  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible && !document.hidden ? start() : stop(); });
  io.observe(canvas.parentElement);
  const onVis = () => (document.hidden ? stop() : visible && start()); document.addEventListener('visibilitychange', onVis);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stop(); onLost(); });

  draw(); start();
  return function dispose() {
    disposed = true; stop(); io.disconnect(); ro.disconnect(); removeEventListener('pointermove', onMove); document.removeEventListener('visibilitychange', onVis);
    geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); renderer.dispose();
  };
}
