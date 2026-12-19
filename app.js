'use strict';

/* ---------- Данные ---------- */

const QUICK_LINKS = [
  { name: 'GitHub', url: 'https://github.com', color: '#24292F', letter: 'G' },
  { name: 'YouTube', url: 'https://youtube.com', color: '#FF0000', letter: 'Y' },
  { name: 'Twitch', url: 'https://twitch.tv', color: '#9146FF', letter: 'T' },
  { name: 'Discord', url: 'https://discord.com', color: '#5865F2', letter: 'D' },
  { name: 'Steam', url: 'https://steampowered.com', color: '#171A21', letter: 'S' },
  { name: 'Epic Games', url: 'https://epicgames.com', color: '#2F2F2F', letter: 'E' },
  { name: 'Figma', url: 'https://figma.com', color: '#A259FF', letter: 'F' },
  { name: 'Gmail', url: 'https://mail.google.com', color: '#EA4335', letter: 'M' },
];

const WEATHER = {
  city: 'Москва',
  temp: 18,
  condition: 'Ясно',
  icon: '☀️',
  days: [
    { day: 'Пн', temp: 19 },
    { day: 'Вт', temp: 17 },
    { day: 'Ср', temp: 15 },
  ],
};

const RELEASES = [
  { title: 'Neon Requiem', date: '12 дек', genre: 'Экшен/RPG' },
  { title: 'Starfall Legends', date: '24 дек', genre: 'MMO' },
  { title: 'Iron Horizon', date: '9 янв', genre: 'Стратегия' },
];

const DEALS = [
  { store: 'Steam', title: 'Neon Requiem', discount: 80, old: '5999', new: '1199' },
  { store: 'Epic', title: 'Starfall Legends', discount: 50, old: '2999', new: '1499' },
];

const GROUP_COLORS = [
  { value: '#FFD600', label: 'Жёлтая' },
  { value: '#4CAF50', label: 'Зелёная' },
  { value: '#2196F3', label: 'Синяя' },
  { value: '#E91E63', label: 'Розовая' },
  { value: '#9C27B0', label: 'Фиолетовая' },
];

const PALETTE = ['#FF7A00', '#2196F3', '#4CAF50', '#E91E63', '#9C27B0', '#00ACC1', '#FFC107'];

const EN_RU = {
  hello: 'привет', cat: 'кот', dog: 'пёс', book: 'книга', game: 'игра',
  browser: 'браузер', world: 'мир', sun: 'солнце', water: 'вода', friend: 'друг',
};
const RU_EN = Object.fromEntries(Object.entries(EN_RU).map(([en, ru]) => [ru, en]));

/* ---------- Состояние ---------- */

let idCounter = 1;

const state = {
  tabs: [],
  activeTabId: null,
  gameMode: false,
  ram: 4096,
  cpu: 80,
  networkBoost: false,
  dnd: false,
  incognito: false,
  background: 'default',
  showWeather: true,
  bookmarks: [
    { title: 'GitHub', url: 'https://github.com' },
    { title: 'Fuzor Mail', url: 'https://mail.fuzor.dev' },
  ],
  history: [],
  downloads: [
    { name: 'Fuzor-setup.exe', size: '86 МБ', progress: 100 },
    { name: 'game-pack.zip', size: '1,2 ГБ', progress: 62 },
    { name: 'obraz.iso', size: '4,7 ГБ', progress: 24 },
  ],
  ext: { adblock: true },
  openPanel: null,
};

/* ---------- Утилиты ---------- */

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];
const icon = (name) => `<svg class="icon"><use href="#i-${name}"></use></svg>`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

function hostOf(url) {
  try { return new URL(url).hostname; } catch (e) { return url; }
}

function toast(msg, type) {
  const el = document.createElement('div');
  el.className = 'toast' + (type ? ' ' + type : '');
  el.textContent = msg;
  $('#toasts').appendChild(el);
  setTimeout(() => {
    el.classList.add('leaving');
    setTimeout(() => el.remove(), 300);
  }, 3500);
}

function saveSettings() {
  try {
    localStorage.setItem('fuzor:settings', JSON.stringify({
      background: state.background,
      showWeather: state.showWeather,
      ram: state.ram,
      cpu: state.cpu,
      networkBoost: state.networkBoost,
      dnd: state.dnd,
    }));
  } catch (e) { /* localStorage недоступен */ }
}

function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem('fuzor:settings') || 'null');
    if (s) Object.assign(state, s);
  } catch (e) { /* игнорируем */ }
}

function saveNotes(value) {
  try { localStorage.setItem('fuzor:notes', value); } catch (e) { /* игнорируем */ }
}

function loadNotes() {
  try { return localStorage.getItem('fuzor:notes') || ''; } catch (e) { return ''; }
}

/* ---------- Вкладки и навигация ---------- */

const newtabPage = () => ({ type: 'newtab', title: 'Новая вкладка', url: 'fuzor://newtab' });

function applyPage(tab, page) {
  tab.type = page.type;
  tab.title = page.title;
  tab.url = page.url;
  tab.letter = page.letter;
  tab.color = page.color;
}

function createTab(page, pinned = false) {
  const tab = { id: idCounter++, pinned, group: null, history: [page], hIndex: 0 };
  applyPage(tab, page);
  return tab;
}

const activeTab = () => state.tabs.find((t) => t.id === state.activeTabId);

function addHistory(page) {
  if (state.history[0] && state.history[0].url === page.url) return;
  state.history.unshift({ title: page.title, url: page.url, time: Date.now() });
  state.history = state.history.slice(0, 50);
}

function navigateTo(tab, page) {
  tab.history = tab.history.slice(0, tab.hIndex + 1);
  tab.history.push(page);
  tab.hIndex = tab.history.length - 1;
  applyPage(tab, page);
  if (page.type === 'page' || page.type === 'search') addHistory(page);
  renderAll();
}

function openUrl(url) {
  const host = hostOf(url);
  const hash = [...url].reduce((a, c) => a + c.charCodeAt(0), 0);
  navigateTo(activeTab(), {
    type: 'page',
    title: host,
    url,
    letter: host[0].toUpperCase(),
    color: PALETTE[hash % PALETTE.length],
  });
}

function doSearch(query) {
  navigateTo(activeTab(), {
    type: 'search',
    title: query,
    url: 'fuzor://search?q=' + encodeURIComponent(query),
  });
}

function goHome() {
  navigateTo(activeTab(), newtabPage());
}

function goBack() {
  const t = activeTab();
  if (t.hIndex > 0) {
    t.hIndex -= 1;
    applyPage(t, t.history[t.hIndex]);
    renderAll();
  }
}

function goForward() {
  const t = activeTab();
  if (t.hIndex < t.history.length - 1) {
    t.hIndex += 1;
    applyPage(t, t.history[t.hIndex]);
    renderAll();
  }
}

function reloadPage() {
  const iconEl = $('#reloadBtn .icon');
  iconEl.classList.add('spin');
  setTimeout(() => iconEl.classList.remove('spin'), 600);
  renderContent();
}

function openNewTab() {
  const tab = createTab(newtabPage());
  state.tabs.push(tab);
  state.activeTabId = tab.id;
  renderAll();
}

function closeTab(id) {
  const index = state.tabs.findIndex((t) => t.id === id);
  if (index < 0) return;
  state.tabs.splice(index, 1);
  if (!state.tabs.length) {
    const tab = createTab(newtabPage());
    state.tabs.push(tab);
    state.activeTabId = tab.id;
  } else if (state.activeTabId === id) {
    state.activeTabId = state.tabs[Math.min(index, state.tabs.length - 1)].id;
  }
  renderAll();
}

/* ---------- Отрисовка ---------- */

function renderTabs() {
  $('#tabs').innerHTML = state.tabs.map((t) => `
    <div class="tab ${t.id === state.activeTabId ? 'active' : ''} ${t.pinned ? 'pinned' : ''}" data-id="${t.id}" role="tab">
      <span class="tab-favicon" style="background:${t.color || '#FFC107'}">${esc(t.letter || 'F')}</span>
      <span class="tab-title">${esc(t.title)}</span>
      ${t.group ? `<span class="tab-group-dot" style="background:${t.group}"></span>` : ''}
      <button class="tab-close" data-close="${t.id}" title="Закрыть">${icon('close')}</button>
    </div>`).join('');
}

function weatherHTML() {
  return `
    <div class="card weather">
      <h3>Погода</h3>
      <div class="weather-top">
        <div>
          <div class="weather-temp">+${WEATHER.temp}°</div>
          <div class="weather-city">${WEATHER.city} · ${WEATHER.condition}</div>
        </div>
        <span class="weather-icon">${WEATHER.icon}</span>
      </div>
      <div class="weather-days">
        ${WEATHER.days.map((d) => `<div class="weather-day">${d.day}<strong>+${d.temp}°</strong></div>`).join('')}
      </div>
    </div>`;
}

function gameHubHTML() {
  return `
    <div class="card game-hub">
      <h3>🎮 Игровой хаб</h3>
      <div class="game-hub-grid">
        <div>
          <h3>Календарь релизов</h3>
          ${RELEASES.map((r) => `
            <div class="hub-row">
              <span class="date-chip">${r.date}</span>
              <span class="hub-title">${r.title}</span>
              <span class="hub-sub">${r.genre}</span>
            </div>`).join('')}
        </div>
        <div>
          <h3>Скидки в магазинах</h3>
          ${DEALS.map((d) => `
            <div class="hub-row">
              <span class="store-chip">${d.store}</span>
              <span class="hub-title">${d.title}<br>
                <span class="hub-sub"><span class="price-old">${d.old} ₽</span> <span class="price-new">${d.new} ₽</span></span>
              </span>
              <span class="discount-badge">−${d.discount}%</span>
            </div>`).join('')}
          <div class="hub-launch">
            <button class="btn-ghost" data-url="https://twitch.tv"><span class="launch-dot" style="background:#9146FF"></span>Twitch</button>
            <button class="btn-ghost" data-url="https://discord.com"><span class="launch-dot" style="background:#5865F2"></span>Discord</button>
          </div>
        </div>
      </div>
    </div>`;
}

function startPageHTML() {
  return `
  <section class="start-page bg-${state.background}">
    <div class="start-inner">
      <div class="start-hero">
        <div class="logo"><span class="logo-mark">F</span>Фузор</div>
        <p class="tagline">Быстрый. Честный. Для работы и игр.</p>
        <form class="big-search" id="bigSearch">
          ${icon('search')}
          <input id="bigSearchInput" placeholder="Поиск или введите адрес…" autocomplete="off">
          <button class="btn-accent" type="submit">Найти</button>
        </form>
      </div>
      <div class="start-grid">
        <div class="card">
          <h3>Экспресс-панель</h3>
          <div class="quick-grid">
            ${QUICK_LINKS.map((l) => `
              <button class="quick-tile" data-url="${l.url}">
                <span class="tab-favicon" style="background:${l.color}">${l.letter}</span>
                ${l.name}
              </button>`).join('')}
          </div>
        </div>
        ${state.showWeather ? weatherHTML() : ''}
      </div>
      ${gameHubHTML()}
    </div>
  </section>`;
}

function demoPageHTML(t) {
  return `
  <section class="demo-page">
    <div class="card demo-card">
      <span class="tab-favicon big" style="background:${t.color || '#FFC107'}">${esc(t.letter || 'F')}</span>
      <h1>${esc(t.title)}</h1>
      <p class="demo-url">${icon('lock')}${esc(t.url)}</p>
      <p>Это демонстрационная страница прототипа браузера «Фузор».
         Настоящие сайты здесь не загружаются — так устроен макет.</p>
      <div class="demo-actions">
        <button class="btn-accent" data-action="home">На стартовую</button>
        <button class="btn-ghost" data-action="newtab">Новая вкладка</button>
      </div>
    </div>
  </section>`;
}

function searchPageHTML(t) {
  const q = t.title;
  const enc = encodeURIComponent(q);
  const results = [
    { title: `${q} — Википедия`, url: `https://ru.wikipedia.org/wiki/${enc}` },
    { title: `${q}: официальный сайт`, url: `https://example.com/${enc}` },
    { title: `${q} — видео на YouTube`, url: `https://youtube.com/results?search_query=${enc}` },
    { title: `${q} — код на GitHub`, url: `https://github.com/search?q=${enc}` },
  ];
  return `
  <section class="search-page">
    <h1>Результаты поиска: «${esc(q)}»</h1>
    <p class="empty-note" style="text-align:left;padding:0 12px 12px">Демо-выдача прототипа «Фузор»</p>
    ${results.map((r) => `
      <button class="search-result" data-url="${esc(r.url)}">
        <span class="result-url">${esc(r.url)}</span>
        <span class="result-title">${esc(r.title)}</span>
      </button>`).join('')}
  </section>`;
}

function renderContent() {
  const t = activeTab();
  if (t.type === 'newtab') $('#content').innerHTML = startPageHTML();
  else if (t.type === 'search') $('#content').innerHTML = searchPageHTML(t);
  else $('#content').innerHTML = demoPageHTML(t);
  $('#content').scrollTop = 0;
}

function renderToolbar() {
  const t = activeTab();
  $('#addressInput').value = t.url;
  $('#backBtn').disabled = t.hIndex <= 0;
  $('#forwardBtn').disabled = t.hIndex >= t.history.length - 1;
  $('#lockIcon').style.visibility = t.url.startsWith('fuzor://') ? 'hidden' : 'visible';
  $('#bookmarkBtn').classList.toggle('active', state.bookmarks.some((b) => b.url === t.url));
  renderDownloadsBadge();
}

function renderAll() {
  renderTabs();
  renderContent();
  renderToolbar();
}

/* ---------- Боковая панель ---------- */

function closeSidePanel() {
  state.openPanel = null;
  $('#sidePanel').hidden = true;
  $$('.side-btn[data-panel]').forEach((b) => b.classList.remove('active'));
}

function toggleSidePanel(name) {
  if (state.openPanel === name) closeSidePanel();
  else openSidePanel(name);
}

function openSidePanel(name) {
  state.openPanel = name;
  $('#sidePanel').hidden = false;
  $$('.side-btn[data-panel]').forEach((b) => b.classList.toggle('active', b.dataset.panel === name));
  const titles = { bookmarks: 'Закладки', history: 'История', notes: 'Заметки', translator: 'Переводчик' };
  $('#sidePanelTitle').textContent = titles[name];
  renderSidePanel(name);
}

function renderSidePanel(name) {
  const body = $('#sidePanelBody');
  if (name === 'bookmarks') {
    body.innerHTML = state.bookmarks.length
      ? state.bookmarks.map((b) => `
        <div class="list-item">
          <button class="list-item" style="flex:1;width:auto" data-url="${esc(b.url)}">
            <span class="li-title">${esc(b.title)}</span>
            <span class="li-sub">${esc(hostOf(b.url))}</span>
          </button>
          <button class="li-remove" data-remove="${esc(b.url)}" title="Удалить">${icon('close')}</button>
        </div>`).join('')
      : '<p class="empty-note">Закладок пока нет.<br>Нажмите ★ в адресной строке.</p>';
  }
  if (name === 'history') {
    body.innerHTML = state.history.length
      ? state.history.map((h) => `
        <button class="list-item" data-url="${esc(h.url)}">
          <span class="tab-favicon" style="background:#1E1E24">${esc(hostOf(h.url)[0].toUpperCase())}</span>
          <span class="li-title">${esc(h.title)}
            <span class="li-sub">${new Date(h.time).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}</span>
          </span>
        </button>`).join('')
      : '<p class="empty-note">История пуста</p>';
  }
  if (name === 'notes') {
    body.innerHTML = `<textarea class="notes-area" id="notesArea" placeholder="Заметки сохраняются автоматически…">${esc(loadNotes())}</textarea>`;
  }
  if (name === 'translator') {
    body.innerHTML = `
      <div class="translate-row">
        <select id="trLang">
          <option value="en">EN → RU</option>
          <option value="ru">RU → EN</option>
        </select>
      </div>
      <textarea class="translate-area" id="trInput" placeholder="hello, my friend…"></textarea>
      <button class="btn-accent" id="translateBtn">Перевести</button>
      <div class="translate-result" id="trResult">Демо-перевод по ограниченному словарю.</div>`;
  }
}

/* ---------- Загрузки ---------- */

const dropdowns = {
  menu: $('#mainMenu'),
  downloads: $('#downloadsDropdown'),
  extensions: $('#extensionsDropdown'),
  profile: $('#profileDropdown'),
};

function activeDownloads() {
  return state.downloads.filter((d) => d.progress < 100).length;
}

function renderDownloadsBadge() {
  const n = activeDownloads();
  const badge = $('#downloadsBadge');
  badge.hidden = n === 0;
  badge.textContent = n;
}

function renderDownloads() {
  $('#downloadsList').innerHTML = state.downloads.length
    ? state.downloads.map((d) => `
      <div class="download-item ${d.progress >= 100 ? 'done' : ''}">
        <div class="di-top">
          <span class="di-name">${esc(d.name)}<span class="di-size">${esc(d.size)}</span></span>
          <span>${d.progress >= 100 ? 'Завершено' : d.progress + '%'}</span>
        </div>
        <div class="progress"><div class="fill" style="width:${d.progress}%"></div></div>
      </div>`).join('')
    : '<p class="empty-note">Загрузок нет</p>';
}

/* ---------- Расширения ---------- */

function renderExtensions() {
  $('#extensionsList').innerHTML = `
    <div class="ext-row">
      <span class="ext-name">Fuzor Translate</span>
      <button class="btn-ghost" id="extTranslateOpen" style="padding:6px 12px">Открыть</button>
    </div>
    <div class="ext-row">
      <span class="ext-name">AdBlock</span>
      <button class="switch ${state.ext.adblock ? 'on' : ''}" data-ext="adblock" role="switch" aria-checked="${state.ext.adblock}"></button>
    </div>
    <div class="ext-row">
      <span class="ext-name">Game Booster</span>
      <button class="switch ${state.gameMode ? 'on' : ''}" data-ext="gamebooster" role="switch" aria-checked="${state.gameMode}"></button>
    </div>`;
}

/* ---------- Выпадающие панели ---------- */

function closeDropdowns() {
  Object.values(dropdowns).forEach((d) => { d.hidden = true; });
  $('#tabContextMenu').hidden = true;
}

function openDropdown(name, anchor) {
  const wasHidden = dropdowns[name].hidden;
  closeDropdowns();
  if (!wasHidden) return;
  const d = dropdowns[name];
  d.hidden = false;
  if (name === 'downloads') renderDownloads();
  if (name === 'extensions') renderExtensions();
  const r = anchor.getBoundingClientRect();
  d.style.top = (r.bottom + 6) + 'px';
  d.style.left = Math.max(8, Math.min(r.left, window.innerWidth - d.offsetWidth - 16)) + 'px';
}

/* ---------- Контекстное меню вкладки ---------- */

function openTabContextMenu(id, x, y) {
  const t = state.tabs.find((tab) => tab.id === id);
  const menu = $('#tabContextMenu');
  menu.innerHTML = `
    <button class="menu-item" data-ctx="pin">📌 ${t.pinned ? 'Открепить' : 'Закрепить'}</button>
    <button class="menu-item" data-ctx="close">${icon('close')} Закрыть вкладку</button>
    <div class="menu-separator"></div>
    <div class="context-label">Группа вкладок</div>
    <div class="group-swatches">
      <button class="group-swatch none ${!t.group ? 'selected' : ''}" data-group="" title="Без группы"></button>
      ${GROUP_COLORS.map((c) => `
        <button class="group-swatch ${t.group === c.value ? 'selected' : ''}" data-group="${c.value}" style="background:${c.value}" title="${c.label}"></button>`).join('')}
    </div>`;
  menu.hidden = false;
  menu.style.left = Math.min(x, window.innerWidth - menu.offsetWidth - 8) + 'px';
  menu.style.top = Math.min(y, window.innerHeight - menu.offsetHeight - 8) + 'px';
  menu.onclick = (e) => {
    if (e.target.closest('[data-ctx="pin"]')) {
      t.pinned = !t.pinned;
      menu.hidden = true;
      renderTabs();
    } else if (e.target.closest('[data-ctx="close"]')) {
      closeTab(id);
    } else {
      const sw = e.target.closest('[data-group]');
      if (sw) {
        t.group = sw.dataset.group || null;
        menu.hidden = true;
        renderTabs();
        toast(t.group ? 'Вкладка добавлена в группу' : 'Группа снята');
      }
    }
  };
}

/* ---------- Модальные окна ---------- */

function openModal(title, html) {
  $('#modalTitle').textContent = title;
  $('#modalBody').innerHTML = html;
  $('#modalBackdrop').hidden = false;
}

function closeModal() {
  $('#modalBackdrop').hidden = true;
}

function openPasswords() {
  const rows = [
    { site: 'GitHub', login: 'alex@demo.dev' },
    { site: 'Steam', login: 'alex_gamer' },
    { site: 'Fuzor Mail', login: 'alex@fuzor.dev' },
  ];
  openModal('Пароли', rows.map((r) => `
    <div class="password-row">
      <span class="tab-favicon" style="background:#1E1E24">${r.site[0]}</span>
      <span style="flex:1"><strong>${r.site}</strong><br><span class="li-sub">${r.login}</span></span>
      <span class="pwd">••••••••</span>
    </div>`).join('') + '<p class="empty-note">Демо-данные прототипа</p>');
}

function openSettings() {
  const bgLabels = { default: 'Белый', warm: 'Тёплый', gray: 'Серый' };
  openModal('Настройки', `
    <div class="settings-block">
      <strong>Фон стартовой страницы</strong>
      <div class="bg-swatches">
        ${Object.keys(bgLabels).map((bg) => `
          <button class="bg-swatch ${state.background === bg ? 'selected' : ''}" data-bg="${bg}" title="${bgLabels[bg]}"></button>`).join('')}
      </div>
    </div>
    <div class="settings-block settings-switch-row">
      <strong>Виджет погоды</strong>
      <button class="switch ${state.showWeather ? 'on' : ''}" id="weatherSwitch" role="switch" aria-checked="${state.showWeather}"></button>
    </div>`);
}

/* ---------- Игровой режим ---------- */

let gameNotifTimer = null;

function syncGameControls() {
  $('#networkSwitch').classList.toggle('on', state.networkBoost);
  $('#networkSwitch').setAttribute('aria-checked', state.networkBoost);
  $('#dndSwitch').classList.toggle('on', state.dnd);
  $('#dndSwitch').setAttribute('aria-checked', state.dnd);
  $('#ramInput').value = state.ram;
  $('#ramValue').textContent = state.ram + ' МБ';
  $('#cpuInput').value = state.cpu;
  $('#cpuValue').textContent = state.cpu + '%';
}

function scheduleGameNotification() {
  clearTimeout(gameNotifTimer);
  gameNotifTimer = setTimeout(() => {
    if (!state.gameMode) return;
    if (state.dnd) toast('«Не беспокоить»: уведомление Steam заблокировано');
    else toast('Steam: ваш друг в сети 🎮');
  }, 9000);
}

function setGameMode(on) {
  state.gameMode = on;
  document.body.classList.toggle('game-mode', on);
  $('#gamePanel').hidden = !on;
  $('#gameModeBtn').classList.toggle('active', on);
  toast(on ? 'Игровой режим включён' : 'Игровой режим выключен', on ? 'accent' : '');
  if (on) scheduleGameNotification();
  saveSettings();
}

function toggleIncognito() {
  state.incognito = !state.incognito;
  document.body.classList.toggle('incognito', state.incognito);
  $('#incognitoChip').hidden = !state.incognito;
  $('#incognitoSwitch').classList.toggle('on', state.incognito);
  $('#incognitoSwitch').setAttribute('aria-checked', state.incognito);
  toast(state.incognito ? 'Инкогнито включён' : 'Инкогнито выключен');
}

/* ---------- Закладки / поделиться ---------- */

function toggleBookmark() {
  const t = activeTab();
  if (t.url.startsWith('fuzor://')) {
    toast('Сервисные страницы нельзя добавить в закладки');
    return;
  }
  const i = state.bookmarks.findIndex((b) => b.url === t.url);
  if (i >= 0) {
    state.bookmarks.splice(i, 1);
    toast('Удалено из закладок');
  } else {
    state.bookmarks.unshift({ title: t.title, url: t.url });
    toast('Добавлено в закладки', 'accent');
  }
  renderToolbar();
  if (state.openPanel === 'bookmarks') renderSidePanel('bookmarks');
}

async function sharePage() {
  const url = activeTab().url;
  try {
    await navigator.clipboard.writeText(url);
    toast('Ссылка скопирована: ' + url, 'accent');
  } catch (e) {
    toast('Ссылка: ' + url);
  }
}

/* ---------- События ---------- */

$('#newTabBtn').addEventListener('click', openNewTab);
$('#backBtn').addEventListener('click', goBack);
$('#forwardBtn').addEventListener('click', goForward);
$('#reloadBtn').addEventListener('click', reloadPage);
$('#homeBtn').addEventListener('click', goHome);
$('#bookmarkBtn').addEventListener('click', toggleBookmark);
$('#shareBtn').addEventListener('click', sharePage);
$('#gameModeBtn').addEventListener('click', () => setGameMode(!state.gameMode));
$('#sidePanelClose').addEventListener('click', closeSidePanel);
$('#modalClose').addEventListener('click', closeModal);

$('#menuBtn').addEventListener('click', () => openDropdown('menu', $('#menuBtn')));
$('#downloadsBtn').addEventListener('click', () => openDropdown('downloads', $('#downloadsBtn')));
$('#extensionsBtn').addEventListener('click', () => openDropdown('extensions', $('#extensionsBtn')));
$('#profileBtn').addEventListener('click', () => openDropdown('profile', $('#profileBtn')));

$('#addressInput').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  const v = e.target.value.trim();
  if (!v) return;
  if (v.startsWith('fuzor://')) {
    if (v.includes('newtab')) goHome();
  } else if (/^https?:\/\//i.test(v)) {
    openUrl(v);
  } else if (/^[\w-]+(\.[\w-]+)+([/?#]\S*)?$/.test(v)) {
    openUrl('https://' + v);
  } else {
    doSearch(v);
  }
  e.target.blur();
});

$('#tabs').addEventListener('click', (e) => {
  const close = e.target.closest('[data-close]');
  if (close) {
    closeTab(+close.dataset.close);
    return;
  }
  const tab = e.target.closest('.tab');
  if (tab) {
    state.activeTabId = +tab.dataset.id;
    renderAll();
  }
});

$('#tabs').addEventListener('contextmenu', (e) => {
  const tabEl = e.target.closest('.tab');
  if (!tabEl) return;
  e.preventDefault();
  openTabContextMenu(+tabEl.dataset.id, e.clientX, e.clientY);
});

$('#content').addEventListener('click', (e) => {
  const urlEl = e.target.closest('[data-url]');
  if (urlEl) {
    openUrl(urlEl.dataset.url);
    return;
  }
  const actionEl = e.target.closest('[data-action]');
  if (actionEl) {
    if (actionEl.dataset.action === 'home') goHome();
    if (actionEl.dataset.action === 'newtab') openNewTab();
  }
});

$('#content').addEventListener('submit', (e) => {
  if (e.target.id === 'bigSearch') {
    e.preventDefault();
    const q = $('#bigSearchInput').value.trim();
    if (q) doSearch(q);
  }
});

$('#sidebar').addEventListener('click', (e) => {
  const panel = e.target.closest('[data-panel]');
  if (panel) {
    toggleSidePanel(panel.dataset.panel);
    return;
  }
  const messenger = e.target.closest('[data-messenger]');
  if (messenger) {
    const tab = createTab(newtabPage());
    state.tabs.push(tab);
    state.activeTabId = tab.id;
    openUrl('https://' + messenger.dataset.messenger.toLowerCase() + '.com');
  }
});

$('#sidePanelBody').addEventListener('click', (e) => {
  const remove = e.target.closest('[data-remove]');
  if (remove) {
    state.bookmarks = state.bookmarks.filter((b) => b.url !== remove.dataset.remove);
    renderSidePanel('bookmarks');
    renderToolbar();
    return;
  }
  const urlEl = e.target.closest('[data-url]');
  if (urlEl) {
    openUrl(urlEl.dataset.url);
    return;
  }
  if (e.target.closest('#translateBtn')) {
    const from = $('#trLang').value;
    const dict = from === 'en' ? EN_RU : RU_EN;
    const text = $('#trInput').value;
    $('#trResult').textContent = text.replace(/[A-Za-zА-Яа-яЁё]+/g, (w) => dict[w.toLowerCase()] || w);
  }
});

$('#sidePanelBody').addEventListener('input', (e) => {
  if (e.target.id === 'notesArea') saveNotes(e.target.value);
});

$('#mainMenu').addEventListener('click', (e) => {
  const item = e.target.closest('[data-action]');
  if (!item) return;
  const action = item.dataset.action;
  if (action === 'incognito') {
    toggleIncognito();
    return;
  }
  closeDropdowns();
  if (action === 'history') openSidePanel('history');
  if (action === 'bookmarks') openSidePanel('bookmarks');
  if (action === 'passwords') openPasswords();
  if (action === 'settings') openSettings();
});

$('#profileDropdown').addEventListener('click', (e) => {
  if (e.target.closest('[data-action="settings"]')) {
    closeDropdowns();
    openSettings();
  }
});

$('#clearDownloads').addEventListener('click', () => {
  state.downloads = state.downloads.filter((d) => d.progress < 100);
  renderDownloads();
  renderDownloadsBadge();
});

$('#extensionsList').addEventListener('click', (e) => {
  const sw = e.target.closest('[data-ext]');
  if (sw) {
    if (sw.dataset.ext === 'adblock') {
      state.ext.adblock = !state.ext.adblock;
      toast('AdBlock ' + (state.ext.adblock ? 'включён' : 'выключен'));
      renderExtensions();
    }
    if (sw.dataset.ext === 'gamebooster') {
      setGameMode(!state.gameMode);
      renderExtensions();
    }
    return;
  }
  if (e.target.closest('#extTranslateOpen')) {
    closeDropdowns();
    openSidePanel('translator');
  }
});

$('#modalBody').addEventListener('click', (e) => {
  const bg = e.target.closest('[data-bg]');
  if (bg) {
    state.background = bg.dataset.bg;
    saveSettings();
    openSettings();
    if (activeTab().type === 'newtab') renderContent();
    return;
  }
  if (e.target.closest('#weatherSwitch')) {
    state.showWeather = !state.showWeather;
    saveSettings();
    openSettings();
    if (activeTab().type === 'newtab') renderContent();
  }
});

$('#modalBackdrop').addEventListener('click', (e) => {
  if (e.target.id === 'modalBackdrop') closeModal();
});

$('#ramInput').addEventListener('input', (e) => {
  state.ram = +e.target.value;
  $('#ramValue').textContent = state.ram + ' МБ';
  saveSettings();
});

$('#cpuInput').addEventListener('input', (e) => {
  state.cpu = +e.target.value;
  $('#cpuValue').textContent = state.cpu + '%';
  saveSettings();
});

$('#networkSwitch').addEventListener('click', () => {
  state.networkBoost = !state.networkBoost;
  syncGameControls();
  toast('Сетевой бустер ' + (state.networkBoost ? 'включён' : 'выключен'), state.networkBoost ? 'accent' : '');
  saveSettings();
});

$('#dndSwitch').addEventListener('click', () => {
  state.dnd = !state.dnd;
  syncGameControls();
  toast(state.dnd ? 'Режим «Не беспокоить» включён' : 'Уведомления снова разрешены');
  saveSettings();
});

document.addEventListener('click', (e) => {
  if (e.target.closest('.dropdown') || e.target.closest('.context-menu')) return;
  if (e.target.closest('#menuBtn, #downloadsBtn, #extensionsBtn, #profileBtn')) return;
  closeDropdowns();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'F1') {
    e.preventDefault();
    setGameMode(!state.gameMode);
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 't') {
    e.preventDefault();
    openNewTab();
  }
  if (e.key === 'Escape') {
    closeDropdowns();
    closeModal();
    closeSidePanel();
  }
});

setInterval(() => {
  let changed = false;
  state.downloads.forEach((d) => {
    if (d.progress < 100) {
      d.progress = Math.min(100, d.progress + 1 + Math.floor(Math.random() * 4));
      changed = true;
      if (d.progress >= 100) toast('Загрузка завершена: ' + d.name, 'accent');
    }
  });
  if (changed) {
    renderDownloadsBadge();
    if (!dropdowns.downloads.hidden) renderDownloads();
  }
}, 1000);

/* ---------- Инициализация ---------- */

function init() {
  loadSettings();
  state.tabs = [
    createTab({ type: 'page', title: 'Fuzor Mail', url: 'https://mail.fuzor.dev', letter: 'M', color: '#FFC107' }, true),
    createTab({ type: 'page', title: 'GitHub', url: 'https://github.com', letter: 'G', color: '#24292F' }),
    createTab({ type: 'page', title: 'YouTube', url: 'https://youtube.com', letter: 'Y', color: '#FF0000' }),
    createTab(newtabPage()),
  ];
  state.activeTabId = state.tabs[state.tabs.length - 1].id;
  document.body.classList.toggle('game-mode', state.gameMode);
  document.body.classList.toggle('incognito', state.incognito);
  $('#gamePanel').hidden = !state.gameMode;
  $('#gameModeBtn').classList.toggle('active', state.gameMode);
  $('#incognitoChip').hidden = !state.incognito;
  syncGameControls();
  renderAll();
}

init();
