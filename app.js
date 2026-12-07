const matches = [
  { league: 'tunisia', home: 'الترجي الرياضي', away: 'هامام-سوسة', h: 'EST', a: 'ESH', hc: 'crest-est', ac: 'crest-cab', time: '9 ديسمبر', meta: 'الرابطة التونسية', status: 'قادمة' },
  { league: 'tunisia', home: 'النجم الساحلي', away: 'النادي الإفريقي', h: 'ESS', a: 'CA', hc: 'crest-cab', ac: 'crest-ca', time: '9 ديسمبر', meta: 'الرابطة التونسية', status: 'قادمة' },
  { league: 'tunisia', home: 'مستقبل المرسى', away: 'النادي الصفاقسي', h: 'ASM', a: 'CSS', hc: 'crest-mci', ac: 'crest-ca', time: '10 ديسمبر', meta: 'الرابطة التونسية', status: 'قادمة' }
];

// Standings reported by sports results sources, checked 6 December 2026.
const teams = [
  { name: 'اتحاد بن قردان', mark: 'USBG', cls: 'crest-est', p: 10, gd: '+8', pts: 21 },
  { name: 'الاتحاد المنستيري', mark: 'USM', cls: 'crest-mci', p: 10, gd: '+6', pts: 19 },
  { name: 'الملعب التونسي', mark: 'ST', cls: 'crest-cab', p: 9, gd: '+5', pts: 19 },
  { name: 'الترجي الرياضي', mark: 'EST', cls: 'crest-est', p: 8, gd: '+4', pts: 17 },
  { name: 'النادي البنزرتي', mark: 'CAB', cls: 'crest-cab', p: 10, gd: '+1', pts: 15 }
];

// Fan scores are illustrative, not live platform data.
const fans = [
  { name: 'جمهور الترجي', city: 'تونس العاصمة', icon: '🔴', bg: '#fff0f0', points: '12480' },
  { name: 'جمهور الإفريقي', city: 'باب الجديد', icon: '⚪', bg: '#f2f4f3', points: '11920' },
  { name: 'جمهور النجم', city: 'سوسة', icon: '⭐', bg: '#fff8e7', points: '9750' },
  { name: 'جمهور الصفاقسي', city: 'صفاقس', icon: '⚫', bg: '#f0f1f1', points: '8640' }
];

const matchList = document.getElementById('matchList');
let selectedChoice = null;
let predictionSubmitted = false;

function renderMatches(filter = 'all') {
  const filtered = matches.filter(match => filter === 'all' || (filter === 'tunisia' ? match.league === 'tunisia' : match.league === 'world'));
  matchList.innerHTML = filtered.map(match => `
    <article class="match-row">
      <span class="match-time">${match.time}</span>
      <div class="match-teams">
        <div class="match-team-line"><span class="tiny-crest ${match.hc}">${match.h}</span>${match.home}</div>
        <div class="match-team-line"><span class="tiny-crest ${match.ac}">${match.a}</span>${match.away}</div>
      </div>
      <div class="match-score">—<small>${match.status}</small></div>
    </article>`).join('') || '<p class="empty-state">لا توجد مباريات ضمن هذا الاختيار حاليًا.</p>';
}

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function renderStandings() {
  document.getElementById('standingsList').innerHTML = teams.map((team, index) => `
    <div class="standing-row">
      <span class="rank ${index < 3 ? 'top' : ''}">${index + 1}</span>
      <span class="club-name"><i class="club-mark ${team.cls}">${team.mark}</i>${team.name}</span>
      <span>${team.p}</span><span>${team.gd}</span><span class="points">${team.pts}</span>
    </div>`).join('');
}

function renderFans() {
  document.getElementById('fanList').innerHTML = fans.map((fan, index) => `
    <div class="fan-row"><span class="fan-rank ${index === 0 ? 'gold' : ''}">${index + 1}</span>
      <span class="fan-avatar" style="background:${fan.bg}">${fan.icon}</span>
      <span class="fan-name">${fan.name}<small>${fan.city}</small></span>
      <span class="fan-points">${fan.points}<small> نقطة تجريبية</small></span>
    </div>`).join('');
}

renderMatches();
renderStandings();
renderFans();

document.querySelectorAll('.match-tab').forEach(tab => tab.addEventListener('click', () => {
  document.querySelectorAll('.match-tab').forEach(item => item.classList.remove('active'));
  tab.classList.add('active');
  renderMatches(tab.dataset.filter);
}));

document.querySelectorAll('.nav-link, [data-view]').forEach(link => link.addEventListener('click', event => {
  const view = link.dataset.view;
  if (!view) return;
  event.preventDefault();
  const titles = { home: 'الرئيسية', matches: 'المباريات', leagues: 'البطولات', fans: 'الجماهير', predictions: 'التوقعات' };
  document.getElementById('pageTitle').textContent = titles[view] || 'الرئيسية';
  document.querySelectorAll('.nav-link').forEach(item => item.classList.toggle('active', item.dataset.view === view));
  const target = { matches: 'matches', leagues: 'leagues', fans: 'fans', predictions: 'predictions' }[view];
  if (target) document.getElementById(target).scrollIntoView({ behavior: 'smooth', block: 'center' });
  else window.scrollTo({ top: 0, behavior: 'smooth' });
  document.getElementById('sidebar').classList.remove('open');
}));

document.querySelectorAll('.side-league').forEach(button => button.addEventListener('click', () => {
  const filter = button.dataset.league === 'tunisia' ? 'tunisia' : 'world';
  document.querySelectorAll('.match-tab').forEach(tab => tab.classList.toggle('active', tab.dataset.filter === filter));
  renderMatches(filter);
  document.getElementById('matches').scrollIntoView({ behavior: 'smooth', block: 'center' });
}));

document.querySelectorAll('#predictionOptions button').forEach(button => button.addEventListener('click', () => {
  if (predictionSubmitted) return;
  selectedChoice = button.dataset.choice;
  document.querySelectorAll('#predictionOptions button').forEach(item => item.classList.toggle('selected', item === button));
}));

document.getElementById('submitPrediction').addEventListener('click', () => {
  if (predictionSubmitted) return showToast('سجّلت توقعك بالفعل، بالتوفيق!');
  if (!selectedChoice) return showToast('اختر توقعك أولًا قبل التسجيل ⚽');
  predictionSubmitted = true;
  document.getElementById('submitPrediction').textContent = 'تم تسجيل توقعك ✓';
  showToast('تم تسجيل توقعك! +10 نقاط تجريبية بانتظارك 🏆');
});

document.getElementById('supportTeam').addEventListener('click', event => {
  const button = event.currentTarget;
  button.dataset.joined = button.dataset.joined ? '' : 'true';
  button.textContent = button.dataset.joined ? 'أنت المشجع رقم 12! ✓' : 'شجّع فريقك +';
  showToast(button.dataset.joined ? 'قلبك مع جمهورك 💚' : 'تم إلغاء التشجيع');
});

document.getElementById('menuToggle').addEventListener('click', () => document.getElementById('sidebar').classList.toggle('open'));
document.getElementById('notifications').addEventListener('click', () => showToast('لا توجد إشعارات جديدة حاليًا 🔔'));
document.getElementById('profileButton').addEventListener('click', () => showToast('الملف الشخصي — قريبًا'));
document.getElementById('todayButton').addEventListener('click', () => showToast('المواعيد المعروضة تجريبية ومحدّثة حسب المصادر المذكورة'));
document.getElementById('leagueSelect').addEventListener('click', () => showToast('ترتيب الرابطة التونسية — آخر مراجعة 6 ديسمبر 2026'));
document.addEventListener('click', event => {
  const sidebar = document.getElementById('sidebar');
  if (innerWidth <= 700 && sidebar.classList.contains('open') && !sidebar.contains(event.target) && !event.target.closest('#menuToggle')) sidebar.classList.remove('open');
});
