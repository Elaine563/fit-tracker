/* Mannequin rig: body faces +z, left side = +x, up = +y. Angles in degrees. */
function buildRig(THREE, mats){
  const D = Math.PI/180;
  const cyl = (r, len, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r*0.85, len, 14), mat); m.position.y = -len/2; return m; };
  const sph = (r, mat) => new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat);
  const g = () => new THREE.Group();
  const R = {};
  R.root = g();
  R.pelvisMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.2), mats.body); R.root.add(R.pelvisMesh);
  R.spine = g(); R.spine.position.y = 0.06; R.root.add(R.spine);
  R.absMesh = cyl(0.12, 0.26, mats.body); R.absMesh.position.y = 0.13; R.spine.add(R.absMesh);
  R.chest = g(); R.chest.position.y = 0.26; R.spine.add(R.chest);
  R.chestMesh = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.3, 0.21), mats.body); R.chestMesh.position.y = 0.15; R.chest.add(R.chestMesh);
  R.head = sph(0.11, mats.body); R.head.position.y = 0.44; R.chest.add(R.head);
  R.headMark = R.head;
  ['l','r'].forEach(s => {
    const sx = s === 'l' ? 1 : -1;
    const sh = g(); sh.position.set(0.22*sx, 0.27, 0); sh.rotation.order = 'ZYX'; R.chest.add(sh);
    const shBall = sph(0.075, mats.body); sh.add(shBall); R[s+'shBall'] = shBall;
    const ua = cyl(0.055, 0.29, mats.body); sh.add(ua); R[s+'uaMesh'] = ua;
    const el = g(); el.position.y = -0.29; sh.add(el);
    const fa = cyl(0.045, 0.26, mats.body); el.add(fa); R[s+'faMesh'] = fa;
    const hand = sph(0.05, mats.body); hand.position.y = -0.28; el.add(hand);
    const db = g(); db.position.y = -0.28; el.add(db); db.visible = false;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.26, 8), mats.metal); bar.rotation.z = Math.PI/2; db.add(bar);
    [-0.1, 0.1].forEach(x => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 12), mats.metal); p.rotation.z = Math.PI/2; p.position.x = x; db.add(p); });
    R[s+'sh'] = sh; R[s+'el'] = el; R[s+'hand'] = hand; R[s+'db'] = db;
    const hip = g(); hip.position.set(0.1*sx, -0.04, 0); hip.rotation.order = 'ZYX'; R.root.add(hip);
    const th = cyl(0.08, 0.44, mats.body); hip.add(th); R[s+'thMesh'] = th;
    const kn = g(); kn.position.y = -0.44; hip.add(kn);
    const sn = cyl(0.06, 0.42, mats.body); kn.add(sn); R[s+'snMesh'] = sn;
    const an = g(); an.position.y = -0.43; kn.add(an);
    const ft = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.22), mats.body); ft.position.set(0, -0.02, 0.06); an.add(ft);
    R[s+'hip'] = hip; R[s+'kn'] = kn; R[s+'an'] = an; R[s+'ft'] = ft;
  });
  R.spine.rotation.order = 'YXZ';
  R.root.rotation.order = 'YXZ';
  R.D = D;
  return R;
}

const POSE_DEFAULTS = {rx:0, ry:0, rz:0, sp:0, sb:0, tw:0,
  lsf:0, lsa:8, lst:0, le:5, rsf:0, rsa:8, rst:0, re:5,
  lhf:0, lha:3, lk:0, rhf:0, rha:3, rk:0, lht:0, rht:0};
function expandPose(p){
  const o = Object.assign({}, POSE_DEFAULTS);
  const both = {sf:['lsf','rsf'], sa:['lsa','rsa'], st:['lst','rst'], e:['le','re'], hf:['lhf','rhf'], ha:['lha','rha'], k:['lk','rk']};
  for (const k in p) if (both[k]) { o[both[k][0]] = p[k]; o[both[k][1]] = p[k]; }
  for (const k in p) if (!both[k]) o[k] = p[k];
  return o;
}
function lerpPose(a, b, t){ const o = {}; for (const k in a) o[k] = a[k] + (b[k] - a[k]) * t; return o; }

function applyPose(R, P, THREE){
  const D = R.D;
  R.root.position.set(0, 2, 0);
  R.root.rotation.set(P.rx*D, P.ry*D, P.rz*D);
  R.spine.rotation.set(P.sp*D, P.tw*D, P.sb*D);
  ['l','r'].forEach(s => {
    const sx = s === 'l' ? 1 : -1;
    R[s+'sh'].rotation.set(-P[s+'sf']*D, P[s+'st']*D*sx, P[s+'sa']*D*sx);
    R[s+'el'].rotation.set(-P[s+'e']*D, 0, 0);
    R[s+'hip'].rotation.set(-P[s+'hf']*D, P[s+'ht']*D*sx, P[s+'ha']*D*sx);
    R[s+'kn'].rotation.set(P[s+'k']*D, 0, 0);
    R[s+'an'].rotation.set(-P[s+'k']*D*0 , 0, 0);
  });
  R.root.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  const marks = [[R.head,0.11],[R.chestMesh,0.12],[R.pelvisMesh,0.09],[R.lhand,0.05],[R.rhand,0.05],[R.lel,0.05],[R.rel,0.05],[R.lkn,0.07],[R.rkn,0.07],[R.lft,0.04],[R.rft,0.04],[R.lsh,0.07],[R.rsh,0.07]];
  let min = Infinity;
  marks.forEach(([o, r]) => { o.getWorldPosition(v); min = Math.min(min, v.y - r); });
  R.root.position.y -= min;
  R.root.updateMatrixWorld(true);
}
if (typeof module !== 'undefined') module.exports = {buildRig, expandPose, lerpPose, applyPose};
