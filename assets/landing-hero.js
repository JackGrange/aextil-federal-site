// The Aextil mark: a solid Blender model that breaks into dots under the cursor and heals behind it.
//
// How it works
//   heat   A small grid laid over the mark. The cursor (or a click's shockwave) heats cells; they cool.
//   solid  The model's shader cuts away any pixel whose cell is hot.
//   dots   Points sampled from the model's surface. When its cell gets hot a dot is thrown clear,
//          and when the cell cools a spring brings it home and the solid closes over it.
//   floor  A field of dots that lifts under the cursor and carries each click outward as a ripple.
import * as THREE from 'three';
import { GLTFLoader } from 'three/gltf-loader';
import { MeshSurfaceSampler } from 'three/mesh-surface-sampler';

// ---- The knobs worth turning -------------------------------------------------------------------
const TUNE = {
  dots: 42000, dotsSmall: 16000,
  dotSize: 0.034,      // diameter, in world units (the mark is about 3.7 wide)
  radius: 0.56,        // how much of the mark the cursor opens
  force: 3.4,          // how hard dots are thrown
  heal: 1.5,           // seconds for a hole to close
  ring: 1.12, stray: 0.16,   // where dots gather round the cursor (against radius), and the share that scatter freely
  reach: 1.6, follow: 7,     // dots follow the cursor only this near their home (against radius), and how quickly
  spring: 24, drag: 2.6,
  puff: 0.5,           // how far each face swells, against half the stroke's width (the edges stay sharp)
  tilt: 0.34,          // how far the mark turns toward the cursor, in radians
};
const PALETTE = {
  light: { spine: '#03183a', mid: '#025efc', foot: '#03183a', leg: '#025efc', edge: '#3b8bff', floor: '#8fa6c6', lift: '#025efc', shadow: 0.30 },
  dark:  { spine: '#d9e2ef', mid: '#2f7cf6', foot: '#d9e2ef', leg: '#2f7cf6', edge: '#7fb2ff', floor: '#33496a', lift: '#5d9bff', shadow: 0.55 },
};

const hero = document.querySelector('.hero');
const canvas = document.querySelector('#scene');
const under = document.querySelector('#under'), underCtx = under.getContext('2d');   // sits behind the headline
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const darkMq = matchMedia('(prefers-color-scheme: dark)');
const theme = () => document.documentElement.dataset.mode || (darkMq.matches ? 'dark' : 'light');

const GRID = 128, SPAN = 4.6;                       // heat grid resolution and the area it covers
const heat = new Float32Array(GRID * GRID);
const heatBytes = new Uint8Array(GRID * GRID);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const cell = (x, y) => {
  const i = ((x / SPAN + 0.5) * GRID) | 0, j = ((y / SPAN + 0.5) * GRID) | 0;
  return i < 0 || j < 0 || i >= GRID || j >= GRID ? 0 : heat[j * GRID + i];
};

start().catch(err => { console.error(err); hero.classList.add('no3d'); });

async function start() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, stencil: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NoToneMapping;                       // keeps the brand blues exact
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio(), .02, .1, 100, { size: 512 }).texture;
  const key = new THREE.DirectionalLight('#ffffff', 2.2); key.position.set(-3, 5, 6);
  
  scene.add(key);

  // ---- Solid mark
  const gltf = await new GLTFLoader().loadAsync('assets/aextil-mark.glb');
  const rig = new THREE.Group(); scene.add(rig);
  const heatTex = new THREE.DataTexture(heatBytes, GRID, GRID, THREE.RedFormat);
  heatTex.magFilter = heatTex.minFilter = THREE.LinearFilter; heatTex.unpackAlignment = 1; heatTex.needsUpdate = true;
  const shared = { uHeat: { value: heatTex }, uSpan: { value: SPAN } };

  const parts = [], solids = [];
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    const flat = o.geometry.clone().applyMatrix4(o.matrixWorld); flat.computeBoundingBox(); solids.push({ name: o.name, box: flat.boundingBox });
  });
  const all = solids.reduce((b, q) => b.union(q.box), new THREE.Box3());
  solids.forEach(o => {
    const geo = balloon(OUTLINE[o.name], all, (o.box.min.z + o.box.max.z) / 2, (o.box.max.z - o.box.min.z) / 2);
    const mat = new THREE.MeshPhysicalMaterial({ roughness: 0.1, ior: 2.2, envMapIntensity: 1, side: THREE.DoubleSide,
      stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp });   // marks where the solid is, see draw()
    mat.userData.edge = new THREE.Color();
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, shared, { uEdge: { value: mat.userData.edge } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vP; uniform sampler2D uHeat; uniform float uSpan; uniform vec3 uEdge; float cut;`)
        // The hole's rim is made of round bites the size of a dot, so solid and dots meet cleanly.
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          float h = texture2D(uHeat, vP.xy / uSpan + .5).r;
          vec2 q = fract((vP.xy + vP.z * .5) * 17.) - .5;
          cut = h - (.12 + .5 * (.5 - length(q)));
          if (cut > 0.) discard;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance += uEdge * smoothstep(-.2, 0., cut) * step(.02, h) * .4;`);
    };
    const mesh = new THREE.Mesh(geo, mat); mesh.name = o.name; rig.add(mesh); parts.push(mesh);
  });

  // ---- Dots sampled from the surface, shared out by area
  const small = Math.min(innerWidth, innerHeight) < 600;
  const N = small ? TUNE.dotsSmall : TUNE.dots;
  const home = new Float32Array(N * 3), norm = new Float32Array(N * 3), pos = new Float32Array(N * 3), vel = new Float32Array(N * 3);
  const grow = new Float32Array(N), rnd = new Float32Array(N), col = new Float32Array(N * 3);
  const loose = new Uint8Array(N), owner = new Uint8Array(N);
  const ax = new Float32Array(N).fill(99), ay = new Float32Array(N).fill(99);   // the spot each dot was opened from; 99 means none
  {
    const areas = parts.map(m => area(m.geometry)), total = areas.reduce((a, b) => a + b);
    const p = new THREE.Vector3(), n = new THREE.Vector3(); let i = 0;
    parts.forEach((m, k) => {
      const end = k === parts.length - 1 ? N : Math.min(N, i + Math.round(N * areas[k] / total));
      const s = new MeshSurfaceSampler(m).build();
      for (; i < end; i++) { s.sample(p, n); p.toArray(home, i * 3); n.toArray(norm, i * 3); owner[i] = k; rnd[i] = Math.random(); }
    });
    pos.set(home);
  }
  const dotGeo = new THREE.BufferGeometry();
  const attr = (a, n) => { const b = new THREE.BufferAttribute(a, n); b.setUsage(THREE.DynamicDrawUsage); return b; };
  dotGeo.setAttribute('position', attr(pos, 3)); dotGeo.setAttribute('grow', attr(grow, 1));
  dotGeo.setAttribute('rnd', new THREE.BufferAttribute(rnd, 1)); dotGeo.setAttribute('tint', new THREE.BufferAttribute(col, 3));
  const dotMat = new THREE.ShaderMaterial({
    transparent: true,
    stencilRef: 1, stencilFunc: THREE.EqualStencilFunc,
    uniforms: { uScale: { value: 1 }, uSize: { value: TUNE.dotSize }, uKeep: { value: new THREE.Vector4() } },
    vertexShader: `attribute float grow, rnd; attribute vec3 tint; uniform float uScale, uSize; uniform vec4 uKeep; varying vec3 vC;
      void main(){ vC = tint; vec4 m = modelViewMatrix * vec4(position, 1.);
        gl_Position = projectionMatrix * m;
        vec2 at = gl_Position.xy / gl_Position.w;
        // Dots shrink away before they reach the words: uKeep is the left and top fade, in screen space.
        float clear = smoothstep(uKeep.x, uKeep.y, at.x) * (1. - smoothstep(uKeep.z, uKeep.w, at.y));
        gl_PointSize = grow * clear * uSize * mix(.45, 1.35, rnd * rnd) * uScale / -m.z;
        if (grow * clear < .02) gl_Position = vec4(2., 2., 2., 1.); }`,
    // Each point is lit as a tiny bead.
    fragmentShader: `varying vec3 vC; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float r = dot(p, p);
        float a = 1. - smoothstep(.72, 1., r); if (a < .05) discard;
        vec3 n = vec3(p.x, -p.y, sqrt(max(0., 1. - r)));
        float d = max(0., dot(n, normalize(vec3(-3., 5., 6.))));
        vec3 c = vC * (.55 + .7 * d) + pow(d, 40.) * .7;
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
  });
  const dots = new THREE.Points(dotGeo, dotMat); dots.frustumCulled = false; rig.add(dots);

  // ---- Floor
  const FLOOR = -1.72;
  const cols = small ? 90 : 190, rows = small ? 60 : 84, fp = new Float32Array(cols * rows * 3);
  for (let j = 0, k = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    fp[k++] = (i / (cols - 1) - 0.5) * (small ? 11 : 24); fp[k++] = 0; fp[k++] = 4 - j * (small ? .17 : .16);
  }
  const floorGeo = new THREE.BufferGeometry(); floorGeo.setAttribute('position', new THREE.BufferAttribute(fp, 3));
  const waves = Array.from({ length: 4 }, () => new THREE.Vector3(0, 0, -99));
  // The floor's surface, shared by the dots and the glow so they always move as one.
  const SWELL = `uniform float uT; uniform vec3 uPtr; uniform vec3 uWaves[4];
      vec3 swell(vec2 q){                                     // cursor lift, idle roll, click ripples
        float near = exp(-dot(q - uPtr.xy, q - uPtr.xy) * .55) * uPtr.z;
        // Idle swell: long rollers travelling across the floor, with a smaller cross wave so they never look mechanical.
        float roll = sin(q.x * .75 + q.y * .55 - uT * .8) * .6 + sin(q.x * .4 - q.y * 1.15 - uT * .6) * .3 + sin(q.x * 1.7 + q.y * .9 - uT * 1.1) * .1;
        float ring = 0.;
        for (int i = 0; i < 4; i++) { float age = uT - uWaves[i].z, d = distance(q, uWaves[i].xy) - age * 4.2;
          ring += exp(-d * d * 3.) * exp(-age * .9) * step(0., age); }
        return vec3(near, roll, ring); }
      float rise(vec2 q){ return dot(swell(q), vec3(.42, .17, .5)); }
      `;
  const floorMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uT: { value: 0 }, uScale: { value: 1 }, uPtr: { value: new THREE.Vector3(0, 0, 0) }, uText: { value: new THREE.Vector2(-2, 2) }, uWaves: { value: waves }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() } },
    vertexShader: SWELL + `uniform float uScale; uniform vec2 uText; varying float vL, vF, vG;
      void main(){ vec3 p = position, w = swell(p.xz); float near = w.x, roll = w.y, ring = w.z;
        p.y += rise(p.xz); vL = clamp(near + ring, 0., 1.); vG = clamp(.45 * exp(-dot(p.xz, p.xz) * .05) + .28 * smoothstep(.1, .9, roll), 0., 1.);
        vec4 m = modelViewMatrix * vec4(p, 1.);
        vF = smoothstep(21., 9., -m.z);
        gl_Position = projectionMatrix * m;
        vec2 at = gl_Position.xy / gl_Position.w;               // uText: right and bottom of the headline on screen
        // A long, soft fade that starts outside the headline and trails a little way in, so no box edge shows.
        vF *= 1. - (1. - smoothstep(uText.x - .26, uText.x + .32, at.x)) * smoothstep(uText.y - .3, uText.y + .18, at.y);
        gl_PointSize = max(1.5, (.026 + .034 * vL) * uScale / -m.z); }`,
    fragmentShader: `uniform vec3 uA, uB; varying float vL, vF, vG; void main(){
        float r = length(gl_PointCoord - .5); float a = (1. - smoothstep(.36, .5, r)) * vF * mix(.75, 1., vL);
        if (a < .01) discard; gl_FragColor = vec4(mix(uA, uB, max(vL, vG)), a);
        #include <colorspace_fragment>
      }`,
  });
  const floor = new THREE.Points(floorGeo, floorMat); floor.position.y = FLOOR; floor.frustumCulled = false; scene.add(floor);

  // Soft glow under the mark: a sheet that rides the same swell as the dots, brighter on crests and deeper in troughs
  const fu = floorMat.uniforms;
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.4, 96, 56).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uT: fu.uT, uPtr: fu.uPtr, uWaves: fu.uWaves, uB: fu.uB, uBase: { value: new THREE.Color().setRGB(.012, .07, .18) }, uO: { value: .5 } },
    vertexShader: SWELL + `varying vec2 vU; varying float vK;
      void main(){ vec3 p = position; float y = rise(p.xz), e = .08;
        // Height plus the slope facing the key light (up, left and toward the viewer).
        float slope = (rise(p.xz + vec2(-e, e)) - y) / e;
        vK = clamp(.42 + y * 1.5 - slope * 1.1, 0., 1.); vU = uv * 2. - 1.;
        p.y += y; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform vec3 uBase, uB; uniform float uO; varying vec2 vU; varying float vK; void main(){
        float a = pow(1. - smoothstep(0., 1., length(vU)), 1.3) * uO * mix(.55, 1.3, vK);
        if (a < .003) discard;
        gl_FragColor = vec4(mix(uBase * .5, mix(uBase, uB, .5), vK), a);
        #include <colorspace_fragment>
      }`,
  }));
  shadow.position.y = FLOOR + .02; shadow.renderOrder = -1; shadow.frustumCulled = false; scene.add(shadow);

  // ---- Theme
  function paint() {
    const c = PALETTE[theme()], t = new THREE.Color();
    parts.forEach((m, k) => { m.material.color.set(c[m.name]);
      // The back strokes keep a quiet satin sheen; the blue ones carry the bright reflections.
      const back = m.name === 'spine' || m.name === 'foot', night = theme() === 'dark';
      m.material.metalness = 0; m.material.roughness = back ? (night ? .16 : .2) : .1;
      m.material.specularColor.set(back && !night ? '#9dbcff' : '#ffffff');   // navy strokes reflect cool light, not brown
      m.material.envMapIntensity = back ? (night ? .5 : .5) : 1;
      // Every dot, and the rim of the hole it leaves, wears the color of the stroke it came from and returns to.
      t.set(back && night ? '#ffffff' : c[m.name]); m.material.userData.edge.set(back ? c[m.name] : c.edge);
      for (let i = 0; i < N; i++) if (owner[i] === k) t.toArray(col, i * 3); });
    dotGeo.attributes.tint.needsUpdate = true;
    floorMat.uniforms.uA.value.set(c.floor); floorMat.uniforms.uB.value.set(c.lift);
    shadow.material.uniforms.uO.value = c.shadow; if (!running) draw();
  }

  // ---- Layout: the scene fills the hero, and the lens is shifted so the mark's right tip lands on the page margin
  const corners = parts.flatMap(m => { const p = m.geometry.attributes.position; return Array.from({ length: 16 }, (_, i) => new THREE.Vector3().fromBufferAttribute(p, p.count - 16 + i)); });
  const rest = new THREE.Euler(.04, -.3, 0), probe = new THREE.Vector3();
  // The headline's longest line ends beside the logo's left edge. Both are measured, so they sit GAP pixels apart and never touch.
  const GAP = 3, title = document.querySelector('h1'), restPose = new THREE.Matrix4().makeRotationFromEuler(rest);
  const slash = (() => { const p = parts.find(m => m.name === 'spine').geometry.attributes.position;   // left edge: bottom and top, front then back
    const at = i => new THREE.Vector3().fromBufferAttribute(p, p.count - 4 + i); return [[at(0), at(1)], [at(3), at(2)]]; })();
  let ink = [], unit = 1;                                           // right side of the last letter, in hero pixels; pixels per world unit
  const glyph = (() => {
    const line = [...title.childNodes].filter(n => n.nodeType === 3 && n.data.trim()).map(n => { const r = document.createRange(); r.selectNodeContents(n); return r; })
      .reduce((a, b) => b.getBoundingClientRect().width > a.getBoundingClientRect().width ? b : a);
    const c = document.createElement('canvas'); c.width = 360; c.height = 280;
    const g = c.getContext('2d', { willReadFrequently: true }), S = 200, last = line.toString().trim().slice(-1).toUpperCase();
    g.font = `800 ${S}px ${getComputedStyle(title).fontFamily}`; g.fillText(last, 20, S);
    const m = g.measureText(last), px = g.getImageData(0, 0, 360, 280).data, rows = [];
    for (let y = 0; y < 280; y += 3) for (let x = 359; x >= 0; x--) if (px[(y * 360 + x) * 4 + 3] > 60) { rows.push([(x + 1 - 20 - m.width) / S, (y - S) / S]); break; }
    return { line, rows, rise: m.fontBoundingBoxAscent / S, bearing: -g.measureText('R').actualBoundingBoxLeft / S };
  })();
  title.style.marginLeft = -glyph.bearing + 'em';                   // the letters themselves, not their side space, line up with the buttons
  const pa = new THREE.Vector3(), pb = new THREE.Vector3();
  function intrude(pose) {                                          // how many pixels the logo is too close to the letter (negative: room to spare)
    const w = hero.clientWidth, h = hero.clientHeight; let over = -Infinity;
    for (const [a, b] of slash) {
      pa.copy(a).applyMatrix4(pose).project(camera); pb.copy(b).applyMatrix4(pose).project(camera);
      const x0 = (pa.x + 1) / 2 * w, y0 = (1 - pa.y) / 2 * h, x1 = (pb.x + 1) / 2 * w, y1 = (1 - pb.y) / 2 * h;
      for (const [x, y] of ink) { const t = (y - y0) / (y1 - y0); if (t >= 0 && t <= 1) over = Math.max(over, x + GAP - (x0 + (x1 - x0) * t)); }
    }
    return over;
  }
  function fit(wide) {                                              // size the headline so it stops just short of the resting logo
    let f = 1; ink = []; title.style.setProperty('--fit', 1);
    if (!wide) return;
    for (let i = 0; i < 7; i++) {
      const o = hero.getBoundingClientRect(), r = glyph.line.getBoundingClientRect(), em = parseFloat(getComputedStyle(title).fontSize);
      const end = r.right - o.left + .04 * em, base = r.top - o.top + glyph.rise * em;   // .04em is the headline's tightened letter spacing
      ink = glyph.rows.map(([x, y]) => [end + x * em, base + y * em]);
      const over = intrude(restPose); if (i === 6 || !isFinite(over) || Math.abs(over) < .3 || (over < 0 && f === 1)) break;
      f = clamp(f * (1 - over / r.width), .6, 1); title.style.setProperty('--fit', f);
    }
  }
  function resize() {
    const w = hero.clientWidth, h = hero.clientHeight, wide = w >= 640;
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2)); renderer.setSize(w, h, false);
    under.width = canvas.width; under.height = canvas.height;
    camera.aspect = w / h;
    const boxH = wide ? h : 380;                                      // room the mark has
    const o = hero.getBoundingClientRect(), left = document.querySelector('.brand').getBoundingClientRect().left - o.left;
    const right = document.querySelector('header .btn').getBoundingClientRect().right - o.left;
    const visH = 2 * Math.tan(THREE.MathUtils.degToRad(14));          // visible height at distance 1
    const dist = Math.max(4.6 / (visH * boxH / h), wide ? 3.6 * h / (visH * (right - left) * .38) : 4.9 / (visH * w / h));
    camera.position.set(0, .55, dist); camera.lookAt(0, -.12, 0);
    camera.clearViewOffset(); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    let hi = -Infinity;
    for (const c of corners) { const x = (probe.copy(c).applyEuler(rest).project(camera).x + 1) / 2 * w; hi = Math.max(hi, x); }
    const shift = wide ? hi - right : 0;
    camera.setViewOffset(w, h, shift, wide ? 0 : -(h / 2 - boxH / 2 - 8), w, h);
    const top = 1 - 2 * (h - boxH) / h;
    wide ? dotMat.uniforms.uKeep.value.set(-.95, -.7, .74, .9) : dotMat.uniforms.uKeep.value.set(-3, -2, top - .12, top + .02);
    unit = h / (visH * dist); fit(wide);
    const q = title.getBoundingClientRect();
    floorMat.uniforms.uText.value.set((q.right - o.left) / w * 2 - 1, 1 - (q.bottom - o.top) / h * 2);
    const px = h * renderer.getPixelRatio() / visH;
    dotMat.uniforms.uScale.value = px; floorMat.uniforms.uScale.value = px;
    if (!running) draw();
  }

  // ---- Pointer
  const ndc = new THREE.Vector2(), ray = new THREE.Raycaster(), inv = new THREE.Matrix4(), lr = new THREE.Ray();
  const face = new THREE.Plane(new THREE.Vector3(0, 0, 1), -.3), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -FLOOR);
  const cur = new THREE.Vector3(99, 99, 0), last = new THREE.Vector3(99, 99, 0), hit = new THREE.Vector3();
  const path = { x: 99, y: 99, dx: 0, dy: 0 };                      // the cursor's last step across the mark
  let inside = false, tx = 0, ty = 0, now = 0, wave = 0; const blasts = [];
  function aim(e) {
    const r = hero.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    ndc.set(x / r.width * 2 - 1, 1 - y / r.height * 2); inside = true;
    tx = clamp((x / r.width - .5) * 2, -1, 1);   // measured from the middle of the screen
    ty = clamp((y / r.height - .5) * 1.6, -1, 1);
  }
  function project() {                                              // cursor onto the mark and the floor
    ray.setFromCamera(ndc, camera); lr.copy(ray.ray).applyMatrix4(inv.copy(rig.matrixWorld).invert());
    if (lr.intersectPlane(face, hit)) cur.copy(hit);
    if (ray.ray.intersectPlane(ground, hit) && hit.z > -9) { floorMat.uniforms.uPtr.value.x += (hit.x - floorMat.uniforms.uPtr.value.x) * .2; floorMat.uniforms.uPtr.value.y += (hit.z - floorMat.uniforms.uPtr.value.y) * .2; return true; }
    return false;
  }
  hero.addEventListener('pointermove', aim, { passive: true });
  hero.addEventListener('pointerleave', () => { inside = false; tx = ty = 0; });
  hero.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') { inside = false; tx = ty = 0; } });
  hero.addEventListener('click', e => {
    if (calm.matches || e.target.closest('a,button')) return;
    aim(e); project(); blasts.push({ x: cur.x, y: cur.y, r: 0 });
    waves[wave++ % 4].set(clamp(cur.x, -3, 3), 0, now);
    if (e.pointerType && e.pointerType !== 'mouse') { inside = false; tx = ty = 0; }
    hero.classList.add('touched');
  });

  // ---- Simulation
  function warm(dt) {
    const cool = dt / TUNE.heal, m = SPAN / GRID;
    for (let i = 0; i < heat.length; i++) if (heat[i] > 0) heat[i] = Math.max(0, heat[i] - cool);
    if (inside) {
      // Stamp along the path since last frame so a fast flick leaves no gaps.
      const far = last.x > 50, dx = far ? 0 : cur.x - last.x, dy = far ? 0 : cur.y - last.y, len = Math.hypot(dx, dy);
      const steps = clamp(Math.ceil(len / .12), 1, 24), R = TUNE.radius * (1 + Math.min(.5, len * 1.5));
      for (let s = 1; s <= steps; s++) stamp(cur.x - dx * (1 - s / steps), cur.y - dy * (1 - s / steps), R, 1);
      path.x = cur.x - dx; path.y = cur.y - dy; path.dx = dx; path.dy = dy;
      last.copy(cur);
    } else last.x = 99;
    for (let b = blasts.length; b--;) {
      const B = blasts[b]; B.r += dt * 7.5; ring(B); if (B.r > 6) blasts.splice(b, 1);
    }
    for (let i = 0; i < heat.length; i++) heatBytes[i] = heat[i] * 255;
    heatTex.needsUpdate = true;
    function stamp(x, y, R, peak) {
      const i0 = Math.max(0, ((x - R) / SPAN + .5) * GRID | 0), i1 = Math.min(GRID - 1, ((x + R) / SPAN + .5) * GRID | 0);
      const j0 = Math.max(0, ((y - R) / SPAN + .5) * GRID | 0), j1 = Math.min(GRID - 1, ((y + R) / SPAN + .5) * GRID | 0);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const d = Math.hypot((i + .5) * m - SPAN / 2 - x, (j + .5) * m - SPAN / 2 - y) / R;
        if (d < 1) { const v = peak * Math.min(1, (1 - d) * 3.4), k = j * GRID + i; if (v > heat[k]) heat[k] = v; }
      }
    }
    function ring(B) {
      for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
        const d = Math.hypot((i + .5) * m - SPAN / 2 - B.x, (j + .5) * m - SPAN / 2 - B.y);
        if (d < B.r && d > B.r - .5) heat[j * GRID + i] = 1;
      }
    }
  }
  function move(dt) {
    const B = blasts[blasts.length - 1];
    for (let i = 0, k = 0; i < N; i++, k += 3) {
      const h = cell(home[k], home[k + 1]), wild = B || rnd[i] * 13.7 % 1 < TUNE.stray;
      if (!loose[i]) {
        if (h < .14 + rnd[i] * .2) continue;
        loose[i] = 1;
        // Throw away from whatever opened the hole, out along the surface, with some spread.
        // For the cursor that is the nearest point it passed, not where it has got to since.
        const t = clamp(((home[k] - path.x) * path.dx + (home[k + 1] - path.y) * path.dy) / (path.dx * path.dx + path.dy * path.dy + 1e-6), 0, 1);
        const sx = B ? B.x : path.x + path.dx * t, sy = B ? B.y : path.y + path.dy * t;
        ax[i] = B ? 99 : sx; ay[i] = B ? 99 : sy;
        let dx = home[k] - sx, dy = home[k + 1] - sy; const l = Math.hypot(dx, dy) + .15, f = TUNE.force * (.25 + rnd[i] * 1.05) * (B ? 1.35 : 1);
        if (!wild) {                                              // most dots slide straight out to the ring
          vel[k] = dx / l * 1.6; vel[k + 1] = dy / l * 1.6; vel[k + 2] = (rnd[i] - .3) * .5;
        } else {
        vel[k] = (dx / l * .85 + norm[k] * .3 + (Math.random() - .5) * .7) * f;
        vel[k + 1] = (dy / l * .85 + norm[k + 1] * .3 + (Math.random() - .5) * .7) * f;
        vel[k + 2] = (norm[k + 2] * .55 + (Math.random() - .35) * .8) * f;
        }
      }
      const free = 1 - Math.min(1, h * 1.5), s = TUNE.spring * free * free, c = TUNE.drag + 2 * Math.sqrt(s) * .62;
      if (inside && !B) {
        // Follow the cursor while it is close to this dot's home, less with distance, and not at all once it has left.
        const near = 1 - Math.hypot(home[k] - cur.x, home[k + 1] - cur.y) / (TUNE.radius * TUNE.reach);
        if (near > 0) {
          const f = ax[i] > 50 ? 1 : 1 - Math.exp(-TUNE.follow * near * dt);
          ax[i] += (cur.x - ax[i]) * f; ay[i] += (cur.y - ay[i]) * f;
        }
      }
      if (!wild && ax[i] < 50 && h > .1) {
        // Hold a clean circle: squeeze toward a thin band just outside the opening.
        const rx = pos[k] - ax[i], ry = pos[k + 1] - ay[i], d = Math.hypot(rx, ry) + 1e-4;
        const band = TUNE.radius * (TUNE.ring + rnd[i] * rnd[i] * .42), pull = (band - d) * 46 * dt, drag = Math.exp(-7 * dt);
        vel[k] = vel[k] * drag + rx / d * pull; vel[k + 1] = vel[k + 1] * drag + ry / d * pull; vel[k + 2] *= drag;
      }
      const ex = home[k] - pos[k], ey = home[k + 1] - pos[k + 1], ez = home[k + 2] - pos[k + 2];
      // A slow curl keeps hanging dots alive instead of frozen.
      const w = (1 - free) * (wild ? 1.6 : .5), a = pos[k + 1] * 2.1 + now * 1.3 + rnd[i] * 6, b = pos[k] * 2.1 - now * 1.1;
      vel[k]     += (ex * s + Math.sin(a) * w - vel[k] * c) * dt;
      vel[k + 1] += (ey * s + Math.cos(b) * w - vel[k + 1] * c) * dt;
      vel[k + 2] += (ez * s + Math.sin(b + a) * w * .6 - vel[k + 2] * c) * dt;
      pos[k] += vel[k] * dt; pos[k + 1] += vel[k + 1] * dt; pos[k + 2] += vel[k + 2] * dt;
      const off = ex * ex + ey * ey + ez * ez, back = h < .05 && off < .0009;
      grow[i] += ((back ? 0 : 1) - grow[i]) * Math.min(1, dt * (back ? 9 : 16));
      if (back && grow[i] < .03) { loose[i] = 0; grow[i] = 0; ax[i] = ay[i] = 99; pos[k] = home[k]; pos[k + 1] = home[k + 1]; pos[k + 2] = home[k + 2]; vel[k] = vel[k + 1] = vel[k + 2] = 0; }
    }
    dotGeo.attributes.position.needsUpdate = true; dotGeo.attributes.grow.needsUpdate = true;
  }

  // Two layers with the headline between them: floor and all dots behind it, then the solid logo
  // in front, with only those dots that pass over the solid itself.
  function layer(back) {
    floor.visible = shadow.visible = back; parts.forEach(m => { m.visible = !back; });
    dotMat.stencilWrite = !back; renderer.render(scene, camera);
  }
  function draw() {
    rig.updateMatrixWorld();
    layer(true); underCtx.globalCompositeOperation = 'copy'; underCtx.drawImage(canvas, 0, 0);
    layer(false);
  }
  let running = false, visible = true, prev = 0, raf = 0;
  function frame(ms) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const dt = clamp((ms - prev) / 1000, 0, 1 / 24); prev = ms; now += dt;
    const ease = 1 - Math.exp(-dt * 4.5);
    rig.rotation.y += (tx * TUNE.tilt - .3 + Math.sin(now * .28) * .04 - rig.rotation.y) * ease;
    rig.rotation.x += (ty * TUNE.tilt * .55 + .04 - rig.rotation.x) * ease;
    rig.position.set(0, Math.sin(now * .5) * .05, 0); rig.updateMatrixWorld();
    const over = intrude(rig.matrixWorld);                          // as it turns, it slides aside rather than into the headline
    if (over > 0) { rig.position.x = over / unit; rig.updateMatrixWorld(); }
    const onFloor = inside && project();
    floorMat.uniforms.uPtr.value.z += ((onFloor ? 1 : 0) - floorMat.uniforms.uPtr.value.z) * ease;
    floorMat.uniforms.uT.value = now;
    warm(dt); move(dt); draw();
  }
  function sync() {
    const go = visible && !document.hidden && !calm.matches;
    if (go && !running) { running = true; prev = performance.now(); raf = requestAnimationFrame(frame); }
    if (!go) { running = false; cancelAnimationFrame(raf);      // or a paused frame wakes beside the new one and time runs double
      if (calm.matches) { heat.fill(0); heatBytes.fill(0); heatTex.needsUpdate = true; grow.fill(0); dotGeo.attributes.grow.needsUpdate = true; rig.rotation.set(.04, -.3, 0); draw(); } }
  }

  // ---- Arrival: the dots start scattered and gather into the mark
  if (!calm.matches) {
    heat.fill(1); loose.fill(1); grow.fill(1);
    for (let i = 0, k = 0; i < N; i++, k += 3) {
      const a = Math.random() * 6.283, r = 1.2 + Math.random() * 2.6;
      pos[k] = home[k] * .4 + Math.cos(a) * r; pos[k + 1] = home[k + 1] * .4 + Math.sin(a) * r * .7; pos[k + 2] = (Math.random() - .5) * 3;
    }
  }
  rig.rotation.set(.04, -.3, 0);
  paint(); resize();
  new ResizeObserver(resize).observe(hero);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(hero);
  document.addEventListener('visibilitychange', sync); calm.addEventListener('change', sync);
  darkMq.addEventListener('change', paint);
  new MutationObserver(paint).observe(document.documentElement, { attributeFilter: ['data-mode'] });
  sync(); hero.classList.add('ready');
}

// The room the logo reflects: near-black, with long strip lights, cool grey panels and one faint warm edge.
function studio() {
  const s = new THREE.Scene();
  const box = (c, k, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20), new THREE.MeshBasicMaterial({ color: new THREE.Color('#0b1a30').multiplyScalar(.8), side: THREE.BackSide })));
  box('#ffffff', 8, 2.1, 16, -5, 3, 10);  box('#eaf3ff', 7, 14, 1.3, 2, 8, 9);
  box('#ffffff', 6, 1.1, 12, 8, -1, 8);   box('#9db4d6', .9, 5, 9, -11, -2, 5);
  box('#7f9cc8', 1.1, 9, 4, 5, -9, 8);    box('#ffc79a', .9, .4, 12, -7.6, 1, 9);
  // a window with panes, and a lit floor and horizon, so the curves have a place to mirror
  for (const [x, y] of [[-3.2, 2.6], [-1.5, 2.6], [-3.2, .7], [-1.5, .7]]) box('#dfeaff', 2.6, 1.5, 1.7, x + 6.4, y + 1.2, 11);
  box('#3f6fb8', .9, 30, 3, 0, -5, 12); box('#bcd2f5', 1.6, 30, .35, 0, -2.6, 13);
  return s;
}

// The logo's four strokes, in the units of the brand SVG.
const OUTLINE = {
  spine: [[264, 113], [296, 165], [139, 397], [71, 397]], foot: [[301, 313], [246, 397], [190, 397], [248, 313]],
  mid: [[308, 186], [340, 237], [264, 352], [195, 352]], leg: [[351, 255], [442, 397], [376, 397], [317, 304]],
};
// One stroke: straight sides and knife-sharp corners, with front and back faces that swell like a filled balloon.
function balloon(poly, box, z0, deep) {
  const k = (box.max.x - box.min.x) / 371, P = poly.map(([x, y]) => [box.min.x + (x - 71) * k, box.max.y - (y - 113) * k]);
  const cx = P.reduce((a, p) => a + p[0], 0) / 4, cy = P.reduce((a, p) => a + p[1], 0) / 4;
  const E = P.map((p, i) => { const q = P[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]); let nx = (q[1] - p[1]) / l, ny = (p[0] - q[0]) / l;
    if ((cx - p[0]) * nx + (cy - p[1]) * ny < 0) { nx = -nx; ny = -ny; } return [nx, ny, -(p[0] * nx + p[1] * ny)]; });
  // Soft distance to the edges: zero on them, smooth everywhere inside.
  const soft = (x, y) => { let t = 0; for (const e of E) { const d = e[0] * x + e[1] * y + e[2]; if (d <= 1e-4) return 0; t += d ** -2.6; } return t ** (-1 / 2.6); };
  const top = soft(cx, cy), half = Math.min(...E.map(e => e[0] * cx + e[1] * cy + e[2]));
  const side = 48, M = side * 4, R = 40, v = [], ix = [], wall = deep * .8;
  const edge = Array.from({ length: M }, (_, m) => { const a = P[m / side | 0], b = P[((m / side | 0) + 1) % 4], t = m % side / side; return [a[0] + (b[0] - a[0]) * t - cx, a[1] + (b[1] - a[1]) * t - cy]; });
  const turn = edge[0][0] * edge[side][1] - edge[0][1] * edge[side][0] > 0 ? 1 : -1;
  const tri = (a, b, c, f) => f > 0 ? ix.push(a, b, c) : ix.push(a, c, b);
  for (const f of [1, -1]) {
    const o = v.length / 3; v.push(cx, cy, z0 + f * (wall + half * TUNE.puff));
    for (let q = 1; q <= R; q++) { const r = q === R ? 1 : Math.sin(q / R * Math.PI / 2);
      for (const [x, y] of edge) { const u = Math.min(1, soft(cx + x * r, cy + y * r) / top); v.push(cx + x * r, cy + y * r, z0 + f * (wall + half * TUNE.puff * (1 - (1 - u) ** 2))); } }
    const at = (q, m) => o + 1 + q * M + m % M;
    for (let m = 0; m < M; m++) { tri(o, at(0, m), at(0, m + 1), f * turn);
      for (let q = 0; q < R - 1; q++) { tri(at(q, m), at(q + 1, m), at(q + 1, m + 1), f * turn); tri(at(q, m), at(q + 1, m + 1), at(q, m + 1), f * turn); } }
  }
  P.forEach((a, i) => { const b = P[(i + 1) % 4], o = v.length / 3;           // sides own their corners, so every edge stays hard
    v.push(a[0], a[1], z0 + wall, b[0], b[1], z0 + wall, b[0], b[1], z0 - wall, a[0], a[1], z0 - wall);
    tri(o, o + 3, o + 2, turn); tri(o, o + 2, o + 1, turn); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

function area(g) {
  const p = g.attributes.position, ix = g.index, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let s = 0;
  for (let i = 0; i < ix.count; i += 3) {
    a.fromBufferAttribute(p, ix.getX(i)); b.fromBufferAttribute(p, ix.getX(i + 1)).sub(a); c.fromBufferAttribute(p, ix.getX(i + 2)).sub(a);
    s += b.cross(c).length() / 2;
  }
  return s;
}
