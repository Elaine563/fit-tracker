/* Classify each skin vertex into muscle regions using bind-pose position, normal and dominant bone. */
function muscleRegions(THREE, mesh, topY){
  const g = mesh.geometry, pos = g.attributes.position, nor = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  const bones = mesh.skeleton.bones.map(b => b.name.replace(/^.*[:|]/, '').replace(/^(mixamorig|CC_Base_|Bip01_?)/i, ''));
  mesh.updateMatrixWorld(true);
  const M = mesh.matrixWorld, N = new THREE.Matrix3().getNormalMatrix(M);
  const p = new THREE.Vector3(), n = new THREE.Vector3();
  let top = topY || 0; if(!topY) for(let i = 0; i < pos.count; i += 7){ p.fromBufferAttribute(pos, i).applyMatrix4(M); top = Math.max(top, p.y); }
  const k = 1.80 / top; // normalise to the X Bot proportions the thresholds were tuned on
  const out = {glutes:[], ham:[], legs:[], shoulders:[], back:[], chest:[], arms:[], core:[]};
  for(let i = 0; i < pos.count; i++){
    p.fromBufferAttribute(pos, i).applyMatrix4(M).multiplyScalar(k); n.fromBufferAttribute(nor, i).applyMatrix3(N).normalize();
    let best = 0, bw = -1; for(let k = 0; k < 4; k++){ const w = [sw.getX(i),sw.getY(i),sw.getZ(i),sw.getW(i)][k]; if(w > bw){ bw = w; best = [si.getX(i),si.getY(i),si.getZ(i),si.getW(i)][k]; } }
    const b = bones[best] || '', ax = Math.abs(p.x);
    const W = (a) => out[a].push(i);
    const upLeg = /UpLeg$/.test(b), leg = /Leg$/.test(b) && !upLeg;
    if((upLeg || b === 'Hips') && n.z < -0.05 && p.y > 0.78 && p.y < 1.15) W('glutes');
    if(upLeg && n.z < -0.1 && p.y < 0.92) W('ham');
    if(upLeg || leg) W('legs');
    if(/(Shoulder|Arm)$/.test(b) && !/ForeArm/.test(b) && ax > 0.12 && ax < 0.33 && p.y > 1.3) W('shoulders');
    if(/^Spine[12]$|Shoulder$/.test(b) && n.z < -0.3 && p.y > 1.08) W('back');
    if(/^Spine[12]$/.test(b) && n.z > 0.35 && p.y > 1.24 && ax < 0.18) W('chest');
    if(/Arm$/.test(b) && ax > 0.26) W('arms');
    if(/^(Spine|Spine1|Hips)$/.test(b) && n.z > 0.3 && p.y > 0.95 && p.y < 1.28 && ax < 0.15) W('core');
  }
  return out;
}
if (typeof module !== 'undefined') module.exports = {muscleRegions};
