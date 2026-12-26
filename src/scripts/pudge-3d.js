/* Pudge in 3D (step 40): your clay mascot, fetched only when a visitor points at, focuses or opens
   Pudge (pudge.js). Its moves, lights, squish and throw are mascot-3d.html's, as written; its body,
   colours, arms, feet and bookmark sprout are your refined mascot's, with its outline
   in the site's own ink. Around them, for the site:
   - it stands on the page in a small clear window rather than on a stage of its own, seen by the
     same camera (WINDOW), and it cannot be thrown off the screen;
   - it faces the visitor, instead of turning round and round;
   - it draws only while there is something to see: not while the page scrolls or its tab is
     hidden, nor once it is asleep, nor a while after its panel closes;
   - it is built in several short tasks, so a press in the middle is still answered at once. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/* The window it is seen through, in the model's own units: how far it reaches to each side of the
   blob's middle. Its square is .pudge img's in pudge.css, 5.6 units wide. */
const WINDOW = { left: 2.1, top: 4.3, size: 5.6 };
const REACH = { left: -0.6, right: 2.1, top: 2.6 };   // where it can be carried and thrown
const FACING = 0.2;                                   // turned a little towards the page
const PITCH = 0.05;
const DISTANCE = 10.9;
const SLEEP_AFTER = 30000;
const LINGER = 6000;                                  // how long it stays lively with its panel closed

/* Pudge's own colours, yours: the one place on the site whose colours are not the design's. */
const COLOURS = {
  body: 0xe8c9a5, cream: 0xffe9d1, blush: 0xf09b9d, coral: 0xe58d7d, butter: 0xe8bd72, sage: 0x9eaf91,
  eye: 0x090b10, smile: 0x63463a, glint: 0xffffff,
};

/* ------------------------------------------------------------- helpers */
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/* ---------------------------------------------------------- the gestures
   Each one is a curve over a fraction p of its duration: it returns how much
   to stretch, tilt, lift or close an eye, and the body adds it to its idle. */
const GESTURES = {
  hop: {
    dur: 0.85,
    apply(p) {
      let y = 0, sy = 1;
      if (p < 0.2) {
        sy = 1 - 0.16 * Math.sin((Math.PI * p) / 0.2);          // crouch
      } else if (p < 0.74) {
        const k = (p - 0.2) / 0.54;
        y = Math.sin(Math.PI * k) * 0.9;                         // up
        sy = 1 + 0.12 * Math.sin(Math.PI * k);
      } else {
        const k = (p - 0.74) / 0.26;
        sy = 1 - 0.15 * Math.sin(Math.PI * k) * Math.exp(-k * 2.5);  // land
      }
      return { y, sy, sx: 1 + (1 - sy) * 0.55, sz: 1 + (1 - sy) * 0.55 };
    },
  },
  nod: {
    dur: 0.7,
    apply(p) {
      return { rx: 0.34 * Math.sin(Math.PI * 2 * p) * (1 - 0.3 * p) };
    },
  },
  shake: {
    dur: 0.65,
    apply(p) {
      return { ry: 0.32 * Math.sin(Math.PI * 5 * p) * (1 - p) };
    },
  },
  spin: {
    dur: 0.9,
    apply(p) {
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      return { ry: Math.PI * 2 * e };
    },
  },
  wink: {
    dur: 0.55,
    apply(p) {
      const k = Math.sin(Math.PI * p);
      return { eyeR: 1 - 0.93 * k, rz: -0.05 * k };
    },
  },
  squint: {
    dur: 0.75,
    apply(p) {
      const k = Math.sin(Math.PI * p);
      return { eyeL: 1 - 0.78 * k, eyeR: 1 - 0.78 * k, y: 0.12 * k, sy: 1 + 0.06 * k };
    },
  },
  doze: {
    dur: 1.9,
    apply(p) {
      let e = 1;
      if (p < 0.22) e = 1 - 0.92 * smoothstep(0, 1, p / 0.22);
      else if (p < 0.78) e = 0.08;
      else e = 0.08 + 0.92 * smoothstep(0, 1, (p - 0.78) / 0.22);
      const k = Math.sin(Math.PI * p);
      return { eyeL: e, eyeR: e, rx: 0.16 * k, sy: 1 + 0.05 * k, y: -0.02 * k };
    },
  },
  wiggle: {
    dur: 0.9,
    apply(p) {
      const w = Math.sin(p * Math.PI * 5) * Math.exp(-p * 2.2);
      return { sx: 1 + 0.10 * w, sy: 1 - 0.08 * w, sz: 1 + 0.10 * w, rz: 0.06 * w };
    },
  },
  stretch: {
    dur: 0.9,
    apply(p) {
      const k = Math.sin(Math.PI * p);
      return { sy: 1 + 0.20 * k, sx: 1 - 0.10 * k, sz: 1 - 0.10 * k, y: 0.1 * k };
    },
  },
  laugh: {
    dur: 1.1,
    apply(p) {
      const env = Math.sin(Math.PI * p);
      const b = Math.abs(Math.sin(p * Math.PI * 5));
      return {
        y: 0.10 * b * env,
        sy: 1 - 0.07 * b * env,
        sx: 1 + 0.05 * b * env,
        sz: 1 + 0.05 * b * env,
        eyeL: 1 - 0.80 * env, eyeR: 1 - 0.80 * env,
      };
    },
  },
  sneeze: {
    dur: 1.6,
    apply(p) {
      if (p < 0.5) {                                   // breathe in, lean back
        const k = smoothstep(0, 1, p / 0.5);
        return {
          rx: -0.18 * k, sy: 1 + 0.12 * k, sx: 1 - 0.05 * k, sz: 1 - 0.05 * k,
          eyeL: 1 - 0.65 * k, eyeR: 1 - 0.65 * k,
        };
      }
      if (p < 0.66) {                                  // a-choo
        const k = smoothstep(0, 1, (p - 0.5) / 0.16);
        return {
          rx: -0.18 + 0.58 * k, sy: 1.12 - 0.36 * k, sx: 0.95 + 0.27 * k, sz: 0.95 + 0.27 * k,
          eyeL: 0.35 * (1 - k), eyeR: 0.35 * (1 - k), y: -0.06 * k,
        };
      }
      const k = smoothstep(0, 1, (p - 0.66) / 0.34);    // wobble back to rest
      const wob = Math.exp(-k * 4) * Math.sin(k * Math.PI * 3);
      return {
        rx: 0.40 * (1 - k),
        sy: 0.76 + 0.24 * k - 0.04 * wob,
        sx: 1.22 - 0.22 * k + 0.03 * wob,
        sz: 1.22 - 0.22 * k + 0.03 * wob,
        y: -0.06 * (1 - k),
      };
    },
  },
  cold: {
    dur: 1.7,
    apply(p) {
      const env = Math.sin(Math.PI * p);
      const j = Math.sin(p * Math.PI * 18);            // shiver
      return {
        rz: 0.07 * j * env,
        rx: 0.03 * Math.sin(p * Math.PI * 18 + 1.2) * env,
        sy: 1 - 0.11 * env + 0.015 * j * env,
        sx: 1 - 0.05 * env,
        sz: 1 - 0.05 * env,
        eyeL: 1 - 0.40 * env, eyeR: 1 - 0.40 * env,
      };
    },
  },
  hot: {
    dur: 1.9,
    apply(p) {
      const k = smoothstep(0, 0.45, p) * (1 - smoothstep(0.72, 1, p));   // melt, then set again
      const wob = Math.sin(p * Math.PI * 7) * k;
      return {
        sy: 1 - 0.30 * k + 0.02 * wob,
        sx: 1 + 0.17 * k + 0.02 * wob,
        sz: 1 + 0.17 * k + 0.02 * wob,
        rx: 0.05 * k,
        eyeL: 1 - 0.60 * k, eyeR: 1 - 0.60 * k,
      };
    },
  },
  sad: {
    dur: 1.9,
    apply(p) {
      const k = Math.sin(Math.PI * p);
      return {
        sy: 1 - 0.13 * k,
        sx: 1 + 0.05 * k,
        sz: 1 + 0.05 * k,
        rx: 0.13 * k,
        rz: 0.03 * k,
        eyeL: 1 - 0.45 * k, eyeR: 1 - 0.45 * k,
      };
    },
  },
  shy: {
    dur: 1.6,
    apply(p) {
      const k = Math.sin(Math.PI * p);
      return {
        ry: 0.55 * k,                                  // turn away
        rx: 0.10 * k,                                  // and look down
        sy: 1 - 0.06 * k,
        rz: 0.05 * k,
        eyeL: 1 - 0.55 * k, eyeR: 1 - 0.55 * k,
      };
    },
  },
  sleeping: {
    dur: 2.9,
    apply(p) {
      let e = 1;
      if (p < 0.12) e = 1 - 0.92 * smoothstep(0, 1, p / 0.12);
      else if (p < 0.88) e = 0.08;
      else e = 0.08 + 0.92 * smoothstep(0, 1, (p - 0.88) / 0.12);
      const env = Math.sin(Math.PI * p);
      const br = Math.sin(p * Math.PI * 6) * env;      // slow, deep breathing
      return {
        eyeL: e, eyeR: e,
        sy: 1 + 0.05 * br - 0.04 * env,
        sx: 1 - 0.03 * br,
        sz: 1 - 0.03 * br,
        rx: 0.14 * env,
        y: -0.03 * env,
      };
    },
  },
};

const rootEl = document.documentElement;
const token = (name) => getComputedStyle(rootEl).getPropertyValue(name).trim();
const darkQuery = matchMedia('(prefers-color-scheme: dark)');
const isDark = () => (rootEl.dataset.theme ? rootEl.dataset.theme === 'dark' : darkQuery.matches);
/* Between two pieces of work: lets a waiting press be answered, and while the visitor is pressing
   or typing, waits until they pause. The still picture stands in for as long as that takes. */
let pressed = -Infinity;
for (const type of ['pointerdown', 'keydown']) document.addEventListener(type, () => { pressed = performance.now(); }, { capture: true, passive: true });
const breath = async () => {
  do await new Promise((done) => { setTimeout(done, performance.now() - pressed < 300 ? 60 : 0); });
  while (performance.now() - pressed < 300);
};

/* a tileable noise canvas, for the faint grain of clay */
function fabricNoise(size, cells) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const grid = new Float32Array(cells * cells);
  for (let i = 0; i < grid.length; i++) grid[i] = Math.random();
  const fade = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const fx = (x / size) * cells, fy = (y / size) * cells;
      const x0 = Math.floor(fx) % cells, y0 = Math.floor(fy) % cells;
      const x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells;
      const tx = fade(fx - Math.floor(fx)), ty = fade(fy - Math.floor(fy));
      const v = (grid[y0 * cells + x0] * (1 - tx) + grid[y0 * cells + x1] * tx) * (1 - ty)
              + (grid[y1 * cells + x0] * (1 - tx) + grid[y1 * cells + x1] * tx) * ty;
      const b = Math.round(v * 255);
      const k = (y * size + x) * 4;
      img.data[k] = img.data[k + 1] = img.data[k + 2] = b;
      img.data[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

/* Puts the live mascot in place of the still picture beside it. `lines` is what it says with each
   move and `say` shows a line; the button is what is tapped, carried and thrown. */
export async function bring({ button, still, lines, say }) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, failIfMajorPerformanceCaveat: true });
  /* Without graphics acceleration the processor would draw, and hold up the page and the answers.
     Not every browser refuses that when asked to, so the drawing's own name is read too. */
  const gl = renderer.getContext(), named = gl.getExtension('WEBGL_debug_renderer_info');
  const drawnBy = String(gl.getParameter(named ? named.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(drawnBy)) {
    renderer.dispose();
    renderer.forceContextLoss();
    throw new Error(`Pudge is not drawn by the processor: ${drawnBy}`);
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  /* keeps a colour the colour it is under strong light, where film's fades it to cream */
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.63;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0.4, DISTANCE);
  camera.lookAt(0, -0.05, 0);
  await breath();

  /* ---------------------------------------------------------------- lights
     A small studio: white key with a soft shadow, a rim from behind, a grey fill. */
  const pmrem = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment();
  /* The graphics chip prepares the studio beside the page, not in its way: as it will be drawn, onto
     a picture and with its light left as it is. */
  const onto = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace });
  const { toneMapping } = renderer;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setRenderTarget(onto);
  const ready = renderer.compileAsync(room, new THREE.PerspectiveCamera(90, 1, 0.1, 100));
  renderer.setRenderTarget(null);
  renderer.toneMapping = toneMapping;
  await ready;
  await breath();
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  onto.dispose();
  scene.environmentIntensity = 0.55;
  pmrem.dispose();

  scene.add(new THREE.HemisphereLight(0xf8f9fa, 0xdee2e6, 0.9));

  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(4.5, 7.5, 6.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 24;
  key.shadow.camera.left = -4.5;
  key.shadow.camera.right = 4.5;
  key.shadow.camera.top = 4.5;
  key.shadow.camera.bottom = -4.5;
  key.shadow.bias = -0.0006;
  key.shadow.radius = 4;
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xf8f9fa, 2.0);
  rim.position.set(-5, 3.5, -6);
  scene.add(rim);

  const fill = new THREE.DirectionalLight(0xe9ecef, 0.6);
  fill.position.set(-4, 0.5, 5);
  scene.add(fill);

  const bounce = new THREE.DirectionalLight(0xe9ecef, 0.3);
  bounce.position.set(0, -3, 4);
  scene.add(bounce);
  await breath();

  const clayMap = fabricNoise(256, 48);

  /* the body is an ellipsoid, so the face can sit exactly on its skin */
  const BODY_C = new THREE.Vector3(0, 1.02, 0);
  const BODY_A = new THREE.Vector3(1.06, 1.14, 1.0);

  function onBody(dir, out = 1) {
    const d = dir.clone().normalize();
    const t = 1 / Math.sqrt(
      (d.x / BODY_A.x) ** 2 + (d.y / BODY_A.y) ** 2 + (d.z / BODY_A.z) ** 2,
    );
    return BODY_C.clone().addScaledVector(d, t * out);
  }

  /* ------------------------------------------------------------ materials
     Soft, matt and a little plush. The outline, the shadows and the ripple are the page's own ink
     and accent, read again whenever the paper changes. */
  const soft = (color, more) => new THREE.MeshPhysicalMaterial({
    color, roughness: 0.78, metalness: 0, clearcoat: 0.08, clearcoatRoughness: 0.55,
    sheen: 0.25, sheenRoughness: 0.9, sheenColor: COLOURS.cream, envMapIntensity: 0.45, ...more,
  });
  const clay = { bumpMap: clayMap, bumpScale: 0.05 };
  const mat = {
    body: soft(0xffffff, { vertexColors: true, ...clay }),
    plush: soft(COLOURS.body, clay),
    coral: soft(COLOURS.coral),
    butter: soft(COLOURS.butter),
    sage: soft(COLOURS.sage),
    eye: new THREE.MeshPhysicalMaterial({
      color: COLOURS.eye, roughness: 0.16, metalness: 0, clearcoat: 0.88, clearcoatRoughness: 0.08, envMapIntensity: 1.0,
    }),
    shine: new THREE.MeshBasicMaterial({ color: COLOURS.glint, toneMapped: false }),
    mouth: new THREE.MeshPhysicalMaterial({ color: COLOURS.smile, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4 }),
    outline: new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false }),
    ring: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    shadow: new THREE.ShadowMaterial({ opacity: 0.17 }),
  };

  /* An outline is the same shape again, a little larger and seen from its inside, so it keeps to
     its part through every move. */
  function outlined(geometry, material, [w, h, d], line = 0.03) {
    const part = new THREE.Mesh(geometry, material);
    part.scale.set(w, h, d);
    const shell = new THREE.Mesh(geometry, mat.outline);
    shell.scale.set(1 + line / w, 1 + line / h, 1 + line / d);
    part.add(shell);
    part.castShadow = true;
    return part;
  }

  /* ------------------------------------------------------------ the mascot */
  const model = new THREE.Group();  // every part, centred afterwards
  const spin = new THREE.Group();   // turntable: yaw + pitch
  spin.add(model);
  scene.add(spin);

  /* body: one soft pebble, wider at the base, flat enough to sit on */
  const bodyGeo = new THREE.SphereGeometry(1, 96, 72);
  {
    const pos = bodyGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let px = pos.getX(i) * BODY_A.x;
      let py = pos.getY(i) * BODY_A.y;
      let pz = pos.getZ(i) * BODY_A.z;

      const low = smoothstep(-0.05, -1.0, py);      // 0 up top, 1 at the base
      const widen = 1 + 0.15 * low;                  // a gentle pear shape
      px *= widen;
      pz *= widen;
      /* a very slight lean, so that it looks shaped by hand */
      px += 0.018 * Math.sin(py * 2.4) * (1 - Math.abs(pos.getY(i)) * 0.35);
      pz += 0.012 * Math.sin(px * 2.1 + py) * (1 - Math.abs(pos.getY(i)) * 0.3);

      if (py < -0.86) py = -0.86 + (py + 0.86) * 0.22;   // flat-ish bottom

      pos.setXYZ(i, px + BODY_C.x, py + BODY_C.y, pz + BODY_C.z);
    }
    pos.needsUpdate = true;
    bodyGeo.computeVertexNormals();
    bodyGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3));

    const body = new THREE.Mesh(bodyGeo, mat.body);
    body.castShadow = true;
    body.receiveShadow = true;
    model.add(body);
    const shell = new THREE.Mesh(bodyGeo.clone().translate(-BODY_C.x, -BODY_C.y, -BODY_C.z), mat.outline);
    shell.position.copy(BODY_C);
    shell.scale.setScalar(1.045);
    model.add(shell);
  }
  /* it stands where the body's middle is, whatever its feet and its sprout add */
  const middle = new THREE.Box3().setFromObject(model.children[0]).getCenter(new THREE.Vector3());

  /* two small arms and two small feet */
  const round = new THREE.SphereGeometry(1, 32, 24);
  for (const side of [-1, 1]) {
    const arm = outlined(round, mat.plush, [0.17, 0.28, 0.18]);
    arm.position.set(side * 1.04, 0.80, 0.38);
    arm.rotation.z = side * 0.42;
    model.add(arm);
    const foot = outlined(round, mat.coral, [0.23, 0.15, 0.25]);
    foot.position.set(side * 0.40, 0.13, 0.58);
    model.add(foot);
  }

  /* a bookmark sprout on its head: a sage stem and two leaves, coral and butter */
  const sprout = new THREE.Group();
  sprout.position.set(0.02, 2.12, 0.02);
  model.add(sprout);
  {
    const stem = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.06, 0), new THREE.Vector3(-0.01, 0.08, 0), new THREE.Vector3(0.015, 0.2, 0)]);
    sprout.add(new THREE.Mesh(new THREE.TubeGeometry(stem, 12, 0.062, 8), mat.outline));
    sprout.add(new THREE.Mesh(new THREE.TubeGeometry(stem, 12, 0.036, 8), mat.sage));
    const left = outlined(round, mat.coral, [0.115, 0.215, 0.075]);
    left.position.set(-0.15, 0.30, 0);
    left.rotation.z = 0.75;
    const right = outlined(round, mat.butter, [0.105, 0.185, 0.07]);
    right.position.set(0.155, 0.32, 0);
    right.rotation.z = -0.7;
    sprout.add(left, right);
  }

  /* eyes: two large ink-black jelly beans, with one glint and one pinprick each */
  const EYE_DIRS = [
    new THREE.Vector3(0.30, 0.10, 0.95).normalize(),
    new THREE.Vector3(-0.30, 0.10, 0.95).normalize(),
  ];
  const eyes = [];
  for (const dir of EYE_DIRS) {
    const grp = new THREE.Group();
    grp.position.copy(onBody(dir, 0.997));
    grp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    const look = new THREE.Group();
    look.position.z = 0.045;
    grp.add(look);
    const bean = new THREE.Mesh(round, mat.eye);
    bean.scale.set(0.185, 0.235, 0.08);
    const glint = new THREE.Mesh(round, mat.shine);
    glint.scale.set(0.045, 0.056, 0.012);
    glint.position.set(-0.055, 0.092, 0.073);
    const pinprick = new THREE.Mesh(round, mat.shine);
    pinprick.scale.set(0.015, 0.017, 0.006);
    pinprick.position.set(0.062, -0.08, 0.073);
    look.add(bean, glint, pinprick);
    model.add(grp);
    eyes.push({ group: grp, look, side: dir.x > 0 ? 1 : -1 });
  }

  /* a small smile */
  {
    const pts = [];
    const yc = 0.82;
    for (let k = 0; k <= 18; k++) {
      const t = -1 + (2 * k) / 18;
      const x = 0.14 * t;
      const y = yc - 0.052 * (1 - t * t);
      const dx = x / BODY_A.x;
      const dy = (y - BODY_C.y) / BODY_A.y;
      const z = BODY_A.z * Math.sqrt(Math.max(0.0001, 1 - dx * dx - dy * dy)) * 1.008;
      pts.push(new THREE.Vector3(x, y, z));
    }
    const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.02, 10, false);
    model.add(new THREE.Mesh(tube, mat.mouth));
  }

  /* centre the model on the turntable */
  model.position.sub(middle);
  model.position.y += 0.08;
  const baseY = model.position.y;
  const groundY = baseY - 0.05;               // under its feet

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), mat.shadow);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = groundY;
  ground.receiveShadow = true;
  scene.add(ground);

  /* a soft contact shadow, so the blob looks like it is really sitting there */
  const contactTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.42, 'rgba(255,255,255,0.42)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();

  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 3.0),
    new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false, opacity: 0.5 }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = groundY + 0.006;
  scene.add(contact);
  await breath();

  /* ---------------------------------------------------------- the painting */
  const CHEEKS = [
    new THREE.Vector3(0.60, -0.16, 0.78).normalize(),
    new THREE.Vector3(-0.60, -0.16, 0.78).normalize(),
  ];

  function fillBody(geo, base, cream, blush) {
    const pos = geo.attributes.position;
    const col = geo.attributes.color;
    const c = new THREE.Color();
    const d = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const t = smoothstep(0.30, -0.95, pos.getY(i) - BODY_C.y);   // 0 at the crown, 1 at the base
      c.copy(base).lerp(cream, 0.30 * t);

      /* a soft blush on each cheek, blended into the body's own colour */
      d.set(pos.getX(i) - BODY_C.x, pos.getY(i) - BODY_C.y, pos.getZ(i) - BODY_C.z).normalize();
      const cheek = Math.max(
        smoothstep(0.955, 0.992, d.dot(CHEEKS[0])),
        smoothstep(0.955, 0.992, d.dot(CHEEKS[1])),
      );
      c.lerp(blush, cheek * 0.62);

      col.setXYZ(i, c.r, c.g, c.b);
    }
    col.needsUpdate = true;
  }

  /* what the paper changes: the outline is the ink of the page's borders */
  function paint() {
    const castHard = new THREE.Color(token('--cast-hard'));
    mat.outline.color.set(token('--ink'));
    mat.ring.color.set(token('--accent-hi'));
    mat.shadow.color.copy(castHard);
    contact.material.color.copy(castHard);
  }
  fillBody(bodyGeo, new THREE.Color(COLOURS.body), new THREE.Color(COLOURS.cream), new THREE.Color(COLOURS.blush));

  function applyTheme() {
    const dark = isDark();
    mat.shadow.opacity = dark ? 0.4 : 0.17;
    contact.material.opacity = dark ? 0.62 : 0.5;
    paint();
    go();
  }

  /* ---------------------------------------------------------- interaction */
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let yaw = FACING;
  let lastInteract = performance.now();
  let open = false, lively = lastInteract + LINGER;

  /* the blob has a spot of its own on the floor: it can be grabbed and thrown */
  const blob = { x: 0, y: 0, vx: 0, vy: 0 };
  const grab = { on: false, id: -1, ox: 0, oy: 0 };
  let downX = 0, downY = 0, moved = false;

  function touched() {
    lastInteract = performance.now();
    lively = lastInteract + LINGER;
    go();
  }

  /* asleep after half a minute of nothing, awake on any touch */
  let asleep = false;
  let sleepK = 0;
  function wake() {
    if (asleep) {
      asleep = false;
      say(lines.awake);
      nextAutoGesture = performance.now() + 3500;
    }
    touched();
  }

  /* the ripple on the floor */
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.02, 8, 80), mat.ring);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = groundY + 0.02;
  ring.visible = false;
  scene.add(ring);
  let ringT = -1;
  function ripple(x) {
    ringT = 0;
    ring.position.x = x;
    ring.visible = true;
  }

  /* squish: a springy squash */
  const SQUISH_DUR = 0.95;
  let squishT = -1;
  let landT = -1, landAmp = 0;

  function squish() {
    if (squishT >= 0) return;
    wake();
    squishT = 0;
    ripple(blob.x);
    say(lines.squish);
  }

  /* the pointer, in world units on the plane the blob lives on */
  const ndc = new THREE.Vector3();
  const rayc = new THREE.Vector3();
  function pointerWorld(cx, cy) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1, 0.5).unproject(camera);
    rayc.copy(ndc).sub(camera.position).normalize();
    const t = -camera.position.z / rayc.z;
    return { x: camera.position.x + rayc.x * t, y: camera.position.y + rayc.y * t };
  }

  button.addEventListener('pointerenter', wake);
  button.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    try { button.setPointerCapture(e.pointerId); } catch { /* fine */ }
    wake();
    const w = pointerWorld(e.clientX, e.clientY);
    grab.on = true;
    grab.id = e.pointerId;
    grab.ox = w.x - blob.x;
    grab.oy = w.y - blob.y;
    blob.vx = 0;
    blob.vy = 0;
    downX = e.clientX;
    downY = e.clientY;
    moved = false;
  });

  button.addEventListener('pointermove', (e) => {
    if (!grab.on || e.pointerId !== grab.id) return;
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) moved = true;
    if (!moved) return;
    const w = pointerWorld(e.clientX, e.clientY);
    const nx = clamp(w.x - grab.ox, REACH.left, REACH.right);
    const ny = clamp(w.y - grab.oy, 0, REACH.top);
    blob.vx = clamp((nx - blob.x) * 12, -12, 12);
    blob.vy = clamp((ny - blob.y) * 12, -12, 12);
    blob.x = nx;
    blob.y = ny;
    touched();
  });

  function endPointer(e) {
    if (!grab.on || e.pointerId !== grab.id) return;
    grab.on = false;
    if (moved && Math.hypot(blob.vx, blob.vy) > 2) say(lines.thrown);
    touched();
  }
  button.addEventListener('pointerup', endPointer);
  button.addEventListener('pointercancel', endPointer);
  /* a press that carried it somewhere is not also a tap */
  button.addEventListener('click', (e) => {
    if (moved && e.detail > 0) { e.preventDefault(); e.stopImmediatePropagation(); }
    moved = false;
  }, true);

  /* the eyes watch the pointer, and the body leans after it */
  let gazeX = 0, gazeY = 0, gazeTX = 0, gazeTY = 0;
  let lastGazeMove = -1e9;
  let homeX = 0, homeY = 0;                         // where it stands on the screen
  window.addEventListener('pointermove', (e) => {
    if (!running) return;
    lastGazeMove = performance.now();
    gazeTX = clamp((e.clientX - homeX) / (window.innerWidth / 2), -1, 1);
    gazeTY = clamp((e.clientY - homeY) / (window.innerHeight / 2), -1, 1);
  }, { passive: true });

  /* keyboard, while its button is chosen: arrows turn it, G is a move, R puts it back */
  let pitch = PITCH;
  function playRandomGesture() {
    const names = Object.keys(GESTURES).filter((n) => n !== lastAutoGesture);
    lastAutoGesture = names[Math.floor(Math.random() * names.length)];
    begin({ name: lastAutoGesture });
  }
  button.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    let handled = true;
    switch (e.key) {
      case 'ArrowLeft': yaw -= 0.18; break;
      case 'ArrowRight': yaw += 0.18; break;
      case 'ArrowUp': pitch = clamp(pitch - 0.08, -0.45, 0.6); break;
      case 'ArrowDown': pitch = clamp(pitch + 0.08, -0.45, 0.6); break;
      case 'g': case 'G': playRandomGesture(); break;
      case 'r': case 'R':
        yaw = FACING; pitch = PITCH;
        blob.x = blob.y = blob.vx = blob.vy = 0;
        break;
      default: handled = false;
    }
    if (handled) { e.preventDefault(); wake(); }
  });

  /* scrolling the page: it stands still while the page moves, then hops or nods. Where the page is
     is asked once, when it has stopped: asked in the midst of the page's own scroll effects, the
     browser lays the whole page out again to answer, on every frame. */
  let restedAt = window.scrollY;
  let scrolling = false, watching = false, scrollTimer = 0;
  window.addEventListener('scroll', () => {
    if (!scrolling) watching = running;
    scrolling = true;
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      scrolling = false;
      const went = window.scrollY - restedAt;
      restedAt += went;
      if (!watching) return;
      if (!gesture && !asleep && Math.abs(went) > 160) play(went > 0 ? 'hop' : 'nod');
      go();
    }, 200);
  }, { passive: true });

  /* moves play one after another; a quiet one says nothing */
  let gesture = null;
  let waiting = [];
  let lastAutoGesture = '';
  let nextAutoGesture = performance.now() + 6000;

  function begin(next) {
    gesture = { name: next.name, t: 0 };
    if (!next.quiet) say(lines.moves[next.name]);
  }
  function play(name, { quiet = false, after = false } = {}) {
    if (!GESTURES[name]) return;
    wake();
    nextAutoGesture = performance.now() + 6000;   // a move of its own waits its turn
    if (after && gesture) { waiting = [{ name, quiet }]; return; }
    waiting = [];
    begin({ name, quiet });
  }

  /* ------------------------------------------------------------- resize */
  function resize() {
    const s = canvas.clientWidth;
    if (!s) return;
    renderer.setSize(s, s, false);
    const unit = s / WINDOW.size;
    const full = 2 * DISTANCE * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * unit;
    camera.setViewOffset(full, full, full / 2 - WINDOW.left * unit, full / 2 - WINDOW.top * unit, s, s);
    const r = canvas.getBoundingClientRect();
    homeX = r.left + WINDOW.left * unit;
    homeY = r.top + WINDOW.top * unit;
    go();
  }

  /* --------------------------------------------------------------- loop */
  const clock = new THREE.Clock();
  let blinkT = 0;
  let nextBlink = 2.2;
  let running = false;

  const thrown = () => Math.abs(blob.x) > 0.0005 || Math.abs(blob.y) > 0.0005
    || Math.abs(blob.vx) > 0.01 || Math.abs(blob.vy) > 0.01;
  const busy = () => grab.on || gesture || squishT >= 0 || landT >= 0 || ringT >= 0 || blinkT > 0 || thrown()
    || Math.abs(yaw - FACING) > 0.01 || Math.abs(pitch - PITCH) > 0.01;

  /* draw again, unless there is nothing to see */
  function go() {
    if (running || !canvas.isConnected || document.hidden || scrolling) return;
    running = true;
    clock.getDelta();
    requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange', go);

  function tick() {
    if (document.hidden || scrolling || !canvas.isConnected) { running = false; return; }
    draw(Math.min(clock.getDelta(), 0.05));
    const still = !busy() && (asleep ? sleepK > 0.99 : !open && performance.now() > lively);
    if (still) running = false;
    else requestAnimationFrame(tick);
  }

  let t = 0;
  function draw(dt) {
    t += dt;
    const now = performance.now();

    /* ---- the blob's own motion: thrown, bouncing, rolling home ---- */
    if (!grab.on && thrown()) {
      blob.vy -= 15 * dt;
      blob.x += blob.vx * dt;
      blob.y += blob.vy * dt;

      if (blob.y <= 0) {
        blob.y = 0;
        if (blob.vy < -1.2) {
          landT = 0;
          landAmp = Math.min(1, -blob.vy / 7);
          ripple(blob.x);
          blob.vy = -blob.vy * 0.45;
        } else {
          blob.vy = 0;
        }
        blob.vx *= Math.pow(0.03, dt);
      }
      if (blob.y > REACH.top) { blob.y = REACH.top; blob.vy = Math.min(0, blob.vy); }
      if (blob.x > REACH.right) { blob.x = REACH.right; blob.vx *= -0.4; }
      if (blob.x < REACH.left) { blob.x = REACH.left; blob.vx *= -0.4; }

      if (blob.y < 0.12) {                 // on the floor: drift back to the middle
        blob.vx += -blob.x * 5 * dt;
        blob.vx *= Math.pow(0.5, dt);
      }
      if (Math.abs(blob.x) < 0.002 && Math.abs(blob.vx) < 0.02 && blob.y < 0.002 && Math.abs(blob.vy) < 0.05) {
        blob.x = 0; blob.y = 0; blob.vx = 0; blob.vy = 0;
      }
    }

    /* ---- the squish spring, and the squash of a landing ---- */
    let sq = 0;
    if (squishT >= 0) {
      squishT += dt;
      const p = Math.min(squishT / SQUISH_DUR, 1);
      sq += Math.exp(-p * 4.2) * Math.sin(p * Math.PI * 4);
      if (p >= 1) squishT = -1;
    }
    if (landT >= 0) {
      landT += dt;
      const p = landT / 0.5;
      if (p >= 1) landT = -1;
      else sq += landAmp * Math.exp(-p * 4) * Math.sin(p * Math.PI * 3);
    }

    if (ringT >= 0) {
      ringT += dt;
      const p = Math.min(ringT / 0.85, 1);
      ring.scale.setScalar(0.7 + p * 1.9);
      mat.ring.opacity = 0.5 * (1 - p);
      if (p >= 1) { ringT = -1; ring.visible = false; mat.ring.opacity = 0; }
    }

    contact.scale.setScalar((1 + 0.10 * sq) * (1 - 0.22 * Math.min(1, blob.y)));
    contact.position.x = blob.x * 0.7;

    /* ---- asleep after a while, awake on any touch ---- */
    if (!asleep && !gesture && !grab.on && now - Math.max(lastInteract, lastGazeMove) > SLEEP_AFTER) {
      asleep = true;
      say(lines.asleep);
    }
    sleepK += ((asleep ? 1 : 0) - sleepK) * Math.min(1, dt * 3);

    /* ---- a gesture, if one is playing, or a new one once things go quiet ---- */
    let g = null;
    if (gesture) {
      gesture.t += dt;
      const def = GESTURES[gesture.name];
      const p = Math.min(gesture.t / def.dur, 1);
      g = def.apply(p);
      if (p >= 1) { gesture = null; if (waiting.length) begin(waiting.shift()); }
    } else if (!grab.on && !asleep && open && !reduceMotion && now > nextAutoGesture) {
      playRandomGesture();
      nextAutoGesture = now + 6000 + Math.random() * 5000;
    }

    /* ---- breathing, squish and gesture all land on the same body ---- */
    const breatheAmp = 0.018 + 0.012 * sleepK;
    const breathe = reduceMotion ? 0 : Math.sin(t * (1.5 - 0.5 * sleepK)) * breatheAmp;
    model.scale.set(
      (1 + 0.10 * sq + breathe * 0.5) * (g?.sx ?? 1),
      (1 - 0.15 * sq - breathe) * (g?.sy ?? 1),
      (1 + 0.10 * sq + breathe * 0.5) * (g?.sz ?? 1),
    );

    /* ---- a blink every few seconds ---- */
    nextBlink -= dt;
    if (nextBlink <= 0 && squishT < 0 && !gesture && !asleep) {
      blinkT = 0.16;
      nextBlink = 2.4 + Math.random() * 3.2;
    }
    let blink = 1;
    if (blinkT > 0) {
      blinkT -= dt;
      const p = 1 - Math.max(blinkT, 0) / 0.16;
      blink = 1 - 0.92 * Math.sin(Math.PI * p);
    }

    /* ---- eyes: wander when alone, follow the pointer otherwise ---- */
    if (now - lastGazeMove > 2500) {
      gazeTX = Math.sin(t * 0.55) * 0.55;
      gazeTY = Math.sin(t * 0.4 + 1.3) * 0.35;
    }
    gazeX += (gazeTX - gazeX) * Math.min(1, dt * 6);
    gazeY += (gazeTY - gazeY) * Math.min(1, dt * 6);
    const calm = reduceMotion ? 0 : 1 - sleepK;
    const gx = gazeX * 0.055 * calm;
    const gy = -gazeY * 0.045 * calm;

    for (const e of eyes) {
      const lid = e.side > 0 ? (g?.eyeR ?? 1) : (g?.eyeL ?? 1);
      e.group.scale.y = Math.max(0.07, blink * lid * (1 - 0.92 * sleepK));
      e.look.position.x = gx * 0.8;
      e.look.position.y = gy * 0.8;
    }

    /* ---- body: bob, lean after the pointer, gesture, throw ---- */
    model.position.x = blob.x + gazeX * 0.07 * calm;
    model.position.y = baseY + blob.y + (reduceMotion ? 0 : Math.sin(t * 1.2) * 0.04) + (g?.y ?? 0);
    model.rotation.set(
      (g?.rx ?? 0) + gazeY * 0.05 * calm + sleepK * 0.12,
      g?.ry ?? 0,
      (reduceMotion ? 0 : Math.sin(t * 0.8) * 0.012) + (g?.rz ?? 0) - gazeX * 0.06 * calm,
    );

    sprout.rotation.z = reduceMotion ? 0 : Math.sin(t * 1.8) * 0.045 - blob.vx * 0.03;
    sprout.rotation.x = reduceMotion ? 0 : Math.sin(t * 1.35 + 0.6) * 0.025;

    /* ---- it rolls a little as it flies, then faces the visitor again ---- */
    yaw += blob.vx * 0.35 * dt;
    if (!grab.on && !thrown() && now - lastInteract > 1100) {
      const back = Math.min(1, dt * 3);
      yaw += (FACING - yaw) * back;
      pitch += (PITCH - pitch) * back;
    }

    spin.rotation.y = yaw;
    spin.rotation.x = pitch;

    renderer.render(scene, camera);
  }

  /* ------------------------------------------------------------- arrival
     Its first drawing is the still picture's own pose, so it takes the picture's place unseen. */
  applyTheme();
  new MutationObserver(applyTheme).observe(rootEl, { attributes: true, attributeFilter: ['data-theme'] });
  darkQuery.addEventListener('change', applyTheme);
  await renderer.compileAsync(scene, camera);
  await breath();
  still.after(canvas);
  resize();
  draw(0);
  still.hidden = true;
  new ResizeObserver(resize).observe(canvas);
  window.addEventListener('resize', resize);

  /* A browser may take the drawing away; the still picture then stands in for good. */
  canvas.addEventListener('webglcontextlost', () => { still.hidden = false; canvas.remove(); });

  return {
    moves: Object.keys(GESTURES),
    play,
    squish,
    wake,
    setOpen(on) { open = on; wake(); },
  };
}
