// Three.js scene for the "Construyo lo que imagines" section.
// Loaded on demand by js/landing.js. Pieces go from chaos to an ordered
// structure as you scroll through the section, and follow the pointer.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js';

export function start(section) {
  const small = window.innerWidth < 700;
  const renderer = new THREE.WebGLRenderer({ antialias: !small, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.5));
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  section.prepend(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 0, 16);

  scene.add(new THREE.AmbientLight(0x404070, 1.2));
  const l1 = new THREE.PointLight(0xff3d8b, 160, 60);
  l1.position.set(-8, 6, 8);
  const l2 = new THREE.PointLight(0x22d3ee, 160, 60);
  l2.position.set(8, -4, 8);
  scene.add(l1, l2);

  const geos = [
    new THREE.IcosahedronGeometry(0.62, 0),
    new THREE.BoxGeometry(0.9, 0.9, 0.9),
    new THREE.TorusGeometry(0.5, 0.18, 8, 20),
    new THREE.OctahedronGeometry(0.65, 0),
  ];
  const colors = [0x7c3aed, 0x22d3ee, 0xff3d8b, 0xffe14d];
  const group = new THREE.Group();
  group.position.x = small ? 0 : 3.2;
  scene.add(group);

  const COUNT = small ? 24 : 40;
  const items = [];
  const cols = 5;
  for (let i = 0; i < COUNT; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: colors[i % colors.length],
      emissive: colors[i % colors.length],
      emissiveIntensity: 0.25,
      roughness: 0.35,
      metalness: 0.4,
      flatShading: true,
    });
    const mesh = new THREE.Mesh(geos[i % geos.length], mat);
    // Chaos: scattered in a wide cloud.
    const chaos = new THREE.Vector3((Math.random() - 0.5) * 18, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 10);
    // Order: a neat stack of layers, like a product being assembled.
    const layer = Math.floor(i / (cols * 2));
    const idx = i % (cols * 2);
    const order = new THREE.Vector3((idx % cols - (cols - 1) / 2) * 1.15, layer * 1.15 - 1.6, (Math.floor(idx / cols) - 0.5) * 1.15);
    const spin = new THREE.Vector3(Math.random() * 0.01, Math.random() * 0.012, Math.random() * 0.008);
    mesh.position.copy(chaos);
    group.add(mesh);
    items.push({ mesh, chaos, order, spin });
  }

  const size = () => {
    const w = section.clientWidth;
    const h = section.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  size();
  window.addEventListener('resize', size);

  let px = 0;
  let py = 0;
  window.addEventListener('pointermove', (e) => {
    px = (e.clientX / window.innerWidth) * 2 - 1;
    py = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  let visible = true;
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; if (visible) loop(); }).observe(section);

  const tmp = new THREE.Vector3();
  const ease = (t) => t * t * (3 - 2 * t);
  let running = false;

  function loop() {
    if (running) return;
    running = true;
    requestAnimationFrame(frame);
  }

  function frame() {
    if (!visible) { running = false; return; }
    const r = section.getBoundingClientRect();
    const vh = window.innerHeight;
    const t = ease(Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height * 0.4))));
    for (const it of items) {
      tmp.copy(it.chaos).lerp(it.order, t);
      it.mesh.position.lerp(tmp, 0.08);
      it.mesh.rotation.x += it.spin.x * (1.4 - t);
      it.mesh.rotation.y += it.spin.y * (1.4 - t);
      it.mesh.rotation.z += it.spin.z * (1.4 - t);
    }
    group.rotation.y += ((px * 0.6 + t * 0.6) - group.rotation.y) * 0.05;
    group.rotation.x += ((py * 0.3) - group.rotation.x) * 0.05;
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  document.documentElement.classList.add('has-3d');
  loop();
}
