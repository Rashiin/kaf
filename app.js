import * as THREE from 'three';
import { loadCar } from './kit.js';
import { DEMO, STUDIO, PAINT, PANELS, PACKS, FILMS, COLOURS, EXTRAS, WORDS } from './config.js';

const $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);
const q = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let lang = q.get('lang') === 'fa' ? 'fa' : 'en';
const CUR = /^(USD|GBP|EUR|AED|CAD|AUD)$/.test(q.get('cur') || '') ? q.get('cur') : STUDIO.currency;
const name = (q.get('for') || STUDIO.name).trim().slice(0, 32), w = () => WORDS[lang], t = (o) => o[lang], num = (n) => new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US').format(n), cash = (n) => (lang === 'fa' ? `${num(n)} ${{ USD: 'دلار', GBP: 'پوند', EUR: 'یورو', AED: 'درهم', CAD: 'دلار کانادا', AUD: 'دلار استرالیا' }[CUR] || CUR}` : new Intl.NumberFormat('en-US', { style: 'currency', currency: CUR, maximumFractionDigits: 0 }).format(n));
if (/^[0-9a-f]{6}$/i.test(q.get('c') || '')) { const c = new THREE.Color(`#${q.get('c')}`), h = {}; c.getHSL(h); c.setHSL(h.h, h.s, clamp(h.l, 0.16, 0.44)); document.documentElement.style.setProperty('--room', `#${c.getHexString()}`); document.documentElement.style.setProperty('--deep', `#${c.clone().multiplyScalar(0.45).getHexString()}`); }
const room = getComputedStyle(document.documentElement).getPropertyValue('--room').trim();
const pick = { parts: new Set(), film: 'clear', colour: Object.keys(COLOURS)[0], extras: new Set() };
let mode = 'load', car, dirty = 3;

/* ---------- stage ---------- */
let gl; try { gl = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { /* no 3D here: the price list still works */ }
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 60), orbit = { a: 0.62, e: 0.26, va: 0, d: 8, look: new THREE.Vector3(0, 0.58, 0) };
if (gl) { gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.05; gl.setClearColor(0, 0); // the hexagon ceiling every detailing bay has, baked into the reflections
  const s = new THREE.Scene(), c = new THREE.Color(room); s.background = c.clone().multiplyScalar(0.42);
  const bar = new THREE.BoxGeometry(1, 0.05, 0.085), tube = new THREE.MeshBasicMaterial({ color: new THREE.Color(15, 15, 15.5) }), R = 1.5, seen = new Set();
  for (let i = -3; i <= 3; i++) for (let j = -4; j <= 4; j++) for (let k = 0; k < 6; k++) { const cx = (i + (j & 1) / 2) * R * 1.732, cz = j * R * 1.5, a = k * Math.PI / 3, x = cx + Math.cos(a) * R * 0.866, z = cz + Math.sin(a) * R * 0.866, id = `${x.toFixed(1)},${z.toFixed(1)}`; if (seen.has(id)) continue; seen.add(id); const m = new THREE.Mesh(bar, tube); m.scale.x = R * 0.94; m.position.set(x, 3.4, z); m.rotation.y = -a + Math.PI / 2; s.add(m); }
  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 40), new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(0.28) })); floor.rotation.x = -Math.PI / 2; floor.position.y = -1; s.add(floor);
  for (const x of [-9, 9]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(16, 0.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.6, 1.9), side: 2 })); p.position.set(x, 1.1, 0); p.rotation.y = Math.PI / 2; s.add(p); }
  const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(s, 0.008, 0.1, 40, { position: new THREE.Vector3(0, 0.6, 0) }).texture; pm.dispose();
}
{ const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 20, 128, 128, 128); g.addColorStop(0, 'rgba(2,6,40,.85)'); g.addColorStop(0.55, 'rgba(2,6,40,.5)'); g.addColorStop(1, 'rgba(2,6,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); const m = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.004; scene.add(m); }

const sun = new THREE.DirectionalLight('#fff6e0', 2.1); sun.position.set(-3, 6, 4); scene.add(sun);

/* ---------- foam: a small 3D grid around the car says how thick it is at every point ---------- */
const V = 0.036, pad = 0.12, grid = {}; const U = { foam: { value: null }, gMin: { value: new THREE.Vector3() }, gSize: { value: new THREE.Vector3() }, wet: { value: 1 }, time: { value: 0 } };
function buildGrid(meshes) {
  const b = new THREE.Box3().setFromObject(car.root).expandByScalar(pad), s = b.getSize(new THREE.Vector3()), n = [Math.ceil(s.x / V / 4) * 4, Math.ceil(s.y / V), Math.ceil(s.z / V)];
  Object.assign(grid, { n, min: b.min.clone(), max: b.max.clone(), data: new Uint8Array(n[0] * n[1] * n[2]).fill(255), solid: new Uint8Array(n[0] * n[1] * n[2]), list: [] });
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), P = new THREE.Vector3();
  for (const m of meshes) { const p = m.geometry.attributes.position, ix = m.geometry.index; for (let i = 0; i < ix.count; i += 3) { A.fromBufferAttribute(p, ix.getX(i)).applyMatrix4(m.matrixWorld); B.fromBufferAttribute(p, ix.getX(i + 1)).applyMatrix4(m.matrixWorld); C.fromBufferAttribute(p, ix.getX(i + 2)).applyMatrix4(m.matrixWorld); const k = Math.ceil(Math.max(A.distanceTo(B), A.distanceTo(C), B.distanceTo(C)) / V * 1.4); for (let u = 0; u <= k; u++) for (let v = 0; v <= k - u; v++) { P.copy(A).addScaledVector(B, u / k).addScaledVector(C, v / k).addScaledVector(A, -(u + v) / k); const id = cell(P); if (id >= 0) grid.solid[id] = 1; } } }
  for (let i = 0; i < grid.solid.length; i++) if (grid.solid[i] && Math.floor(i / n[0]) % n[1] > (0.3 + pad) / V) grid.list.push(i);
  const T = new THREE.Data3DTexture(grid.data, ...n); T.format = THREE.RedFormat; T.minFilter = T.magFilter = THREE.LinearFilter; T.unpackAlignment = 4; T.needsUpdate = true; U.foam.value = T; U.gMin.value.copy(b.min); U.gSize.value.set(n[0] * V, n[1] * V, n[2] * V);
}
const cell = (p) => { const n = grid.n, x = Math.floor((p.x - grid.min.x) / V), y = Math.floor((p.y - grid.min.y) / V), z = Math.floor((p.z - grid.min.z) / V); return x < 0 || y < 0 || z < 0 || x >= n[0] || y >= n[1] || z >= n[2] ? -1 : x + n[0] * (y + n[1] * z); };
function wipeAt(p, r = 0.2) { const n = grid.n, k = Math.ceil(r / V), cx = (p.x - grid.min.x) / V, cy = (p.y - grid.min.y) / V, cz = (p.z - grid.min.z) / V; for (let z = Math.max(0, Math.floor(cz - k)); z <= Math.min(n[2] - 1, cz + k); z++) for (let y = Math.max(0, Math.floor(cy - k)); y <= Math.min(n[1] - 1, cy + k); y++) for (let x = Math.max(0, Math.floor(cx - k)); x <= Math.min(n[0] - 1, cx + k); x++) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy, z + 0.5 - cz) * V / r; if (d < 1) { const i = x + n[0] * (y + n[1] * z); grid.data[i] = Math.min(grid.data[i], clamp((d - 0.62) / 0.38, 0, 1) * 255); } } grid.dirty = true; }
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function aim(x, y) { const r = $('view').getBoundingClientRect(); ndc.set((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, cam); return ray; }
function march(x, y) { const { origin: o, direction: d } = aim(x, y).ray, box = new THREE.Box3(grid.min, grid.max), s = ray.ray.intersectBox(box, new THREE.Vector3()); if (!s) return null; const p = s; for (let i = 0; i < 400; i++) { const id = cell(p); if (id >= 0 && grid.solid[id]) return p; p.addScaledVector(d, V * 0.6); if (i > 4 && id < 0) return null; } return null; }
const cleaned = () => { let c = 0; for (const i of grid.list) if (grid.data[i] < 90) c++; return c / grid.list.length; };

/* ---------- one shader patch for foam, water beads and film ---------- */
const NOISE = `
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
function coat(mat, film, thin) {
  const own = film || { amount: { value: 0 }, tint: { value: new THREE.Color() }, kind: { value: 0 }, from: { value: 0 }, span: { value: 1 }, hot: { value: 0 } };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { amount: own.amount, filmTint: own.tint, kind: own.kind, zFrom: own.from, zSpan: own.span, hot: own.hot });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform sampler3D foam;uniform vec3 gMin,gSize;varying vec3 vP;${NOISE}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vP=(modelMatrix*vec4(position,1.)).xyz;{float f=texture(foam,(vP-gMin)/gSize).r;float l=n3(vP*7.)*.6+n3(vP*17.)*.4;transformed+=normalize(objectNormal)*f*(.016+.11*l*l+.03*max(0.,normalize(mat3(modelMatrix)*objectNormal).y))/length(modelMatrix[0].xyz);}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler3D foam;uniform vec3 gMin,gSize,filmTint;uniform float wet,time,amount,kind,zFrom,zSpan,hot;varying vec3 vP;float fF,fW,fC,fE;${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float lump=n3(vP*9.)*.55+n3(vP*23.)*.3+n3(vP*61.)*.15;fF=texture(foam,(vP-gMin)/gSize).r;fF=smoothstep(.34,.5,fF+(lump-.5)*.5*step(.02,fF)*step(fF,.98));
      float at=(vP.z-zFrom)/zSpan+(n3(vP*4.)-.5)*.06;fC=amount<=0.?0.:smoothstep(0.,.012,amount*1.08-at);fE=amount<=0.||amount>=1.?0.:smoothstep(.07,0.,abs(amount*1.08-at-.02));
      if(kind>1.5)diffuseColor.rgb=mix(diffuseColor.rgb,filmTint,fC);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.52,.6,.86),vec3(1.),smoothstep(.22,.62,lump)),fF);diffuseColor.a=mix(diffuseColor.a,1.,fF);${thin ? 'if(fF>.5)discard;' : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,kind>.5&&kind<1.5?.4:.16,fC);roughnessFactor=mix(roughnessFactor,.95,fF);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\nif(kind>1.5)metalnessFactor=mix(metalnessFactor,.25,fC);metalnessFactor=mix(metalnessFactor,0.,fF);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {float h=0.;if(fF>.01)h+=fF*(n3(vP*15.)*.02+n3(vP*38.)*.008+n3(vP*95.)*.0028);
      if(wet>.01){vec3 g=vP*46.,c=floor(g);float b=0.;for(int i=0;i<8;i++){vec3 o=vec3(i&1,(i>>1)&1,(i>>2)&1)-step(fract(g),vec3(.5));vec3 k=c+o;float r=h3(k);vec3 e=k+.5+(vec3(r,h3(k+7.),h3(k+13.))-.5)*.5-g;float R=.16+.3*h3(k+3.);if(r>.45)b=max(b,1.-dot(e,e)/(R*R));}h+=sqrt(max(b,0.))*.0042*wet*(1.-fF)*smoothstep(0.,.3,1.-fF);}
      vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec2 dh=vec2(dFdx(h),dFdy(h));vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1)*faceDirection;normal=normalize(abs(dt)*normal-sign(dt)*(dh.x*r1+dh.y*r2));}`)
      .replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\n#ifdef USE_CLEARCOAT\nclearcoatNormal=normal;\n#endif')
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat=mix(material.clearcoat,kind>.5&&kind<1.5?0.:1.,fC)*(1.-fF);\n#endif`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance=mix(totalEmissiveRadiance,vec3(.05,.06,.1),fF);totalEmissiveRadiance+=fE*vec3(1.,1.15,1.5)+hot*.12*vec3(1.);`);
  };
  mat.customProgramCacheKey = () => `kaf${!!thin}`; return own;
}
const film = {}, PART = (n) => (/Mirror/.test(n) ? 'mirrors' : /DoorL/.test(n) ? 'doorL' : /DoorR/.test(n) ? 'doorR' : /Roof/.test(n) ? 'roof' : /Rear/.test(n) ? 'rear' : /Pillars/.test(n) ? 'pillars' : /Hood/.test(n) ? 'front' : 'sills');
let glass, rims = [], body = [];
function dress() {
  const ext = []; const M = car.mats, isOut = (o) => { for (; o; o = o.parent) if (/^Interior/.test(o.name)) return false; return true; };
  for (const p in PANELS) film[p] = { amount: { value: 0 }, tint: { value: new THREE.Color() }, kind: { value: 0 }, from: { value: -2.2 }, span: { value: 4.4 }, hot: { value: 0 }, goal: 0 };
  for (const k in M) for (const m of M[k].meshes) {
    if (/^Paint/.test(k)) { const id = PART(m.name), two = k.startsWith('Paint 2'); m.material = new THREE.MeshPhysicalMaterial({ color: two ? '#15171c' : PAINT, metalness: two ? 0.6 : 0, roughness: two ? 0.34 : 0.3, clearcoat: 0.75, clearcoatRoughness: 0.03, side: THREE.DoubleSide }); coat(m.material, film[id]); m.userData.part = id; body.push(m); ext.push(m); continue; }
    if (k === 'Glass') { glass ??= new THREE.MeshPhysicalMaterial({ color: '#0b1016', metalness: 0, roughness: 0.02, transparent: true, opacity: 0.42, envMapIntensity: 1.3, depthWrite: true }); if (!glass.onBeforeCompile.length) coat(glass); m.material = glass; m.renderOrder = 2; ext.push(m); continue; }
    if (!isOut(m)) continue;
    const c = m.material.clone(); if (/^Rim/.test(k)) { c.color.set('#c9ced8'); c.metalness = 1; c.roughness = 0.2; c.envMapIntensity = 1; rims.push(c); } if (k === 'Mirror') c.roughness = 0.02; if (k === 'Headlight') { c.emissive.set('#fff'); c.emissiveIntensity = 1.6; } if (k === 'Brakelight') { c.emissive.set('#ff1a10'); c.emissiveIntensity = 1.1; } if (k === 'License') c.color.set('#e9eef8'); coat(c, null, /Wiper/.test(m.name)); m.material = c; ext.push(m);
  }
  for (const id in film) { const b = new THREE.Box3(); body.filter((m) => m.userData.part === id).forEach((m) => b.expandByObject(m)); film[id].from.value = b.min.z; film[id].span.value = b.max.z - b.min.z; }
  return ext;
}

/* ---------- flying foam and water ---------- */
const N = 160, blobs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#f4f7ff', roughness: 0.8, emissive: '#8c98c0', emissiveIntensity: 0.35 }), N), B = Array.from({ length: N }, () => ({ p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), r: 0, l: 0 })), mx = new THREE.Matrix4(); let bi = 0; blobs.frustumCulled = false; scene.add(blobs);
function spit(p, n, k = 1) { if (calm) return; while (n--) { const b = B[bi = (bi + 1) % N]; b.p.copy(p).add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).multiplyScalar(0.2)); b.v.copy(cam.position).sub(p).normalize().multiplyScalar(0.5 + Math.random()).add(new THREE.Vector3(Math.random() - 0.5, Math.random() * 1.4, Math.random() - 0.5)).multiplyScalar(k); b.r = 0.008 + Math.random() ** 2 * 0.035; b.l = 1.6; } }
function fly(dt) { let on = false; for (let i = 0; i < N; i++) { const b = B[i]; if (b.l > 0) { on = true; b.l -= dt; b.v.y -= 6 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < b.r) { b.p.y = b.r * 0.5; b.v.set(0, 0, 0); } } const s = b.l > 0 ? b.r * Math.min(1, b.l * 3) : 0; mx.makeScale(s, s, s).setPosition(b.p); blobs.setMatrixAt(i, mx); } blobs.instanceMatrix.needsUpdate = true; return on; }

/* ---------- moving about ---------- */
const touch = new Map(); let last = null, moved = 0, wiping = false;
const el = $('view');
el.addEventListener('pointerdown', (e) => { if (mode === 'load') return; el.setPointerCapture(e.pointerId); touch.set(e.pointerId, e); moved = 0; last = [e.clientX, e.clientY]; wiping = mode === 'wash' && touch.size === 1 && !!march(e.clientX, e.clientY); if (wiping) stroke(e.clientX, e.clientY, e.clientX, e.clientY); });
el.addEventListener('pointermove', (e) => { if (!touch.has(e.pointerId)) { if (e.pointerType === 'mouse') hover(e); return; } const dx = e.clientX - last[0], dy = e.clientY - last[1]; moved += Math.abs(dx) + Math.abs(dy); if (wiping) stroke(...last, e.clientX, e.clientY); else { orbit.a -= dx * 0.0075; orbit.va = -dx * 0.0075; orbit.e = clamp(orbit.e + dy * 0.004, 0.06, 0.95); } last = [e.clientX, e.clientY]; dirty = 3; });
for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, (e) => { if (!touch.delete(e.pointerId)) return; if (k === 'pointerup' && mode === 'shop' && moved < 8) { const h = aim(e.clientX, e.clientY).intersectObjects(body, false)[0]; if (h) toggle(h.object.userData.part); } wiping = false; grid.dirty = true; dirty = 3; });
function hover(e) { if (mode === 'wash') { el.classList.toggle('wipe', !!march(e.clientX, e.clientY)); return; } if (mode !== 'shop') return; const h = aim(e.clientX, e.clientY).intersectObjects(body, false)[0]?.object.userData.part; for (const id in film) film[id].hot.value = id === h ? 1 : 0; el.style.cursor = h ? 'pointer' : ''; dirty = 2; }
function stroke(x0, y0, x1, y1) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 9)), r = innerWidth < 600 ? 0.27 : 0.22; for (let i = 1; i <= n; i++) { const p = march(mix(x0, x1, i / n), mix(y0, y1, i / n)); if (!p) continue; const id = cell(p), thick = grid.data[id] > 120; wipeAt(p, r); if (thick) spit(p, 2); } dirty = 3; }
addEventListener('keydown', (e) => { if (mode === 'load' || /INPUT|BUTTON|A/.test(e.target.tagName) && e.key !== 'Escape') return; if (e.key === 'ArrowLeft') orbit.va = -0.05; else if (e.key === 'ArrowRight') orbit.va = 0.05; else return; dirty = 3; });

/* ---------- wash, rinse, shop ---------- */
let rinseT = -1, doneT = 0, wetGoal = 1, count = 0;
function rinse() { if (mode !== 'wash') return; mode = 'rinse'; rinseT = 0; $('wash').hidden = true; dirty = 3; }
function shop() { mode = 'shop'; shown = 0; document.body.classList.add('shop'); wetGoal = 0; el.classList.remove('wipe'); text(); sheet(); size(); if (!pick.parts.size) PACKS[0].parts.forEach((p) => pick.parts.add(p)); sync(); $('title').focus?.(); }
function foam() { mode = 'wash'; document.body.classList.remove('shop'); pick.parts.clear(); pick.extras.clear(); pick.film = 'clear'; for (const id in film) film[id].goal = film[id].amount.value = 0; looks(); grid.data.fill(255); grid.dirty = true; wetGoal = U.wet.value = 1; $('sheet').hidden = true; $('wash').hidden = false; text(); pct(); size(); dirty = 3; }
function toggle(id) { pick.parts.has(id) ? pick.parts.delete(id) : pick.parts.add(id); sync(); }
const sum = () => { const r = FILMS[pick.film].rate; let p = 0, h = 0; for (const id of pick.parts) { p += Math.round(PANELS[id].price * r / 10) * 10; h += PANELS[id].h; } for (const id of pick.extras) { p += EXTRAS[id].price; h += EXTRAS[id].h; } return { p, d: Math.max(1, Math.ceil(h / 8)) }; };
function looks() { if (!glass) return; const tint = pick.extras.has('tint'), wh = pick.extras.has('wheels'); glass.userData.o = tint ? 0.93 : 0.42; for (const r of rims) r.userData.c = new THREE.Color(wh ? '#14161a' : '#c9ced8'); U.gloss = pick.extras.has('ceramic'); for (const m of body) m.material.envMapIntensity = U.gloss ? 1.35 : 1; }
let shown = 0;
function sync() {
  const kind = { clear: 0, satin: 1, colour: 2 }[pick.film];
  for (const id in film) { const f = film[id], on = pick.parts.has(id); if (on && (f.goal !== 1 || f.kind.value !== kind || (kind === 2 && f.c !== pick.colour))) { f.kind.value = kind; f.c = pick.colour; f.tint.value.set(pick.colour); f.amount.value = calm ? 1 : 0.001; f.goal = 1; } else if (!on) f.goal = 0; }
  looks(); const S = $('sheet'); for (const i of S.querySelectorAll('[data-part]')) i.checked = pick.parts.has(i.dataset.part); S.querySelectorAll('[data-pack]').forEach((b, i) => b.setAttribute('aria-pressed', PACKS[i].parts.length === pick.parts.size && PACKS[i].parts.every((p) => pick.parts.has(p))));
  S.querySelector('#tones').hidden = pick.film !== 'colour'; S.querySelector('.note').textContent = t(FILMS[pick.film].note); const { p, d } = sum(); if (!car) S.querySelector('.pay b').textContent = cash(p); S.querySelector('.pay small').textContent = p ? w().days(num(d)) : w().none; const a = S.querySelector('.pay a'); a.setAttribute('aria-disabled', !p); if (p) a.href = link(); else a.removeAttribute('href'); dirty = 3;
}
function link() { const { p, d } = sum(), f = t(FILMS[pick.film]) + (pick.film === 'colour' ? ` (${COLOURS[pick.colour][+(lang === 'fa')]})` : ''); return `https://wa.me/${STUDIO.whatsapp}?text=${encodeURIComponent(w().msg(name, [...pick.parts].map((i) => t(PANELS[i])), f, [...pick.extras].map((i) => t(EXTRAS[i])), cash(p), num(d)))}`; }
const mk = (tag, cls, txt, at = {}) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; for (const k in at) e.setAttribute(k, at[k]); return e; };
function sheet() {
  const S = $('sheet'); S.hidden = false; S.textContent = ''; S.onsubmit = (e) => e.preventDefault();
  const packs = mk('div', 'row'); PACKS.forEach((p, i) => { const b = mk('button', 'chip', t(p), { type: 'button', 'data-pack': i }); b.onclick = () => { pick.parts = new Set(p.parts); sync(); }; packs.append(b); });
  const set = (title, ...kids) => { const f = mk('fieldset'); f.append(mk('legend', '', title), ...kids); return f; };
  const chip = (type, grp, label, on, go) => { const l = mk('label', 'chip', label), i = mk('input', '', null, { type, name: grp }); i.checked = on; i.onchange = () => go(i.checked); l.append(i); return l; };
  const films = mk('div', 'row'); for (const k in FILMS) films.append(chip('radio', 'film', t(FILMS[k]), pick.film === k, () => { pick.film = k; sync(); }));
  const tones = mk('div', 'row', null, { id: 'tones' }); tones.style.marginTop = '12px'; for (const c in COLOURS) { const l = mk('label', 'sw'), i = mk('input', '', null, { type: 'radio', name: 'tone', 'aria-label': COLOURS[c][+(lang === 'fa')] }); l.style.background = c; i.checked = pick.colour === c; i.onchange = () => { pick.colour = c; sync(); }; l.append(i); tones.append(l); }
  const note = mk('p', 'note'); note.style.marginTop = '8px';
  const parts = mk('div', 'parts'); for (const k in PANELS) { const l = mk('label', '', t(PANELS[k])), i = mk('input', '', null, { type: 'checkbox', 'data-part': k }); i.onchange = () => toggle(k); l.append(i); parts.append(l); }
  const ext = mk('div', 'row'); for (const k in EXTRAS) ext.append(chip('checkbox', k, t(EXTRAS[k]), pick.extras.has(k), (on) => { on ? pick.extras.add(k) : pick.extras.delete(k); sync(); }));
  const foot = mk('div', 'foot'), re = mk('button', '', w().again, { type: 'button' }); re.onclick = foam; if (car) foot.append(re); if (DEMO) foot.append(mk('span', '', w().demo));
  const pay = mk('div', 'pay'), box = mk('div'), a = mk('a', 'big', w().book, { target: '_blank', rel: 'noopener' }); box.append(mk('b', '', cash(Math.round(shown))), mk('small')); pay.append(box, a);
  const cr = mk('p', 'credit', `${w().model} `); cr.append(mk('a', '', 'Car Concept, DGG / Eric Chadwick', { href: 'https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept', target: '_blank', rel: 'noopener', dir: 'ltr' }), ', CC BY 4.0');
  S.append(packs, set(w().film, films, tones, note), parts, set(w().also, ext), foot, cr, pay);
}
const pct = () => { $('pct').textContent = w().clean(num(Math.min(100, Math.round(count * 100 / 0.62)))); };
function text() { const d = document.documentElement; d.lang = lang; d.dir = lang === 'fa' ? 'rtl' : 'ltr'; $('brand').textContent = name; $('lang').textContent = w().other; $('lang').lang = lang === 'fa' ? 'en' : 'fa'; const s = mode === 'shop'; $('title').textContent = s ? w().shop : w().wash; $('how').textContent = document.body.classList.contains('failed') ? w().fail : s ? w().shopHow : w().washHow; $('rinse').textContent = w().rinse; $('load').firstChild.textContent = w().load; }
$('lang').onclick = () => { lang = lang === 'fa' ? 'en' : 'fa'; text(); pct(); if (mode === 'shop') { sheet(); sync(); } size(); }; $('rinse').onclick = rinse;
function fail() { document.body.classList.add('failed'); document.body.classList.remove('loading'); shop(); }

/* ---------- frame ---------- */
let W = 0, H = 0, dpr = Math.min(devicePixelRatio, 2), off = { x: 0, y: 0, d: 8 }, now = { x: 0, y: 0, d: 0 };
function size() {
  W = innerWidth; H = innerHeight; if (!gl) return; gl.setPixelRatio(dpr); gl.setSize(W, H, false); cam.aspect = W / H; const s = $('sheet'), r = s.hidden ? null : s.getBoundingClientRect(), side = W >= 820 && W > H; let x0 = 0, x1 = W, y0 = $('say').getBoundingClientRect().bottom - (mode === 'shop' && side ? H * 0.06 : H * 0.02), y1 = H - (mode === 'shop' ? 10 : 90);
  if (r && side) { if (document.documentElement.dir === 'rtl') x0 = r.right; else x1 = r.left; } else if (s && r) y1 = H - s.offsetHeight + 6;
  if (side && mode !== 'shop') { y0 = H * 0.27; if (document.documentElement.dir === 'rtl') x1 = W * 0.82; else x0 = W * 0.18; } if (side) y1 = H - 60; const fw = Math.max(120, x1 - x0), fh = Math.max(100, y1 - y0), tan = Math.tan(cam.fov * Math.PI / 360); off = { x: W / 2 - (x0 + x1) / 2, y: H / 2 - (y0 + y1) / 2, d: Math.max(4.55 / (2 * tan * fw / H), 2.15 / (2 * tan * fh / H)) }; if (!now.d) now = { ...off }; dirty = 3;
}
let prev = 0, slow = 0, seen = 0;
function frame(ms) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, (ms - prev) / 1000 || 0.016); prev = ms; if (mode === 'load') return;
  const k = calm ? 1 : 1 - Math.exp(-dt * 5); for (const a of ['x', 'y', 'd']) { const o = now[a]; now[a] = mix(o, off[a], k); if (Math.abs(now[a] - o) > 0.002) dirty = 2; }
  if (!touch.size && Math.abs(orbit.va) > 1e-4) { orbit.a += orbit.va; orbit.va *= Math.exp(-dt * 4); dirty = 2; } if (!touch.size && mode === 'shop' && !calm) { orbit.a += dt * 0.06; dirty = 2; }
  if (mode === 'rinse') { rinseT += dt / (calm ? 0.05 : 1.5); const n = grid.n, z1 = Math.min(n[2], Math.floor(n[2] * rinseT)); grid.data.fill(0, 0, n[0] * n[1] * z1); grid.dirty = true; if (rinseT < 1) for (let i = 0; i < 5; i++) spit(new THREE.Vector3((Math.random() - 0.5) * 2, 0.3 + Math.random(), grid.min.z + rinseT * (grid.max.z - grid.min.z)), 1, 1.3); if (rinseT >= 1.15) shop(); dirty = 3; }
  for (const id in film) { const f = film[id]; if (f.amount.value !== f.goal) { f.amount.value = clamp(f.amount.value + Math.sign(f.goal - f.amount.value) * dt * (calm ? 99 : 1.15), 0, 1); dirty = 2; } }
  if (U.wet.value !== wetGoal) { U.wet.value = clamp(U.wet.value + Math.sign(wetGoal - U.wet.value) * dt * 0.7, 0, 1); dirty = 2; }
  if (glass.userData.o && Math.abs(glass.opacity - glass.userData.o) > 0.004) { glass.opacity = mix(glass.opacity, glass.userData.o, k); dirty = 2; } for (const r of rims) if (r.userData.c) { const o = r.color.r; r.color.lerp(r.userData.c, k); if (Math.abs(o - r.color.r) > 0.001) dirty = 2; }
  if (mode === 'shop') { const { p } = sum(); if (Math.round(shown) !== p) { shown = calm || Math.abs(p - shown) < 2 ? p : mix(shown, p, 1 - Math.exp(-dt * 9)); $('sheet').querySelector('.pay b').textContent = cash(Math.round(shown)); } }
  if (fly(dt)) dirty = 2; if (grid.dirty) { grid.dirty = false; U.foam.value.needsUpdate = true; if (mode === 'wash' && ++seen % 6 === 0 || !touch.size) { count = cleaned(); pct(); } dirty = 2; } if (mode === 'wash' && count > 0.62 && !touch.size) rinse();
  if (dirty <= 0) return; dirty--; const ce = Math.cos(orbit.e), d = now.d + 1.1; cam.position.set(orbit.look.x + Math.sin(orbit.a) * ce * d, orbit.look.y + Math.sin(orbit.e) * d, orbit.look.z + Math.cos(orbit.a) * ce * d); cam.lookAt(orbit.look); cam.setViewOffset(W, H, now.x, now.y, W, H); gl.render(scene, cam);
  slow = dt > 0.028 ? slow + 1 : Math.max(0, slow - 1); if (slow > 40 && dpr > 1) { dpr = Math.max(1, dpr * 0.75); slow = 0; size(); }
}

text();
if (gl) try {
  car = await loadCar('./car.glb', (p) => { document.querySelector('#load b').style.scale = `${p} 1`; });
  for (const n of ['WheelFrontL', 'WheelFrontR']) { const o = car.by[n], r = car.by[n.replace('Front', 'Rear')]; o.quaternion.copy(r.quaternion); } car.root.updateMatrixWorld(true);
  scene.add(car.root); const ext = dress(); buildGrid(ext); looks(); mode = 'wash'; size(); await gl.compileAsync(scene, cam); document.body.classList.remove('loading'); pct(); if (q.has('clean')) { grid.data.fill(0); grid.dirty = true; shop(); }
  new ResizeObserver(size).observe($('sheet')); addEventListener('resize', size); document.fonts.ready.then(size); requestAnimationFrame(frame);
} catch (e) { console.error(e); car = null; fail(); } else fail();
