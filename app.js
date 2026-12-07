// Optional Supabase setup: see config.js and supabase-schema.sql.
const matches = [
  { id: 'est-hammam-2026-12-09', league: 'tunisia', home: 'الترجي الرياضي', away: 'هامام-سوسة', h: 'EST', a: 'ESH', hc: 'crest-est', ac: 'crest-cab', time: '9 ديسمبر', status: 'موعد مبدئي' },
  { id: 'ess-ca-2026-12-09', league: 'tunisia', home: 'النجم الساحلي', away: 'النادي الإفريقي', h: 'ESS', a: 'CA', hc: 'crest-cab', ac: 'crest-ca', time: '9 ديسمبر', status: 'موعد مبدئي' },
  { id: 'asm-css-2026-12-10', league: 'tunisia', home: 'مستقبل المرسى', away: 'النادي الصفاقسي', h: 'ASM', a: 'CSS', hc: 'crest-mci', ac: 'crest-ca', time: '10 ديسمبر', status: 'موعد مبدئي' }
];
const teams = [
  { name: 'اتحاد بن قردان', mark: 'USBG', cls: 'crest-est', p: 10, gd: '+8', pts: 21 },
  { name: 'الاتحاد المنستيري', mark: 'USM', cls: 'crest-mci', p: 10, gd: '+6', pts: 19 },
  { name: 'الملعب التونسي', mark: 'ST', cls: 'crest-cab', p: 9, gd: '+5', pts: 19 },
  { name: 'الترجي الرياضي', mark: 'EST', cls: 'crest-est', p: 8, gd: '+4', pts: 17 },
  { name: 'النادي البنزرتي', mark: 'CAB', cls: 'crest-cab', p: 10, gd: '+1', pts: 15 }
];
const teamChoices = ['الترجي الرياضي', 'النادي الإفريقي', 'النجم الساحلي', 'النادي الصفاقسي'];
const derbyId = 'derby-capital-2026';
const matchList = document.getElementById('matchList');
let selectedChoice = null;
let predictionSubmitted = false;
let supabase = null;
let currentUser = null;
let selectedSupport = null;

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 3000);
}
function renderMatches(filter = 'all') {
  const filtered = matches.filter(match => filter === 'all' || (filter === 'tunisia' ? match.league === 'tunisia' : match.league === 'world'));
  matchList.innerHTML = filtered.map(match => `<article class="match-row"><span class="match-time">${match.time}</span><div class="match-teams"><div class="match-team-line"><span class="tiny-crest ${match.hc}">${match.h}</span>${match.home}</div><div class="match-team-line"><span class="tiny-crest ${match.ac}">${match.a}</span>${match.away}</div></div><div class="match-score">—<small>${match.status}</small></div></article>`).join('') || '<p class="empty-state">لا توجد مباريات متاحة لهذا الاختيار.</p>';
}
function renderStandings() {
  document.getElementById('standingsList').innerHTML = teams.map((team, index) => `<div class="standing-row"><span class="rank ${index < 3 ? 'top' : ''}">${index + 1}</span><span class="club-name"><i class="club-mark ${team.cls}">${team.mark}</i>${team.name}</span><span>${team.p}</span><span>${team.gd}</span><span class="points">${team.pts}</span></div>`).join('');
}
function renderFans(rows = []) {
  const totals = Object.fromEntries(teamChoices.map(team => [team, 0]));
  rows.forEach(row => { if (Object.hasOwn(totals, row.team_name)) totals[row.team_name] += 1; });
  const ranked = teamChoices.map((name, i) => ({ name, count: totals[name], icon: ['🔴', '⚪', '⭐', '⚫'][i], bg: ['#fff0f0', '#f2f4f3', '#fff8e7', '#f0f1f1'][i] })).filter(team => team.count > 0).sort((a, b) => b.count - a.count);
  const list = document.getElementById('fanList');
  if (!ranked.length) { list.innerHTML = '<p class="empty-state">لا توجد مشاركات جماهيرية بعد. كن أول مشجع!</p>'; return; }
  list.innerHTML = ranked.map((fan, index) => `<div class="fan-row"><span class="fan-rank ${index === 0 ? 'gold' : ''}">${index + 1}</span><span class="fan-avatar" style="background:${fan.bg}">${fan.icon}</span><span class="fan-name">جمهور ${fan.name}<small>اختيارات المشجعين المسجلين</small></span><span class="fan-points">${fan.count}<small> مشجع</small></span></div>`).join('');
}
function setDatabaseStatus(text, isReady = false) {
  let status = document.getElementById('databaseStatus');
  if (!status) {
    status = document.createElement('p'); status.id = 'databaseStatus'; status.className = 'data-note';
    document.querySelector('.sources')?.append(status);
  }
  status.textContent = text;
  status.dataset.ready = String(isReady);
}
function renderPredictionChoice() {
  document.querySelectorAll('#predictionOptions button').forEach(button => button.classList.toggle('selected', button.dataset.choice === selectedChoice));
  const submit = document.getElementById('submitPrediction');
  submit.textContent = predictionSubmitted ? 'تم تسجيل توقعك ✓' : 'سجّل توقعك';
  submit.disabled = predictionSubmitted;
}
async function loadCommunityData() {
  if (!supabase || !currentUser) return;
  const [supportsResult, predictionResult] = await Promise.all([
    supabase.from('fan_supports').select('team_name'),
    supabase.from('match_predictions').select('choice').eq('match_id', derbyId).eq('user_id', currentUser.id).maybeSingle()
  ]);
  if (supportsResult.error) throw supportsResult.error;
  renderFans(supportsResult.data || []);
  if (predictionResult.error) throw predictionResult.error;
  if (predictionResult.data) { selectedChoice = predictionResult.data.choice; predictionSubmitted = true; renderPredictionChoice(); }
}
async function initializeDatabase() {
  const config = window.GOMHOORNA_SUPABASE || {};
  if (!config.url || !config.anonKey || config.url.includes('YOUR_PROJECT') || config.anonKey.includes('YOUR_SUPABASE')) {
    setDatabaseStatus('قاعدة البيانات غير مهيأة بعد؛ يعمل الموقع بوضع العرض. راجع إعداد Supabase في README.', false);
    renderFans([]); return;
  }
  if (!window.supabase?.createClient) { setDatabaseStatus('تعذر تحميل مكتبة قاعدة البيانات. تحقق من الاتصال بالإنترنت.', false); return; }
  try {
    supabase = window.supabase.createClient(config.url, config.anonKey);
    let { data: { session }, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (!session) {
      const result = await supabase.auth.signInAnonymously();
      if (result.error) throw result.error;
      session = result.data.session;
    }
    currentUser = session.user;
    await loadCommunityData();
    setDatabaseStatus('قاعدة البيانات متصلة. التوقعات واختيار الفريق محفوظان لهذا المتصفح.', true);
  } catch (error) {
    console.error('Supabase initialization failed:', error);
    setDatabaseStatus('تعذر الاتصال بقاعدة البيانات. تحقق من إعدادات Supabase وفعّل تسجيل الدخول المجهول.', false);
    renderFans([]);
  }
}

renderMatches(); renderStandings(); renderFans([]);
initializeDatabase();

document.querySelectorAll('.match-tab').forEach(tab => tab.addEventListener('click', () => {
  document.querySelectorAll('.match-tab').forEach(item => item.classList.remove('active'));
  tab.classList.add('active'); renderMatches(tab.dataset.filter);
}));
document.querySelectorAll('.nav-link, [data-view]').forEach(link => link.addEventListener('click', event => {
  const view = link.dataset.view; if (!view) return; event.preventDefault();
  const titles = { home: 'الرئيسية', matches: 'المباريات', leagues: 'البطولات', fans: 'الجماهير', predictions: 'التوقعات' };
  document.getElementById('pageTitle').textContent = titles[view] || 'الرئيسية';
  document.querySelectorAll('.nav-link').forEach(item => item.classList.toggle('active', item.dataset.view === view));
  const target = { matches: 'matches', leagues: 'leagues', fans: 'fans', predictions: 'predictions' }[view];
  if (target) document.getElementById(target).scrollIntoView({ behavior: 'smooth', block: 'center' }); else window.scrollTo({ top: 0, behavior: 'smooth' });
  document.getElementById('sidebar').classList.remove('open');
}));
document.querySelectorAll('.side-league').forEach(button => button.addEventListener('click', () => {
  const filter = button.dataset.league === 'tunisia' ? 'tunisia' : 'world';
  document.querySelectorAll('.match-tab').forEach(tab => tab.classList.toggle('active', tab.dataset.filter === filter));
  renderMatches(filter); document.getElementById('matches').scrollIntoView({ behavior: 'smooth', block: 'center' });
}));
document.querySelectorAll('#predictionOptions button').forEach(button => button.addEventListener('click', () => {
  if (predictionSubmitted) return;
  selectedChoice = button.dataset.choice; renderPredictionChoice();
}));
document.getElementById('submitPrediction').addEventListener('click', async () => {
  if (!selectedChoice) return showToast('اختر توقعك أولًا ⚽');
  if (predictionSubmitted) return showToast('تم حفظ توقعك بالفعل.');
  if (!supabase || !currentUser) return showToast('التوقع للتجربة فقط؛ أضف إعدادات Supabase لحفظه.');
  const { error } = await supabase.from('match_predictions').insert({ user_id: currentUser.id, match_id: derbyId, choice: selectedChoice });
  if (error) { console.error(error); return showToast(error.code === '23505' ? 'لديك توقع محفوظ لهذه المباراة.' : 'تعذر حفظ التوقع؛ حاول مرة أخرى.'); }
  predictionSubmitted = true; renderPredictionChoice(); showToast('تم حفظ توقعك في قاعدة البيانات 🏆');
});
document.getElementById('supportTeam').addEventListener('click', async event => {
  const button = event.currentTarget;
  if (!supabase || !currentUser) return showToast('التشجيع للتجربة فقط؛ أضف إعدادات Supabase لحفظه.');
  if (!selectedSupport) {
    const answer = prompt(`اكتب اسم فريقك كما يظهر بالقائمة: ${teamChoices.join('، ')}`);
    if (!teamChoices.includes(answer)) return showToast('اكتب اسم فريق صحيح من القائمة.');
    selectedSupport = answer;
    const { error } = await supabase.from('fan_supports').upsert({ user_id: currentUser.id, team_name: selectedSupport }, { onConflict: 'user_id' });
    if (error) { console.error(error); selectedSupport = null; return showToast('تعذر حفظ اختيارك. تحقق من قاعدة البيانات.'); }
  } else {
    const { error } = await supabase.from('fan_supports').delete().eq('user_id', currentUser.id);
    if (error) { console.error(error); return showToast('تعذر إزالة تشجيعك.'); }
    selectedSupport = null;
  }
  button.textContent = selectedSupport ? 'إلغاء تشجيع فريقي' : 'شجّع فريقك +';
  await loadCommunityData(); showToast(selectedSupport ? `تم تسجيل تشجيع ${selectedSupport} 💚` : 'تم إلغاء التشجيع');
});
document.getElementById('menuToggle').addEventListener('click', () => document.getElementById('sidebar').classList.toggle('open'));
document.getElementById('notifications').addEventListener('click', () => showToast('لا توجد إشعارات جديدة حاليًا 🔔'));
document.getElementById('profileButton').addEventListener('click', () => showToast(currentUser ? 'حساب مجهول محفوظ على هذا المتصفح' : 'الملف الشخصي يتطلب إعداد قاعدة البيانات'));
document.getElementById('todayButton').addEventListener('click', () => showToast('المواعيد استرشادية وليست تحديثًا مباشرًا'));
document.getElementById('leagueSelect').addEventListener('click', () => showToast('ترتيب استرشادي؛ راجع المصدر الرسمي قبل الاعتماد عليه'));
document.addEventListener('click', event => {
  const sidebar = document.getElementById('sidebar');
  if (innerWidth <= 700 && sidebar.classList.contains('open') && !sidebar.contains(event.target) && !event.target.closest('#menuToggle')) sidebar.classList.remove('open');
});
