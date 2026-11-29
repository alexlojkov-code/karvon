/**
 * WebGL-сцена пробного среза AWWWARDS: одна канва поверх страницы, камера «в пикселях» —
 * 1 единица мира = 1 CSS-пиксель на плоскости z = 0, поэтому 3D-объекты точно садятся
 * на места DOM-элементов (звезда — в «О» слова KARV✦N, фото — в рамку на странице).
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface Stage {
  star: THREE.Group;
  /** Посадить звезду в прямоугольник DOM-элемента (центр и диаметр) */
  placeStar(rect: { x: number; y: number; size: number }): void;
  /** Фото-плоскость, следующая за DOM-элементом */
  addImage(el: HTMLElement, url: string): Promise<ImagePlane>;
  /** Наклон звезды за курсором, −1…1 */
  tilt: { x: number; y: number };
  render(dt: number): void;
  resize(): void;
  dispose(): void;
}

export interface ImagePlane {
  uniforms: {
    uVelocity: { value: number };
    uHover: { value: number };
    uColor: { value: number };
    uTime: { value: number };
  };
  sync(): void;
}

/** Контур восьмиконечной звезды-хатама: 16 вершин, внешние и внутренние по очереди */
function khatamShape(r: number, inner: number): THREE.Shape {
  const s = new THREE.Shape();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + Math.PI / 16;
    const rr = i % 2 === 0 ? r : r * inner;
    const x = Math.cos(a) * rr;
    const y = Math.sin(a) * rr;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  // восьмиугольное «окно» под эмаль
  const hole = new THREE.Path();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const x = Math.cos(a) * r * 0.42;
    const y = Math.sin(a) * r * 0.42;
    if (i === 0) hole.moveTo(x, y);
    else hole.lineTo(x, y);
  }
  hole.closePath();
  s.holes.push(hole);
  return s;
}

const VERT = /* glsl */ `
  uniform float uVelocity;
  uniform float uTime;
  uniform float uHover;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    // изгиб полотна от скорости прокрутки: края отстают, середина ведёт
    float bend = sin(uv.x * 3.14159) * uVelocity * 60.0;
    p.y += bend;
    // мягкая волна при наведении
    p.z += sin(uv.x * 10.0 + uTime * 2.0) * sin(uv.y * 8.0 + uTime * 1.6) * 6.0 * uHover;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const FRAG = /* glsl */ `
  uniform sampler2D uTex;
  uniform float uVelocity;
  uniform float uColor;
  uniform vec2 uPlane;
  uniform vec2 uImage;
  varying vec2 vUv;
  void main() {
    // object-fit: cover
    vec2 ratio = vec2(
      min((uPlane.x / uPlane.y) / (uImage.x / uImage.y), 1.0),
      min((uPlane.y / uPlane.x) / (uImage.y / uImage.x), 1.0)
    );
    vec2 uv = vec2(vUv.x * ratio.x + (1.0 - ratio.x) * 0.5, vUv.y * ratio.y + (1.0 - ratio.y) * 0.5);
    // расслоение каналов от скорости — как плёнка на быстрой протяжке
    float shift = uVelocity * 0.02;
    float r = texture2D(uTex, uv + vec2(0.0, shift)).r;
    float g = texture2D(uTex, uv).g;
    float b = texture2D(uTex, uv - vec2(0.0, shift)).b;
    vec3 col = vec3(r, g, b);
    // из золотого дуотона — в цвет по мере раскрытия
    float l = dot(col, vec3(0.299, 0.587, 0.114));
    vec3 duo = mix(vec3(0.055, 0.07, 0.18), vec3(0.89, 0.71, 0.29), l);
    gl_FragColor = vec4(mix(duo, col, uColor), 1.0);
  }
`;

export function createStage(canvas: HTMLCanvasElement): Stage {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(30, 1, 10, 10000);
  const DIST = 1400;

  // Звезда: золото с фаской + бирюзовая эмаль внутри
  const star = new THREE.Group();
  const R = 1; // единичный радиус, масштаб задаёт placeStar
  const gold = new THREE.MeshPhysicalMaterial({
    color: 0xe0b04a,
    metalness: 1,
    roughness: 0.18,
    clearcoat: 0.6,
    clearcoatRoughness: 0.15,
  });
  const body = new THREE.Mesh(
    new THREE.ExtrudeGeometry(khatamShape(R, 0.72), {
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
    new THREE.CylinderGeometry(R * 0.44, R * 0.44, 0.12, 8, 1),
    new THREE.MeshPhysicalMaterial({
      color: 0x1e9aa0,
      metalness: 0.1,
      roughness: 0.25,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
    }),
  );
  enamel.rotation.x = Math.PI / 2;
  enamel.rotation.y = Math.PI / 8;
  // золотой шарик-кабошон в центре
  const pearl = new THREE.Mesh(new THREE.SphereGeometry(R * 0.13, 32, 16), gold);
  pearl.position.z = 0.1;
  star.add(body, enamel, pearl);
  scene.add(star);
  const key = new THREE.DirectionalLight(0xfff1d0, 2.2);
  key.position.set(-1, 1.5, 2);
  scene.add(key, new THREE.AmbientLight(0xffffff, 0.15));

  const planes: { mesh: THREE.Mesh; el: HTMLElement; mat: THREE.ShaderMaterial }[] = [];
  const tilt = { x: 0, y: 0 };
  const cur = { x: 0, y: 0 };
  let W = 0;
  let H = 0;
  let spin = 0;

  const resize = () => {
    W = window.innerWidth;
    H = window.innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.fov = (2 * Math.atan(H / 2 / DIST) * 180) / Math.PI;
    camera.position.set(0, 0, DIST);
    camera.updateProjectionMatrix();
  };
  resize();

  const toWorld = (x: number, y: number) => ({ x: x - W / 2, y: H / 2 - y });

  return {
    star,
    tilt,
    placeStar({ x, y, size }) {
      const p = toWorld(x, y);
      star.position.set(p.x, p.y, 0);
      star.scale.setScalar(size / 2);
    },
    async addImage(el, url) {
      const tex = await new THREE.TextureLoader().loadAsync(url);
      tex.colorSpace = THREE.SRGBColorSpace;
      const uniforms = {
        uTex: { value: tex },
        uVelocity: { value: 0 },
        uHover: { value: 0 },
        uColor: { value: 0 },
        uTime: { value: 0 },
        uPlane: { value: new THREE.Vector2(1, 1) },
        uImage: { value: new THREE.Vector2(tex.image.width, tex.image.height) },
      };
      const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 48, 24), mat);
      mesh.renderOrder = -1;
      scene.add(mesh);
      const entry = { mesh, el, mat };
      planes.push(entry);
      const sync = () => {
        const r = el.getBoundingClientRect();
        const p = toWorld(r.left + r.width / 2, r.top + r.height / 2);
        mesh.position.set(p.x, p.y, -1);
        mesh.scale.set(r.width, r.height, 1);
        uniforms.uPlane.value.set(r.width, r.height);
        mesh.visible = r.bottom > -50 && r.top < H + 50 && r.width > 1;
      };
      sync();
      return { uniforms, sync };
    },
    render(dt) {
      spin += dt * 0.35;
      cur.x += (tilt.x - cur.x) * Math.min(1, dt * 4);
      cur.y += (tilt.y - cur.y) * Math.min(1, dt * 4);
      // покачивание ±35°, а не полный оборот: звезда никогда не встаёт ребром
      star.rotation.set(-0.22 + cur.y * 0.45, Math.sin(spin) * 0.6 + cur.x * 0.5, 0.1);
      for (const p of planes) {
        p.mat.uniforms.uTime!.value += dt;
        const r = p.el.getBoundingClientRect();
        const c = toWorld(r.left + r.width / 2, r.top + r.height / 2);
        p.mesh.position.set(c.x, c.y, -1);
        p.mesh.scale.set(r.width, r.height, 1);
        (p.mat.uniforms.uPlane!.value as THREE.Vector2).set(r.width, r.height);
        p.mesh.visible = r.bottom > -50 && r.top < H + 50 && r.width > 1;
      }
      renderer.render(scene, camera);
    },
    resize,
    dispose() {
      renderer.dispose();
      pmrem.dispose();
    },
  };
}
