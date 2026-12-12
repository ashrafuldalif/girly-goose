/* ==========================================================================
   Goose companion engine
   Ported from goose-p1 / goose-chat-widget. Renders the transparent 3D goose,
   its props, and its idle behaviour. No chat UI lives here — the storefront
   ChatWidget drives moods, theme, and open state.
   ========================================================================== */

import * as THREE from "three";

export function createGoose({ host, theme = "light", reducedMotion = false }) {
  if (!host) throw new Error("Goose needs a host element");

  let themeMode = theme === "dark" ? "dark" : "light";
  let RM = Boolean(reducedMotion);
  let isOpen = false;
  let busy = false;
  let lastAct = performance.now();
  let disposed = false;
  let rafId = 0;

  const canvas = document.createElement("canvas");
  canvas.className = "goose-canvas";
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.setClearColor(0x000000, 0);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
if ('useLegacyLights' in renderer) renderer.useLegacyLights = false;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, .1, 60);
camera.position.set(2.6, 2.4, 5.75);
camera.lookAt(0.15, 1.1, 0);

const hemiLight = new THREE.HemisphereLight(0xfffdf8, 0xe8c7a8, 1.05);
hemiLight.position.set(0, 8, 0);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff5e6, 1.35);
keyLight.position.set(3.5, 6.2, 4.5);
keyLight.castShadow = true;
keyLight.shadow.mapSize.width = 1024;
keyLight.shadow.mapSize.height = 1024;
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 16;
const sd = 2.8;
keyLight.shadow.camera.left = -sd;
keyLight.shadow.camera.right = sd;
keyLight.shadow.camera.top = sd;
keyLight.shadow.camera.bottom = -sd;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xffdcb8, .65);
rimLight.position.set(-4, 3.5, -3.5);
scene.add(rimLight);

/* =============== TOON + INK OUTLINE HELPERS =============== */
function createToonGradient(steps) {
  const data = new Uint8Array(steps.length * 4);
  steps.forEach((val, idx) => {
    data[idx * 4 + 0] = val;
    data[idx * 4 + 1] = val;
    data[idx * 4 + 2] = val;
    data[idx * 4 + 3] = 255;
  });
  const tex = new THREE.DataTexture(data, steps.length, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

const toonGrad3 = createToonGradient([205, 240, 255]);
const toonGradBeak = createToonGradient([195, 232, 255]);

const MAT = {
  body: new THREE.MeshToonMaterial({ color: 0xfff8ed, gradientMap: toonGrad3 }),
  bellyHighlight: new THREE.MeshToonMaterial({ color: 0xfffdf8, gradientMap: toonGrad3 }),
  wingCovert: new THREE.MeshToonMaterial({ color: 0xfff5e6, gradientMap: toonGrad3 }),
  featherCrease: new THREE.MeshBasicMaterial({ color: 0xd8b89a }),
  outline: new THREE.MeshBasicMaterial({ color: 0x6e4a3a, side: THREE.BackSide }),
  beak: new THREE.MeshToonMaterial({ color: 0xffa838, gradientMap: toonGradBeak }),
  beakInner: new THREE.MeshBasicMaterial({ color: 0xa63c46 }),
  tongue: new THREE.MeshToonMaterial({ color: 0xf47280, gradientMap: toonGrad3 }),
  eye: new THREE.MeshBasicMaterial({ color: 0x2f1e18 }),
  eyeHighlight: new THREE.MeshBasicMaterial({ color: 0xffffff }),
  tear: new THREE.MeshBasicMaterial({ color: 0x8fd5f2, transparent: true, opacity: 0.85 }),
  cheek: new THREE.MeshBasicMaterial({ color: 0xff96ae, transparent: true, opacity: 0.78 }),
  shadesFrame: new THREE.MeshToonMaterial({ color: 0xe68d25, gradientMap: toonGradBeak }),
  shadesLens: new THREE.MeshStandardMaterial({ color: 0x241a22, roughness: 0.18, metalness: 0.25 }),
  knifeHandle: new THREE.MeshToonMaterial({ color: 0x45312b, gradientMap: toonGrad3 }),
  knifeBlade: new THREE.MeshStandardMaterial({ color: 0xe4ebf0, roughness: 0.22, metalness: 0.75 }),
  torchBody: new THREE.MeshToonMaterial({ color: 0x8c959e, gradientMap: toonGrad3 }),
  torchLens: new THREE.MeshBasicMaterial({ color: 0xfff4ad })
};

function addOutline(mesh, thickness = 0.021, scaleVec = null) {
  const outlineGeo = mesh.geometry.clone();
  if (scaleVec) {
    outlineGeo.scale(scaleVec[0], scaleVec[1], scaleVec[2]);
  } else {
    const pos = outlineGeo.attributes.position;
    const norm = outlineGeo.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(
        i,
        pos.getX(i) + norm.getX(i) * thickness,
        pos.getY(i) + norm.getY(i) * thickness,
        pos.getZ(i) + norm.getZ(i) * thickness
      );
    }
    outlineGeo.computeVertexNormals();
  }
  const outlineMesh = new THREE.Mesh(outlineGeo, MAT.outline);
  mesh.add(outlineMesh);
  return outlineMesh;
}

/* =============== GOOSE BODY =============== */
const gooseRoot = new THREE.Group();
scene.add(gooseRoot);

/* soft grounding shadow painted on the page — no studio floor */
function createSoftShadowTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, size * 0.03, size / 2, size / 2, size * 0.5);
  grad.addColorStop(0, 'rgba(255,255,255,0.92)');
  grad.addColorStop(0.38, 'rgba(255,255,255,0.52)');
  grad.addColorStop(0.7, 'rgba(255,255,255,0.16)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const shadowMat = new THREE.MeshBasicMaterial({
  map: createSoftShadowTexture(),
  color: 0x2f1d14,
  transparent: true,
  opacity: 0.46,
  depthWrite: false,
  toneMapped: false
});
const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.15), shadowMat);
contactShadow.rotation.x = -Math.PI / 2;
contactShadow.position.set(0, 0.004, 0.06);
scene.add(contactShadow);

const bodyPivot = new THREE.Group();
bodyPivot.position.set(0, 0.24, 0);
gooseRoot.add(bodyPivot);

const lathePoints = [
  new THREE.Vector2(0.00, 0.00),
  new THREE.Vector2(0.28, 0.01),
  new THREE.Vector2(0.46, 0.09),
  new THREE.Vector2(0.56, 0.25),
  new THREE.Vector2(0.58, 0.44),
  new THREE.Vector2(0.52, 0.64),
  new THREE.Vector2(0.41, 0.82),
  new THREE.Vector2(0.32, 0.98),
  new THREE.Vector2(0.29, 1.15),
  new THREE.Vector2(0.28, 1.32),
  new THREE.Vector2(0.00, 1.35)
];
const torsoGeo = new THREE.LatheGeometry(lathePoints, 44);
const tPos = torsoGeo.attributes.position;
for (let i = 0; i < tPos.count; i++) {
  let x = tPos.getX(i);
  let y = tPos.getY(i);
  let z = tPos.getZ(i);
  x *= 1.04;
  const lowerWeight = Math.max(0, 1 - y / 0.85);
  if (z > 0) z *= 1.08 + lowerWeight * 0.14;
  else z *= 1.12 + lowerWeight * 0.24;
  const neckFactor = Math.max(0, (y - 0.68) / 0.65);
  z += Math.pow(neckFactor, 1.45) * 0.11;
  tPos.setXYZ(i, x, y, z);
}
torsoGeo.computeVertexNormals();

const torsoMesh = new THREE.Mesh(torsoGeo, MAT.body);
torsoMesh.castShadow = true;
torsoMesh.receiveShadow = true;
addOutline(torsoMesh, 0.021);
bodyPivot.add(torsoMesh);

const chestFluff = new THREE.Mesh(
  new THREE.TorusGeometry(0.055, 0.011, 8, 18, Math.PI * 0.85),
  MAT.featherCrease
);
chestFluff.position.set(0.02, 0.56, 0.61);
chestFluff.rotation.set(0.15, 0.1, Math.PI * 1.08);
bodyPivot.add(chestFluff);

const tailGroup = new THREE.Group();
tailGroup.position.set(0, 0.44, -0.64);
tailGroup.rotation.x = -0.45;
bodyPivot.add(tailGroup);

const tailMain = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.30, 20), MAT.body);
tailMain.rotation.x = -Math.PI * 0.38;
tailMain.scale.set(1.15, 1.0, 0.88);
tailMain.castShadow = true;
addOutline(tailMain, 0.021);
tailGroup.add(tailMain);

const tailLobeL = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 14), MAT.body);
tailLobeL.position.set(-0.075, 0.02, -0.02);
addOutline(tailLobeL, 0.018);
tailGroup.add(tailLobeL);

const tailLobeR = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 14), MAT.body);
tailLobeR.position.set(0.075, 0.02, -0.02);
addOutline(tailLobeR, 0.018);
tailGroup.add(tailLobeR);

/* =============== HEAD, HAIR & FACE =============== */
const headPivot = new THREE.Group();
headPivot.position.set(0, 1.24, 0.11);
bodyPivot.add(headPivot);

const headGeo = new THREE.SphereGeometry(0.44, 40, 32);
const hPos = headGeo.attributes.position;
for (let i = 0; i < hPos.count; i++) {
  let x = hPos.getX(i);
  let y = hPos.getY(i);
  let z = hPos.getZ(i);
  const cheekWeight = Math.max(0, -y / 0.44);
  x *= 1.06 + cheekWeight * 0.11;
  y *= 0.96;
  z *= 1.02 + cheekWeight * 0.06;
  hPos.setXYZ(i, x, y, z);
}
headGeo.computeVertexNormals();

const headMesh = new THREE.Mesh(headGeo, MAT.body);
headMesh.position.set(0, 0.25, 0);
headMesh.castShadow = true;
headMesh.receiveShadow = true;
addOutline(headMesh, 0.021);
headPivot.add(headMesh);

const hairGroup = new THREE.Group();
hairGroup.position.set(0, 0.66, -0.01);
headPivot.add(hairGroup);

const hairSpecs = [
  { pos: [-0.042, 0.04, 0.01], rot: [0.05, 0, 0.34], scale: [0.65, 1.45, 0.65] },
  { pos: [0.012, 0.065, 0.00], rot: [-0.04, 0, -0.14], scale: [0.72, 1.75, 0.72] },
  { pos: [0.062, 0.035, -0.01], rot: [0.06, 0, -0.46], scale: [0.60, 1.32, 0.60] }
];
hairSpecs.forEach((s) => {
  const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 14), MAT.body);
  tuft.position.set(...s.pos);
  tuft.rotation.set(...s.rot);
  tuft.scale.set(...s.scale);
  addOutline(tuft, 0.017);
  hairGroup.add(tuft);
});

/* =============== ARTICULATED WINGS & FEATHER FANS =============== */
function createFeatherBlade(length, width, camber, curveBack) {
  const shape = new THREE.Shape();
  const hw = width * 0.5;
  shape.moveTo(-hw * 0.65, 0);
  shape.bezierCurveTo(-hw * 1.05, length * 0.35, -hw * 0.95, length * 0.78, 0, length);
  shape.bezierCurveTo(hw * 0.95, length * 0.78, hw * 1.05, length * 0.35, hw * 0.65, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 4,
    bevelSize: 0.011,
    bevelThickness: 0.011
  });

  geo.rotateX(Math.PI);
  geo.translate(0, 0, 0.013);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = Math.min(1, Math.max(0, -y / length));
    const archZ = -Math.pow(t, 1.55) * camber - Math.pow(x / (hw || 1), 2) * 0.012;
    const sweepZ = -Math.pow(t, 1.8) * curveBack;
    pos.setZ(i, z + archZ + sweepZ);
  }
  geo.computeVertexNormals();

  const bladeGroup = new THREE.Group();
  const mesh = new THREE.Mesh(geo, MAT.body);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  addOutline(mesh, 0.032, [1.075, 1.025, 1.16]);
  bladeGroup.add(mesh);

  const creaseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -length * 0.16, 0.024),
    new THREE.Vector3(0, -length * 0.48, 0.024 - camber * 0.25),
    new THREE.Vector3(0, -length * 0.78, 0.024 - camber * 0.62)
  ]);
  const creaseMesh = new THREE.Mesh(
    new THREE.TubeGeometry(creaseCurve, 8, 0.0055, 6, false),
    MAT.featherCrease
  );
  bladeGroup.add(creaseMesh);

  return bladeGroup;
}

function createCartoonWing(side) {
  const shoulderPivot = new THREE.Group();
  shoulderPivot.position.set(side * 0.50, 0.76, -0.02);

  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.19, 22, 18), MAT.body);
  shoulderCap.scale.set(0.68, 1.15, 1.05);
  shoulderCap.position.set(side * 0.02, -0.04, -0.02);
  shoulderCap.castShadow = true;
  addOutline(shoulderCap, 0.026, [1.08, 1.035, 1.045]);
  shoulderPivot.add(shoulderCap);

  const upperArmGeo = new THREE.SphereGeometry(0.20, 24, 20);
  const uPos = upperArmGeo.attributes.position;
  for (let i = 0; i < uPos.count; i++) {
    let x = uPos.getX(i);
    let y = uPos.getY(i);
    let z = uPos.getZ(i);
    const normY = Math.min(1, Math.max(0, (0.20 - y) / 0.40));
    x *= 0.48;
    y *= 1.32;
    z *= 1.08;
    x -= side * Math.pow(normY, 1.6) * 0.028;
    z -= Math.pow(normY, 1.4) * 0.045;
    uPos.setXYZ(i, x, y, z);
  }
  upperArmGeo.computeVertexNormals();

  const upperArmMesh = new THREE.Mesh(upperArmGeo, MAT.wingCovert);
  upperArmMesh.position.set(side * 0.065, -0.17, -0.03);
  upperArmMesh.castShadow = true;
  addOutline(upperArmMesh, 0.027, [1.09, 1.025, 1.04]);
  shoulderPivot.add(upperArmMesh);

  const forearmPivot = new THREE.Group();
  forearmPivot.position.set(side * 0.068, -0.28, -0.03);
  shoulderPivot.add(forearmPivot);

  const covertPadGeo = new THREE.SphereGeometry(0.185, 22, 18);
  const cPos = covertPadGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    let x = cPos.getX(i);
    let y = cPos.getY(i);
    let z = cPos.getZ(i);
    const normY = Math.min(1, Math.max(0, (0.185 - y) / 0.37));
    x *= 0.42;
    y *= 1.05;
    z *= 1.18;
    x -= side * Math.pow(normY, 1.5) * 0.025;
    cPos.setXYZ(i, x, y, z);
  }
  covertPadGeo.computeVertexNormals();
  const covertPad = new THREE.Mesh(covertPadGeo, MAT.body);
  covertPad.position.set(side * 0.008, -0.07, -0.02);
  covertPad.castShadow = true;
  addOutline(covertPad, 0.028, [1.1, 1.035, 1.045]);
  forearmPivot.add(covertPad);

  const wristPivot = new THREE.Group();
  wristPivot.position.set(side * 0.005, -0.11, -0.01);
  forearmPivot.add(wristPivot);

  const feathers = [];
  const primarySpecs = [
    { len: 0.25, wid: 0.135, zOff: 0.105, yOff: -0.01, xOff: side * 0.014, basePitch: 0.24, spreadMult: 1.15, camber: 0.032 },
    { len: 0.29, wid: 0.148, zOff: -0.005, yOff: -0.02, xOff: side * 0.006, basePitch: -0.04, spreadMult: 0.10, camber: 0.038 },
    { len: 0.26, wid: 0.138, zOff: -0.115, yOff: -0.01, xOff: -side * 0.004, basePitch: -0.32, spreadMult: -1.10, camber: 0.035 }
  ];

  primarySpecs.forEach((spec, idx) => {
    const fPivot = new THREE.Group();
    fPivot.position.set(spec.xOff, spec.yOff, spec.zOff);
    fPivot.rotation.y = side * (Math.PI * 0.44);
    fPivot.rotation.z = side * spec.basePitch;

    const blade = createFeatherBlade(spec.len, spec.wid, spec.camber, 0.025);
    fPivot.add(blade);
    wristPivot.add(fPivot);

    feathers.push({ pivot: fPivot, blade, basePitch: spec.basePitch, spreadMult: spec.spreadMult, idx });
  });

  const alula = createFeatherBlade(0.14, 0.088, 0.018, 0.01);
  alula.position.set(side * 0.016, 0.02, 0.125);
  alula.rotation.y = side * (Math.PI * 0.42);
  alula.rotation.z = side * 0.38;
  wristPivot.add(alula);

  const propSocket = new THREE.Group();
  propSocket.position.set(side * 0.035, -0.15, 0.11);
  wristPivot.add(propSocket);

  return { shoulder: shoulderPivot, forearm: forearmPivot, wrist: wristPivot, feathers, alula, socket: propSocket, side };
}

const leftWing = createCartoonWing(-1);
const rightWing = createCartoonWing(1);
bodyPivot.add(leftWing.shoulder, rightWing.shoulder);

/* =============== WEBBED FEET =============== */
function createWebbedFoot(side) {
  const footPivot = new THREE.Group();
  footPivot.position.set(side * 0.21, 0.24, 0.04);

  const ankle = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.20, 16), MAT.beak);
  ankle.position.set(0, -0.10, -0.02);
  ankle.castShadow = true;
  addOutline(ankle, 0.015);
  footPivot.add(ankle);

  const footShape = new THREE.Shape();
  footShape.moveTo(-0.06, -0.05);
  footShape.lineTo(-0.15, 0.14);
  footShape.quadraticCurveTo(-0.11, 0.18, -0.06, 0.15);
  footShape.quadraticCurveTo(0.0, 0.19, 0.06, 0.15);
  footShape.quadraticCurveTo(0.11, 0.18, 0.15, 0.14);
  footShape.lineTo(0.06, -0.05);
  footShape.quadraticCurveTo(0.0, -0.09, -0.06, -0.05);

  const padGeo = new THREE.ExtrudeGeometry(footShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.014,
    bevelThickness: 0.014
  });
  padGeo.rotateX(Math.PI / 2);
  const padMesh = new THREE.Mesh(padGeo, MAT.beak);
  padMesh.position.set(0, -0.19, 0.04);
  padMesh.castShadow = true;
  addOutline(padMesh, 0.017);
  footPivot.add(padMesh);

  return footPivot;
}

const leftFoot = createWebbedFoot(-1);
const rightFoot = createWebbedFoot(1);
gooseRoot.add(leftFoot, rightFoot);

/* =============== FACE (EYES, CHEEKS, BEAK, ANGRY FX) =============== */
const faceGroup = new THREE.Group();
faceGroup.position.set(0, 0.23, 0.42);
headPivot.add(faceGroup);

function createEye(side) {
  const eyeGroup = new THREE.Group();
  eyeGroup.position.set(side * 0.165, 0.055, 0.01);
  eyeGroup.rotation.y = side * 0.24;

  const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.042, 20, 16), MAT.eye);
  pupil.scale.set(0.95, 1.12, 0.55);
  eyeGroup.add(pupil);

  const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.013, 12, 10), MAT.eyeHighlight);
  catchlight.position.set(-0.013, 0.016, 0.02);
  pupil.add(catchlight);

  const happyArc = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.011, 10, 20, Math.PI), MAT.eye);
  happyArc.position.set(0, -0.005, 0.015);
  happyArc.visible = false;
  eyeGroup.add(happyArc);

  const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.055, 6, 10), MAT.eye);
  brow.rotation.z = Math.PI / 2;
  brow.position.set(0, 0.068, 0.018);
  brow.visible = false;
  eyeGroup.add(brow);

  const tear = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), MAT.tear);
  tear.scale.set(0.8, 1.35, 0.55);
  tear.position.set(0, -0.075, 0.035);
  tear.visible = false;
  eyeGroup.add(tear);

  return { group: eyeGroup, pupil, happyArc, brow, tear };
}

const leftEye = createEye(-1);
const rightEye = createEye(1);
faceGroup.add(leftEye.group, rightEye.group);

function createCheek(side) {
  const cheekGroup = new THREE.Group();
  cheekGroup.position.set(side * 0.275, -0.035, -0.035);
  cheekGroup.rotation.y = side * 0.48;

  const blush = new THREE.Mesh(new THREE.CircleGeometry(0.068, 24), MAT.cheek);
  blush.scale.set(1.22, 0.86, 1);
  cheekGroup.add(blush);

  const shyLines = new THREE.Group();
  shyLines.visible = false;
  [-0.025, 0, 0.025].forEach((offset) => {
    const line = new THREE.Mesh(
      new THREE.PlaneGeometry(0.009, 0.036),
      new THREE.MeshBasicMaterial({ color: 0xe35d79 })
    );
    line.position.set(offset, 0, 0.003);
    line.rotation.z = -0.25;
    shyLines.add(line);
  });
  cheekGroup.add(shyLines);

  return { group: cheekGroup, blush, shyLines };
}

const leftCheek = createCheek(-1);
const rightCheek = createCheek(1);
faceGroup.add(leftCheek.group, rightCheek.group);
const cheeks = [leftCheek, rightCheek];

const beakGroup = new THREE.Group();
beakGroup.position.set(0, -0.03, 0.03);
faceGroup.add(beakGroup);

const upperBeakGeo = new THREE.SphereGeometry(0.135, 28, 22);
const ubPos = upperBeakGeo.attributes.position;
for (let i = 0; i < ubPos.count; i++) {
  let x = ubPos.getX(i);
  let y = ubPos.getY(i);
  let z = ubPos.getZ(i);
  x *= 1.18;
  y *= 0.56;
  z *= 1.48;
  if (z > 0) {
    x *= 1 - (z / 0.22) * 0.22;
    y -= Math.pow(z / 0.22, 2) * 0.018;
  }
  ubPos.setXYZ(i, x, y, z);
}
upperBeakGeo.computeVertexNormals();

const upperBeak = new THREE.Mesh(upperBeakGeo, MAT.beak);
upperBeak.position.set(0, 0.018, 0.075);
upperBeak.castShadow = true;
addOutline(upperBeak, 0.015);
beakGroup.add(upperBeak);

const nostrilL = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), MAT.eye);
nostrilL.position.set(-0.035, 0.055, 0.13);
nostrilL.scale.set(0.8, 0.6, 1.3);
const nostrilR = nostrilL.clone();
nostrilR.position.x = 0.035;
beakGroup.add(nostrilL, nostrilR);

const lowerBeakPivot = new THREE.Group();
lowerBeakPivot.position.set(0, -0.005, 0.02);
beakGroup.add(lowerBeakPivot);

const lowerBeakGeo = new THREE.SphereGeometry(0.115, 24, 18);
lowerBeakGeo.scale(1.12, 0.44, 1.38);
const lowerBeak = new THREE.Mesh(lowerBeakGeo, MAT.beak);
lowerBeak.position.set(0, -0.01, 0.055);
addOutline(lowerBeak, 0.014);
lowerBeakPivot.add(lowerBeak);

const mouthInner = new THREE.Mesh(new THREE.SphereGeometry(0.085, 18, 14), MAT.beakInner);
mouthInner.scale.set(1.05, 0.55, 1.15);
mouthInner.position.set(0, 0.008, 0.052);
lowerBeakPivot.add(mouthInner);

const tongueMesh = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 12), MAT.tongue);
tongueMesh.scale.set(1.0, 0.45, 1.1);
tongueMesh.position.set(0, 0.004, 0.068);
lowerBeakPivot.add(tongueMesh);

const angryFxGroup = new THREE.Group();
angryFxGroup.position.set(0.36, 0.54, 0.08);
angryFxGroup.visible = false;
headPivot.add(angryFxGroup);

const puffMat = new THREE.MeshBasicMaterial({ color: 0x6e4a3a });
[
  [0, 0.045, 0.026],
  [-0.04, 0.005, 0.022],
  [0.04, 0.005, 0.022],
  [0, -0.03, 0.020]
].forEach(([px, py, pr]) => {
  const lobe = new THREE.Mesh(new THREE.RingGeometry(pr * 0.55, pr, 16), puffMat);
  lobe.position.set(px, py, 0);
  angryFxGroup.add(lobe);
});

/* =============== PROPS: SUNGLASSES, KNIFE, FLASHLIGHT =============== */
const sunglassesGroup = new THREE.Group();
sunglassesGroup.position.set(0, 0.285, 0.445);
sunglassesGroup.visible = false;
headPivot.add(sunglassesGroup);

[-0.165, 0.165].forEach((lx) => {
  const lensHolder = new THREE.Group();
  lensHolder.position.set(lx, 0, 0);
  lensHolder.rotation.y = Math.sign(lx) * 0.22;

  const frame = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.017, 14, 28), MAT.shadesFrame);
  addOutline(frame, 0.008);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.092, 28), MAT.shadesLens);
  lens.position.z = 0.004;

  const glint = new THREE.Mesh(
    new THREE.PlaneGeometry(0.055, 0.014),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 })
  );
  glint.position.set(-0.022, 0.028, 0.008);
  glint.rotation.z = 0.65;

  lensHolder.add(frame, lens, glint);
  sunglassesGroup.add(lensHolder);
});

const bridge = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.013, 10, 18, Math.PI), MAT.shadesFrame);
bridge.position.set(0, 0.015, 0.028);
sunglassesGroup.add(bridge);

[-1, 1].forEach((side) => {
  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.255, 0.01, -0.02),
    new THREE.Vector3(side * 0.43, 0.015, -0.18),
    new THREE.Vector3(side * 0.44, -0.015, -0.36)
  ]);
  const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 14, 0.012, 8, false), MAT.shadesFrame);
  addOutline(arm, 0.005);
  sunglassesGroup.add(arm);
});

const knifeGroup = new THREE.Group();
knifeGroup.visible = false;
leftWing.socket.add(knifeGroup);

const knifeHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.18, 14), MAT.knifeHandle);
addOutline(knifeHandle, 0.009);
knifeGroup.add(knifeHandle);

[-0.04, 0.04].forEach((ry) => {
  const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), MAT.knifeBlade);
  rivet.position.set(0, ry, 0.025);
  knifeGroup.add(rivet);
});

const bladeShape = new THREE.Shape();
bladeShape.moveTo(-0.036, 0.09);
bladeShape.lineTo(0.036, 0.09);
bladeShape.lineTo(0.036, 0.29);
bladeShape.quadraticCurveTo(0.034, 0.41, -0.036, 0.43);
bladeShape.closePath();

const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
  depth: 0.012,
  bevelEnabled: true,
  bevelSegments: 2,
  steps: 1,
  bevelSize: 0.004,
  bevelThickness: 0.004
});
bladeGeo.translate(0, 0, -0.006);
const bladeMesh = new THREE.Mesh(bladeGeo, MAT.knifeBlade);
addOutline(bladeMesh, 0.009);
knifeGroup.add(bladeMesh);

const torchGroup = new THREE.Group();
torchGroup.rotation.x = Math.PI / 2;
torchGroup.visible = false;
leftWing.socket.add(torchGroup);

const torchBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.032, 0.24, 18), MAT.torchBody);
addOutline(torchBarrel, 0.01);
torchGroup.add(torchBarrel);

const torchHead = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.036, 0.08, 18), MAT.torchBody);
torchHead.position.y = 0.15;
addOutline(torchHead, 0.01);
torchGroup.add(torchHead);

const torchLens = new THREE.Mesh(new THREE.CircleGeometry(0.048, 20), MAT.torchLens);
torchLens.rotation.x = -Math.PI / 2;
torchLens.position.y = 0.192;
torchGroup.add(torchLens);

const beamGeo = new THREE.ConeGeometry(0.36, 1.35, 28, 1, true);
beamGeo.translate(0, 0.675 + 0.19, 0);
const beamMat = new THREE.MeshBasicMaterial({
  color: 0xfff3a8,
  transparent: true,
  opacity: 0.26,
  side: THREE.DoubleSide,
  depthWrite: false
});
const beamCone = new THREE.Mesh(beamGeo, beamMat);
torchGroup.add(beamCone);

const torchSpotLight = new THREE.SpotLight(0xfff1a6, 0, 6.5, Math.PI * 0.22, 0.55, 1.2);
torchSpotLight.position.set(0, 0.2, 0);
torchSpotLight.target.position.set(0, 1.6, 0);
torchGroup.add(torchSpotLight, torchSpotLight.target);

/* =============== STATE, THEME GATING & MODES =============== */
const state = {
  expression: 'neutral',
  prop: 'none',
  action: 'idle',
  boopTimer: 0,
  spinProgress: 0,
  walkDir: 1,
  lastWalkDir: 0,
  walkRestX: 0,
  walkLegFrom: 0,
  walkLegTo: 0,
  walkLegTime: 0,
  walkLegDur: 1,
  walkTurn: 0,
  walkNextDir: 1,
  blinkTimer: 2.2,
  blinkAmount: 0,
  mouseNDC: new THREE.Vector2(0, 0),
  mouseActive: false,
  mouseLastMove: 0
};

function setExpression(expr) { state.expression = expr; }

function setProp(prop) {
  state.prop = prop;
  sunglassesGroup.visible = prop === 'sunglasses';
  knifeGroup.visible = prop === 'knife';
  torchGroup.visible = prop === 'flashlight';
  torchSpotLight.intensity = prop === 'flashlight' ? (themeMode === 'dark' ? 2.8 : 1.4) : 0;
}

function setAction(act) {
  if (state.action === 'walk' && act !== 'walk') {
    state.walkRestX = THREE.MathUtils.clamp(pose.walkX, -WALK_RANGE, WALK_RANGE);
  }
  state.action = act;
  if (act === 'spin') state.spinProgress = 0;
  if (act === 'walk') {
    const from = state.walkRestX;
    let dir;
    if (from > WALK_RANGE * 0.3) dir = -1;
    else if (from < -WALK_RANGE * 0.3) dir = 1;
    else {
      dir = Math.random() < 0.5 ? -1 : 1;
      if (dir === state.lastWalkDir) dir = -dir;
    }
    state.lastWalkDir = dir;
    state.walkDir = dir;
    state.walkNextDir = dir;
    state.walkTurn = 0;
    state.walkLegFrom = from;
    state.walkLegTo = dir * WALK_RANGE;
    state.walkLegTime = 0;
    state.walkLegDur = Math.max(0.55, Math.abs(state.walkLegTo - from) / WALK_SPEED);
  }
}

function applyTheme(next) {
  themeMode = next === 'dark' ? 'dark' : 'light';
  if (state.prop === 'flashlight') {
    torchSpotLight.intensity = themeMode === 'dark' ? 2.8 : 1.4;
  }
  shadowMat.color.set(themeMode === 'light' ? 0x2f1d14 : 0x000000);
  showBag = [];
}

const MODES = {  idle:      { expr: 'neutral',   action: 'idle' },
  wave:      { expr: 'happy',     action: 'wave' },
  attention: { expr: 'happy',     action: 'wave' },
  happy:     { expr: 'happy',     action: 'idle' },
  shy:       { expr: 'shy',       action: 'idle' },
  angry:     { expr: 'angry',     action: 'idle' },
  sad:       { expr: 'sad',       action: 'idle' },
  annoyed:   { expr: 'annoyed',   action: 'idle' },
  oops:      { expr: 'surprised', action: 'idle' },
  cool:      { expr: 'neutral',   action: 'idle', prop: 'sunglasses' },
  torch:     { expr: 'neutral',   action: 'idle', prop: 'flashlight' },
  knife:     { expr: 'neutral',   action: 'idle', prop: 'knife' },
  boop:      { expr: 'neutral',   action: 'idle' },
  dance:     { expr: 'happy',     action: 'dance' },
  walk:      { expr: 'neutral',   action: 'walk' },
  jump:      { expr: 'happy',     action: 'jump' },
  spin:      { expr: 'happy',     action: 'spin' },
  thinking:  { expr: 'neutral',   action: 'idle' },
  listening: { expr: 'neutral',   action: 'idle' },
  talking:   { expr: 'neutral',   action: 'idle' },
  sleepy:    { expr: 'neutral',   action: 'idle' }
};

/* a cartoon pacing loop: cross the stage, plant, pivot, cross back */
const WALK_RANGE = 0.52;
const WALK_SPEED = 0.55;
const WALK_TURN = 0.42;
const WALK_SHOW_MS = 5200;

let mode = 'idle';
let modeUntil = 0;
let walkCountdown = 9 + Math.random() * 6;
let lastCategory = '';

function showCategory(name) {
  if (name === 'dance' || name === 'walk' || name === 'jump' || name === 'spin') return 'motion';
  if (name === 'cool' || name === 'torch' || name === 'knife') return 'prop';
  return 'mood';
}

function applyMode(name, dur = 0) {
  mode = MODES[name] ? name : 'idle';
  modeUntil = dur ? performance.now() + dur : 0;
  const c = MODES[mode];
  setExpression(c.expr);
  setAction(c.action);
  setProp(c.prop || 'none');
  if (mode !== 'idle') lastCategory = showCategory(mode);
  if (mode === 'boop') state.boopTimer = 0.65;
  if (mode === 'walk') walkCountdown = 18 + Math.random() * 12;
}

function wake() {
  lastAct = performance.now();
  if (mode === 'sleepy') applyMode('wave', 1400);
}

/* natural, random showreel while idle */
const SHOWS = [
  { mode: 'dance',   dur: 3200, w: 3 },
  { mode: 'walk',    dur: WALK_SHOW_MS, w: 2 },
  { mode: 'jump',    dur: 2000, w: 2 },
  { mode: 'happy',   dur: 2200, w: 2 },
  { mode: 'sad',     dur: 2800, w: 2 },
  { mode: 'annoyed', dur: 2600, w: 2 },
  { mode: 'cool',    dur: 3400, w: 2 },  // sunglasses, more often in bright mode
  { mode: 'torch',   dur: 4200, w: 2 },  // flashlight, more often in dark mode
  { mode: 'shy',     dur: 2400, w: 1 },
  { mode: 'angry',   dur: 1800, w: 1 },
  { mode: 'oops',    dur: 1900, w: 1 },
  { mode: 'boop',    dur: 1500, w: 1 },
  { mode: 'spin',    dur: 4600, w: 1 },
  { mode: 'knife',   dur: 3000, w: 1 },
  { mode: 'wave',    dur: 2200, w: 1 }
];
let showCountdown = 4 + Math.random() * 3;
let lastShow = '';
let showBag = [];

/* Both props stay available in either theme; the current theme only makes
   the matching one more likely. */
function showWeight(s) {
  if (s.mode === 'cool') return themeMode === 'light' ? 3 : 1;
  if (s.mode === 'torch') return themeMode === 'dark' ? 3 : 1;
  return s.w;
}

/* Shuffle a weighted bag so every show is visited once per cycle, then
   the bag refills. Random order, no animation goes unseen. */
function refillShowBag() {
  showBag = [];
  for (const s of SHOWS) {
    for (let i = 0; i < showWeight(s); i++) showBag.push(s);
  }
  for (let i = showBag.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [showBag[i], showBag[j]] = [showBag[j], showBag[i]];
  }
}

function pickShow() {
  for (let guard = 0; guard < 64; guard++) {
    if (!showBag.length) refillShowBag();
    let idx = showBag.length - 1;
    if (lastCategory && showBag.length > 1) {
      for (let i = showBag.length - 1; i >= 0; i--) {
        if (showCategory(showBag[i].mode) !== lastCategory) { idx = i; break; }
      }
    }
    const [pick] = showBag.splice(idx, 1);
    if (!pick) return null;
    if (pick.mode === lastShow && showBag.length > 0) continue;
    return pick;
  }
  return null;
}

function tickDirector(dt) {
  if (RM || busy || mode !== 'idle') return;
  showCountdown -= dt;
  if (showCountdown > 0) return;
  showCountdown = (isOpen ? 9 : 4) + Math.random() * 4;
  const pick = pickShow();
  if (!pick) return;
  lastShow = pick.mode;
  applyMode(pick.mode, pick.dur);
}

/* geese wander on their own, not only when the showreel picks a walk */
function tickRoam(dt) {
  if (RM || busy || mode !== 'idle') return;
  walkCountdown -= dt;
  if (walkCountdown > 0) return;
  applyMode('walk', WALK_SHOW_MS);
}

/* =============== SMOOTHED POSE =============== */
const pose = {
  bodyY: 0.24, bodyRotX: 0, bodyRotY: 0, bodyRotZ: 0, squashX: 1, squashY: 1, walkX: 0,
  headRotX: 0, headRotY: 0, headRotZ: 0, headY: 1.24,
  lWingX: 0.10, lWingY: 0.06, lWingZ: -0.11,
  lElbowX: 0.18, lElbowY: -0.05, lElbowZ: 0.08,
  lWristX: 0.08, lWristZ: 0.04, lFeatherSpread: 0.0,
  rWingX: 0.10, rWingY: -0.06, rWingZ: 0.11,
  rElbowX: 0.18, rElbowY: 0.05, rElbowZ: -0.08,
  rWristX: 0.08, rWristZ: -0.04, rFeatherSpread: 0.0,
  beakOpen: 0, beakFrown: 0, eyeScale: 1, eyeSquint: 0, cheekScale: 1, cheekOpacity: 0.78,
  lFootY: 0.24, rFootY: 0.24, lFootRotX: 0, rFootRotX: 0, lFootRotY: 0.16, rFootRotY: -0.16,
  tailRotZ: 0
};

function damp(current, target, lambda, dt) {
  return THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt));
}

/* =============== CAMERA / CANVAS SIZING =============== */
function resize() {
  const r = host.getBoundingClientRect();
  if (!r.width || !r.height) return;
  renderer.setSize(r.width, r.height, false);
  camera.aspect = r.width / r.height;
  camera.updateProjectionMatrix();
}
const observer = new ResizeObserver(resize);
observer.observe(host);
resize();

/* =============== ANIMATION LOOP =============== */
const clock = new THREE.Clock();

function animate() {
  if (disposed) return;
  rafId = requestAnimationFrame(animate);
  if (document.hidden) { clock.getDelta(); return; }
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  const now = performance.now();

  if (modeUntil && now > modeUntil) { modeUntil = 0; applyMode('idle'); }
  if (mode === 'idle' && !busy && now - lastAct > 60000) applyMode('sleepy');
  tickRoam(dt);
  tickDirector(dt);

  state.blinkTimer -= dt;
  if (state.blinkTimer <= 0) {
    state.blinkAmount = 1;
    state.blinkTimer = Math.random() < 0.18 ? 0.22 : 2.4 + Math.random() * 2.8;
  }
  if (state.blinkAmount > 0) {
    state.blinkAmount = Math.max(0, state.blinkAmount - dt * 6.5);
  }

  const breath = Math.sin(t * 2.4);
  let tBodyY = 0.24 + breath * 0.012;
  let tBodyRotX = 0;
  let tBodyRotY = 0;
  let tBodyRotZ = Math.sin(t * 1.2) * 0.018;
  let tSquashX = 1 - breath * 0.012;
  let tSquashY = 1 + breath * 0.015;
  let tWalkX = state.walkRestX;

  let tHeadRotX = 0;
  let tHeadRotY = 0;
  let tHeadRotZ = Math.sin(t * 1.5 + 0.5) * 0.03;
  let tHeadY = 1.24;

  const breathWave = Math.sin(t * 2.4);
  const breathLag = Math.sin(t * 2.4 - 0.55);
  let tLWingX = 0.11;
  let tLWingY = 0.06;
  let tLWingZ = -0.11 - breathWave * 0.022;
  let tLElbowX = 0.18;
  let tLElbowY = -0.06;
  let tLElbowZ = 0.09 + breathLag * 0.018;
  let tLWristX = 0.08;
  let tLWristZ = 0.04 + breathLag * 0.015;
  let tLFeatherSpread = 0.02 + Math.max(0, breathLag) * 0.03;

  let tRWingX = 0.11;
  let tRWingY = -0.06;
  let tRWingZ = 0.11 + breathWave * 0.022;
  let tRElbowX = 0.18;
  let tRElbowY = 0.06;
  let tRElbowZ = -0.09 - breathLag * 0.018;
  let tRWristX = 0.08;
  let tRWristZ = -0.04 - breathLag * 0.015;
  let tRFeatherSpread = 0.02 + Math.max(0, breathLag) * 0.03;

  let tLFootY = 0.24;
  let tRFootY = 0.24;
  let tLFootRotX = 0;
  let tRFootRotX = 0;
  let tLFootRotY = 0.16;
  let tRFootRotY = -0.16;
  let tTailRotZ = Math.sin(t * 3.2) * 0.08;

  /* --- actions --- */
  if (state.action === 'wave') {
    const wCycle = t * 9.0;
    tRWingX = -0.18;
    tRWingY = -0.12;
    tRWingZ = 1.65 + Math.sin(wCycle) * 0.22;
    tRElbowX = -0.12;
    tRElbowZ = 0.34 + Math.sin(wCycle - 0.65) * 0.26;
    tRWristX = -0.08;
    tRWristZ = 0.18 + Math.sin(wCycle - 1.2) * 0.24;
    tRFeatherSpread = 0.34 + Math.sin(wCycle - 0.8) * 0.08;

    tLWingZ = -0.36 - Math.sin(wCycle * 0.5) * 0.06;
    tLElbowZ = 0.14;
    tLFeatherSpread = 0.10;

    tHeadRotZ = -0.12 + Math.sin(wCycle * 0.5) * 0.05;
    tBodyY = 0.24 + Math.abs(Math.sin(wCycle * 0.5)) * 0.035;
  } else if (state.action === 'walk') {
    if (state.walkTurn > 0) {
      /* planted pivot at the edge before heading back the other way */
      state.walkTurn = Math.max(0, state.walkTurn - dt);
      const pivot = Math.sin((1 - state.walkTurn / WALK_TURN) * Math.PI);
      tWalkX = state.walkLegTo;
      tBodyY = 0.24 - pivot * 0.02;
      tSquashY = 1 - pivot * 0.035;
      tSquashX = 1 + pivot * 0.028;
      tBodyRotY = state.walkNextDir * Math.PI * 0.5;
      tBodyRotZ = pivot * 0.05;

      if (state.walkTurn === 0) {
        state.walkDir = state.walkNextDir;
        state.walkLegFrom = state.walkLegTo;
        state.walkLegTo = state.walkDir * WALK_RANGE;
        state.walkLegTime = 0;
        state.walkLegDur = Math.max(0.55, Math.abs(state.walkLegTo - state.walkLegFrom) / WALK_SPEED);
      }
    } else {
      state.walkLegTime += dt;
      const k = Math.min(1, state.walkLegTime / state.walkLegDur);
      tWalkX = THREE.MathUtils.lerp(state.walkLegFrom, state.walkLegTo, k);
      const stepDir = Math.sign(state.walkLegTo - state.walkLegFrom) || state.walkDir;

      const w = t * 8.5;
      tBodyY = 0.24 + Math.abs(Math.sin(w)) * 0.05;
      tBodyRotZ = Math.sin(w) * 0.10;
      tBodyRotY = stepDir * Math.PI * 0.5 + Math.sin(w) * 0.08;
      tBodyRotX = 0.055;
      tLFootY = 0.24 + Math.max(0, Math.sin(w)) * 0.10;
      tRFootY = 0.24 + Math.max(0, -Math.sin(w)) * 0.10;
      tLFootRotX = Math.cos(w) * 0.38;
      tRFootRotX = -Math.cos(w) * 0.38;

      tLWingX = 0.08 - Math.cos(w) * 0.16;
      tLWingZ = -0.26 + Math.sin(w) * 0.12;
      tLElbowX = 0.22 + Math.sin(w) * 0.12;
      tLWristZ = -Math.sin(w - 0.5) * 0.14;
      tLFeatherSpread = 0.12 + Math.max(0, Math.sin(w)) * 0.10;

      tRWingX = 0.08 + Math.cos(w) * 0.16;
      tRWingZ = 0.26 + Math.sin(w) * 0.12;
      tRElbowX = 0.22 - Math.sin(w) * 0.12;
      tRWristZ = -Math.sin(w - 0.5) * 0.14;
      tRFeatherSpread = 0.12 + Math.max(0, -Math.sin(w)) * 0.10;

      tTailRotZ = Math.sin(w * 2) * 0.20;

      if (state.walkLegTime >= state.walkLegDur) {
        state.walkNextDir = -stepDir;
        state.walkTurn = WALK_TURN;
      }
    }
  } else if (state.action === 'jump') {
    const j = (t * 1.45) % 1;
    if (j < 0.22) {
      const k = j / 0.22;
      tSquashY = 1 - k * 0.16;
      tSquashX = 1 + k * 0.12;
      tBodyY = 0.24 - k * 0.04;
      tLWingX = 0.28 * k;
      tRWingX = 0.28 * k;
      tLWingZ = -0.22;
      tRWingZ = 0.22;
    } else if (j < 0.78) {
      const air = (j - 0.22) / 0.56;
      const arc = 4 * air * (1 - air);
      tBodyY = 0.24 + arc * 0.58;
      tLFootY = 0.24 + arc * 0.52;
      tRFootY = 0.24 + arc * 0.52;
      tLFootRotX = arc * 0.35;
      tRFootRotX = arc * 0.35;
      tSquashY = 1 + arc * 0.11;
      tSquashX = 1 - arc * 0.07;

      tLWingX = -0.10 * arc;
      tLWingZ = -0.22 - arc * 1.65;
      tLElbowZ = -0.24 * arc;
      tLWristZ = -0.18 * arc;
      tLFeatherSpread = arc * 0.44;

      tRWingX = -0.10 * arc;
      tRWingZ = 0.22 + arc * 1.65;
      tRElbowZ = 0.24 * arc;
      tRWristZ = 0.18 * arc;
      tRFeatherSpread = arc * 0.44;
    } else {
      const land = 1 - (j - 0.78) / 0.22;
      tSquashY = 1 - land * 0.15;
      tSquashX = 1 + land * 0.11;
      tBodyY = 0.24 - land * 0.03;
      tLWingZ = -0.18 - land * 0.45;
      tRWingZ = 0.18 + land * 0.45;
      tLElbowZ = land * 0.22;
      tRElbowZ = -land * 0.22;
      tLFeatherSpread = land * 0.18;
      tRFeatherSpread = land * 0.18;
    }
  } else if (state.action === 'dance') {
    const d = t * 6.2;
    const flapL = Math.sin(d);
    const flapR = Math.sin(d + Math.PI * 0.25);
    tBodyY = 0.24 + Math.abs(Math.sin(d)) * 0.07;
    tBodyRotZ = Math.sin(d * 0.5) * 0.14;
    tBodyRotY = Math.sin(d * 0.5) * 0.22;
    tSquashY = 1 + Math.sin(d * 2) * 0.05;
    tSquashX = 1 - Math.sin(d * 2) * 0.04;

    tLWingZ = -1.15 - flapL * 0.55;
    tLElbowZ = Math.sin(d - 0.65) * 0.32;
    tLWristZ = Math.sin(d - 1.15) * 0.28;
    tLFeatherSpread = 0.28 + Math.max(0, -flapL) * 0.20;

    tRWingZ = 1.15 + flapR * 0.55;
    tRElbowZ = -Math.sin(d + Math.PI * 0.25 - 0.65) * 0.32;
    tRWristZ = -Math.sin(d + Math.PI * 0.25 - 1.15) * 0.28;
    tRFeatherSpread = 0.28 + Math.max(0, -flapR) * 0.20;

    tHeadRotZ = -Math.sin(d * 0.5) * 0.18;
    tLFootY = 0.24 + Math.max(0, Math.sin(d)) * 0.06;
    tRFootY = 0.24 + Math.max(0, -Math.sin(d)) * 0.06;
  } else if (state.action === 'spin') {
    state.spinProgress += dt * 1.45;
    if (state.spinProgress >= Math.PI * 2) {
      state.spinProgress = 0;
      setAction('idle');
    } else {
      tBodyRotY = state.spinProgress;
      tBodyY = 0.24 + Math.sin(state.spinProgress * 0.5) * 0.08;
      tLWingZ = -0.95;
      tRWingZ = 0.95;
      tLElbowZ = -0.15;
      tRElbowZ = 0.15;
      tLFeatherSpread = 0.32;
      tRFeatherSpread = 0.32;
    }
  }

  /* --- expressions --- */
  let tBeakOpen = 0;
  let tBeakFrown = 0;
  let tEyeScale = 1;
  let tEyeSquint = 0;
  let tCheekScale = 1;
  let tCheekOpacity = 0.78;

  const isHappy = state.expression === 'happy';
  const isShy = state.expression === 'shy';
  const isAngry = state.expression === 'angry';
  const isSad = state.expression === 'sad';
  const isAnnoyed = state.expression === 'annoyed';
  const isSurprised = state.expression === 'surprised';

  leftEye.pupil.visible = !isHappy;
  rightEye.pupil.visible = !isHappy;
  leftEye.happyArc.visible = isHappy;
  rightEye.happyArc.visible = isHappy;

  const showBrows = isAngry || isShy || isSurprised || isSad || isAnnoyed;
  leftEye.brow.visible = showBrows;
  rightEye.brow.visible = showBrows;
  angryFxGroup.visible = isAngry;
  cheeks.forEach((c) => (c.shyLines.visible = isShy));

  if (isHappy) {
    tBeakOpen = 0.42;
    tCheekScale = 1.18;
    tCheekOpacity = 0.88;
    if (state.action === 'idle') {
      const hFlap = Math.sin(t * 5.2);
      tLWingX = -0.08;
      tLWingZ = -1.55 - hFlap * 0.14;
      tLElbowZ = -0.18 + Math.sin(t * 5.2 - 0.5) * 0.10;
      tLWristZ = -0.12;
      tLFeatherSpread = 0.36;

      tRWingX = -0.08;
      tRWingZ = 1.55 + hFlap * 0.14;
      tRElbowZ = 0.18 - Math.sin(t * 5.2 - 0.5) * 0.10;
      tRWristZ = 0.12;
      tRFeatherSpread = 0.36;

      tBodyY += Math.abs(Math.sin(t * 4.5)) * 0.03;
    }
  } else if (isShy) {
    tCheekScale = 1.38;
    tCheekOpacity = 0.94;
    tHeadRotX = 0.18;
    tHeadRotZ = 0.14;
    tHeadY = 1.20;
    tLFootRotY = -0.22;
    tRFootRotY = 0.22;
    if (state.action === 'idle') {
      const fidget = Math.sin(t * 6) * 0.04;
      tLWingX = -0.42;
      tLWingY = -0.35;
      tLWingZ = 0.22;
      tLElbowX = -0.45;
      tLElbowY = -0.38;
      tLElbowZ = 0.38 + fidget;
      tLWristX = -0.15;
      tLFeatherSpread = 0.05;

      tRWingX = -0.42;
      tRWingY = 0.35;
      tRWingZ = -0.22;
      tRElbowX = -0.45;
      tRElbowY = 0.38;
      tRElbowZ = -0.38 - fidget;
      tRWristX = -0.15;
      tRFeatherSpread = 0.05;
    }
    leftEye.brow.rotation.z = -0.24;
    rightEye.brow.rotation.z = 0.24;
    leftEye.brow.position.y = 0.068;
    rightEye.brow.position.y = 0.068;
  } else if (isAngry) {
    tBeakFrown = 1;
    tSquashX = 1.06;
    tSquashY = 0.96;
    tHeadRotX = 0.12;
    tBodyRotZ = Math.sin(t * 28) * 0.012;
    if (state.action === 'idle') {
      tLWingX = 0.12;
      tLWingZ = -0.78;
      tLElbowZ = 0.72;
      tLWristZ = 0.24;
      tLFeatherSpread = 0.04;

      tRWingX = 0.12;
      tRWingZ = 0.78;
      tRElbowZ = -0.72;
      tRWristZ = -0.24;
      tRFeatherSpread = 0.04;

      tRFootY = 0.24 + Math.max(0, Math.sin(t * 9)) * 0.045;
      tRFootRotX = -Math.max(0, Math.sin(t * 9)) * 0.22;
    }
    leftEye.brow.rotation.z = 0.34;
    rightEye.brow.rotation.z = -0.34;
    leftEye.brow.position.y = 0.046;
    rightEye.brow.position.y = 0.046;
    angryFxGroup.scale.setScalar(0.92 + Math.sin(t * 8) * 0.12);
  } else if (isSad) {
    tBeakFrown = 0.72;
    tEyeSquint = 0.28;
    tCheekScale = 0.9;
    tCheekOpacity = 0.46;
    tHeadRotX = 0.22;
    tHeadRotZ = -0.08;
    tHeadY = 1.205;
    tBodyY -= 0.02;
    if (state.action === 'idle') {
      const sigh = Math.sin(t * 1.7) * 0.008;
      tBodyY += sigh;
      tLWingX = 0.24;
      tLWingY = 0.02;
      tLWingZ = 0.03;
      tLElbowX = 0.10;
      tLElbowZ = 0.03;
      tLWristZ = 0.02;
      tLFeatherSpread = 0.02;

      tRWingX = 0.24;
      tRWingY = -0.02;
      tRWingZ = -0.03;
      tRElbowX = 0.10;
      tRElbowZ = -0.03;
      tRWristZ = -0.02;
      tRFeatherSpread = 0.02;
    }
    leftEye.brow.rotation.z = -0.34;
    rightEye.brow.rotation.z = 0.34;
    leftEye.brow.position.y = 0.082;
    rightEye.brow.position.y = 0.082;
  } else if (isAnnoyed) {
    tBeakFrown = 0.46;
    tEyeSquint = 0.62;
    tCheekScale = 0.86;
    tCheekOpacity = 0.34;
    tHeadRotX = -0.04;
    tHeadRotZ = 0.14;
    tBodyRotZ = Math.sin(t * 2.4) * 0.012;
    if (state.action === 'idle') {
      const tap = Math.max(0, Math.sin(t * 10));
      tLWingX = 0.16;
      tLWingZ = -0.55;
      tLElbowZ = 0.62;
      tLWristZ = 0.18;
      tLFeatherSpread = 0.04;

      tRWingX = 0.16;
      tRWingZ = 0.55;
      tRElbowZ = -0.62;
      tRWristZ = -0.18;
      tRFeatherSpread = 0.04;

      tRFootY = 0.24 + tap * 0.05;
      tRFootRotX = -tap * 0.24;
    }
    leftEye.brow.rotation.z = -0.12;
    rightEye.brow.rotation.z = 0.38;
    leftEye.brow.position.y = 0.084;
    rightEye.brow.position.y = 0.046;
  } else if (isSurprised) {
    tBeakOpen = 0.52;
    tEyeScale = 1.24;
    tCheekScale = 0.85;
    tHeadY = 1.27;
    if (state.action === 'idle') {
      tLWingX = -0.58;
      tLWingY = -0.22;
      tLWingZ = -0.95;
      tLElbowX = -0.45;
      tLElbowZ = 0.55;
      tLFeatherSpread = 0.32;

      tRWingX = -0.58;
      tRWingY = 0.22;
      tRWingZ = 0.95;
      tRElbowX = -0.45;
      tRElbowZ = -0.55;
      tRFeatherSpread = 0.32;
    }
    leftEye.brow.rotation.z = -0.15;
    rightEye.brow.rotation.z = 0.15;
    leftEye.brow.position.y = 0.088;
    rightEye.brow.position.y = 0.088;
  }

  /* --- prop holding poses --- */
  if (state.prop === 'sunglasses' && state.action === 'idle') {
    const lean = Math.sin(t * 1.1) * 0.06;
    tHeadRotX = -0.03;
    tHeadRotZ = 0.10;
    tBodyRotY = lean;
    tLWingX = 0.12;
    tLWingZ = -0.44;
    tLElbowZ = 0.56;
    tLWristZ = 0.16;
    tLFeatherSpread = 0.06;
    tRWingX = 0.14;
    tRWingZ = 0.30;
    tRElbowZ = -0.24;
    tRWristZ = -0.10;
    tRFeatherSpread = 0.04;
  } else if (state.prop === 'knife' && state.action === 'idle') {
    tLWingX = -0.52;
    tLWingY = -0.12;
    tLWingZ = -1.05 + Math.sin(t * 3) * 0.05;
    tLElbowX = -0.32;
    tLElbowZ = 0.42;
    tLWristX = -0.18;
    tLFeatherSpread = 0.14;
  } else if (state.prop === 'flashlight' && state.action === 'idle') {
    const sweep = Math.sin(t * 1.8);
    tLWingX = -0.42;
    tLWingY = -0.10 + sweep * 0.24;
    tLWingZ = -1.02;
    tLElbowX = -0.24;
    tLElbowZ = 0.36;
    tLWristX = -0.12;
    tLFeatherSpread = 0.10;
    tHeadRotX = -0.06;
    tHeadRotY += sweep * 0.16;
    tBodyRotY = sweep * 0.08;
    beamCone.material.opacity = (themeMode === 'dark' ? 0.28 : 0.16) + Math.sin(t * 18) * 0.02;
  }

  /* --- chat moods layered on top --- */
  if (mode === 'talking') {
    const s = Math.max(0, Math.sin(t * 13)) * (0.55 + 0.45 * Math.sin(t * 4.1 + 1));
    tBeakOpen = Math.max(tBeakOpen, 0.04 + s * 0.4);
    tHeadRotX += Math.sin(t * 6.5) * 0.035;
    tHeadRotZ += Math.sin(t * 3.1) * 0.02;
    tBodyY += s * 0.008;
    tLWingZ -= Math.max(0, Math.sin(t * 2.1)) * 0.24;
    tRWingZ += Math.max(0, Math.sin(t * 2.1 + 2.2)) * 0.24;
    tCheekScale = Math.max(tCheekScale, 1.06);
  } else if (mode === 'thinking') {
    tHeadRotX = -0.1;
    tHeadRotY += 0.18;
    tHeadRotZ = 0.05;
    tLWingX = -0.42;
    tLWingY = -0.12;
    tLWingZ = -0.9;
    tLElbowX = -0.28;
    tLElbowZ = 0.55;
    tLWristX = -0.12;
    tLWristZ = 0.1;
    tLFeatherSpread = 0.04;
  } else if (mode === 'listening') {
    tHeadRotZ += 0.1;
    tEyeScale = Math.max(tEyeScale, 1.06);
    tCheekScale = Math.max(tCheekScale, 1.04);
  } else if (mode === 'sleepy') {
    tHeadRotX = 0.34;
    tHeadRotZ = 0.07;
    tHeadY = 1.22;
    tBodyY -= 0.015;
    tLWingX = 0.08;
    tRWingX = 0.08;
  }

  /* --- boop --- */
  if (state.boopTimer > 0) {
    state.boopTimer = Math.max(0, state.boopTimer - dt);
    const b = Math.sin((state.boopTimer / 0.65) * Math.PI);
    tBodyY += b * 0.16;
    tSquashY += b * 0.12;
    tSquashX -= b * 0.08;
    tLWingZ -= b * 0.9;
    tRWingZ += b * 0.9;
    tLElbowZ -= b * 0.2;
    tRElbowZ += b * 0.2;
    tLFeatherSpread = Math.max(tLFeatherSpread, b * 0.38);
    tRFeatherSpread = Math.max(tRFeatherSpread, b * 0.38);
    tBeakOpen = Math.max(tBeakOpen, b * 0.45);
  }

  /* --- cursor look-at (whole viewport) --- */
  const pointerFresh = state.mouseActive && now - state.mouseLastMove < 8000;
  if (pointerFresh && state.action !== 'spin') {
    tHeadRotY += state.mouseNDC.x * 0.36;
    tHeadRotX += -state.mouseNDC.y * 0.24;
  }

  /* --- damping --- */
  pose.bodyY = damp(pose.bodyY, tBodyY, 14, dt);
  pose.bodyRotX = damp(pose.bodyRotX, tBodyRotX, 12, dt);
  pose.bodyRotY = state.action === 'spin' ? tBodyRotY : damp(pose.bodyRotY, tBodyRotY, 12, dt);
  pose.bodyRotZ = damp(pose.bodyRotZ, tBodyRotZ, 12, dt);
  pose.squashX = damp(pose.squashX, tSquashX, 14, dt);
  pose.squashY = damp(pose.squashY, tSquashY, 14, dt);
  pose.walkX = damp(pose.walkX, tWalkX, 14, dt);

  pose.headRotX = damp(pose.headRotX, tHeadRotX, 10, dt);
  pose.headRotY = damp(pose.headRotY, tHeadRotY, 10, dt);
  pose.headRotZ = damp(pose.headRotZ, tHeadRotZ, 10, dt);
  pose.headY = damp(pose.headY, tHeadY, 12, dt);

  pose.lWingX = damp(pose.lWingX, tLWingX, 13, dt);
  pose.lWingY = damp(pose.lWingY, tLWingY, 13, dt);
  pose.lWingZ = damp(pose.lWingZ, tLWingZ, 13, dt);
  pose.lElbowX = damp(pose.lElbowX, tLElbowX, 11, dt);
  pose.lElbowY = damp(pose.lElbowY, tLElbowY, 11, dt);
  pose.lElbowZ = damp(pose.lElbowZ, tLElbowZ, 11, dt);
  pose.lWristX = damp(pose.lWristX, tLWristX, 10, dt);
  pose.lWristZ = damp(pose.lWristZ, tLWristZ, 10, dt);
  pose.lFeatherSpread = damp(pose.lFeatherSpread, tLFeatherSpread, 11, dt);

  pose.rWingX = damp(pose.rWingX, tRWingX, 13, dt);
  pose.rWingY = damp(pose.rWingY, tRWingY, 13, dt);
  pose.rWingZ = damp(pose.rWingZ, tRWingZ, 13, dt);
  pose.rElbowX = damp(pose.rElbowX, tRElbowX, 11, dt);
  pose.rElbowY = damp(pose.rElbowY, tRElbowY, 11, dt);
  pose.rElbowZ = damp(pose.rElbowZ, tRElbowZ, 11, dt);
  pose.rWristX = damp(pose.rWristX, tRWristX, 10, dt);
  pose.rWristZ = damp(pose.rWristZ, tRWristZ, 10, dt);
  pose.rFeatherSpread = damp(pose.rFeatherSpread, tRFeatherSpread, 11, dt);

  pose.beakOpen = damp(pose.beakOpen, tBeakOpen, 14, dt);
  pose.beakFrown = damp(pose.beakFrown, tBeakFrown, 14, dt);
  pose.eyeScale = damp(pose.eyeScale, tEyeScale, 14, dt);
  pose.eyeSquint = damp(pose.eyeSquint, tEyeSquint, 12, dt);
  pose.cheekScale = damp(pose.cheekScale, tCheekScale, 12, dt);
  pose.cheekOpacity = damp(pose.cheekOpacity, tCheekOpacity, 12, dt);

  pose.lFootY = damp(pose.lFootY, tLFootY, 16, dt);
  pose.rFootY = damp(pose.rFootY, tRFootY, 16, dt);
  pose.lFootRotX = damp(pose.lFootRotX, tLFootRotX, 16, dt);
  pose.rFootRotX = damp(pose.rFootRotX, tRFootRotX, 16, dt);
  pose.lFootRotY = damp(pose.lFootRotY, tLFootRotY, 12, dt);
  pose.rFootRotY = damp(pose.rFootRotY, tRFootRotY, 12, dt);
  pose.tailRotZ = damp(pose.tailRotZ, tTailRotZ, 12, dt);

  /* --- apply transforms --- */
  gooseRoot.rotation.y = pose.bodyRotY;
  gooseRoot.position.x = pose.walkX;

  bodyPivot.position.y = pose.bodyY;
  bodyPivot.rotation.set(pose.bodyRotX, 0, pose.bodyRotZ);
  bodyPivot.scale.set(pose.squashX, pose.squashY, pose.squashX);

  headPivot.position.y = pose.headY;
  headPivot.rotation.set(pose.headRotX, pose.headRotY, pose.headRotZ);

  leftWing.shoulder.rotation.set(pose.lWingX, pose.lWingY, pose.lWingZ);
  leftWing.forearm.rotation.set(pose.lElbowX, pose.lElbowY, pose.lElbowZ);
  leftWing.wrist.rotation.set(pose.lWristX, 0, pose.lWristZ);
  leftWing.feathers.forEach((f) => {
    const ripple = Math.sin(t * 4.5 - f.idx * 0.55) * 0.025 * (0.3 + pose.lFeatherSpread);
    f.pivot.rotation.z = leftWing.side * (f.basePitch + f.spreadMult * pose.lFeatherSpread + ripple);
  });

  rightWing.shoulder.rotation.set(pose.rWingX, pose.rWingY, pose.rWingZ);
  rightWing.forearm.rotation.set(pose.rElbowX, pose.rElbowY, pose.rElbowZ);
  rightWing.wrist.rotation.set(pose.rWristX, 0, pose.rWristZ);
  rightWing.feathers.forEach((f) => {
    const ripple = Math.sin(t * 4.5 - f.idx * 0.55) * 0.025 * (0.3 + pose.rFeatherSpread);
    f.pivot.rotation.z = rightWing.side * (f.basePitch + f.spreadMult * pose.rFeatherSpread + ripple);
  });

  tailGroup.rotation.z = pose.tailRotZ;

  const blinkScaleY = mode === 'sleepy' ? 0.06 : 1 - Math.sin(Math.PI * state.blinkAmount) * 0.92;
  const tearFall = (Math.sin(t * 1.6) + 1) / 2;
  [leftEye, rightEye].forEach((eye) => {
    eye.pupil.scale.set(
      0.95 * pose.eyeScale,
      1.12 * pose.eyeScale * blinkScaleY * (1 - pose.eyeSquint * 0.6),
      0.55
    );
    eye.tear.visible = isSad;
    eye.tear.position.y = -0.07 - tearFall * 0.035;
  });
  MAT.tear.opacity = 0.68 + tearFall * 0.24;

  MAT.cheek.opacity = pose.cheekOpacity;
  cheeks.forEach((c) => {
    c.group.scale.setScalar(pose.cheekScale);
  });

  lowerBeakPivot.rotation.x = pose.beakOpen;
  mouthInner.visible = pose.beakOpen > 0.06;
  tongueMesh.visible = pose.beakOpen > 0.06;
  upperBeak.rotation.x = pose.beakFrown * 0.14;
  beakGroup.scale.set(
    isSurprised ? 0.84 : 1 + pose.beakFrown * 0.08,
    isSurprised ? 1.18 : 1,
    1
  );

  leftFoot.position.y = pose.lFootY;
  rightFoot.position.y = pose.rFootY;
  leftFoot.rotation.set(pose.lFootRotX, pose.lFootRotY, 0);
  rightFoot.rotation.set(pose.rFootRotX, pose.rFootRotY, 0);

  const lift = Math.max(0, pose.bodyY - 0.24);
  contactShadow.position.x = pose.walkX;
  const shadowScale = 1 - Math.min(0.22, lift * 0.42);
  contactShadow.scale.set(shadowScale, shadowScale, 1);
  shadowMat.opacity = (themeMode === 'light' ? 0.46 : 0.55) * (1 - Math.min(0.6, lift * 1.1));

  renderer.render(scene, camera);
}
  /* =============== VIEWPORT INTERACTION =============== */
  const raycaster = new THREE.Raycaster();

  function hitTest(clientX, clientY) {
    const r = host.getBoundingClientRect();
    if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) return false;
    const ndc = new THREE.Vector2(
      (clientX - r.left) / r.width * 2 - 1,
      -(clientY - r.top) / r.height * 2 + 1
    );
    raycaster.setFromCamera(ndc, camera);
    return raycaster.intersectObject(gooseRoot, true).length > 0;
  }

  function onPointerMove(e) {
    state.mouseNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
    state.mouseNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
    state.mouseActive = true;
    state.mouseLastMove = performance.now();
    wake();
  }
  function onKeyDown() { wake(); }

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("keydown", onKeyDown, { passive: true });

  function destroy() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(rafId);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("keydown", onKeyDown);
    observer.disconnect();
    scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m.dispose());
      }
    });
    renderer.dispose();
    canvas.remove();
  }

  applyTheme(themeMode);
  resize();
  rafId = requestAnimationFrame(animate);

  return {
    setOpen(value) {
      isOpen = Boolean(value);
      if (isOpen) wake();
    },
    setBusy(value) {
      busy = Boolean(value);
      if (busy) wake();
    },
    setTheme(value) { applyTheme(value); },
    setReducedMotion(value) { RM = Boolean(value); },
    react(name, duration = 0) {
      wake();
      applyMode(name, duration);
    },
    boop() {
      state.boopTimer = 0.65;
      wake();
    },
    hitTest,
    wake,
    destroy,
    get mode() { return mode; },
    get theme() { return themeMode; }
  };
}
