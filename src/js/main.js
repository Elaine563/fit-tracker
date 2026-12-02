/* ================= assets & helpers ================= */
const IMG = {'臀推':'assets/hipthrust.jpg','上斜哑铃卧推或俯卧撑':'assets/incline.jpg','哑铃卧推':'assets/incline.jpg','侧平举':'assets/lateral.jpg','侧平举递减组':'assets/lateral.jpg','哑铃肩推':'assets/lateral.jpg','罗马尼亚硬举':'assets/rdl.jpg','分腿式单腿硬拉':'assets/rdl.jpg','哑铃相扑硬拉':'assets/rdl.jpg'};
const CREATOR_IMG = {patty:'assets/hipthrust.jpg', cbum:'assets/incline.jpg', jeff:'assets/rdl.jpg', will:'assets/incline.jpg', rp:'assets/lateral.jpg', sbs:'assets/rdl.jpg', platz:'assets/rdl.jpg'};
const iso = d => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0,10); };
const today = () => iso(new Date());
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return iso(d); };
let toastT; function toast(s){ const el = $('#toast'); el.textContent = s; el.classList.remove('hidden'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.add('hidden'), 2400); }
const play = '<i><svg width="11" height="11" viewBox="0 0 12 12"><path d="M3 1.5 10.5 6 3 10.5z" fill="#fff"/></svg></i>';
const b3d = (n, label) => `<button type="button" class="b3d" data-demo="${esc(n)}">${play}${label || t('demo3d')}</button>`;

/* ================= state ================= */
let state, storageOK = true;
function normalize(d){
  d.logs = Array.isArray(d.logs) ? d.logs : []; d.measures = Array.isArray(d.measures) ? d.measures : [];
  d.logs.forEach(l => { if (l.tpl && !l.tpl.includes(':')) l.tpl = 'fatloss:' + l.tpl; });
  d.profile = d.profile || {}; d.follows = Array.isArray(d.follows) ? d.follows : [];
  d.custom = d.custom || {}; d.imports = Array.isArray(d.imports) ? d.imports : [];
  d.restSec = d.restSec || 90;
  if ((d.v || 0) < 3) { d.lang = 'en'; d.v = 3; }
  d.lang = d.lang === 'zh' ? 'zh' : 'en';
  registerImports(d);
  if (!PLANS[d.plan]) d.plan = 'fatloss';
  return d;
}
/* ---- accounts: one record per email on this device; each account's data lives under its own key ---- */
const ACC = 'fit-accounts-v1', DATA = e => 'fit-data-v1:' + e.toLowerCase(), LANG_KEY = 'fit-lang';
const store = {get(k){ try { return localStorage.getItem(k); } catch (e) { storageOK = false; return null; } }, set(k, v){ try { localStorage.setItem(k, v); } catch (e) { storageOK = false; } }, del(k){ try { localStorage.removeItem(k); } catch (e) {} }};
function accRead(){ try { return JSON.parse(store.get(ACC)) || {users:{}, current:null}; } catch (e) { return {users:{}, current:null}; } }
function accWrite(a){ store.set(ACC, JSON.stringify(a)); }
async function hashPw(pw, salt){
  const enc = new TextEncoder();
  try { const k = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({name:'PBKDF2', salt:enc.encode(salt), iterations:150000, hash:'SHA-256'}, k, 256);
    return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join(''); }
  catch (e) { let h = 5381; for (const c of salt + ':' + pw) h = (Math.imul(h, 33) ^ c.charCodeAt(0)) >>> 0; return 'x' + h.toString(16); }
}
function loadState(email){
  const acc = accRead(); email = email || acc.current;
  if (!email || !acc.users[email]) return normalize({});
  let d = {}; try { d = JSON.parse(store.get(DATA(email))) || {}; } catch (e) {}
  d = normalize(d); d.user = {name: acc.users[email].name, email}; return d;
}
function persist(){ if (!state.user?.email) return; store.set(DATA(state.user.email), JSON.stringify(state)); if (!storageOK) toast(t('storage_fail')); }

/* plans: original + user edits + imports */
function registerImports(d){
  for (const k of Object.keys(PLANS)) if (k.startsWith('imp_')) delete PLANS[k];
  for (const im of d.imports) {
    const wk = ['rest','rest','rest','rest','rest','rest','rest'];
    const slots = {1:[1],2:[1,4],3:[1,3,5],4:[1,2,4,5],5:[1,2,3,4,5],6:[1,2,3,4,5,6],7:[0,1,2,3,4,5,6]}[Math.min(7, im.days.length)] || [1];
    const dd = {rest: REST};
    im.days.forEach((day, i) => { const k = 'd' + i; dd[k] = {name:{en:day.name, zh:day.name}, ex:day.ex}; if (slots[i] != null) wk[slots[i]] = k; });
    PLANS['imp_' + im.id] = {icon:'📥', bg:'linear-gradient(135deg,#8FA3BA,#4E5F73)', name:{en:im.name, zh:im.name}, sub:{en:'Imported · ' + (im.creator || ''), zh:'导入 · ' + (im.creator || '')}, days:Math.min(7, im.days.length), loc:['gym','home'], lv:['beg','int','adv'], goal:['lean','muscle','strength'], blurb:{en:im.source || '', zh:im.source || ''}, week:wk, d:dd, imported:true, creator:im.creator, source:im.source};
  }
}
const dayDef = tpl => { const [p, k] = tpl.split(':'); const c = state.custom?.[p]?.[k]; const base = PLANS[p]?.d[k]; if (!base) return null; return c ? {name: c.name ? {en:c.name, zh:c.name} : base.name, ex: c.ex} : base; };
const tplForDate = s => state.plan + ':' + PLANS[state.plan].week[new Date(s + 'T00:00:00').getDay()];

/* ================= routing ================= */
const ROUTES = ['welcome','auth','onb','match','home','workout','library','progress','profile','community','editor','import'];
const DOCK = {home:1, library:1, progress:1, workout:1, profile:1};
let route = 'home', matchFrom = 'home';
function go(r, opts){
  if (!ROUTES.includes(r)) r = 'home';
  if (!state.user && !['welcome','auth'].includes(r)) r = 'welcome';
  else if (state.user && !state.onboarded && !['onb','match'].includes(r)) r = 'onb';
  route = r;
  ROUTES.forEach(x => $('#v-' + x)?.classList.toggle('hidden', x !== r));
  $('#dock').classList.toggle('hidden', !DOCK[r]);
  document.body.classList.toggle('nodock', !DOCK[r]);
  $$('#dock [data-go]').forEach(b => b.toggleAttribute('aria-current', b.dataset.go === r) || (b.dataset.go === r ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  $$('#dock [data-go]').forEach(b => b.dataset.go === r ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  if (location.hash !== '#' + r) history.replaceState(null, '', '#' + r);
  render[r]?.(opts || {});
  window.scrollTo(0, 0);
}
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); go(g.dataset.go); } const d = e.target.closest('[data-demo]'); if (d) { e.stopPropagation(); openDemo(d.dataset.demo); } });
window.addEventListener('hashchange', () => { const r = location.hash.slice(1); if (r && r !== route) go(r); });

/* ================= static text ================= */
function applyText(){
  document.documentElement.lang = LANG === 'zh' ? 'zh-CN' : 'en';
  document.title = LANG === 'zh' ? '健身记录' : 'Fitness Tracker';
  $$('[data-t]').forEach(el => el.textContent = t(el.dataset.t));
  $$('[data-html]').forEach(el => el.innerHTML = t(el.dataset.html));
  $$('[data-ph]').forEach(el => el.placeholder = t(el.dataset.ph));
  $$('[data-setlang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.setlang === LANG)));
  $('#i-text').placeholder = t('imp_ph');
}
function setLang(l){ LANG = l; store.set(LANG_KEY, l); applyText(); go(route); if (!$('#viewer').classList.contains('hidden') && V.cur === '__avatar') openAvatar(avFirst); }
document.addEventListener('click', e => { const b = e.target.closest('[data-setlang]'); if (b) setLang(b.dataset.setlang); });

const render = {};

/* ================= welcome: language → tour → account ================= */
let tourStep = 0;
render.welcome = () => {
  const T = UI[LANG].tour, n = T.length;
  $('#tw-lang').classList.toggle('hidden', tourStep !== 0);
  $('#tw-slide').classList.toggle('hidden', !(tourStep >= 1 && tourStep <= n));
  $('#tw-end').classList.toggle('hidden', tourStep !== n + 1);
  $('#tw-nav').classList.toggle('hidden', !(tourStep >= 1 && tourStep <= n));
  $('#tw-endbtns').classList.toggle('hidden', tourStep !== n + 1);
  $('#tw-langseg').style.visibility = tourStep === 0 ? 'hidden' : 'visible';
  $$('[data-pick-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.pickLang === LANG)));
  if (tourStep >= 1 && tourStep <= n) { const [ti, body, img] = T[tourStep - 1];
    $('#tw-count').textContent = `${tourStep} / ${n}`; $('#tw-title').textContent = ti; $('#tw-body').textContent = body;
    $('#tw-dots').innerHTML = T.map((_, i) => `<span class="${i === tourStep - 1 ? 'on' : ''}"></span>`).join('');
    $('#tw-bg').style.backgroundImage = `url(${img})`; $('#tw-next').textContent = tourStep === n ? t('tw_go') : t('tw_next');
    // re-trigger the fade
    const sl = $('#tw-slide'); sl.style.animation = 'none'; void sl.offsetWidth; sl.style.animation = ''; }
  else $('#tw-bg').style.backgroundImage = 'url(assets/incline.jpg)';
};
$$('[data-pick-lang]').forEach(b => b.addEventListener('click', () => { setLang(b.dataset.pickLang); tourStep = UI[LANG].tour.length + 1; render.welcome(); })); // no tour: language → account
$('#tw-next').addEventListener('click', () => { tourStep++; render.welcome(); });
$('#tw-back').addEventListener('click', () => { tourStep = Math.max(tourStep === 1 ? 0 : 1, tourStep - 1); render.welcome(); });
$('#tw-skip').addEventListener('click', () => { tourStep = UI[LANG].tour.length + 1; render.welcome(); });
$('#w-tour').addEventListener('click', () => { tourStep = 1; render.welcome(); });
$('#w-signup').addEventListener('click', () => { authMode = 'up'; go('auth'); });
$('#w-login').addEventListener('click', () => { authMode = 'in'; go('auth'); });

/* ================= sign up / log in ================= */
let authMode = 'up';
render.auth = () => {
  const up = authMode === 'up';
  $('#a-title').innerHTML = t(up ? 'a_title_up' : 'a_title_in'); $('#a-sub').textContent = t(up ? 'a_sub_up' : 'a_sub_in');
  $$('[data-amode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.amode === authMode)));
  $('#a-name-wrap').classList.toggle('hidden', !up); $('#a-pw2-wrap').classList.toggle('hidden', !up);
  $('#a-pw').autocomplete = up ? 'new-password' : 'current-password';
  $('#a-legacy-wrap').classList.toggle('hidden', !(up && store.get(KEY)));
  $('#a-go').textContent = t(up ? 'a_go_up' : 'a_go_in'); $('#a-err').textContent = '';
  $('#a-rules').classList.toggle('hidden', !up); checkAuth(false);
};
$$('[data-amode]').forEach(b => b.addEventListener('click', () => { authMode = b.dataset.amode; render.auth(); }));
/* live validation: email format, password strength rules, confirm match */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PW_RULES = [['len', p => p.length >= 8], ['upper', p => /[A-Z]/.test(p)], ['lower', p => /[a-z]/.test(p)], ['num', p => /\d/.test(p)]];
function checkAuth(showAll){
  const up = authMode === 'up', email = $('#a-email').value.trim(), pw = $('#a-pw').value, pw2 = $('#a-pw2').value;
  const emailOk = EMAIL_RE.test(email), rules = PW_RULES.map(([k, f]) => [k, f(pw)]), pwOk = rules.every(r => r[1]), matchOk = pw2 && pw === pw2;
  const em = $('#a-email-msg'); em.textContent = (email || showAll) && !emailOk ? t('e_email') : ''; $('#a-email').setAttribute('aria-invalid', String(!!em.textContent));
  $('#a-rules').innerHTML = rules.map(([k, ok]) => `<li class="${ok ? 'ok' : ''}">${t('pw_' + k)}</li>`).join('');
  const m2 = $('#a-pw2-msg'); m2.className = 'fieldmsg' + (matchOk ? ' ok' : ''); m2.textContent = !up ? '' : matchOk ? t('pw_match') : (pw2 || showAll) ? t('e_pw2') : '';
  $('#a-pw2').setAttribute('aria-invalid', String(up && !matchOk && !!(pw2 || showAll)));
  return up ? emailOk && pwOk && matchOk : emailOk && pw.length > 0;
}
['#a-email','#a-pw','#a-pw2'].forEach(id => $(id).addEventListener('input', () => { $('#a-err').textContent = ''; checkAuth(false); }));
$('#a-show').addEventListener('click', () => { const on = $('#a-pw').type === 'password'; $('#a-pw').type = $('#a-pw2').type = on ? 'text' : 'password'; $('#a-show').textContent = t(on ? 'a_hide' : 'a_show'); });
const LOCK_KEY = 'fit-login-lock';
$('#a-back').addEventListener('click', () => { tourStep = UI[LANG].tour.length + 1; go('welcome'); });
$('#a-form').addEventListener('submit', async e => {
  e.preventDefault(); const err = m => { $('#a-err').textContent = t(m); };
  const email = $('#a-email').value.trim().toLowerCase(), pw = $('#a-pw').value, acc = accRead();
  if (!EMAIL_RE.test(email)) { checkAuth(true); return err('e_email'); }
  if (authMode === 'up') {
    const name = $('#a-name').value.trim();
    if (!name) return err('e_name'); if (name.length > 30) return err('e_name_long');
    if (!PW_RULES.every(([, f]) => f(pw))) { checkAuth(true); return err('e_pw'); }
    if (pw !== $('#a-pw2').value) { checkAuth(true); return err('e_pw2'); }
    if (acc.users[email]) return err('e_exists');
    const salt = Array.from(crypto.getRandomValues ? crypto.getRandomValues(new Uint8Array(12)) : [Date.now() % 256], b => b.toString(16).padStart(2, '0')).join('');
    acc.users[email] = {name, salt, hash: await hashPw(pw, salt), created: today()}; acc.current = email; accWrite(acc);
    let d = {};
    if (store.get(KEY) && $('#a-legacy').checked) { try { d = JSON.parse(store.get(KEY)) || {}; } catch (x) {} d.onboarded = false; store.del(KEY); }
    state = normalize(d); state.user = {name, email}; persist();
    $('#a-pw').value = $('#a-pw2').value = '';
    onbStep = 1; go('onb'); openAvatar(true);
  } else {
    let lock = {}; try { lock = JSON.parse(store.get(LOCK_KEY)) || {}; } catch (x) {}
    const L = lock[email] || {n: 0, until: 0};
    if (L.until > Date.now()) return err('e_locked'), $('#a-err').textContent = t('e_locked', {s: Math.ceil((L.until - Date.now()) / 1000)});
    const u = acc.users[email]; if (!u) return err('e_nouser');
    if (await hashPw(pw, u.salt) !== u.hash) { L.n++; if (L.n >= 5) { L.until = Date.now() + 30000; L.n = 0; } lock[email] = L; store.set(LOCK_KEY, JSON.stringify(lock));
      return L.until > Date.now() ? ($('#a-err').textContent = t('e_locked', {s: 30})) : err('e_badpw'); }
    delete lock[email]; store.set(LOCK_KEY, JSON.stringify(lock));
    acc.current = email; accWrite(acc); state = loadState(email); $('#a-pw').value = ''; try { forgetBody('custom'); } catch (x) {}
    toast(t('hi', {n: u.name})); go(state.onboarded ? 'home' : 'onb');
  }
});
function signOut(){ try { forgetBody('custom'); } catch (e) {} const acc = accRead(); acc.current = null; accWrite(acc); state = normalize({}); state.user = null; tourStep = UI[LANG].tour.length + 1; closeDemo(); go('welcome'); }
function deleteAccount(){ const acc = accRead(), e = state.user?.email; if (e) { delete acc.users[e]; store.del(DATA(e)); try { avatarFile.del(); forgetBody('custom'); } catch (x) {} } acc.current = null; accWrite(acc); state = normalize({}); state.user = null; toast(t('deleted')); tourStep = UI[LANG].tour.length + 1; go('welcome'); }

/* ================= avatar (uses the 3D viewer): simple studio mannequin, or the user's own Avaturn avatar ================= */
const AVATURN_URL = 'https://hub.avaturn.me';
let avFirst = false, avDraft = null, avHasFile = false;
function openAvatar(first){
  avFirst = !!first; avDraft = {body: avatar().body};
  const vw = $('#viewer'); vw.classList.remove('hidden'); vw.classList.add('avmode'); document.body.style.overflow = 'hidden';
  $('#av-panel').classList.remove('hidden'); vw.querySelector('.vbot:not(#av-panel)').classList.add('hidden');
  $('#v-title').textContent = t('av_title'); $('#v-sub').textContent = t('av_sub'); $('#v-drag').textContent = t('v_drag');
  $('#av-skip').classList.toggle('hidden', !first);
  avatarFile.get().then(b => { avHasFile = !!b; drawAvatarPanel(); }).catch(() => {});
  drawAvatarPanel(); previewAvatar();
  if (!V.loop) { V.last = performance.now(); V.loop = requestAnimationFrame(frame); }
}
function drawAvatarPanel(){
  $$('[data-avopt]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.avopt === avDraft.body)));
  $('#av-custom-row').classList.toggle('hidden', !avHasFile);
  $('#av-use').classList.toggle('hidden', !avHasFile || avDraft.body === 'custom');
}
function previewAvatar(){ window.__avPreview = avDraft; V.pending = '__avatar';
  if (V.bodies?.[avDraft.body]?.ready) { V.wantBody = avDraft.body; useBody(avDraft.body); } else loadModel(avDraft.body); }
function closeAvatar(){ const vw = $('#viewer'); vw.classList.remove('avmode'); $('#av-panel').classList.add('hidden'); vw.querySelector('.vbot:not(#av-panel)').classList.remove('hidden'); $('#v-sub').textContent = ''; window.__avPreview = null; V.onCustomFail = null; closeDemo(); }
$('#av-panel').addEventListener('click', e => {
  const o = e.target.closest('[data-avopt]'); if (!o || e.target.closest('a,label,button:not([data-avopt])')) return;
  if (o.dataset.avopt === 'custom' && !avHasFile) return; // nothing imported yet: use the buttons inside the card
  avDraft.body = o.dataset.avopt; drawAvatarPanel(); previewAvatar(); });
$('#av-use').addEventListener('click', () => { avDraft.body = 'custom'; drawAvatarPanel(); previewAvatar(); });
$('#av-avaturn').href = AVATURN_URL;
$('#av-file').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (!/\.glb$/i.test(f.name) && f.type !== 'model/gltf-binary') return toast(t('av_bad'));
  if (f.size > 80e6) return toast(t('av_big'));
  try { await avatarFile.set(await f.arrayBuffer()); } catch (x) { return toast(t('storage_fail')); }
  avHasFile = true; forgetBody('custom'); avDraft.body = 'custom';
  V.onCustomFail = () => { avDraft.body = 'simple'; avHasFile = false; avatarFile.del().catch(() => {}); drawAvatarPanel(); };
  drawAvatarPanel(); previewAvatar(); });
$('#av-remove').addEventListener('click', () => { avatarFile.del().catch(() => {}); forgetBody('custom'); avHasFile = false; avDraft.body = 'simple'; drawAvatarPanel(); previewAvatar(); });
$('#av-save').addEventListener('click', () => { state.avatar = {body: avDraft.body}; persist(); toast(t('av_saved')); closeAvatar(); });
$('#av-skip').addEventListener('click', () => { state.avatar = {body:'simple'}; persist(); closeAvatar(); });
$('#v-close').addEventListener('click', () => { if ($('#viewer').classList.contains('avmode')) { if (avFirst && !state.avatar) { state.avatar = {body:'simple'}; persist(); } closeAvatar(); } });

/* ================= onboarding ================= */
let onbStep = 1;
const prof = () => Object.assign({goal:'lean', lv:'beg', days:'4', loc:'gym', sex:''}, state.profile);
render.onb = () => {
  const p = prof();
  $('#o-step').textContent = t('step', {a: onbStep, b: 2});
  $('#o-bars').innerHTML = [1,2].map(i => `<span style="flex:1;height:4px;background:${i <= onbStep ? 'var(--ink)' : 'rgba(28,36,48,.12)'}"></span>`).join('');
  $('#o1').classList.toggle('hidden', onbStep !== 1); $('#o2').classList.toggle('hidden', onbStep !== 2);
  $('#o-back').style.visibility = onbStep === 1 ? 'hidden' : 'visible';
  $('#o-next').textContent = onbStep === 1 ? t('next') : t('see_matches');
  const goals = [['lean','🔥'],['muscle','💪'],['strength','🏋️'],['health','🧘']];
  $('#o-goals').innerHTML = goals.map(([g, e]) => { const on = p.goal === g; return `<button type="button" class="sq ${on ? '' : 'glass'}" data-goal="${g}" aria-pressed="${on}" style="text-align:left;padding:18px 16px;${on ? 'background:var(--ink);color:#fff;box-shadow:var(--shadow)' : ''}"><div class="between"><span style="font-size:26px">${e}</span><span class="circ" style="width:20px;height:20px;${on ? 'background:#fff' : 'border:1.5px solid var(--ink3)'}">${on ? '<svg width="12" height="12" viewBox="0 0 18 18"><path d="M4 9.5l3.2 3.2L14 5.5" fill="none" stroke="#1C2430" stroke-width="2.8" stroke-linecap="round"/></svg>' : ''}</span></div><div style="font-size:17px;font-weight:500;margin-top:10px">${t('g_' + g)}</div><div style="font-size:12px;opacity:.75;margin-top:4px">${t('g_' + g + '_d')}</div></button>`; }).join('');
  if (p.h) $('#o-h').value = p.h; if (p.w) $('#o-w').value = p.w;
  $('#o-sex').innerHTML = [['f','sex_f'],['m','sex_m'],['x','sex_x']].map(([x, k]) => `<button type="button" class="chip ${p.sex === x ? 'on' : 'off'}" style="flex:1;justify-content:center;padding:12px" data-sex="${x}" aria-pressed="${p.sex === x}">${t(k)}</button>`).join('');
  $('#o-lv').innerHTML = ['beg','int','adv'].map(x => `<button type="button" class="chip ${p.lv === x ? 'on' : 'off'}" style="flex:1;justify-content:center;padding:12px" data-lv="${x}" aria-pressed="${p.lv === x}">${t(x)}</button>`).join('');
  $('#o-days').innerHTML = ['2','3','4','5','6'].map(x => `<button type="button" class="circ ${String(p.days) === x ? '' : 'glass'}" style="width:54px;height:54px;font-size:20px;font-weight:500;${String(p.days) === x ? 'background:var(--ink);color:#fff' : ''}" data-days="${x}" aria-pressed="${String(p.days) === x}">${x}</button>`).join('');
  $('#o-loc').innerHTML = ['gym','home'].map(x => { const on = p.loc === x; return `<button type="button" class="sq row ${on ? '' : 'glass'}" data-loc="${x}" aria-pressed="${on}" style="padding:14px;text-align:left;${on ? 'background:var(--ink);color:#fff' : ''}"><span style="font-size:20px">${x === 'gym' ? '🏋️' : '🏠'}</span><span><b style="font-weight:500">${t(x)}</b><br><span style="font-size:12px;opacity:.7">${t(x + '_d')}</span></span></button>`; }).join('');
};
$('#v-onb').addEventListener('click', e => {
  const b = e.target.closest('[data-goal],[data-lv],[data-days],[data-loc],[data-sex]'); if (!b) return;
  const k = Object.keys(b.dataset).find(x => ['goal','lv','days','loc','sex'].includes(x));
  state.profile = Object.assign(prof(), {[k]: b.dataset[k]}); persist(); render.onb();
});
$('#o-back').addEventListener('click', () => { onbStep = 1; render.onb(); });
$('#o-next').addEventListener('click', () => {
  if (onbStep === 1) { onbStep = 2; return render.onb(); }
  if (!prof().sex) return toast(t('need_sex'));
  state.profile = Object.assign(prof(), {h: +$('#o-h').value || undefined, w: +$('#o-w').value || undefined}); persist();
  matchFrom = 'onb'; go('match');
});

/* ================= matching ================= */
const accents = c => { const m = (c.bg.match(/#[0-9a-f]{6}/gi) || ['#5D7086','#1C2430']); return [m[0] + '99', (m[1] || m[0]) + '66']; };
const domainOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } };
function scorePlans(){
  const p = prof(); const goal = p.goal === 'health' ? 'lean' : p.goal; const out = {};
  for (const [id, P] of Object.entries(PLANS)) { if (P.imported) continue;
    let s = 30 - Math.abs(P.days - +p.days) * 14; if (P.loc.includes(p.loc)) s += 25; else s -= 45; if (P.lv.includes(p.lv)) s += 20; if (P.goal.includes(goal)) s += 20; if (goal === 'lean' && id === 'fatloss') s += 5;
    out[id] = Math.max(5, Math.min(99, Math.round(s))); }
  return out;
}
// gender matters for who you'd want to follow: same-gender creators rank clearly higher (no change for 'prefer not to say')
const creatorPct = (c, sc) => { const s = prof().sex; return Math.max(5, Math.min(99, (sc[c.plan] ?? 50) + (s && s !== 'x' && c.g ? (c.g === s ? 14 : -18) : 0))); };
render.match = () => {
  const sc = scorePlans();
  const list = CREATORS.map(c => ({...c, pct: creatorPct(c, sc)})).sort((a, b) => b.pct - a.pct);
  $('#m-head').textContent = matchFrom === 'onb' ? t('for_you') : t('all_creators');
  $('#m-cards').innerHTML = list.map(c => { const P = PLANS[c.plan], on = state.plan === c.plan && state.follows.includes(c.id), [a1, a2] = accents(c);
    const parts = c.name.split(' '), last = parts.pop();
    return `<article class="mcard ed" style="--acc1:${a1};--acc2:${a2}"><div class="page">
      <div class="row" style="flex-wrap:wrap;gap:8px"><span class="chip" style="background:var(--ember);color:#fff">★ ${t('match', {p: c.pct})}</span><span class="chip gdark">${t('unofficial')}</span></div>
      <h1 class="name">${esc(parts.join(' '))}<b>${esc(last)}</b></h1>
      <div class="role">${esc(c.handle)} · ${esc(L(c.title))}</div>
      <p class="quote">${esc(L(c.why))}</p>
      <div class="facts"><div><small>${t('f_plan')}</small><b>${P.icon} ${esc(L(P.name))}</b></div><div><small>${t('f_days')}</small><b>${t('per_week', {d: P.days})}</b></div><div><small>${t('f_level')}</small><b>${P.lv.map(x => t(x)).join(' / ')}</b></div></div>
      <div style="flex:1;min-height:18px"></div>
      <a class="src" href="${esc(c.off)}" target="_blank" rel="noopener"><span><small>${t('f_official')}</small><b>${esc(L(c.offL) || domainOf(c.off))}</b> <span style="opacity:.55;font-size:13px">· ${esc(domainOf(c.off))}</span></span><span class="arr"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M7 17 17 7M9 7h8v8"/></svg></span></a>
      <div class="row" style="margin-top:14px;gap:10px"><a class="pill frost" style="flex:1;text-align:center;white-space:nowrap;padding-left:10px;padding-right:10px" href="${esc(c.off)}" target="_blank" rel="noopener">${t('visit_site')} ↗</a><button type="button" class="pill ghost" style="flex:1;color:#fff;border-color:rgba(255,255,255,.45)" data-follow="${c.id}" style="white-space:nowrap">${on ? t('following') : t('follow_similar')}</button></div>
    </div></article>`; }).join('');
  const cards = $('#m-cards'); cards.scrollLeft = 0;
  const upd = () => { const i = Math.round(cards.scrollLeft / Math.max(1, cards.clientWidth)); $('#m-pos').textContent = `${i + 1} / ${list.length}`; };
  cards.onscroll = upd; upd();
};
$('#m-back').addEventListener('click', () => { if (matchFrom === 'onb' && !state.onboarded) { onbStep = 2; go('onb'); } else go('home'); });
$('#m-cards').addEventListener('click', e => { const b = e.target.closest('[data-follow]'); if (!b) return; const c = CREATORS.find(x => x.id === b.dataset.follow);
  state.plan = c.plan; state.follows = [c.id]; state.onboarded = true; persist(); toast(t('following') + ' · ' + L(PLANS[c.plan].name)); go('home'); });
document.addEventListener('keydown', e => { if (route === 'match' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { const c = $('#m-cards'); c.scrollBy({left: (e.key === 'ArrowRight' ? 1 : -1) * c.clientWidth, behavior: 'smooth'}); } });

/* ================= home ================= */
let selDate = today();
function weekDates(){ const d = new Date(); const dow = (d.getDay() + 6) % 7; d.setDate(d.getDate() - dow); return [...Array(7)].map((_, i) => { const x = new Date(d); x.setDate(d.getDate() + i); return iso(x); }); }
const estMin = def => Math.max(20, Math.round(def.ex.reduce((a, [, s]) => a + s, 0) * 2.6 / 5) * 5);
render.home = () => {
  const h = new Date().getHours(); const nm = state.user?.name || '';
  $('#h-hello').innerHTML = `${t(h < 12 ? 'hello_m' : h < 18 ? 'hello_a' : 'hello_e')}${LANG === 'zh' ? '，' : ', '}<b>${esc(nm)}</b>!`;
  const td = dayDef(tplForDate(today()));
  $('#h-sub').textContent = td?.ex.length ? t('h_sub_train', {n: L(td.name)}) : t('h_sub_rest');
  $('#h-avatar').textContent = (nm[0] || 'E').toUpperCase();
  const W = UI[LANG].weekday;
  $('#h-week').innerHTML = weekDates().map(ds => { const d = new Date(ds + 'T00:00:00'); const logged = state.logs.some(l => l.date === ds && (l.pct ?? 1) > 0);
    return `<button type="button" class="dchip ${ds === today() ? 'sel' : ''} ${logged ? 'logged' : ''}" data-day="${ds}" aria-label="${ds}"><span class="w">${W[d.getDay()].replace('周', '')}</span><span class="d">${d.getDate()}</span></button>`; }).join('');
  const P = PLANS[state.plan], c = CREATORS.find(x => state.follows.includes(x.id));
  const def = td; const first = def?.ex[0]?.[0];
  $('#h-hero').innerHTML = def?.ex.length ? `<div class="img" style="background-image:url(${IMG[first] || 'assets/hipthrust.jpg'})"></div><div class="ov"></div><div class="in">
      <div class="between"><span style="font-size:15px">${t('today')}</span><span class="meta" style="font-size:11px">${esc((c ? c.name + ' · ' : '') + L(P.name)).toUpperCase()}</span></div>
      <div style="font-size:26px;margin:14px 0 10px">${esc(L(def.name))}</div>
      <div class="row" style="gap:8px"><span class="meta">⏱ ${t('mins', {n: estMin(def)})}</span><span class="meta">${(def.ex.length === 1 && LANG === 'en' ? '1 move' : t('moves', {n: def.ex.length}))}</span></div>
      <div class="between" style="margin-top:34px"><div class="swipe" id="h-swipe" role="button" tabindex="0" aria-label="${t('swipe')}"><span class="knob"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span><span>${t('swipe')}</span></div>${b3d(first)}</div></div>`
    : `<div class="ov" style="background:linear-gradient(135deg,#5D7086,#2E3B4C)"></div><div class="in"><div style="font-size:15px">${t('today')}</div><div style="font-size:26px;margin:14px 0 6px">${t('rest_day')}</div><p style="opacity:.8;font-size:14px;margin:0">${t('rest_day_d')}</p></div>`;
  const sw = $('#h-swipe'); if (sw) bindSwipe(sw, () => { selDate = today(); go('workout'); });
  const sc = scorePlans();
  const tiles = CREATORS.map(c => ({...c, pct: creatorPct(c, sc)})).sort((a, b) => b.pct - a.pct).map(c => { const [a1] = accents(c), parts = c.name.split(' '), last = parts.pop();
    return `<button type="button" class="tile sq ed2" data-creator="${c.id}" style="--acc1:${a1.slice(0, 7)}"><span class="meta" style="align-self:flex-start;margin-top:6px">${t('match', {p: c.pct})}</span><span><span class="nm">${esc(parts.join(' '))}<b>${esc(last)}</b></span><span style="display:block;font-size:12px;opacity:.75;margin-top:6px">${esc(L(PLANS[c.plan].name))}</span><span class="dm" style="display:block;margin-top:8px">↗ ${esc(domainOf(c.off))}</span></span></button>`; });
  const imp = state.imports.map(im => `<button type="button" class="tile sq" data-imp="${im.id}"><span class="grad" style="background:linear-gradient(160deg,#AEBBCB,#4E5F73)"></span><span class="ini">📥</span><span class="scrim"></span><span class="meta m">${t('imp_mine')}</span><span class="txt"><b style="display:block;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(im.creator || im.name)}</b><span style="font-size:12px;opacity:.8">${esc(im.name)}</span></span></button>`);
  const add = `<button type="button" class="tile sq glass" data-go="import" style="color:var(--ink);display:flex;flex-direction:column;justify-content:center;align-items:center;gap:8px;text-align:center"><span class="circ" style="background:var(--ink);color:#fff;font-size:22px">＋</span><b style="font-weight:600">${t('imp_entry')}</b><span class="mut3">${t('imp_entry_d')}</span></button>`;
  $('#h-rail').innerHTML = [...imp, ...tiles, add].join('');
  const moves = ['侧平举','罗马尼亚硬举','臀推','上斜哑铃卧推或俯卧撑','侧平板支撑','死虫式'];
  $('#h-moves').innerHTML = moves.map(n => `<button type="button" class="tile sq photo" style="flex-basis:170px;height:170px" data-demo="${esc(n)}"><span class="img" style="background-image:url(${IMG[n] || ''});${IMG[n] ? '' : 'background:linear-gradient(160deg,#AEBBCB,#5D7086)'}"></span><span class="scrim"></span><span class="meta m">3D · ${esc(EX[n].f.map(f => L(FOCUS[f])).join(' · '))}</span><span class="txt"><b style="font-weight:600">${esc(exName(n))}</b></span></button>`).join('');
};
$('#h-week').addEventListener('click', e => { const b = e.target.closest('[data-day]'); if (!b) return; selDate = b.dataset.day; go('workout'); });
$('#h-rail').addEventListener('click', e => { const c = e.target.closest('[data-creator]'); if (c) { matchFrom = 'home'; go('match'); requestAnimationFrame(() => { const list = $$('#m-cards .mcard'); const i = [...list].findIndex(x => x.querySelector(`[data-follow="${c.dataset.creator}"]`)); if (i > 0) $('#m-cards').scrollLeft = i * $('#m-cards').clientWidth; }); }
  const im = e.target.closest('[data-imp]'); if (im) { state.plan = 'imp_' + im.dataset.imp; state.follows = []; persist(); toast(t('following') + ' · ' + L(PLANS[state.plan].name)); render.home(); } });
function bindSwipe(el, done){
  const knob = el.querySelector('.knob'); let x0 = null, dx = 0; const max = () => el.clientWidth - 56;
  el.addEventListener('pointerdown', e => { x0 = e.clientX; el.setPointerCapture(e.pointerId); knob.style.transition = 'none'; });
  el.addEventListener('pointermove', e => { if (x0 == null) return; dx = Math.max(0, Math.min(max(), e.clientX - x0)); knob.style.transform = `translateX(${dx}px)`; });
  el.addEventListener('pointerup', () => { knob.style.transition = ''; if (dx > max() * 0.6 || dx < 4) { knob.style.transform = `translateX(${max()}px)`; setTimeout(done, 180); } else knob.style.transform = ''; x0 = null; dx = 0; });
  el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); done(); } });
}

/* ================= workout ================= */
let cur = [], curTpl = null, timerStart = Date.now(), timerInt = null;
const completion = exs => { let total = 0, done = 0; exs.forEach(ex => ex.sets.forEach(s => { if (s.planned) { total++; if (s.done) done++; } })); return {total, done, pct: total ? Math.round(done / total * 100) : null}; };
render.workout = (o) => {
  if (o.keep && curTpl) return renderSession();
  curTpl = tplForDate(selDate);
  const P = PLANS[state.plan], seen = new Set();
  const days = P.week.map((k, i) => [k, i]).filter(([k]) => k !== 'rest' && !seen.has(k) && seen.add(k));
  if (!dayDef(curTpl)?.ex.length && days.length) curTpl = state.plan + ':' + days[0][0];
  $('#k-days').innerHTML = days.map(([k]) => `<button type="button" class="chip ${state.plan + ':' + k === curTpl ? 'on' : 'off'}" data-tpl="${state.plan}:${k}">${esc(L(dayDef(state.plan + ':' + k).name))}</button>`).join('');
  loadSession(); timerStart = Date.now(); clearInterval(timerInt); timerInt = setInterval(tick, 1000); tick();
};
function tick(){ if (route !== 'workout') return; const s = Math.floor((Date.now() - timerStart) / 1000); $('#k-timer').textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }
$('#k-days').addEventListener('click', e => { const b = e.target.closest('[data-tpl]'); if (!b) return; curTpl = b.dataset.tpl; $$('#k-days .chip').forEach(c => c.className = 'chip ' + (c.dataset.tpl === curTpl ? 'on' : 'off')); loadSession(); });
function loadSession(){
  const T = dayDef(curTpl) || REST;
  $('#k-title').textContent = L(T.name);
  $('#k-date').textContent = selDate === today() ? new Date().toLocaleDateString(LANG === 'zh' ? 'zh-CN' : 'en-GB', {weekday:'long', day:'numeric', month:'short'}) : selDate;
  const existing = state.logs.find(l => l.date === selDate && l.tpl === curTpl);
  const prev = state.logs.filter(l => l.tpl === curTpl && l.date < selDate).sort((a, b) => b.date.localeCompare(a.date))[0];
  $('#k-note').value = existing?.note || '';
  cur = T.ex.map(([name, sets, target]) => { const old = existing?.exercises.find(x => x.name === name) || prev?.exercises.find(x => x.name === name);
    return {name, target: String(target), custom: false, last: prev?.exercises.find(x => x.name === name)?.sets.map(s => +s.kg || 0).reduce((a, b) => Math.max(a, b), 0) || 0,
      sets: [...Array(sets)].map((_, k) => { const s = old?.sets[k]; return {kg: s ? s.kg : '', reps: existing && s ? s.reps : '', done: !!(existing && s && s.done), planned: true}; })}; });
  if (existing) existing.exercises.filter(x => x.custom).forEach(x => cur.push(JSON.parse(JSON.stringify(x))));
  renderSession();
}
function ringSvg(p, size=84, stroke=8, color='#5D7086'){ const r = (size - stroke) / 2, c = 2 * Math.PI * r; return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="rgba(28,36,48,.08)" stroke-width="${stroke}"/><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - (p || 0) / 100)}" style="transition:stroke-dashoffset .4s"/></svg>`; }
function updProgress(){ const c = completion(cur); const kg = cur.reduce((a, ex) => a + ex.sets.filter(s => s.done).reduce((b, s) => b + (+s.kg || 0) * (+s.reps || 0), 0), 0);
  $('#k-ring').innerHTML = ringSvg(c.pct); $('#k-pct').innerHTML = c.total ? esc(t('done_pct', {p: c.pct})).replace(c.pct + '%', `<b style="font-weight:700">${c.pct}%</b>`) : '—';
  $('#k-sub').textContent = c.total ? t('sets_lifted', {a: c.done, b: c.total, kg: kg.toLocaleString()}) : ''; }
function renderSession(){
  $('#k-list').innerHTML = cur.map((ex, ei) => { const img = IMG[ex.name], done = ex.sets.length && ex.sets.every(s => s.done); const firstOpen = ex.sets.findIndex(s => !s.done);
    return `<div class="glass sq excard ${done ? 'done' : ''}">
      <div class="head">${img ? `<div class="img" style="background-image:url(${img})"></div>` : `<div class="img" style="background:linear-gradient(135deg,#8FA3BA,#2E3B4C)"></div>`}<div class="ov"></div>
        <div class="in"><div class="between"><div style="min-width:0"><div style="font-size:20px;font-weight:500">${esc(exName(ex.name))}</div><div style="font-size:12px;opacity:.85">${ex.custom ? '' : t('target', {s: ex.sets.filter(s => s.planned).length, r: esc(tgt(ex.target))})}${ex.last ? ' · ' + t('last', {kg: ex.last}) : ''}</div></div><span style="font-size:28px;font-weight:200">${String(ei + 1).padStart(2, '0')}</span></div>
        <div>${EX[ex.name] ? b3d(ex.name) : ''}</div></div></div>
      <div style="padding:6px 14px 12px">${ex.sets.map((s, si) => `<div class="setrow"><span class="n">${s.planned ? si + 1 : '+'}</span>
        <label class="unit ${si === firstOpen ? 'now' : ''}"><input type="number" inputmode="decimal" min="0" step="0.5" data-ei="${ei}" data-si="${si}" data-k="kg" value="${esc(s.kg)}" aria-label="${esc(exName(ex.name))} set ${si + 1} kg"><span>${t('kg')}</span></label>
        <label class="unit ${si === firstOpen ? 'now' : ''}"><input type="number" inputmode="numeric" min="0" data-ei="${ei}" data-si="${si}" data-k="reps" value="${esc(s.reps)}" aria-label="${esc(exName(ex.name))} set ${si + 1} ${t('reps')}"><span>${t('reps')}</span></label>
        <input type="checkbox" class="dot" data-ei="${ei}" data-si="${si}" data-k="done" ${s.done ? 'checked' : ''} aria-label="${esc(exName(ex.name))} set ${si + 1} done"></div>`).join('')}
        <div class="between" style="margin-top:6px"><button type="button" class="linkbtn" data-addset="${ei}">${t('add_set')}</button><button type="button" class="linkbtn" data-remove="${ei}">${t('remove')}</button></div></div></div>`; }).join('') || `<div class="glass card sq" style="margin-top:14px">${t('rest_day_d')}</div>`;
  updProgress();
}
$('#k-list').addEventListener('input', e => { const x = e.target; if (x.dataset.k === 'kg' || x.dataset.k === 'reps') cur[+x.dataset.ei].sets[+x.dataset.si][x.dataset.k] = x.value; });
$('#k-list').addEventListener('change', e => { const x = e.target; if (x.dataset.k !== 'done') return; const ex = cur[+x.dataset.ei], s = ex.sets[+x.dataset.si]; s.done = x.checked; updProgress();
  x.closest('.excard').classList.toggle('done', ex.sets.every(z => z.done));
  if (x.checked) { const nxt = findNext(+x.dataset.ei, +x.dataset.si); if (nxt) openRest(nxt); } });
$('#k-list').addEventListener('click', e => { const a = e.target.closest('[data-addset]'), r = e.target.closest('[data-remove]');
  if (a) { const ex = cur[+a.dataset.addset]; const last = ex.sets[ex.sets.length - 1]; ex.sets.push({kg: last?.kg || '', reps: '', done: false, planned: false}); renderSession(); }
  if (r) { cur.splice(+r.dataset.remove, 1); renderSession(); } });
function findNext(ei, si){ for (let i = ei; i < cur.length; i++) for (let j = i === ei ? si + 1 : 0; j < cur[i].sets.length; j++) if (!cur[i].sets[j].done) return {ex: cur[i], s: cur[i].sets[j], si: j}; return null; }
$('#k-add').addEventListener('click', () => { const n = $('#k-custom').value.trim(); if (!n) return; const key = matchEx(n) || n; cur.push({name: key, target: '', custom: true, sets: [0, 1, 2].map(() => ({kg: '', reps: '', done: false, planned: false}))}); $('#k-custom').value = ''; renderSession(); });
$('#k-save').addEventListener('click', () => {
  const c = completion(cur);
  const entry = {id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), date: selDate, tpl: curTpl, note: $('#k-note').value.trim(), total: c.total, done: c.done, pct: c.pct, mins: Math.round((Date.now() - timerStart) / 60000),
    exercises: cur.map(ex => ({name: ex.name, target: ex.target, custom: ex.custom, sets: ex.sets.map(s => ({kg: s.kg, reps: s.reps, done: s.done, planned: s.planned}))}))};
  state.logs = state.logs.filter(l => !(l.date === selDate && l.tpl === curTpl)).concat(entry).sort((a, b) => a.date.localeCompare(b.date));
  persist(); toast(c.total ? t('saved', {p: c.pct}) : t('saved0')); go('home');
});

/* rest timer */
let restLeft = 0, restTotal = 0, restInt = null;
function openRest(nxt){
  restTotal = restLeft = state.restSec; $('#rest').classList.remove('hidden');
  $('#r-next').textContent = `${exName(nxt.ex.name)} · ${LANG === 'zh' ? '第 ' + (nxt.si + 1) + ' 组' : 'Set ' + (nxt.si + 1)}`;
  $('#r-nextkg').textContent = nxt.s.kg ? `${nxt.s.kg} kg × ${tgt(nxt.ex.target) || '—'}` : tgt(nxt.ex.target);
  clearInterval(restInt); restInt = setInterval(() => { restLeft--; drawRest(); if (restLeft <= 0) { endRest(true); } }, 1000); drawRest();
}
function drawRest(){ const p = Math.max(0, restLeft) / restTotal, R = 120, C = 2 * Math.PI * R; const mm = String(Math.floor(Math.max(0, restLeft) / 60)).padStart(2, '0'), ss = String(Math.max(0, restLeft) % 60).padStart(2, '0');
  $('#r-ring').innerHTML = `<svg width="260" height="260" viewBox="0 0 260 260" style="transform:rotate(-90deg)"><circle cx="130" cy="130" r="${R}" fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.14)" stroke-width="10"/><circle cx="130" cy="130" r="${R}" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - p)}" style="transition:stroke-dashoffset 1s linear"/></svg><div style="position:absolute;inset:0;display:grid;place-items:center;text-align:center"><div><div style="font-size:68px;font-weight:200;letter-spacing:-.04em;font-variant-numeric:tabular-nums">${mm}:${ss}</div><div style="opacity:.7">${t('of', {t: `${String(Math.floor(restTotal / 60)).padStart(2, '0')}:${String(restTotal % 60).padStart(2, '0')}`})}</div></div></div>`; }
function endRest(ring){ clearInterval(restInt); $('#rest').classList.add('hidden'); if (ring) { try { navigator.vibrate?.([200, 100, 200]); } catch (e) {} try { const a = new (window.AudioContext || window.webkitAudioContext)(); const o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); o.frequency.value = 880; g.gain.value = 0.08; o.start(); o.stop(a.currentTime + 0.25); } catch (e) {} } }
$('#r-minus').addEventListener('click', () => { restLeft = Math.max(5, restLeft - 15); drawRest(); });
$('#r-plus').addEventListener('click', () => { restLeft += 15; restTotal = Math.max(restTotal, restLeft); drawRest(); });
$('#r-skip').addEventListener('click', () => endRest(false));

/* ================= library ================= */
let libFilter = 'all', pickMode = false;
const MUSCLES = ['all','glutes','legs','shoulders','back','chest','arms','core'];
function equipOf(n){ const e = EX[n].eq || {}; const a = []; if (e.bb) a.push(LANG === 'zh' ? '杠铃' : 'barbell'); if (e.db) a.push(LANG === 'zh' ? '哑铃' : 'dumbbells'); if (e.cable) a.push(LANG === 'zh' ? '绳索' : 'cable'); if (e.pulldown) a.push(LANG === 'zh' ? '下拉器械' : 'machine'); if (e.bench) a.push(LANG === 'zh' ? '凳子' : 'bench'); if (e.band) a.push(LANG === 'zh' ? '弹力带' : 'band'); if (!a.length) a.push(LANG === 'zh' ? '徒手' : 'bodyweight'); return a.join(' + '); }
function libRows(list, mode){ return list.map((n, i) => `<div class="row" style="padding:10px 12px;${i ? 'border-top:1px solid var(--line)' : ''}">
    <span class="sq" style="width:56px;height:56px;flex:none;display:grid;place-items:center;color:#fff;font-weight:600;background:${IMG[n] ? `url(${IMG[n]}) center/cover` : 'linear-gradient(160deg,#AEBBCB,#6C7C90)'}">${IMG[n] ? '' : String(i + 1).padStart(2, '0')}</span>
    <span style="flex:1;min-width:0"><b style="display:block;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(exName(n))}</b><span class="mut3" style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${EX[n].f.map(f => L(FOCUS[f])).join(' · ')} · ${equipOf(n)}</span></span>
    ${mode === 'pick' ? `<button type="button" class="pill sm solid" data-pick="${esc(n)}">＋</button>` : b3d(n, '3D')}</div>`).join(''); }
render.library = () => {
  $('#l-filters').innerHTML = MUSCLES.map(m => `<button type="button" class="chip ${libFilter === m ? 'on' : 'off'}" data-mf="${m}">${m === 'all' ? t('all') : L(FOCUS[m])}</button>`).join('');
  const q = $('#l-q').value.trim().toLowerCase();
  const list = Object.keys(EX).filter(n => (libFilter === 'all' || EX[n].f.includes(libFilter) || (libFilter === 'legs' && EX[n].f.includes('ham'))) && (!q || n.includes(q) || EX[n].en.toLowerCase().includes(q) || EX[n].f.some(f => L(FOCUS[f]).toLowerCase().includes(q))));
  $('#l-count').textContent = t('l_count', {n: list.length});
  $('#l-list').innerHTML = libRows(list);
};
$('#l-filters').addEventListener('click', e => { const b = e.target.closest('[data-mf]'); if (b) { libFilter = b.dataset.mf; render.library(); } });
$('#l-q').addEventListener('input', () => render.library());

/* ================= progress ================= */
let range = 'month', chartEx = null;
const e1rm = (kg, reps) => kg * (1 + reps / 30);
function prs(){ const m = {};
  for (const l of state.logs) for (const ex of l.exercises) for (const s of ex.sets) { const kg = +s.kg, r = +s.reps; if (!kg || !r) continue; const v = e1rm(kg, r); if (!m[ex.name] || v > m[ex.name].v) m[ex.name] = {v, kg, r, date: l.date}; }
  return m; }
render.progress = () => {
  $('#p-range').innerHTML = [['week','r_week'],['month','r_month'],['3m','r_3m'],['all','r_all']].map(([k, l]) => `<button type="button" data-range="${k}" aria-pressed="${range === k}">${t(l)}</button>`).join('');
  const days = {week: 7, month: 30, '3m': 91, all: 99999}[range]; const cut = addDays(today(), -days + 1);
  const logs = state.logs.filter(l => l.date >= cut && (dayDef(l.tpl)?.ex.length ?? 1)); const sc = logs.filter(l => l.pct != null);
  const avg = sc.length ? Math.round(sc.reduce((a, l) => a + l.pct, 0) / sc.length) : null;
  const ms = state.measures.filter(m => m.date >= cut); const dlt = k => { const v = ms.filter(m => m[k] != null); return v.length >= 2 ? (v[v.length - 1][k] - v[0][k]) : null; };
  const f = v => v == null ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1);
  $('#p-stats').innerHTML = [[logs.length, t('s_workouts')], [avg != null ? avg + '%' : '—', t('s_avg')], [f(dlt('weight')), t('s_weight')], [f(dlt('waist')), t('s_waist')]].map(([k, l], i) => `<div style="padding:14px 10px;${i ? 'border-left:1px solid var(--line)' : ''}"><div style="font-size:22px;font-weight:300">${k}</div><div class="mut3">${l}</div></div>`).join('');
  const P = prs(); const names = Object.keys(P).sort((a, b) => P[b].v - P[a].v);
  if (!chartEx || !P[chartEx]) chartEx = names[0];
  if (chartEx) { const pts = state.logs.filter(l => l.date >= cut).map(l => { let best = 0; for (const ex of l.exercises) if (ex.name === chartEx) for (const s of ex.sets) if (+s.kg && +s.reps) best = Math.max(best, e1rm(+s.kg, +s.reps)); return best; }).filter(Boolean).slice(-10);
    const mx = Math.max(...pts, 1), mn = Math.min(...pts) * 0.85; const W = 320, H = 110, bw = Math.min(28, W / Math.max(pts.length, 1) - 8);
    const bars = pts.map((v, i) => { const h = Math.max(6, (v - mn) / (mx - mn || 1) * (H - 10)); const x = i * (W / pts.length) + (W / pts.length - bw) / 2; return `<rect x="${x}" y="${H - h}" width="${bw}" height="${h}" fill="${i === pts.length - 1 ? '#1C2430' : '#5D7086'}" fill-opacity="${i === pts.length - 1 ? 1 : .35}"/>`; }).join('');
    const isNew = P[chartEx].date >= addDays(today(), -7);
    $('#p-chart').innerHTML = `<div class="between"><div><div class="mut3">${esc(exName(chartEx))} · ${t('e1rm')}</div><div style="font-size:30px;font-weight:300"><b style="font-weight:700">${Math.round(P[chartEx].v)}</b> kg</div></div>${isNew ? `<span class="chip" style="background:var(--ember);color:#fff">${t('new_pr')}</span>` : ''}</div>
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;margin-top:10px" role="img" aria-label="${t('chart_pick')}">${bars}<line x1="0" x2="${W}" y1="${H - .5}" y2="${H - .5}" stroke="#1C2430" stroke-opacity=".15"/></svg>
      <div class="chips" style="margin-top:10px">${names.slice(0, 8).map(n => `<button type="button" class="chip ${n === chartEx ? 'on' : 'off'}" data-chart="${esc(n)}">${esc(exName(n))}</button>`).join('')}</div>`;
  } else $('#p-chart').innerHTML = `<p class="mut" style="margin:0">${t('no_pr')}</p>`;
  $('#p-pr').innerHTML = names.length ? `<table class="tbl"><thead><tr><th>${t('ex')}</th><th>${t('best')}</th><th style="text-align:right">${t('date')}</th></tr></thead><tbody>${names.slice(0, 12).map(n => `<tr><td>${esc(exName(n))}${P[n].date >= addDays(today(), -7) ? ' <span style="color:var(--ember)">●</span>' : ''}</td><td style="font-weight:600;white-space:nowrap">${P[n].kg} kg × ${P[n].r}</td><td class="mut3" style="text-align:right">${P[n].date.slice(5).replace('-', '/')}</td></tr>`).join('')}</tbody></table>` : `<p class="mut" style="padding:14px;margin:0">${t('no_pr')}</p>`;
  $('#m-date').value = $('#m-date').value || today();
  const rows = [...state.measures].sort((a, b) => b.date.localeCompare(a.date)), v = x => x == null ? '—' : x;
  $('#m-table').innerHTML = rows.length ? `<table class="tbl"><thead><tr><th>${t('date')}</th><th>${t('s_weight')}</th><th>${t('s_waist')}</th><th>${LANG === 'zh' ? '肩宽' : 'Shoulders'}</th><th>${LANG === 'zh' ? '体脂' : 'BF%'}</th></tr></thead><tbody>${rows.map(m => `<tr><td>${esc(m.date)}</td><td>${v(m.weight)}</td><td>${v(m.waist)}</td><td>${v(m.shoulder)}</td><td>${v(m.bf)}</td></tr>`).join('')}</tbody></table>` : '';
  const hist = [...state.logs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);
  $('#p-hist').innerHTML = hist.length ? hist.map(l => { const T = dayDef(l.tpl); const [p] = l.tpl.split(':');
    return `<div class="glass card sq" style="margin-bottom:10px"><div class="between"><div><b style="font-weight:500">${esc(T ? L(T.name) : l.tpl)}</b><div class="mut3">${esc(l.date)} · ${esc(L(PLANS[p]?.name) || '')}</div></div><b>${l.pct != null ? l.pct + '%' : ''}</b></div>
      ${l.pct != null ? `<div style="height:5px;background:rgba(28,36,48,.08);margin:8px 0"><div style="height:100%;width:${l.pct}%;background:var(--slate)"></div></div>` : ''}
      <div class="mut3">${l.exercises.map(ex => { const s = ex.sets.filter(x => x.kg || x.reps).map(x => `${x.kg || '-'}×${x.reps || '-'}`).join(' '); return s ? `${esc(exName(ex.name))} ${esc(s)}` : ''; }).filter(Boolean).join(' · ')}</div>
      ${l.note ? `<div class="mut3" style="margin-top:4px">“${esc(l.note)}”</div>` : ''}
      <div style="text-align:right"><button type="button" class="linkbtn" data-del="${esc(l.id)}">${t('del')}</button></div></div>`; }).join('') : `<p class="mut">${t('no_hist')}</p>`;
};
$('#p-range').addEventListener('click', e => { const b = e.target.closest('[data-range]'); if (b) { range = b.dataset.range; render.progress(); } });
$('#p-chart').addEventListener('click', e => { const b = e.target.closest('[data-chart]'); if (b) { chartEx = b.dataset.chart; render.progress(); } });
$('#p-hist').addEventListener('click', e => { const b = e.target.closest('[data-del]'); if (!b) return; if (b.dataset.armed) { state.logs = state.logs.filter(l => l.id !== b.dataset.del); persist(); render.progress(); } else { b.dataset.armed = 1; b.textContent = t('del_confirm'); b.style.color = 'var(--danger)'; } });
$('#m-save').addEventListener('click', () => { const n = id => { const v = $(id).value; return v === '' ? null : Number(v); };
  const m = {date: $('#m-date').value || today(), weight: n('#m-weight'), waist: n('#m-waist'), shoulder: n('#m-shoulder'), bf: n('#m-bf')};
  if ([m.weight, m.waist, m.shoulder, m.bf].every(x => x == null)) return toast(t('need_one'));
  state.measures = state.measures.filter(x => x.date !== m.date).concat(m).sort((a, b) => a.date.localeCompare(b.date)); persist();
  ['#m-weight','#m-waist','#m-shoulder','#m-bf'].forEach(id => $(id).value = ''); toast(t('saved0')); render.progress(); });

/* ================= profile ================= */
function streaks(){ const days = new Set(state.logs.filter(l => (l.pct ?? 1) > 0).map(l => l.date)); let cur = 0, d = today(); if (!days.has(d)) d = addDays(d, -1); while (days.has(d)) { cur++; d = addDays(d, -1); }
  const sorted = [...days].sort(); let best = 0, run = 0, prev = null; for (const x of sorted) { run = prev && addDays(prev, 1) === x ? run + 1 : 1; best = Math.max(best, run); prev = x; } return {cur, best: Math.max(best, cur), days}; }
render.profile = () => {
  const u = state.user || {}; const p = prof(); const P = PLANS[state.plan]; const c = CREATORS.find(x => state.follows.includes(x.id));
  $('#pf-av').textContent = (u.name || 'E')[0].toUpperCase(); $('#pf-name').textContent = u.name || ''; $('#pf-name').title = u.email || '';
  $('#pf-goal').textContent = [p.sex && p.sex !== 'x' ? t('sex_' + p.sex) : '', t('g_' + (p.goal || 'lean')), t(p.lv || 'beg')].filter(Boolean).join(' · ');
  $('#pf-plan').textContent = t('following_plan', {n: (c ? c.name + ' · ' : '') + L(P.name)});
  const s = streaks(); const W1 = UI[LANG].wd1;
  $('#pf-streak').innerHTML = `<div class="between"><div><h1 class="hero" style="color:#fff;margin:0">${(s.cur === 1 && LANG === 'en' ? '1 day' : t('streak_days', {n: s.cur}))}</h1><div style="opacity:.7;font-size:12px">${t('streak_lbl', {b: s.best})}</div></div><span class="circ" style="width:56px;height:56px;background:var(--ember);font-size:24px">🔥</span></div>
    <div class="between" style="margin-top:14px">${weekDates().map(ds => { const d = new Date(ds + 'T00:00:00'); const on = s.days.has(ds), td = ds === today();
      return `<span style="display:flex;flex-direction:column;align-items:center;gap:6px"><span class="sdot ${on ? 'on' : td ? 'today' : ''}">${on ? '<svg width="13" height="13" viewBox="0 0 18 18"><path d="M4 9.5l3.2 3.2L14 5.5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>' : ''}</span><span style="font-size:11px;opacity:.7">${W1[d.getDay()]}</span></span>`; }).join('')}</div>`;
  const month = state.logs.filter(l => l.date >= addDays(today(), -29)).length;
  const B = [['🔥', 'b_streak7', s.best >= 7], ['🏁', 'b_first', state.logs.length > 0], ['💯', 'b_full', state.logs.some(l => l.pct === 100)], ['🗓️', 'b_month', month >= 12]];
  $('#pf-bcount').textContent = `${B.filter(b => b[2]).length} / ${B.length}`;
  $('#pf-badges').innerHTML = B.map(([e, k, on]) => `<div class="badge glass sq ${on ? '' : 'lock'}"><span style="font-size:26px">${e}</span><span>${t(k)}</span></div>`).join('');
  const rows = [['lang', t('st_lang'), LANG === 'zh' ? '中文' : 'English'], ['rest', t('st_rest'), state.restSec + 's'], ['editor', t('st_editor'), ''], ['import', t('imp_entry'), ''], ['community', t('st_community'), ''], ['avatar', t('st_avatar'), ''], ['backup', t('st_backup'), ''], ['signout', t('st_signout'), ''], ['delete', t('st_delete'), '']];
  $('#pf-settings').innerHTML = rows.map(([k, l, v], i) => `<button type="button" class="row" data-set="${k}" style="width:100%;padding:15px 16px;text-align:left;${i ? 'border-top:1px solid var(--line)' : ''}"><span style="flex:1">${l}</span><span class="mut3">${v}</span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8C96A5" stroke-width="2" stroke-linecap="round"><path d="m9 18 6-6-6-6"/></svg></button>`).join('');
  $('#io').value = JSON.stringify(state, null, 2);
  $('#pf-ver').textContent = 'Fit Tracker ' + (window.APP_VERSION || 'dev');
};
$('#pf-settings').addEventListener('click', e => { const b = e.target.closest('[data-set]'); if (!b) return; const k = b.dataset.set;
  if (k === 'lang') setLang(LANG === 'zh' ? 'en' : 'zh');
  else if (k === 'rest') { const opts = [60, 90, 120, 180]; state.restSec = opts[(opts.indexOf(state.restSec) + 1) % opts.length]; persist(); render.profile(); }
  else if (k === 'backup') $('#pf-backup').classList.toggle('hidden');
  else if (k === 'signout') { if (b.dataset.armed) signOut(); else { b.dataset.armed = 1; b.querySelector('span').textContent = t('signout_confirm'); } }
  else if (k === 'delete') { if (b.dataset.armed) deleteAccount(); else { b.dataset.armed = 1; const sp = b.querySelector('span'); sp.textContent = t('delete_confirm'); sp.style.color = 'var(--danger)'; } }
  else if (k === 'avatar') openAvatar(false);
  else go(k); });
$('#io-copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('#io').value); toast(t('copied')); } catch (e) { $('#io').select(); toast(t('sel_copy')); } });
$('#io-import').addEventListener('click', () => { try { const d = JSON.parse($('#io').value); if (!Array.isArray(d.logs)) throw 0; const u = state.user; state = normalize(d); state.user = u; persist(); toast(t('imported')); go('profile'); } catch (e) { toast(t('bad_json')); } });

/* ================= community / share ================= */
let shareText = '';
render.community = () => {
  const l = [...state.logs].sort((a, b) => b.date.localeCompare(a.date))[0];
  if (!l) { $('#c-card').innerHTML = `<div class="glass card sq" style="margin-top:14px">${t('c_none')}</div>`; shareText = ''; return; }
  const T = dayDef(l.tpl); const vol = l.exercises.reduce((a, ex) => a + ex.sets.filter(s => s.done).reduce((b, s) => b + (+s.kg || 0) * (+s.reps || 0), 0), 0);
  const top = l.exercises.find(ex => IMG[ex.name])?.name;
  $('#c-card').innerHTML = `<div class="glass sq" style="margin-top:14px;overflow:hidden"><div class="photo" style="height:190px"><div class="img" style="background-image:url(${IMG[top] || 'assets/lateral.jpg'})"></div><div class="ov"></div><div class="in"><span class="meta">${esc(state.user?.name || '')} · ${esc(l.date)}</span></div></div>
    <div style="padding:14px"><b style="font-weight:500">${esc(T ? L(T.name) : '')} 💪</b>
    <div class="sq" style="display:grid;grid-template-columns:repeat(3,1fr);border:1px solid rgba(28,36,48,.1);margin-top:10px">${[[l.mins ? l.mins + '′' : '—', LANG === 'zh' ? '时长' : 'Time'], [(l.pct ?? '—') + '%', LANG === 'zh' ? '完成度' : 'Done'], [vol.toLocaleString(), LANG === 'zh' ? 'kg 总量' : 'kg total']].map(([k, x], i) => `<div style="padding:8px 12px;${i ? 'border-left:1px solid rgba(28,36,48,.1)' : ''}"><b>${k}</b><div class="mut3">${x}</div></div>`).join('')}</div></div></div>`;
  shareText = `${T ? L(T.name) : ''} ✅ ${l.pct ?? ''}% · ${vol.toLocaleString()} kg · ${l.exercises.map(ex => exName(ex.name)).slice(0, 4).join(', ')}`;
};
$('#c-copy').addEventListener('click', async () => { if (!shareText) return; try { await navigator.clipboard.writeText(shareText); toast(t('copied')); } catch (e) { toast(shareText); } });

/* ================= editor ================= */
let edPlan = null, edDay = null, edEx = [], edName = '';
render.editor = () => {
  edPlan = state.plan; const P = PLANS[edPlan], seen = new Set(); const days = P.week.filter(k => k !== 'rest' && !seen.has(k) && seen.add(k));
  if (!edDay || !days.includes(edDay)) edDay = days[0];
  $('#e-sub').textContent = L(P.name);
  $('#e-days').innerHTML = days.map(k => `<button type="button" class="chip ${k === edDay ? 'on' : 'off'}" data-eday="${k}">${esc(L(dayDef(edPlan + ':' + k).name))}</button>`).join('');
  const def = dayDef(edPlan + ':' + edDay); edEx = def.ex.map(x => [...x]); edName = L(def.name); $('#e-name').value = edName; drawEditor();
};
function drawEditor(){
  $('#e-table').innerHTML = `<table class="tbl"><thead><tr><th>${t('ex')}</th><th>${t('e_sets')}</th><th>${t('e_reps')}</th><th></th></tr></thead><tbody>${edEx.map(([n, s, r], i) => `<tr>
    <td style="padding-right:4px"><div class="row" style="gap:6px"><span style="display:flex;flex-direction:column"><button type="button" data-up="${i}" aria-label="Move up" style="line-height:1;color:var(--ink3)">▲</button><button type="button" data-dn="${i}" aria-label="Move down" style="line-height:1;color:var(--ink3)">▼</button></span><span>${esc(exName(n))}</span></div></td>
    <td><span class="stepper"><button type="button" data-sm="${i}" aria-label="Fewer sets">−</button><span>${s}</span><button type="button" data-sp="${i}" aria-label="More sets">+</button></span></td>
    <td><input value="${esc(r)}" data-reps="${i}" style="width:64px;padding:7px 8px;font-weight:600" aria-label="Reps"></td>
    <td><button type="button" data-del="${i}" aria-label="Remove" style="color:var(--danger)">✕</button></td></tr>`).join('')}</tbody></table>`;
  const count = {}; const P = PLANS[edPlan]; for (const k of P.week) { if (k === 'rest') continue; const ex = k === edDay ? edEx : dayDef(edPlan + ':' + k).ex; for (const [n, s] of ex) for (const f of (EX[n]?.f || [])) count[f] = (count[f] || 0) + s; }
  const over = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
  $('#e-tip').classList.toggle('hidden', !(over && over[1] > 20)); if (over) $('#e-tip').textContent = '⚠ ' + t('e_tip', {n: over[1], m: L(FOCUS[over[0]])});
}
$('#e-days').addEventListener('click', e => { const b = e.target.closest('[data-eday]'); if (b) { edDay = b.dataset.eday; render.editor(); } });
$('#e-table').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.sm) edEx[+d.sm][1] = Math.max(1, edEx[+d.sm][1] - 1); if (d.sp) edEx[+d.sp][1] = Math.min(10, edEx[+d.sp][1] + 1);
  if (d.del) edEx.splice(+d.del, 1); if (d.up && +d.up > 0) [edEx[+d.up - 1], edEx[+d.up]] = [edEx[+d.up], edEx[+d.up - 1]]; if (d.dn && +d.dn < edEx.length - 1) [edEx[+d.dn + 1], edEx[+d.dn]] = [edEx[+d.dn], edEx[+d.dn + 1]];
  drawEditor(); });
$('#e-table').addEventListener('input', e => { const x = e.target; if (x.dataset.reps) edEx[+x.dataset.reps][2] = x.value; });
$('#e-add').addEventListener('click', () => { $('#picker').classList.remove('hidden'); $('#pk-list').innerHTML = libRows(Object.keys(EX), 'pick'); });
$('#pk-list').addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (!b) return; edEx.push([b.dataset.pick, 3, '10-12']); drawEditor(); toast(t('added', {n: exName(b.dataset.pick)})); });
$('#pk-close').addEventListener('click', () => $('#picker').classList.add('hidden'));
$('#e-reset').addEventListener('click', () => { if (state.custom[edPlan]) delete state.custom[edPlan][edDay]; persist(); render.editor(); toast(t('e_reset_done')); });
$('#e-save').addEventListener('click', () => { state.custom[edPlan] = state.custom[edPlan] || {}; state.custom[edPlan][edDay] = {name: $('#e-name').value.trim() || edName, ex: edEx}; persist(); toast(t('e_saved')); go('home'); });

/* ================= import a program ================= */
const ALIAS = [[/hip ?thrust|臀推/i,'臀推'],[/romanian|rdl|罗马尼亚/i,'罗马尼亚硬举'],[/single[- ]leg (rdl|deadlift)|split[- ]stance|单腿硬拉/i,'分腿式单腿硬拉'],[/sumo/i,'哑铃相扑硬拉'],[/bulgarian|保加利亚/i,'保加利亚分腿蹲'],[/lunge|弓步/i,'弓步蹲'],[/wide.*squat|宽距深蹲/i,'宽距深蹲'],[/goblet|squat|深蹲/i,'深蹲'],[/abduct|外展/i,'髋外展'],[/single[- ]leg (glute )?bridge|单腿臀桥/i,'单腿臀桥'],[/glute bridge|臀桥/i,'臀桥'],[/clam|蚌式/i,'侧卧蚌式'],[/band(ed)? (lateral|side) walk|侧步走/i,'弹力带侧步走'],[/lateral raise|side raise|侧平举/i,'侧平举'],[/rear delt|reverse fly|反向飞鸟/i,'俯身反向飞鸟'],[/face ?pull|面拉/i,'面拉'],[/shoulder press|overhead press|ohp|肩推/i,'哑铃肩推'],[/incline|上斜|push[- ]?up|俯卧撑/i,'上斜哑铃卧推或俯卧撑'],[/bench press|chest press|卧推/i,'哑铃卧推'],[/pull[- ]?down|pull[- ]?up|chin[- ]?up|下拉|引体/i,'高位下拉或引体辅助'],[/one[- ]arm.*row|single[- ]arm.*row|单臂.*划船/i,'单臂哑铃划船'],[/row|划船/i,'杠铃划船'],[/curl|弯举/i,'哑铃弯举'],[/pushdown|tricep|下压|臂屈伸/i,'绳索下压'],[/side plank|侧平板/i,'侧平板支撑'],[/dead ?bug|死虫/i,'死虫式'],[/russian twist|转体/i,'俄罗斯转体'],[/oblique|crunch|卷腹/i,'侧卷腹'],[/walk|jog|run|bike|cardio|treadmill|有氧|快走|慢跑|单车/i,'有氧（快走/慢跑/单车）']];
function matchEx(name){ if (EX[name]) return name; for (const [re, k] of ALIAS) if (re.test(name)) return k; return null; }
function parseProgram(text){
  const days = []; let curDay = null;
  const setRe = /(\d+)\s*(?:sets?\s*(?:of|x|×|\*)?|[x×*]|组\s*[x×*]?)\s*(\d+(?:\s*[-–~]\s*\d+)?\s*(?:reps?|次|s|sec|秒|min|分钟)?(?:\s*\/\s*(?:side|侧)|\s*(?:each|每侧))?)/i;
  for (let raw of text.split(/\r?\n/)) {
    const line = raw.replace(/^[\s\-•*·\d.)]+(?=[A-Za-z一-鿿])/, '').trim(); if (!line) continue;
    const m = line.match(setRe);
    const looksDay = !m && (/^(day|week|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|wed|thu|fri|sat|sun|upper|lower|push|pull|legs?|full ?body|glutes?|shoulders?|chest|back|arms?)\b/i.test(line) || /^(第\s*\d+\s*天|周[一二三四五六日天]|星期)/.test(line) || /[:：]$/.test(line));
    if (looksDay) { curDay = {name: line.replace(/[:：]$/, ''), ex: []}; days.push(curDay); continue; }
    if (!curDay) { curDay = {name: (LANG === 'zh' ? '第 ' : 'Day ') + (days.length + 1) + (LANG === 'zh' ? ' 天' : ''), ex: []}; days.push(curDay); }
    let name = (m ? line.slice(0, m.index) : line).replace(/[-–:：,，(（]+\s*$/, '').trim() || line; const sets = m ? Math.min(10, +m[1]) : 3; let reps = m ? m[2].replace(/\s+/g, '').replace(/reps?/i, '') : '10';
    const key = matchEx(name); curDay.ex.push([key || name, sets, reps || '10']);
  }
  return days.filter(d => d.ex.length);
}
render.import = () => { drawImportPreview(); $('#i-mine').innerHTML = state.imports.length ? `<h2>${t('imp_mine')}</h2>` + state.imports.map(im => `<div class="glass card sq between" style="margin-top:10px"><div style="min-width:0"><b style="font-weight:500">${esc(im.name)}</b><div class="mut3">${esc(im.creator || '')}${im.source ? ' · <a href="' + esc(im.source) + '" target="_blank" rel="noopener">source ↗</a>' : ''}</div></div><button type="button" class="linkbtn" data-imdel="${im.id}" style="color:var(--danger)">${t('imp_del')}</button></div>`).join('') : ''; };
function drawImportPreview(){
  const days = parseProgram($('#i-text').value);
  if (!days.length) { $('#i-preview').innerHTML = `<p class="mut" style="padding:14px;margin:0">${t('imp_none')}</p>`; return days; }
  const n = days.reduce((a, d) => a + d.ex.length, 0), m = days.reduce((a, d) => a + d.ex.filter(x => EX[x[0]]).length, 0);
  $('#i-preview').innerHTML = `<div style="padding:12px 14px" class="mut">${t('imp_parsed', {d: days.length, e: n, m})}</div>` + days.map(d => `<div style="border-top:1px solid var(--line);padding:10px 14px"><b style="font-weight:500">${esc(d.name)}</b>${d.ex.map(([e, s, r]) => `<div class="between" style="margin-top:6px;font-size:14px"><span>${esc(EX[e] ? exName(e) : e)}</span><span class="row" style="gap:8px"><span class="mut3">${s} × ${esc(r)}</span>${EX[e] ? b3d(e, t('imp_3d')) : ''}</span></div>`).join('')}</div>`).join('');
  return days;
}
$('#i-text').addEventListener('input', drawImportPreview);
$('#i-save').addEventListener('click', () => { const days = drawImportPreview(); if (!days.length) return toast(t('imp_none'));
  const im = {id: Date.now().toString(36), name: $('#i-name').value.trim() || (LANG === 'zh' ? '导入的课表' : 'Imported program'), creator: $('#i-creator').value.trim(), source: $('#i-src').value.trim(), days};
  state.imports.push(im); registerImports(state); state.plan = 'imp_' + im.id; state.follows = []; persist();
  ['#i-name','#i-creator','#i-src','#i-text'].forEach(id => $(id).value = ''); toast(t('imp_saved', {n: im.name})); go('home'); });
$('#i-mine').addEventListener('click', e => { const b = e.target.closest('[data-imdel]'); if (!b) return; state.imports = state.imports.filter(x => x.id !== b.dataset.imdel); if (state.plan === 'imp_' + b.dataset.imdel) state.plan = 'fatloss'; registerImports(state); persist(); render.import(); });
