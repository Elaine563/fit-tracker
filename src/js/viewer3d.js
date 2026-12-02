/* ================= 3D viewer ================= */
const V = {ready:false, loading:false};
function stageMsg(s){ $('#vload').textContent = s || ''; }
function initScene(){
  if(V.renderer) return; // one renderer/scene for the app's lifetime; bodies are swapped in and out of it
  const canvas = $('#stage');
  V.renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
  V.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  V.renderer.outputEncoding = THREE.sRGBEncoding;
  V.renderer.shadowMap.enabled = true; V.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  V.scene = new THREE.Scene();
  V.camera = new THREE.PerspectiveCamera(34, 1, 0.05, 60);
  // filmic tone mapping + soft image-based light from a studio room: skin and fabric read far more natural than flat lights alone
  V.renderer.toneMapping = THREE.ACESFilmicToneMapping; V.renderer.toneMappingExposure = 1.05; V.renderer.physicallyCorrectLights = false;
  if(THREE.RoomEnvironment){ try { const pm = new THREE.PMREMGenerator(V.renderer); V.scene.environment = pm.fromScene(new THREE.RoomEnvironment(), 0.04).texture; pm.dispose(); } catch(e){} }
  V.scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x1a1410, V.scene.environment ? 0.3 : 0.75));
  const key = new THREE.DirectionalLight(0xffffff, 1.15); key.position.set(2.2, 4.5, 3); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, {left:-2, right:2, top:2.5, bottom:-1, near:0.5, far:12}); key.shadow.radius = 4; V.scene.add(key);
  const rim = new THREE.DirectionalLight(0x7aa2ff, 0.9); rim.position.set(-3, 2.5, -3); V.scene.add(rim);
  const warm = new THREE.PointLight(0xff8a3c, 0.35, 4); warm.position.set(1.2, 1.8, 1.6); V.scene.add(warm);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(2.4, 64), new THREE.MeshStandardMaterial({color:0x060607, roughness:1, envMapIntensity:0.12}));
  floor.rotation.x = -Math.PI/2; floor.receiveShadow = true; V.scene.add(floor);
  const ringM = new THREE.Mesh(new THREE.RingGeometry(1.18, 1.2, 96), new THREE.MeshBasicMaterial({color:0xff7a1a, transparent:true, opacity:0.35}));
  ringM.rotation.x = -Math.PI/2; ringM.position.y = 0.002; V.scene.add(ringM);
  V.mat = {
    pad:new THREE.MeshStandardMaterial({color:0x111214, roughness:0.55}),
    frame:new THREE.MeshStandardMaterial({color:0x3a3d44, roughness:0.35, metalness:0.85}),
    chrome:new THREE.MeshStandardMaterial({color:0xb9bec7, roughness:0.2, metalness:1}),
    rubber:new THREE.MeshStandardMaterial({color:0x1b1c1f, roughness:0.7}),
    plateRed:new THREE.MeshStandardMaterial({color:0xb3261e, roughness:0.5}),
    cable:new THREE.MeshStandardMaterial({color:0x101010, roughness:0.4}),
    mat:new THREE.MeshStandardMaterial({color:0x3b2a5c, roughness:0.9}),
    band:new THREE.MeshStandardMaterial({color:0xff4d6d, roughness:0.5})
  };
  V.az = 0.65; V.el = 0.16; V.speed = 1; V.playing = true; V.t = 0; V.camR = 3.6;
  let drag = null;
  canvas.addEventListener("pointerdown", e => { V.dragging = true; drag = {x:e.clientX, y:e.clientY}; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if(!drag) return; V.az -= (e.clientX - drag.x) * 0.01; V.el = Math.max(-0.05, Math.min(1.2, V.el + (e.clientY - drag.y) * 0.006)); drag = {x:e.clientX, y:e.clientY}; });
  canvas.addEventListener("pointerup", () => { drag = null; V.dragging = false; });
  canvas.addEventListener('wheel', e => { e.preventDefault(); V.camR = Math.max(2.2, Math.min(6, V.camR + e.deltaY * 0.002)); }, {passive:false});
  V.equip = new THREE.Group(); V.scene.add(V.equip);
  V.dyn = new THREE.Group(); V.scene.add(V.dyn);
}
/* --- avatar bodies: "simple" = the clean studio mannequin (Mixamo X Bot, as in the Figma v2 renders);
       "custom" = the user's own rigged .glb (e.g. Avaturn), kept per account in IndexedDB --- */
const BODY_SRC = {simple:['human-model.js','HUMAN_B64']};
const AV_DEFAULT = {body:'simple'};
const avatar = () => { const a = Object.assign({}, AV_DEFAULT, window.__avPreview || (typeof state !== 'undefined' && state && state.avatar) || {}); if(a.body !== 'custom') a.body = 'simple'; return a; };
V.bodies = {};
function loadModel(body){
  body = body || avatar().body;
  if(V.bodies[body]?.ready){ useBody(body); return; }
  if(typeof THREE === 'undefined' || !THREE.GLTFLoader){ stageMsg(t('load_fail')); return; }
  initScene(); V.wantBody = body;
  if(V.bodies[body]?.loading) return;
  stageMsg(t(body === 'custom' ? 'av_loading' : 'loading'));
  const rec = V.bodies[body] = {loading:true};
  const fail = (e) => { console.warn('avatar load failed', e); rec.loading = false; delete V.bodies[body];
    if(body === 'custom'){ customFailed(); } else stageMsg(t('load_fail')); };
  const parse = buf => { try { new THREE.GLTFLoader().parse(buf, '', g => { try { onModel(body, g); } catch(e){ fail(e); } }, fail); } catch(e){ fail(e); } };
  if(body === 'custom') return avatarFile.get().then(buf => buf ? parse(buf) : fail('no file')).catch(fail);
  const go = () => { try{ const bin = atob(window[BODY_SRC[body][1]]), buf = new Uint8Array(bin.length); for(let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i); parse(buf.buffer); } catch(e){ fail(e); } };
  if(window[BODY_SRC[body][1]]) return go();
  const sc = document.createElement('script'); sc.src = BODY_SRC[body][0]; sc.onerror = fail; sc.onload = go; document.head.appendChild(sc);
}
/* if an imported avatar can't be used, say so and carry on with the simple one so demos always play */
function customFailed(){
  toast(t('av_bad')); forgetBody('custom');
  if(V.onCustomFail) V.onCustomFail();
  else if(typeof state !== 'undefined' && state?.avatar?.body === 'custom'){ state.avatar = {body:'simple'}; persist(); }
  window.__avPreview = window.__avPreview && Object.assign(window.__avPreview, {body:'simple'});
  loadModel('simple');
}
const avatarFile = (() => {
  const db = () => new Promise((res, rej) => { const r = indexedDB.open('fit-avatars', 1); r.onupgradeneeded = () => r.result.createObjectStore('glb'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const key = () => (typeof state !== 'undefined' && state?.user?.email) || '_';
  const tx = (mode, fn) => db().then(d => new Promise((res, rej) => { const q = fn(d.transaction('glb', mode).objectStore('glb')); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }));
  return {get: () => tx('readonly', s => s.get(key())), set: buf => tx('readwrite', s => s.put(buf, key())), del: () => tx('readwrite', s => s.delete(key()))};
})();
function forgetBody(body){ const rec = V.bodies[body]; if(!rec) return; if(rec.model && V.model === rec.model){ V.scene.remove(rec.model); V.model = null; V.ready = false; V.body = null; } delete V.bodies[body]; }
const GLOW = {value: 1}; // pulses 0..1 so the working muscles catch the eye
function glowMat(om){
  const m = om.clone(); m.skinning = true; m.vertexColors = true;
  if(m.map) m.map.encoding = THREE.sRGBEncoding;
  if(m.roughness !== undefined && !m.roughnessMap) m.roughness = Math.max(m.roughness, 0.5);
  if(m.metalness !== undefined){ m.metalness = 0; m.metalnessMap = null; } // skin, hair and cloth are not metal
  if(m.envMapIntensity !== undefined) m.envMapIntensity = 0.7;
  m.onBeforeCompile = sh => { sh.uniforms.uGlow = GLOW; sh.fragmentShader = 'uniform float uGlow;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#ifdef USE_COLOR\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.2, 0.02), vColor.r * 0.95);\n totalEmissiveRadiance += vec3(0.75, 0.1, 0.0) * vColor.r * (0.35 + 0.65 * uGlow);\n#endif'); };
  return m;
}
const MAX_TEX = 2048; // phones run out of GPU memory on 4K avatar textures
function shrinkTex(tex){ const img = tex && tex.image; if(!img || !img.width || Math.max(img.width, img.height) <= MAX_TEX) return;
  const k = MAX_TEX / Math.max(img.width, img.height), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); tex.image = c; tex.needsUpdate = true; }
function onModel(body, g){
  const rec = V.bodies[body], model = g.scene;
  model.updateMatrixWorld(true);
  if(!['Hips','Spine','LeftArm','LeftForeArm','LeftUpLeg','LeftLeg','RightArm','RightUpLeg'].every(n => findBone(model, n))) throw new Error('no humanoid rig');
  // normalise size from the skeleton (bounding boxes of skinned meshes can be in raw cm units): some exports are in centimetres
  const bh = () => findBone(model, 'Head').getWorldPosition(new THREE.Vector3()).y - findBone(model, 'LeftFoot').getWorldPosition(new THREE.Vector3()).y;
  let h = bh(); if(h > 3 || h < 0.8){ model.scale.multiplyScalar(1.5 / h); model.updateMatrixWorld(true); h = bh(); }
  // top of the figure in the same space muscleRegions() measures in (mesh vertices × mesh world matrix), across all body meshes
  let top = -Infinity; const v = new THREE.Vector3();
  model.traverse(o => { if(!o.isSkinnedMesh || /Eye|Teeth|eye|teeth|Joints/.test(o.name)) return; const P = o.geometry.attributes.position;
    for(let i = 0; i < P.count; i += 5){ v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); if(v.y > top) top = v.y; } });
  rec.surfaces = [];
  model.traverse(o => { if(!o.isMesh) return; o.castShadow = true; o.frustumCulled = false;
    if(o.name === 'Beta_Joints'){ o.material = new THREE.MeshStandardMaterial({skinning:true, color:0x2a2c31, roughness:0.4, metalness:0.3}); return; }
    if(!o.isSkinnedMesh || /Eye|Teeth|eye|teeth/.test(o.name)) return;
    ['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap'].forEach(k => shrinkTex(o.material[k]));
    o.material = glowMat(o.material);
    if(o.name === 'Beta_Surface'){ o.material.color.set(0xd2d6dc); o.material.roughness = 0.46; }
    const regions = muscleRegions(THREE, o, top), n = o.geometry.attributes.position.count;
    o.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    rec.surfaces.push({mesh:o, regions}); });
  rec.model = model;
  rec.driver = buildRig(THREE, {body:new THREE.MeshBasicMaterial(), metal:new THREE.MeshBasicMaterial()});
  rec.rt = makeRetarget(THREE, model, rec.driver);
  // dry run: if this rig can't be posed, fail now rather than freezing the viewer later
  applyPose(rec.driver, expandPose({}), THREE); rec.rt.pose(true); rec.rt.ground('min');
  rec.ready = true; rec.loading = false;
  if(V.wantBody === body) useBody(body);
}
function useBody(body){
  const rec = V.bodies[body]; if(!rec?.ready) return;
  if(V.model && V.model !== rec.model) V.scene.remove(V.model);
  V.model = rec.model; V.scene.add(V.model); V.driver = rec.driver; V.rt = rec.rt; V.surfaces = rec.surfaces; V.body = body;
  V.ready = true; stageMsg('');
  if(V.pending){ const p = V.pending; V.pending = null; p === '__avatar' ? setupAvatarPose() : setupDemo(p); }
  else if(V.cur) V.cur === '__avatar' ? setupAvatarPose() : setupDemo(V.cur);
}
function applyAvatar(){}
function paint(focus){
  const base = 0, hot = 1;
  (V.surfaces || []).forEach(({mesh, regions}) => { const col = mesh.geometry.attributes.color, n = col.count;
    for(let i = 0; i < n; i++) col.setXYZ(i, base, base, base);
    focus.forEach(f => (regions[f] || []).forEach(i => col.setXYZ(i, hot, hot, hot)));
    col.needsUpdate = true; });
}
function setupAvatarPose(){
  V.cur = '__avatar'; V.A = V.B = expandPose({lsa:14, rsa:14, le:12, re:12}); V.t = 0; V.anim = 0;
  paint([]); clearGroup(V.equip); clearGroup(V.dyn); V.updaters = []; V.anchor = null;
  V.target = new THREE.Vector3(0, 1.0, 0); V.camR = 3.6; V.az = 0.35; V.el = 0.1;
}
/* --- equipment --- */
const box = (w, h, d, m) => { const x = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); x.castShadow = x.receiveShadow = true; return x; };
const cylY = (r, h, m, seg = 20) => { const x = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m); x.castShadow = true; return x; };
function bench(len, top){
  const g = new THREE.Group(), M = V.mat;
  const pad = box(0.3, 0.09, len, M.pad); pad.position.y = top - 0.045; g.add(pad);
  const rail = box(0.08, 0.06, len * 0.9, M.frame); rail.position.y = top - 0.12; g.add(rail);
  [-1, 1].forEach(s => { const leg = box(0.06, top - 0.12, 0.06, M.frame); leg.position.set(0, (top - 0.12) / 2, s * len * 0.38); g.add(leg);
    const foot = box(0.42, 0.04, 0.07, M.frame); foot.position.set(0, 0.02, s * len * 0.38); g.add(foot); });
  return g;
}
function dumbbell(){
  const g = new THREE.Group(), M = V.mat;
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.16, 12), M.chrome); h.rotation.x = Math.PI/2; g.add(h);
  [-1, 1].forEach(s => { const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.07, 6), M.rubber); hd.rotation.x = Math.PI/2; hd.position.z = s * 0.11; hd.castShadow = true; g.add(hd); });
  return g;
}
function barbell(){
  const g = new THREE.Group(), M = V.mat;
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.9, 12), M.chrome); bar.rotation.z = Math.PI/2; g.add(bar);
  [-1, 1].forEach(s => { [0.62, 0.68].forEach((x, i) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(i ? 0.18 : 0.225, i ? 0.18 : 0.225, 0.05, 32), i ? M.rubber : M.plateRed); p.rotation.z = Math.PI/2; p.position.x = s * x; p.castShadow = true; g.add(p); }); });
  return g;
}
function cableTower(h){
  const g = new THREE.Group(), M = V.mat;
  const post = box(0.12, 2.2, 0.12, M.frame); post.position.y = 1.1; g.add(post);
  const base = box(0.5, 0.05, 0.5, M.frame); base.position.y = 0.025; g.add(base);
  const stack = box(0.2, 0.7, 0.08, M.rubber); stack.position.set(0, 0.45, -0.12); g.add(stack);
  const pulley = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.015, 8, 20), M.chrome); pulley.position.set(0, h, 0.09); g.add(pulley);
  return g;
}
function link(mesh, a, b){ const d = b.clone().sub(a), len = d.length(); mesh.position.copy(a).addScaledVector(d, 0.5); mesh.scale.set(1, Math.max(len, 0.001), 1); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), d.normalize()); }
function clearGroup(g){ while(g.children.length) g.remove(g.children[0]); }
function setupDemo(name){ try { setupDemo_(name); } catch(e){ console.warn('demo setup failed', e); if(V.body === 'custom'){ V.pending = name; customFailed(); } } }
function setupDemo_(name){
  const ex = EX[name], eq = ex.eq || {}, R = V.rt;
  V.cur = name; V.A = expandPose(ex.a); V.B = expandPose(ex.b); V.t = 0; V.anim = ex.speed || 1;
  paint(ex.f);
  clearGroup(V.equip); clearGroup(V.dyn); V.updaters = [];
  V.anchor = null;
  if(ex.ground === 'anchor'){ applyPose(V.driver, V.B, THREE); R.pose(true); R.ground('min'); V.anchor = R.world('Spine2'); }
  const gArg = () => ex.ground === 'anchor' ? V.anchor : ex.gy;
  const posed = (P) => { applyPose(V.driver, P, THREE); R.pose(true); R.ground(ex.ground || 'min', gArg()); };
  // static equipment from key poses
  posed(V.B); const B = {s2:R.world('Spine2'), hips:R.world('Hips'), rfoot:R.world('RightToeBase'), lhand:R.world('LeftHand'), lknee:R.world('LeftLeg')};
  posed(V.A); const A = {s2:R.world('Spine2'), hips:R.world('Hips'), rfoot:R.world('RightToeBase'), lhand:R.world('LeftHand')};
  if(eq.bench === 'flat'){ const b = bench(1.2, 0.44); b.position.set(0, 0, B.hips.z - 0.28); V.equip.add(b); }
  if(eq.bench === 'thrust'){ const b = bench(1.1, Math.max(0.3, B.s2.y - 0.14)); b.rotation.y = Math.PI/2; b.position.set(0, 0, B.s2.z - 0.12); V.equip.add(b); }
  if(eq.bench === 'rear'){ const top = Math.max(0.3, Math.min(A.rfoot.y, B.rfoot.y) - 0.0); const b = bench(1.0, top); b.position.set(A.rfoot.x, 0, Math.min(A.rfoot.z, B.rfoot.z) - 0.4); V.equip.add(b); }
  if(eq.bench === 'support'){ const b = bench(1.2, Math.max(0.35, A.lhand.y)); b.position.set(A.lhand.x + 0.02, 0, A.lhand.z - 0.3); V.equip.add(b); }
  if(eq.bench === 'incline'){
    const seatTop = A.hips.y - 0.09, g = new THREE.Group(), M = V.mat;
    const seat = box(0.3, 0.09, 0.42, M.pad); seat.position.set(0, seatTop - 0.045, A.hips.z + 0.06); g.add(seat);
    const dir = A.s2.clone().sub(A.hips).normalize(); const back = box(0.3, 0.09, 0.95, M.pad);
    const yv = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(1,0,0)).normalize();
    back.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1,0,0), yv, dir));
    back.position.copy(A.hips).addScaledVector(dir, 0.4).addScaledVector(yv, 0.16);
    g.add(back);
    const post = box(0.07, seatTop - 0.1, 0.07, M.frame); post.position.set(0, (seatTop - 0.1)/2, A.hips.z); g.add(post);
    const strut = box(0.06, 0.06, 0.9, M.frame); strut.position.set(0, 0.05, A.hips.z - 0.2); g.add(strut);
    const foot = box(0.45, 0.04, 0.07, M.frame); foot.position.set(0, 0.02, A.hips.z + 0.2); g.add(foot);
    V.equip.add(g);
  }
  if(eq.pulldown){
    const M = V.mat, g = new THREE.Group(), seatTop = A.hips.y - 0.09;
    const seat = box(0.42, 0.09, 0.38, M.pad); seat.position.set(0, seatTop - 0.045, A.hips.z); g.add(seat);
    const kp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 16), M.pad); kp.rotation.z = Math.PI/2; kp.position.set(0, B.lknee.y + 0.17, B.lknee.z - 0.1); g.add(kp);
    const post = box(0.12, 2.4, 0.12, M.frame); post.position.set(0, 1.2, A.hips.z - 0.45); g.add(post);
    const arm = box(0.1, 0.1, 0.75, M.frame); arm.position.set(0, 2.35, A.hips.z - 0.1); g.add(arm);
    const sp = box(0.07, seatTop - 0.1, 0.07, M.frame); sp.position.set(0, (seatTop - 0.1)/2, A.hips.z); g.add(sp);
    const base = box(0.5, 0.05, 0.75, M.frame); base.position.set(0, 0.025, A.hips.z - 0.25); g.add(base);
    V.equip.add(g);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.2, 12), M.chrome); bar.rotation.z = Math.PI/2; V.dyn.add(bar);
    const rope = cylY(0.008, 1, M.cable, 6); V.dyn.add(rope);
    const top = new THREE.Vector3(0, 2.32, A.hips.z + 0.15);
    V.updaters.push(() => { const l = R.world('LeftHand'), r = R.world('RightHand'), mid = l.clone().add(r).multiplyScalar(0.5).add(new THREE.Vector3(0, 0.03, 0)); bar.position.copy(mid); link(rope, mid, top); });
  }
  if(eq.cable){
    const c = eq.cable, M = V.mat;
    const pos = c.side ? new THREE.Vector3(c.side * 1.1, 0, 0) : new THREE.Vector3(0, 0, 1.25);
    const tower = cableTower(c.h); tower.position.copy(pos); if(!c.side) tower.rotation.y = Math.PI; else tower.rotation.y = c.side > 0 ? -Math.PI/2 : Math.PI/2; V.equip.add(tower);
    const pul = pos.clone().setY(c.h).add(c.side ? new THREE.Vector3(-c.side * 0.09, 0, 0) : new THREE.Vector3(0, 0, -0.09));
    const rope = cylY(0.007, 1, M.cable, 6); V.dyn.add(rope);
    const handle = c.at === 'hands' ? new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 8), M.rubber) : null; if(handle){ handle.rotation.z = Math.PI/2; V.dyn.add(handle); }
    V.updaters.push(() => { let a; if(c.at === 'hands'){ a = R.world('LeftHand').add(R.world('RightHand')).multiplyScalar(0.5); handle.position.copy(a); } else a = R.world('RightFoot');
      link(rope, pul, a); });
  }
  if(eq.mat){ const m = box(0.62, 0.012, 1.85, V.mat.mat); m.position.y = 0.006; m.castShadow = false; m.rotation.y = (V.A.rz ? Math.PI/2 : 0); V.equip.add(m); }
  if(eq.band){ const b = cylY(0.012, 1, V.mat.band, 8); V.dyn.add(b); V.updaters.push(() => link(b, R.world('LeftLeg').add(new THREE.Vector3(0, 0.08, 0)), R.world('RightLeg').add(new THREE.Vector3(0, 0.08, 0)))); }
  if(eq.db){
    const q = new THREE.Quaternion(), fwd = new THREE.Vector3();
    // grip from the hand's own finger bones (works for any rig): centre of the palm, handle across the knuckles
    const palm = side => { const H = R.bones[side + 'Hand'], i1 = findBone(V.model, side + 'HandIndex1'), m1 = findBone(V.model, side + 'HandMiddle1'), p1 = findBone(V.model, side + 'HandPinky1') || findBone(V.model, side + 'HandRing1');
      if(!H || !i1 || !m1 || !p1) return null;
      const h = H.getWorldPosition(new THREE.Vector3()), m = m1.getWorldPosition(new THREE.Vector3()), a = i1.getWorldPosition(new THREE.Vector3()), b = p1.getWorldPosition(new THREE.Vector3());
      const across = a.sub(b).normalize(), along = m.clone().sub(h), len = along.length(); along.normalize();
      const out = new THREE.Vector3().crossVectors(along, across).normalize(); if(side === 'Right') out.negate();
      return {pos: h.clone().addScaledVector(along, len * 0.85).addScaledVector(out, -len * 0.35), axis: across}; };
    const mk = (side) => { const d = dumbbell(); V.dyn.add(d); V.updaters.push(() => { const g = palm(side);
      if(g){ d.position.copy(g.pos); d.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1), g.axis); return; }
      const h = R.bones[side + 'Hand']; h.getWorldQuaternion(q); const p = h.getWorldPosition(new THREE.Vector3());
      p.add(new THREE.Vector3(side === 'Left' ? 0.075 : -0.075, -0.02, 0).applyQuaternion(q)); d.position.copy(p); d.quaternion.copy(q); }); };
    if(eq.db === 'hands'){ mk('Left'); mk('Right'); }
    else if(eq.db === 'right') mk('Right');
    else { const d = dumbbell(); d.scale.setScalar(1.35); V.dyn.add(d); const up = new THREE.Vector3();
      V.updaters.push(() => { const mid = R.world('LeftHand').add(R.world('RightHand')).multiplyScalar(0.5); R.bones.Spine2.getWorldQuaternion(q);
        up.set(0, 1, 0).applyQuaternion(q); d.position.copy(mid).addScaledVector(up, eq.db === 'goblet-low' ? -0.05 : 0.02); d.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1), up); }); }
  }
  if(eq.bb){
    const bbm = barbell(); V.dyn.add(bbm); const q = new THREE.Quaternion();
    V.updaters.push(() => { if(eq.bb === 'hips'){ // rest the bar in the hip crease: midpoint of the hip joints, pushed out along the front of the pelvis
        const l = R.world('LeftUpLeg'), r = R.world('RightUpLeg'), mid = l.clone().add(r).multiplyScalar(0.5), across = l.clone().sub(r).normalize();
        const up = R.world('Spine1').sub(R.world('Hips')).normalize(), front = new THREE.Vector3().crossVectors(across, up).normalize();
        if(front.dot(R.world('LeftToeBase').sub(R.world('LeftFoot'))) < 0 && front.y < 0) front.negate();
        bbm.position.copy(mid).addScaledVector(front, 0.17).addScaledVector(up, -0.03); bbm.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0), across); }
      else { const l = R.world('LeftHand'), r = R.world('RightHand'); bbm.position.copy(l).add(r).multiplyScalar(0.5); bbm.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0), l.sub(r).normalize()); } });
  }
  const lying = (Math.abs(V.A.rx) >= 50 || Math.abs(V.A.rz) >= 60);
  V.target = new THREE.Vector3(0, lying ? 0.45 : (ex.ground === 'seat' ? 0.9 : 1.0), lying ? -0.1 : 0);
  V.camR = lying ? 3.4 : 4.3;
  const rear = !lying && ex.f.every(f => ['back','glutes','ham'].includes(f));
  V.az = rear ? Math.PI - (eq.pulldown ? 1.15 : 0.6) : 0.65; V.el = 0.16;
}
function openDemo(name){
  const ex = EX[name]; if(!ex) return;
  $('#viewer').classList.remove('hidden'); document.body.style.overflow = 'hidden';
  $('#v-title').textContent = exName(name);
  $('#v-focus').innerHTML = ex.f.map(f => `<span class="chip acc">${esc(L(FOCUS[f]))}</span>`).join('');
  $('#v-cue').textContent = L(ex.cue);
  $('#v-drag').textContent = t('v_drag');
  $('#v-play').textContent = t('play'); $('#v-slow').textContent = t('slow');
  $$('[data-cam]').forEach(b => b.textContent = t(b.dataset.cam));
  if(!V.ready || V.body !== avatar().body){ V.pending = name; loadModel(avatar().body); } else setupDemo(name);
  V.playing = true; V.speed = 1; $('#v-slow').setAttribute('aria-pressed', 'false');
  if(!V.loop){ V.last = performance.now(); V.loop = requestAnimationFrame(frame); }
}
function closeDemo(){ $('#viewer').classList.add('hidden'); document.body.style.overflow = ''; }
function frame(now){
  V.loop = requestAnimationFrame(frame);
  if($('#viewer').classList.contains('hidden') || !V.renderer) return;
  const dt = Math.min(0.05, (now - V.last) / 1000); V.last = now;
  const c = $('#stage'), w = c.clientWidth, h = c.clientHeight, pr = V.renderer.getPixelRatio();
  if(c.width !== Math.round(w * pr) || c.height !== Math.round(h * pr)){ V.renderer.setSize(w, h, false); V.camera.aspect = w / Math.max(h, 1); V.camera.updateProjectionMatrix(); }
  if(V.ready && V.cur){
    if(V.playing) V.t += dt * V.speed * V.anim;
    const ph = (1 - Math.cos(V.t * Math.PI * 2 / 2.8)) / 2;
    const ex = EX[V.cur] || {};
    GLOW.value = 0.5 + 0.5 * Math.sin(now / 260);
    if(V.cur === '__avatar' && !V.dragging) V.az += dt * 0.35;
    try {
      applyPose(V.driver, lerpPose(V.A, V.B, ph), THREE); V.rt.pose(true); V.rt.ground(ex.ground || 'min', ex.ground === 'anchor' ? V.anchor : ex.gy);
      V.updaters.forEach(f => f());
    } catch(e){ console.warn('pose failed', e); if(V.body === 'custom') customFailed(); else V.cur = null; }
  }
  const tg = V.target || new THREE.Vector3(0, 0.9, 0);
  V.camera.position.set(tg.x + Math.sin(V.az) * Math.cos(V.el) * V.camR, tg.y + Math.sin(V.el) * V.camR, tg.z + Math.cos(V.az) * Math.cos(V.el) * V.camR);
  V.camera.lookAt(tg);
  V.renderer.render(V.scene, V.camera);
}
$('#v-close').addEventListener('click', closeDemo);
$('#v-play').addEventListener('click', () => { V.playing = !V.playing; $('#v-play').textContent = t(V.playing ? 'play' : 'resume'); });
$('#v-slow').addEventListener('click', () => { V.speed = V.speed === 1 ? 0.4 : 1; $('#v-slow').setAttribute('aria-pressed', String(V.speed !== 1)); });
$$('[data-cam]').forEach(b => b.addEventListener('click', () => { V.az = {front:0.25, side:Math.PI/2, back:Math.PI - 0.25}[b.dataset.cam]; V.el = 0.14; }));
document.addEventListener('keydown', e => { if(e.key === 'Escape'){ closeDemo(); closePlan(); } });

