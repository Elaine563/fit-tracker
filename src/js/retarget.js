/* Drive any Mixamo T-pose skeleton from the driver rig. Bind world rotations (W0) are folded in, so rigs whose bone frames are not identity (e.g. Michelle) work too. */
/* Find a humanoid bone by its Mixamo name, tolerating prefixes such as "mixamorig", "mixamorig:", "Armature|" or "CC_Base_". */
function findBone(model, n){
  const exact = model.getObjectByName('mixamorig' + n) || model.getObjectByName('mixamorig:' + n) || model.getObjectByName(n);
  if(exact) return exact;
  let hit = null; model.traverse(o => { if(!hit && o.isBone && o.name.replace(/^.*[:|]/, '').replace(/^(mixamorig|CC_Base_|Bip01_?)/i, '') === n) hit = o; });
  return hit;
}
function makeRetarget(THREE, model, R){
  const B = n => findBone(model, n);
  const bones = {};
  ['Hips','Spine','Spine1','Spine2','Neck','Head','LeftShoulder','RightShoulder','LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand',
   'LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','RightUpLeg','RightLeg','RightFoot','RightToeBase','HeadTop_End','LeftToe_End','RightToe_End'].forEach(n => bones[n] = B(n));
  const fingers = [];
  model.traverse(o => { if(o.isBone && /Hand(Index|Middle|Ring|Pinky)[123]$/.test(o.name)) fingers.push(o); });
  model.updateMatrixWorld(true);
  const rest = new Map(); model.traverse(o => { if(o.isBone) rest.set(o, {q:o.quaternion.clone(), p:o.position.clone(), w:o.getWorldQuaternion(new THREE.Quaternion())}); });
  // A-pose / odd bind poses: rotate each limb's bind direction onto the T-pose direction the driver rig assumes
  const X = new THREE.Vector3(1,0,0), Y = new THREE.Vector3(0,1,0);
  const CANON = {LeftArm:['LeftForeArm', X], LeftForeArm:['LeftHand', X], RightArm:['RightForeArm', X.clone().negate()], RightForeArm:['RightHand', X.clone().negate()],
    LeftUpLeg:['LeftLeg', Y.clone().negate()], LeftLeg:['LeftFoot', Y.clone().negate()], RightUpLeg:['RightLeg', Y.clone().negate()], RightLeg:['RightFoot', Y.clone().negate()],
    Spine:['Spine1', Y], Spine1:['Spine2', Y], Spine2:['Neck', Y], Neck:['Head', Y]};
  const corr = {};
  for(const n in CANON){ const a = B(n), c = B(CANON[n][0]); if(!a || !c) continue;
    const d0 = c.getWorldPosition(new THREE.Vector3()).sub(a.getWorldPosition(new THREE.Vector3())).normalize();
    corr[n] = new THREE.Quaternion().setFromUnitVectors(d0, CANON[n][1]); }
  corr.LeftHand = corr.LeftForeArm; corr.RightHand = corr.RightForeArm;
  for(const n in corr) if(bones[n] && corr[n]) rest.get(bones[n]).w = corr[n].clone().multiply(rest.get(bones[n]).w);
  const qz = (deg) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1), deg*Math.PI/180);
  const OFF_L = qz(-90), OFF_R = qz(90);
  // driver object for each bone; null = keep rest relative to parent
  const src = {
    Hips:[R.root], Spine:[R.spine], Spine1:[R.spine], Spine2:[R.chest], Neck:[R.chest], Head:[R.chest],
    LeftArm:[R.lsh, OFF_L], LeftForeArm:[R.lel, OFF_L], LeftHand:[R.lel, OFF_L],
    RightArm:[R.rsh, OFF_R], RightForeArm:[R.rel, OFF_R], RightHand:[R.rel, OFF_R],
    LeftUpLeg:[R.lhip], LeftLeg:[R.lkn], LeftFoot:[R.lan], RightUpLeg:[R.rhip], RightLeg:[R.rkn], RightFoot:[R.ran]
  };
  const order = ['Hips','Spine','Spine1','Spine2','Neck','Head','LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','RightUpLeg','RightLeg','RightFoot'];
  const tq = new THREE.Quaternion(), pq = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const armature = bones.Hips.parent;
  function pose(grip){
    rest.forEach((r, o) => { o.quaternion.copy(r.q); o.position.copy(r.p); });
    R.root.updateMatrixWorld(true);
    model.updateMatrixWorld(true);
    order.forEach(n => {
      const b = bones[n], s = src[n];
      if(!b) return;
      if(!s) { b.updateMatrixWorld(true); return; }
      s[0].getWorldQuaternion(tq);
      if(s[1]) tq.multiply(s[1]);
      tq.multiply(rest.get(b).w);
      b.parent.getWorldQuaternion(pq);
      b.quaternion.copy(pq.invert().multiply(tq));
      b.updateMatrixWorld(true);
    });
    const curl = grip ? 75 : 20;
    fingers.forEach(f => { const left = f.name.includes('Left'), w = rest.get(f).w; const c = w.clone().invert().multiply(qz(left ? -curl : curl)).multiply(w); f.quaternion.copy(rest.get(f).q).multiply(c); });
    model.updateMatrixWorld(true);
  }
  // end bones are optional (Avaturn, many Blender exports): fall back to the nearest real bone
  const FALLBACK = {HeadTop_End:['Head', 0.2], LeftToe_End:['LeftToeBase', 0.05], RightToe_End:['RightToeBase', 0.05], LeftToeBase:['LeftFoot', 0.1], RightToeBase:['RightFoot', 0.1]};
  ['HeadTop_End','LeftToe_End','RightToe_End','LeftToeBase','RightToeBase'].forEach(n => { if(!bones[n]) bones[n] = null; });
  function world(n){
    if(bones[n]) return bones[n].getWorldPosition(new THREE.Vector3());
    const f = FALLBACK[n]; if(!f) return bones.Hips.getWorldPosition(new THREE.Vector3());
    const p = world(f[0]); const b = bones[f[0]] || bones.Hips; const q = b.getWorldQuaternion(new THREE.Quaternion());
    return p.add(new THREE.Vector3(0, f[1], 0).applyQuaternion(q));
  }
  const MARK = [['HeadTop_End',0.02],['Head',0.1],['Spine2',0.12],['Hips',0.1],['LeftHand',0.04],['RightHand',0.04],['LeftForeArm',0.05],['RightForeArm',0.05],
    ['LeftLeg',0.06],['RightLeg',0.06],['LeftFoot',0.08],['RightFoot',0.08],['LeftToeBase',0.0],['RightToeBase',0.0],['LeftToe_End',0.0],['RightToe_End',0.0]].filter(([n]) => bones[n] || FALLBACK[n]);
  function ground(mode, target){
    model.position.set(0, 0, 0); model.updateMatrixWorld(true);
    if(mode === 'anchor'){ // keep the upper back pinned (e.g. on the hip-thrust bench) so the body pivots around it
      const s = world('Spine2'); model.position.set(0, target.y - s.y, target.z - s.z); model.updateMatrixWorld(true); return; }
    let y;
    if(mode === 'seat') y = target - world('Hips').y;
    else if(mode === 'back') y = target - world('Spine2').y;
    else { let min = Infinity; MARK.forEach(([n, r]) => min = Math.min(min, world(n).y - r)); y = -min; }
    model.position.y = y; model.updateMatrixWorld(true);
  }
  return {pose, ground, world, bones};
}
if (typeof module !== 'undefined') module.exports = {makeRetarget};
