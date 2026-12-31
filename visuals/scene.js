import * as THREE from 'three';

const mode = new URLSearchParams(location.search).get('mode') || 'banner';
const cityMode = mode === 'city';
document.body.classList.toggle('city', cityMode);
const palette = {
  black: 0x0e1116,
  coal: 0x171c23,
  pine: 0x1f5c43,
  emerald: 0x358f68,
  sage: 0x62bd8f,
  amber: 0xd9a05b,
  gold: 0xefc98f,
  gridMajor: 0x2a333e,
  gridMinor: 0x181e26,
  window: 0x0f151b,
};
const scene = new THREE.Scene();
scene.background = new THREE.Color(palette.black);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.body.prepend(renderer.domElement);
const aspect = innerWidth / innerHeight;
const view = cityMode ? 27 : 11;
const camera = new THREE.OrthographicCamera(-view * aspect / 2, view * aspect / 2, view / 2, -view / 2, .1, 200);
scene.add(new THREE.HemisphereLight(0xf2efe9, palette.coal, 2.0));
const key = new THREE.DirectionalLight(0xfff6e8, 3.0); key.position.set(-8, 18, 12); scene.add(key);
const rim = new THREE.DirectionalLight(palette.sage, 1.5); rim.position.set(12, 8, -12); scene.add(rim);

const material = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .55, metalness: .15, ...extra });
const dark = material(palette.coal);
const grey = material(palette.pine);
const stone = material(palette.emerald);
const sageMat = material(palette.sage);
const ivory = material(palette.amber, { roughness: .42, metalness: .22 });
const windowMat = material(palette.window, { roughness: .8, metalness: .05 });
const luminous = new THREE.MeshBasicMaterial({ color: palette.gold });
const fineLine = new THREE.LineBasicMaterial({ color: palette.amber, transparent: true, opacity: .35 });
function box(w, h, d, mat, parent, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z); parent.add(mesh); return mesh;
}
function outline(mesh, opacity = .18) {
  const line = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color: 0xe8e6df, transparent: true, opacity }));
  mesh.add(line); return line;
}
function line(points, parent = scene, mat = fineLine) {
  const obj = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points.map(p => new THREE.Vector3(...p))), mat); parent.add(obj); return obj;
}
function ring(radius, parent) {
  const points = Array.from({ length: 129 }, (_, i) => [Math.cos(i / 128 * Math.PI * 2) * radius, 0, Math.sin(i / 128 * Math.PI * 2) * radius]);
  return line(points, parent);
}
const exhibit = new THREE.Group(); scene.add(exhibit);
const floaters = [], packets = [], towers = [];
let calendar;

if (!cityMode) {
  // An exploded server architecture: separate layers, connected by data paths.
  exhibit.position.set(4.6, 1.05, 0);
  const plinth = box(6.4, .34, 5.2, dark, exhibit, 0, -2, 0); outline(plinth);
  for (let i = 0; i < 4; i++) {
    const layer = new THREE.Group(); exhibit.add(layer);
    layer.userData.y = -1.45 + i * 1.04;
    const slab = box(3.6, .23, 2.9, i % 2 ? stone : grey, layer); outline(slab, .35);
    for (let j = 0; j < 5; j++) {
      box(.26, .035, 1.85, i % 2 ? grey : stone, layer, -.9 + j * .45, .14, 0);
    }
    box(.6, .08, .2, luminous, layer, 1.05, .17, 1.12);
    for (let j = 0; j < 3; j++) box(.11, .09, .06, luminous, layer, -1.15 + j * .23, -.02, 1.48);
    floaters.push(layer);
  }
  // Floating processor and two satellite service nodes.
  const core = new THREE.Group(); exhibit.add(core); core.userData.y = 3.05;
  const chip = box(1.15, .65, 1.15, ivory, core); outline(chip, .5);
  for (let j = 0; j < 4; j++) {
    box(.1, .12, .28, stone, core, -.4 + j * .27, 0, .7);
    box(.1, .12, .28, stone, core, -.4 + j * .27, 0, -.7);
  }
  floaters.push(core);
  for (const side of [-1, 1]) {
    const satellite = new THREE.Group(); satellite.position.set(side * 2.75, 0, .4); exhibit.add(satellite); satellite.userData.y = .2;
    outline(box(.75, .75, .75, grey, satellite), .6); floaters.push(satellite);
    line([[side * 2.75, .2, .4], [side * 2.75, -1.8, .4], [0, -1.8, .4]], exhibit);
  }
  for (const x of [-1.5, 1.5]) {
    line([[x, -1.8, -.95], [x, 3.2, -.95]], exhibit);
    const packet = box(.075, .2, .075, luminous, exhibit, x, 0, -.95); packets.push(packet);
  }
  const halo = ring(3.7, exhibit); halo.position.y = -1.8;
  const dots = new THREE.Group(); exhibit.add(dots);
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12;
    box(.04, .04, .04, luminous, dots, Math.cos(a) * 3.7, -1.8, Math.sin(a) * 3.7);
  }
  window.renderFrame = t => {
    const phase = t / 6 * Math.PI * 2;
    exhibit.rotation.y = -.35 + .17 * Math.sin(phase);
    floaters.forEach((layer, i) => { layer.position.y = layer.userData.y + Math.sin(phase + i * .6) * .16; });
    packets.forEach((packet, i) => { packet.position.y = -1.8 + ((t / 3 + i * .5) % 1) * 5; });
    camera.position.set(13, 8, 17); camera.lookAt(0, .55, 0);
    renderer.render(scene, camera);
  };
} else {
  calendar = await (await fetch('/city-data.json')).json();
  document.querySelector('#total').textContent = calendar.total.toLocaleString();
  document.querySelector('#edition').textContent = 'CONTRIBUTION CITY / 02';
  document.querySelector('#footnote').textContent = calendar.range;
  document.querySelector('#signature').textContent = 'TWO DISTRICTS / ONE YEAR OF BUILDING';
  // Fold the calendar into two districts. Each tower remains one contribution day.
  // Heights come directly from the upstream contribution geometry, never invented.
  const pitch = .74, districtGap = 1.1;
  const base = box(21.4, .38, 12.5, dark, exhibit, 0, -.25, 0); outline(base, .25);
  calendar.cells.forEach((cell, index) => {
    const week = Math.floor(index / 7), day = index % 7;
    const district = Math.floor(week / 27), column = week % 27;
    const x = (column - 13) * pitch;
    const z = (day - 3) * pitch + (district ? 3.1 : -3.1);
    const height = cell.level === 0 ? .06 : .18 + cell.height * .045;
    const mat = [dark, grey, stone, sageMat, ivory][cell.level];
    const tower = box(.57, height, .57, mat, exhibit, x, height / 2, z);
    if (cell.level > 0) outline(tower, .14);
    towers.push({ tower, height });
    if (cell.level >= 2) {
      for (let floor = .25; floor < height - .08; floor += .23) {
        box(.32, .024, .012, windowMat, tower, 0, floor - height / 2, .292);
      }
    }
  });
  // Boulevard signals travel along the calendar without changing its data.
  line([[-10.2, .02, 0], [10.2, .02, 0]], exhibit);
  for (let i = 0; i < 8; i++) packets.push(box(.16, .045, .045, luminous, exhibit));
  const sweep = box(.045, .012, 11.6, luminous, exhibit, 0, .03, 0);
  const grid = new THREE.GridHelper(22, 27, palette.gridMajor, palette.gridMinor); grid.position.y = -.038; exhibit.add(grid);
  window.renderFrame = t => {
    const phase = t / 6 * Math.PI * 2;
    // Camera motion loops cleanly; contribution heights remain constant.
    camera.position.set(17 + 1.8 * Math.sin(phase), 21, 23 + 1.5 * Math.cos(phase));
    camera.lookAt(0, .25, 0);
    packets.forEach((packet, i) => { packet.position.set(-10 + ((t / 6 + i / 8) % 1) * 20, .045, i % 2 ? -.15 : .15); });
    sweep.position.x = Math.sin(phase) * 10;
    renderer.render(scene, camera);
  };
}
window.renderFrame(0);
window.sceneReady = true;
if (!new URLSearchParams(location.search).has('capture')) {
  const start = performance.now();
  const tick = now => { window.renderFrame((now - start) / 1000 % 6); requestAnimationFrame(tick); };
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(tick);
}
