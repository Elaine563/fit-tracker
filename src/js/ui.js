const KEY = 'fit-tracker-v1';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ================= i18n ================= */
const UI = {
 en:{w_title:'Train like the<br><b>pros</b>, become<br>your <b>strongest</b>.', w_sub:'Follow the pros. Track every set.', w_body:'Copy creator-style programs, log every set and see each move in 3D.', w_tour:'Watch a 3D demo ▶', w_start:'Get started',
  a_title:'Welcome,<br><b>let\'s train.</b>', a_sub:'Create your profile to save your plan, set logs and streak.', a_name:'Name', a_email:'Email (optional)', a_note:'Your profile and all data stay on this device only — there is no online account yet, so no password is needed.', a_go:'Continue', need_name:'Please enter your name',
  o1_title:'What\'s your<br><b>main goal</b>?', o1_sub:'We\'ll match you with creators and programs that fit.', o2_title:'Tell us about<br><b>yourself</b>.', next:'Next', see_matches:'See my matches', step:'{a} / {b}',
  g_lean:'Lean & toned', g_lean_d:'Lose fat, build shape and capped shoulders', g_muscle:'Build muscle', g_muscle_d:'Add size and fullness', g_strength:'Strength', g_strength_d:'Heavy compound lifts', g_health:'Stay healthy', g_health_d:'Move regularly, keep it easy',
  height:'Height (cm)', weight:'Weight (kg)', q_lv:'Experience', q_days:'Days per week', q_loc:'Where you train', beg:'Beginner', int:'Intermediate', adv:'Advanced', gym:'Gym', gym_d:'Full equipment', home:'Home', home_d:'Dumbbells + band',
  for_you:'For you', all_creators:'All creators', match:'{p}% match', unofficial:'Similar style · unofficial', follow:'Follow · {n}', following:'✓ Following', official:'Official', per_week:'{d} days/wk',
  hello_m:'Good morning', hello_a:'Good afternoon', hello_e:'Good evening', h_sub_train:'Today: {n}', h_sub_rest:'Rest day — recover well', h_plan:'Training plan', edit:'Edit', h_creators:'Creators to follow', see_all:'See all', h_moves:'Beginner moves', today:'Today\'s workout', moves:'{n} moves', mins:'~{n} min', swipe:'Swipe to start', demo3d:'3D demo', rest_day:'Rest day', rest_day_d:'Recover, walk, stretch. Tap a training day above to log anyway.',
  done_pct:'{p}% done', sets_lifted:'{a} / {b} sets · {kg} kg lifted', target:'Target {s} × {r}', last:'last {kg} kg', add_set:'+ Add set', remove:'Remove', add_extra:'Add an extra exercise', add:'Add', note:'Notes', note_ph:'How it felt, energy, sleep…', save_workout:'Save workout', saved:'Workout saved · {p}% done', saved0:'Saved', kg:'kg', reps:'reps',
  rest:'Rest', next_set:'Next set', skip_rest:'Skip rest, start next set', of:'of {t}',
  l_title:'Exercise<br><b>library</b>', l_search:'Search exercises or muscles', l_count:'{n} exercises', l_all3d:'All with 3D demos', all:'All', done:'Done', added:'Added: {n}',
  p_title:'Your<br><b>progress</b>', r_week:'Week', r_month:'Month', r_3m:'3 months', r_all:'All', s_workouts:'Workouts', s_avg:'Avg done', s_weight:'Weight kg', s_waist:'Waist cm', p_pr:'Personal records', p_body:'Body measurements', p_history:'Workout history', ex:'Exercise', best:'Best', date:'Date', e1rm:'est. 1RM', new_pr:'🏆 New PR', no_pr:'Log a few sets with weight and reps to see your records.', no_hist:'No workouts yet.', del:'Delete', del_confirm:'Tap again to delete',
  weight_kg:'Weight (kg)', waist_cm:'Waist (cm)', shoulder_cm:'Shoulders (cm)', bf_pct:'Body fat (%)', save:'Save', need_one:'Fill in at least one field', chart_pick:'Strength trend',
  pf_title:'Profile', streak_days:'<b>{n}</b> days', streak_lbl:'Current streak · best {b} days', pf_badges:'Badges', b_streak7:'7-day streak', b_first:'First workout', b_full:'100% session', b_month:'12 in 30 days',
  st_lang:'Language', st_rest:'Rest timer', st_editor:'Edit my program', st_community:'Share & community', st_backup:'Backup & restore', st_signout:'Sign out', signout_confirm:'Tap again — data stays on this device', following_plan:'Following: {n}',
  backup_hint:'Data lives only in this browser. Copy a backup before switching devices; importing replaces everything.', copy:'Copy', import:'Import & replace', copied:'Copied', sel_copy:'Selected — copy it manually', imported:'Imported', bad_json:'Invalid backup',
  c_title:'Share', c_sub:'Your latest workout as a share card. Copy the text and post it anywhere.', c_copy:'Copy share text', c_friends:'Friends & leaderboards', c_friends_note:'Coming later — they need online accounts, and this app keeps everything on your device for now.', c_none:'Finish a workout to create your first share card.',
  e_title:'Edit program', e_add:'Add exercise', e_save:'Save program', e_saved:'Program saved', e_reset_done:'Day reset to the original', e_tip:'About {n} sets for {m} this week — above the common 10–20 per muscle. Watch recovery.', e_sets:'Sets', e_reps:'Reps',
  credit:'3D figure: Mixamo X Bot (three.js examples); your own avatar if you import one. Programs are similar-style versions built from published training principles, not creators\' official programs. Check with a professional if you have an injury.', storage_fail:'This browser can\'t save data — copy a backup from Profile.',
  v_drag:'Drag to rotate', play:'Pause', resume:'Play', slow:'Slow-mo', front:'Front', side:'Side', back:'Back', loading:'Loading 3D model…', load_fail:'Couldn\'t load the 3D model. Check your connection and try again.',
  weekday:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], wd1:['S','M','T','W','T','F','S']},
 zh:{w_title:'跟着<b>高手</b>练，<br>练出<b>更好</b>的自己。', w_sub:'抄高手的课表，记下每一组。', w_body:'照着健身博主的思路训练，每组都有记录，每个动作都能看 3D 示范。', w_tour:'看看 3D 示范 ▶', w_start:'开始',
  a_title:'欢迎，<br><b>开练吧。</b>', a_sub:'建个档，课表、训练记录和打卡都会帮你存好。', a_name:'昵称', a_email:'邮箱（选填）', a_note:'资料只存在这台设备上。', a_go:'继续', need_name:'先填个昵称吧',
  o1_title:'这次想<br><b>练成什么样</b>？', o1_sub:'选好后，帮你挑合适的博主和课表。', o2_title:'简单介绍下<br><b>你自己</b>', next:'下一步', see_matches:'看看推荐', step:'{a}/{b}',
  g_lean:'减脂练线条', g_lean_d:'降体脂，练出肩线和马甲线', g_muscle:'增肌', g_muscle_d:'把肌肉练得更饱满', g_strength:'练力量', g_strength_d:'以深蹲、硬拉等大重量为主', g_health:'保持健康', g_health_d:'规律运动，不求强度',
  height:'身高 (cm)', weight:'体重 (kg)', q_lv:'练了多久', q_days:'一周能练几天', q_loc:'在哪练', beg:'刚入门', int:'有点基础', adv:'老手', gym:'健身房', gym_d:'器械齐全', home:'在家', home_d:'哑铃 + 弹力带',
  for_you:'为你推荐', all_creators:'全部博主', match:'匹配度 {p}%', unofficial:'同类风格 · 非官方', follow:'跟练 {n}', following:'✓ 正在跟练', official:'官网', per_week:'每周 {d} 练',
  hello_m:'早上好', hello_a:'下午好', hello_e:'晚上好', h_sub_train:'今天练：{n}', h_sub_rest:'今天休息，好好恢复', h_plan:'本周安排', edit:'调整', h_creators:'跟着博主练', see_all:'全部', h_moves:'新手先学这几个', today:'今日训练', moves:'{n} 个动作', mins:'约 {n} 分钟', swipe:'滑动开练', demo3d:'3D 示范', rest_day:'休息日', rest_day_d:'散散步、拉拉伸。想加练的话，点上方任意训练日也能记录。',
  done_pct:'已完成 {p}%', sets_lifted:'{a}/{b} 组 · 总重 {kg} kg', target:'目标 {s} 组 × {r}', last:'上次 {kg} kg', add_set:'+ 加一组', remove:'移除', add_extra:'加个计划外的动作', add:'添加', note:'训练笔记', note_ph:'今天状态怎么样？睡得好吗？', save_workout:'完成训练', saved:'已保存，完成度 {p}%', saved0:'已保存', kg:'kg', reps:'次',
  rest:'组间休息', next_set:'下一组', skip_rest:'不休息了，直接下一组', of:'共 {t}',
  l_title:'动作<br><b>库</b>', l_search:'搜动作、肌群或器械', l_count:'共 {n} 个动作', l_all3d:'都有 3D 示范', all:'全部', done:'完成', added:'已加入：{n}',
  p_title:'我的<br><b>进步</b>', r_week:'本周', r_month:'本月', r_3m:'近 3 个月', r_all:'全部', s_workouts:'训练次数', s_avg:'平均完成度', s_weight:'体重 kg', s_waist:'腰围 cm', p_pr:'个人最佳', p_body:'身体数据', p_history:'训练记录', ex:'动作', best:'最佳', date:'日期', e1rm:'推算 1RM', new_pr:'🏆 破纪录', no_pr:'记几组重量和次数，这里就会出现你的最佳成绩。', no_hist:'还没有训练记录，先练一次吧。', del:'删除', del_confirm:'确定删除？再点一次',
  weight_kg:'体重 (kg)', waist_cm:'腰围 (cm)', shoulder_cm:'肩宽 (cm)', bf_pct:'体脂率 (%)', save:'保存', need_one:'至少填一项哦', chart_pick:'力量变化',
  pf_title:'我的', streak_days:'<b>{n}</b> 天', streak_lbl:'连续打卡 · 最长 {b} 天', pf_badges:'成就', b_streak7:'连练 7 天', b_first:'第一次训练', b_full:'一次练满', b_month:'一个月练 12 次',
  st_lang:'语言 Language', st_rest:'组间休息时长', st_editor:'调整我的课表', st_community:'分享', st_backup:'备份与恢复', st_signout:'退出登录', signout_confirm:'确定退出？再点一次', following_plan:'正在跟练：{n}',
  backup_hint:'数据只存在这个浏览器里。换设备前先复制备份；导入会覆盖当前账号的所有数据。', copy:'复制', import:'导入并覆盖', copied:'已复制', sel_copy:'已选中，请手动复制', imported:'导入成功', bad_json:'备份内容格式不对',
  c_title:'分享', c_sub:'把最近一次训练做成卡片，复制文字发朋友圈或小红书。', c_copy:'复制分享文字', c_friends:'好友和排行榜', c_friends_note:'敬请期待。这项功能需要联网账号，目前数据都只存在你的设备上。', c_none:'练完一次就能生成分享卡片。',
  e_title:'调整课表', e_add:'加动作', e_save:'保存', e_saved:'课表已更新', e_reset_done:'这一天已恢复成原版', e_tip:'这周{m}一共约 {n} 组，超过常见建议的 10–20 组，注意恢复。', e_sets:'组数', e_reps:'次数',
  credit:'3D 人物：Mixamo X Bot（three.js 示例）；导入后使用你自己的形象。课表是参考公开训练原则整理的同类风格版本，并非博主官方课表。如有伤病，请先咨询专业人士。', storage_fail:'浏览器存不了数据，请到“我的”里复制一份备份。',
  v_drag:'拖动可旋转', play:'暂停', resume:'播放', slow:'慢放', front:'正面', side:'侧面', back:'背面', loading:'3D 模型加载中…', load_fail:'3D 模型没加载出来，检查下网络再试试。',
  weekday:['周日','周一','周二','周三','周四','周五','周六'], wd1:['日','一','二','三','四','五','六']}
};
let LANG = 'en';
const t = (k, vars) => { let s = UI[LANG][k] ?? UI.en[k] ?? k; if (vars) for (const v in vars) s = s.split('{' + v + '}').join(vars[v]); return s; };
const L = o => (o && typeof o === 'object') ? (o[LANG] ?? o.zh) : o;
Object.assign(UI.en, {imp_title:'Import a<br><b>program</b>', imp_sub:'Paste a program from your role model — copied from their PDF, app or post. One exercise per line; put day names on their own line.', imp_name:'Program name', imp_creator:'Role model / creator', imp_src:'Source link (optional)', imp_text:'Program text', imp_ph:'Day 1 – Glutes\nHip thrust 4x10\nRomanian deadlift 3x12\nCable kickback 3x15\n\nDay 2 – Shoulders\nShoulder press 3x8-10\nLateral raise 4x15', imp_preview:'Preview', imp_save:'Save & follow', imp_parsed:'{d} days · {e} exercises · {m} with 3D demos', imp_none:'Nothing recognised yet — check the format.', imp_note:'Only import programs you have access to (e.g. ones you bought). They stay private on this device.', imp_entry:'Import a program', imp_entry_d:'From any gym role model', imp_saved:'Imported and following “{n}”', imp_mine:'Your imports', imp_del:'Delete import', imp_3d:'3D'});
Object.assign(UI.zh, {imp_title:'导入<br><b>课表</b>', imp_sub:'把你喜欢的博主的课表粘贴进来，PDF、App 或帖子里复制的都行。一行写一个动作，训练日名称单独占一行。', imp_name:'课表名称', imp_creator:'博主 / 作者', imp_src:'来源链接（选填）', imp_text:'课表内容', imp_ph:'第 1 天 – 臀腿\n臀推 4x10\n罗马尼亚硬拉 3x12\n绳索后踢 3x15\n\n第 2 天 – 肩\n哑铃推举 3x8-10\n侧平举 4x15', imp_preview:'预览', imp_save:'保存并开始跟练', imp_parsed:'识别出 {d} 天 · {e} 个动作 · 其中 {m} 个有 3D 示范', imp_none:'还没识别出来，检查一下格式？', imp_note:'只导入你有权使用的课表（比如自己买的）。导入的内容只存在这台设备上。', imp_entry:'导入课表', imp_entry_d:'导入任何博主的课表', imp_saved:'已导入，开始跟练「{n}」', imp_mine:'我导入的课表', imp_del:'删除', imp_3d:'3D'});
Object.assign(UI.en, {tw_skip:'Skip', tw_back:'Back', tw_next:'Next', tw_go:'Get started', w_signup:'Create an account', w_login:'I already have an account', w_tour:'Replay the tour',
  tour:[['Follow creator-style programs','Answer a few questions and get matched to programs in the style of popular fitness creators — or import your own.','assets/hipthrust.jpg'],
        ['Log every set','Tick each set as you go. The rest timer starts on its own and your completion % is saved.','assets/lateral.jpg'],
        ['See every move in 3D','Rotate, slow it down and see which muscles are working.','assets/incline.jpg'],
        ['Watch yourself improve','Personal bests, body measurements and streaks — all in one place.','assets/rdl.jpg']],
  a_title_up:'Create your<br><b>account</b>', a_sub_up:'Your plan, logs and streak are saved to this account.', a_title_in:'Welcome<br><b>back</b>', a_sub_in:'Log in to pick up where you left off.',
  a_tab_up:'Sign up', a_tab_in:'Log in', a_name:'Name', a_email:'Email', a_pw:'Password', a_pw2:'Confirm password', a_go_up:'Create account', a_go_in:'Log in',
  a_note:'Accounts are stored on this device only — there is no cloud sync yet. Each account keeps its own history, so anyone else using this device can\'t see yours.',
  a_legacy:'Move the training history already on this device into this account', e_name:'Please enter your name', e_email:'Please enter a valid email', e_pw:'Password needs at least 6 characters', e_pw2:'Passwords don\'t match',
  e_exists:'That email already has an account on this device — log in instead', e_nouser:'No account with that email on this device', e_badpw:'Wrong password', hi:'Hi, {n}!',
  st_avatar:'Edit avatar', st_delete:'Delete account', delete_confirm:'Tap again to delete everything', deleted:'Account deleted',
  av_title:'Design your avatar', av_sub:'Used in every 3D demo. You can skip this.', av_female:'Female', av_male:'Male', av_skin:'Skin tone', av_hair:'Hair', av_top:'Top', av_bottom:'Bottoms',
  av_acc_f:'Glasses & headphones', av_acc_m:'Beard', av_save:'Save avatar', av_skip:'Skip — use a clean avatar', av_saved:'Avatar saved'});
Object.assign(UI.zh, {tw_skip:'跳过', tw_back:'上一步', tw_next:'下一步', tw_go:'开始使用', w_signup:'注册新账号', w_login:'我已有账号', w_tour:'再看一遍介绍',
  tour:[['跟着博主的思路练','回答几个问题，帮你匹配同类风格的博主课表；也可以导入你自己的。','assets/hipthrust.jpg'],
        ['每一组都记下来','练完一组打个勾，休息计时自动开始，完成度自动保存。','assets/lateral.jpg'],
        ['每个动作都有 3D 示范','可以旋转、慢放，还能看到哪块肌肉在发力。','assets/incline.jpg'],
        ['看见自己的进步','个人最佳、身体数据、连续打卡，一目了然。','assets/rdl.jpg']],
  a_title_up:'注册<br><b>新账号</b>', a_sub_up:'课表、训练记录和打卡都会存到这个账号里。', a_title_in:'欢迎<br><b>回来</b>', a_sub_in:'登录后接着上次的进度练。',
  a_tab_up:'注册', a_tab_in:'登录', a_name:'昵称', a_email:'邮箱', a_pw:'密码', a_pw2:'确认密码', a_go_up:'注册', a_go_in:'登录',
  a_note:'账号只保存在这台设备上，暂不支持云同步。每个账号的记录相互独立，同一台设备的其他人看不到你的数据。',
  a_legacy:'把这台设备上已有的训练记录转到这个账号', e_name:'请填写昵称', e_email:'请填写正确的邮箱', e_pw:'密码至少 6 位', e_pw2:'两次输入的密码不一致',
  e_exists:'这个邮箱在本设备上已经注册过了，直接登录吧', e_nouser:'本设备上没有这个邮箱的账号', e_badpw:'密码不对', hi:'嗨，{n}！',
  st_avatar:'修改形象', st_delete:'注销账号', delete_confirm:'再点一次，删除全部数据', deleted:'账号已注销',
  av_title:'设计你的形象', av_sub:'所有 3D 示范都会用这个形象，也可以跳过。', av_female:'女生', av_male:'男生', av_skin:'肤色', av_hair:'发色', av_top:'上衣', av_bottom:'下装',
  av_acc_f:'眼镜和耳机', av_acc_m:'胡子', av_save:'保存形象', av_skip:'跳过，用简洁形象', av_saved:'形象已保存'});
Object.assign(UI.en, {av_import:'Use a realistic avatar of yourself', av_import_d:'Make one from a selfie on <b>Avaturn</b> (avaturn.me) or <b>MetaPerson Creator</b> (avatarsdk.com), export it as a <b>GLB</b> file, then choose it here.', av_choose:'Choose .glb', av_custom:'Using your imported avatar', av_remove:'Remove', av_bad:'Couldn\'t use this file. It needs a rigged humanoid GLB (e.g. exported from Avaturn).', av_big:'That file is too large (max 60 MB)', av_loading:'Loading your avatar…'});
Object.assign(UI.zh, {av_import:'用你自己的真人形象', av_import_d:'在 <b>Avaturn</b>（avaturn.me）或 <b>MetaPerson Creator</b>（avatarsdk.com）上传一张自拍生成形象，导出为 <b>GLB</b> 文件，再在这里选择。', av_choose:'选择 .glb', av_custom:'正在使用你导入的形象', av_remove:'移除', av_bad:'这个文件用不了，需要带骨骼的人形 GLB（比如 Avaturn 导出的）。', av_big:'文件太大了（最多 60 MB）', av_loading:'正在加载你的形象…'});
Object.assign(UI.en, {av_title:'Choose your avatar', av_sub:'Used in every 3D demo.', av_simple:'Simple', av_simple_d:'A clean studio figure, so you can focus on the movement.',
  av_real:'Realistic — made from your selfie', av_real_d:'Create a lifelike avatar of yourself with Avaturn (free), then import it here.',
  av_step1:'Tap <b>Open Avaturn</b>, take a selfie and style your avatar.', av_step2:'Tap the <b>download</b> icon and save the <b>.glb</b> file.', av_step3:'Come back and tap <b>Import .glb</b>.',
  av_open:'Open Avaturn', av_choose:'Import .glb', av_custom:'Your avatar is imported', av_use:'Use it', av_remove:'Remove', av_save:'Save', av_skip:'Skip for now',
  av_bad:'Couldn\'t use that file. Export a .glb from Avaturn and try again — showing the simple avatar for now.', av_loading:'Loading your avatar…', av_saved:'Avatar saved'});
Object.assign(UI.zh, {av_title:'选择你的形象', av_sub:'所有 3D 示范都会用这个形象。', av_simple:'简洁', av_simple_d:'干净的模特造型，专心看动作。',
  av_real:'真人形象（用自拍生成）', av_real_d:'用 Avaturn 免费生成一个像你本人的形象，再导入进来。',
  av_step1:'点<b>打开 Avaturn</b>，拍一张自拍并调整造型。', av_step2:'点<b>下载</b>图标，保存 <b>.glb</b> 文件。', av_step3:'回到这里，点<b>导入 .glb</b>。',
  av_open:'打开 Avaturn', av_choose:'导入 .glb', av_custom:'已导入你的形象', av_use:'使用', av_remove:'移除', av_save:'保存', av_skip:'先跳过',
  av_bad:'这个文件用不了。请从 Avaturn 导出 .glb 再试一次，现在先用简洁形象。', av_loading:'正在加载你的形象…', av_saved:'形象已保存'});
Object.assign(UI.en, {a_show:'Show', a_hide:'Hide', pw_len:'At least 8 characters', pw_upper:'One uppercase letter', pw_lower:'One lowercase letter', pw_num:'One number', pw_match:'Passwords match',
  e_pw:'Password doesn\'t meet all the rules', e_name_long:'Name is too long (max 30)', e_locked:'Too many wrong tries. Try again in {s}s.'});
Object.assign(UI.zh, {a_show:'显示', a_hide:'隐藏', pw_len:'至少 8 位', pw_upper:'包含大写字母', pw_lower:'包含小写字母', pw_num:'包含数字', pw_match:'两次密码一致',
  e_pw:'密码还没满足全部要求', e_name_long:'昵称太长了（最多 30 字）', e_locked:'错误次数太多，请 {s} 秒后再试。'});
Object.assign(UI.en, {f_plan:'Similar plan', f_days:'Schedule', f_level:'Level', f_official:'Official source', visit_site:'Official site', follow_similar:'Follow plan'});
Object.assign(UI.zh, {f_plan:'同类课表', f_days:'频率', f_level:'难度', f_official:'官方来源', visit_site:'官方网站', follow_similar:'跟练'});
Object.assign(UI.en, {q_sex:'Gender', sex_f:'Female', sex_m:'Male', sex_x:'Prefer not to say', need_sex:'Please choose a gender option'});
Object.assign(UI.zh, {q_sex:'性别', sex_f:'女', sex_m:'男', sex_x:'不透露', need_sex:'请选择性别选项'});
