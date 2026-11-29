/**
 * 3D-звезда-хатам первого экрана: золото с фаской и бирюзовая эмаль.
 * Канва маленькая — ровно гнездо «О» в слове KARV✦N с запасом под наклон, —
 * поэтому сцена дешёвая; three.js грузится отдельным чанком только на десктопе.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface StarStage {
  /** Наклон за курсором, −1…1 */
  tilt: { x: number; y: number };
  /** Добавочный поворот от прокрутки, радианы */
  spin: { value: number };
  render(dt: number): void;
  resize(): void;
  dispose(): void;
}

/** Контур восьмиконечной звезды: 16 вершин, внешние и внутренние по очереди, с восьмиугольным окном */
function khatamShape(r: number, inner: number): THREE.Shape {
  const s = new THREE.Shape();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + Math.PI / 16;
    const rr = i % 2 === 0 ? r : r * inner;
    if (i === 0) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  s.closePath();
  const hole = new THREE.Path();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    if (i === 0) hole.moveTo(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42);
    else hole.lineTo(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42);
  }
  hole.closePath();
  s.holes.push(hole);
  return s;
}

/** Звезда вписана в канву: радиус = `fill` от половины меньшей стороны */
export function createStar(canvas: HTMLCanvasElement, fill = 0.62): StarStage {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  // на светлой бумаге металл не должен выгорать в белое
  renderer.toneMappingExposure = 0.82;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
  camera.position.set(0, 0, 6);

  const gold = new THREE.MeshPhysicalMaterial({
    color: 0xd4a33f,
    metalness: 1,
    roughness: 0.22,
    clearcoat: 0.6,
    clearcoatRoughness: 0.15,
  });
  const body = new THREE.Mesh(
    new THREE.ExtrudeGeometry(khatamShape(1, 0.72), {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 6,
      curveSegments: 1,
    }),
    gold,
  );
  body.geometry.center();
  const enamel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.44, 0.44, 0.12, 8, 1),
    new THREE.MeshPhysicalMaterial({
      color: 0x168a90,
      metalness: 0.1,
      roughness: 0.25,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
    }),
  );
  enamel.rotation.set(Math.PI / 2, Math.PI / 8, 0);
  const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 32, 16), gold);
  pearl.position.z = 0.1;
  const star = new THREE.Group();
  star.add(body, enamel, pearl);
  scene.add(star);
  const key = new THREE.DirectionalLight(0xfff1d0, 2);
  key.position.set(-1, 1.5, 2);
  scene.add(key, new THREE.AmbientLight(0xffffff, 0.12));

  const tilt = { x: 0, y: 0 };
  const spin = { value: 0 };
  const cur = { x: 0, y: 0 };
  let sway = 0;

  const resize = () => {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // видимая высота на z=0 — подгоняем масштаб так, чтобы звезда заняла `fill` меньшей стороны
    const visH = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    const visMin = Math.min(visH, visH * camera.aspect);
    star.scale.setScalar((visMin / 2) * fill);
  };
  resize();

  return {
    tilt,
    spin,
    render(dt) {
      sway += dt * 0.35;
      cur.x += (tilt.x - cur.x) * Math.min(1, dt * 4);
      cur.y += (tilt.y - cur.y) * Math.min(1, dt * 4);
      // покачивание ±35°, а не полный оборот: звезда не встаёт ребром
      star.rotation.set(-0.22 + cur.y * 0.45, Math.sin(sway) * 0.6 + cur.x * 0.5, 0.1 + spin.value);
      renderer.render(scene, camera);
    },
    resize,
    dispose() {
      renderer.dispose();
      pmrem.dispose();
    },
  };
}
