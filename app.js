'use strict';
// 下載檔的網址和大小。空的＝還沒開放，按鈕不會假裝可以按
const GET = {
  win: { url: 'https://github.com/whispersinthemist/whispersinthemist.github.io/releases/download/v0.2.0/WhispersInTheMist_0.2.0.zip', size: '137 MB' },
  and: { url: 'https://github.com/whispersinthemist/whispersinthemist.github.io/releases/download/v0.2.0/WhispersInTheMist_0.2.0.apk', size: '128 MB' },
  ios: { url: '', size: '' },
};
// 免費試玩的名額：repo 是放安裝檔的 GitHub 專案（帳號/名字），max 是一共幾個。
// 網頁會問 GitHub 已經被下載幾次；滿了按鈕就關掉。max 是 0 就不限制、也不顯示。
const SLOT = { repo: 'whispersinthemist/whispersinthemist.github.io', max: 104 }; // 給玩家 100 個；多的 4 個是上線時測試用掉的
let used = null; // 已經下載幾次；null＝還不知道
// 回報送到這張 Google 表單。open＝false：先不讓人送
const FORM = {
  open: true,
  url: 'https://docs.google.com/forms/d/e/1FAIpQLSc_spZKizX6Yg5vj528Th7zPfTPa_PBHas_GaTWMtH1tsuQRw/',
  kind: 'entry.377387395', a: 'entry.1987648302', b: 'entry.2127453517', c: 'entry.877017191',
};

const $ = i => document.getElementById(i), all = (s, r = document) => [...r.querySelectorAll(s)];
const { lang: LANG, t: T, guide: GUIDE, arms: ARMS, folk: FOLK, subs: SUBS, tale: TALE, atlas: ATLAS, news: NEWS } = window.TEXT;
const NAME = { en: 'English', 'zh-Hant': '繁體中文', 'zh-Hans': '简体中文', ja: '日本語', ko: '한국어', es: 'Español', fr: 'Français', de: 'Deutsch' };
const FONT = { 'zh-Hant': ['Noto+Serif+TC:wght@700', 'Noto+Sans+TC:wght@400;500;700'], 'zh-Hans': ['Noto+Serif+SC:wght@700', 'Noto+Sans+SC:wght@400;500;700'], ja: ['Noto+Serif+JP:wght@700', 'Noto+Sans+JP:wght@400;500;700'], ko: ['Noto+Serif+KR:wght@700', 'Noto+Sans+KR:wght@400;500;700'] };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
let L = 0; // 現在是第幾種語言
const t = k => T[k][L];

/* ---------- 語言：先是英文，玩家自己換；換過會記住 ---------- */
function setLang(code, save) {
  L = Math.max(0, LANG.indexOf(code)); code = LANG[L]; document.documentElement.lang = code; $('lang').value = code;
  if (FONT[code] && !$('f_' + code)) {
    const l = el('link'); l.id = 'f_' + code; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?' + FONT[code].map(f => 'family=' + f).join('&') + '&display=swap'; document.head.append(l);
  }
  all('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); });
  drawMap(); drawFolk(); drawSubs(); drawTabs(); drawNews(); drawGet(); drawForms(); naming();
  if (save) try { localStorage.setItem('wm_lang', code); } catch { }
}

/* ---------- 世界地圖：選一個地方，燈照過去，旁邊放那裡的影片 ---------- */
let spot = 'spawn_map', mapOn = false;
function drawMap() {
  const box = $('atlas');
  if (!box.querySelector('button')) box.append(...ATLAS.map(a => {
    const b = el('button', a.trial ? 'trial' : ''); b.type = 'button'; b.dataset.id = a.id; b.append(el('span')); b.style.cssText = `left:${a.x}%;top:${a.y}%;width:${a.s * .86}%`;
    b.onclick = () => { spot = a.id; drawMap(); center(true); }; return b;
  }));
  const a = ATLAS.find(x => x.id === spot), g = GUIDE.find(x => x.id === spot); box.style.setProperty('--x', a.x + '%'); box.style.setProperty('--y', a.y + '%'); box.style.setProperty('--r', a.s * .8 + '%');
  all('button', box).forEach(b => { b.setAttribute('aria-pressed', b.dataset.id === spot); b.firstChild.textContent = GUIDE.find(x => x.id === b.dataset.id).name[L]; });
  $('mname').textContent = g.name[L]; $('msay').textContent = g.say[L]; $('mwhere').textContent = t(a.trial ? 'in_trial' : 'in_full'); $('mwhere').classList.toggle('trial', a.trial);
  if ($('mview').dataset.id === spot) return; $('mview').dataset.id = spot;
  const v = el('video'); Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'none', poster: `media/g_${spot}.jpg`, src: `media/g_${spot}.mp4` }); v.setAttribute('aria-hidden', 'true'); if (calm) v.controls = true;
  $('mview').replaceChildren(v); if (!calm && mapOn) v.play().catch(() => { });
}
function center(soft) { if ($('map').hidden) return; const p = $('pan'), a = ATLAS.find(x => x.id === spot); if (p.scrollWidth > p.clientWidth) p.scrollTo({ left: p.scrollWidth * a.x / 100 - p.clientWidth / 2, behavior: soft && !calm ? 'smooth' : 'auto' }); }
new IntersectionObserver(es => { mapOn = es[0].isIntersecting; const v = $('mview').querySelector('video'); if (v && !calm) mapOn ? v.play().catch(() => { }) : v.pause(); }, { rootMargin: '120px' }).observe($('mview'));

/* ---------- 最新消息：公告釘在最前面 ---------- */
function drawNews() {
  const day = new Intl.DateTimeFormat(LANG[L], { dateStyle: 'long', timeZone: 'UTC' });
  $('posts').replaceChildren(...[...NEWS].sort((a, b) => b.pin - a.pin).map(n => {
    const p = el('article', n.pin ? 'pin' : ''), when = el('time', '', day.format(new Date(n.on))); when.dateTime = n.on;
    if (n.pin) p.append(el('p', 'tag', t('pinned'))); p.append(when, el('h3', '', n.h[L]), el('p', '', n.p[L])); return p;
  }));
}

/* ---------- 人物：點一個人，看大圖、介紹，聽他說一句 ---------- */
let who = FOLK[0].id; const voice = $('voice');
function drawFolk() {
  if (!$('faces').children.length) $('faces').append(...FOLK.map(f => {
    const b = el('button'), i = el('img'); b.type = 'button'; b.dataset.id = f.id; i.src = `img/p_${f.id}.png`; i.alt = ''; i.loading = 'lazy'; b.append(i);
    b.onclick = () => { if (who === f.id) return; who = f.id; voice.pause(); drawFolk(); const p = $('whopic'); if (!calm) { p.classList.remove('step'); void p.offsetWidth; p.classList.add('step'); } };
    return b;
  }));
  const f = FOLK.find(x => x.id === who); all('button', $('faces')).forEach((b, i) => { b.setAttribute('aria-pressed', b.dataset.id === who); b.setAttribute('aria-label', FOLK[i].name[L]); });
  if (!$('whopic').src.endsWith(`p_${who}.png`)) $('whopic').src = `img/p_${who}.png`; $('whoname').textContent = f.name[L]; $('whosay').textContent = f.line[L]; $('whobio').textContent = f.bio[L]; hearing();
}
function hearing() { $('hear').lastElementChild.textContent = t(voice.paused ? 'hear' : 'hush'); }
$('hear').onclick = () => { if (!voice.paused) return voice.pause(); voice.src = `media/v_${who}.mp3`; voice.play().catch(hearing); };
for (const e of ['play', 'pause', 'ended']) voice.addEventListener(e, hearing);

/* ---------- 圖鑑 ---------- */
const CATS = ['foe', 'beast', 'folk', 'build', 'arm']; let cat = 'foe', pick = 'imp';
function drawTabs() {
  $('tabs').replaceChildren(...CATS.map(c => {
    const b = el('button', '', t('c_' + c)); b.type = 'button'; b.role = 'tab'; b.id = 'tab_' + c; b.setAttribute('aria-selected', c === cat); b.tabIndex = c === cat ? 0 : -1;
    b.onclick = () => { cat = c; if (c !== 'arm') pick = GUIDE.find(g => g.cat === c).id; drawTabs(); };
    b.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { $('tab_' + CATS[(CATS.indexOf(c) + d + CATS.length) % CATS.length]).click(); $('tab_' + cat).focus(); } };
    return b;
  }));
  $('book').hidden = cat === 'arm'; $('arms').hidden = cat !== 'arm';
  if (cat === 'arm') {
    $('arms').replaceChildren(el('p', '', t('arm_p')), ...ARMS.map((a, i) => { const d = el('div'), p = el('i'); p.style.backgroundPositionX = -96 * i + 'px'; d.append(p, el('span', '', a[L])); return d; })); return;
  }
  $('list').replaceChildren(...GUIDE.filter(g => g.cat === cat).map(g => {
    const b = el('button'); b.type = 'button'; b.setAttribute('aria-pressed', g.id === pick); b.style.backgroundImage = `url(media/g_${g.id}.jpg)`; b.append(el('span', '', g.name[L]));
    b.onclick = () => { pick = g.id; all('button', $('list')).forEach(x => x.setAttribute('aria-pressed', x === b)); showPick(); if (innerWidth <= 960) $('book').scrollIntoView({ block: 'start' }); };
    return b;
  }));
  showPick();
}
function showPick() {
  const g = GUIDE.find(x => x.id === pick); $('gname').textContent = g.name[L]; $('gsay').textContent = g.say[L];
  if ($('view').dataset.id === pick) return; $('view').dataset.id = pick;
  if (g.cat === 'build') { const i = el('img'); i.src = `media/g_${pick}.jpg`; i.alt = ''; $('view').replaceChildren(i); return; }
  const v = el('video'); Object.assign(v, { muted: true, loop: true, playsInline: true, poster: `media/g_${pick}.jpg`, src: `media/g_${pick}.mp4` }); v.setAttribute('aria-hidden', 'true'); if (calm) v.controls = true;
  $('view').replaceChildren(v); if (!calm && guideOn) v.play().catch(() => { });
}
let guideOn = false;
new IntersectionObserver(es => { guideOn = es[0].isIntersecting; const v = $('view').querySelector('video'); if (v && !calm) guideOn ? v.play().catch(() => { }) : v.pause(); }, { rootMargin: '120px' }).observe($('view'));

/* ---------- 下載 ---------- */
const ART = {
  win: '<rect x="6" y="10" width="50" height="34"/><path d="M22 54h18M31 44v10"/>',
  and: '<rect x="17" y="5" width="28" height="52" rx="4"/><path d="M27 49h8"/>',
  ios: '<rect x="10" y="6" width="42" height="50" rx="4"/><path d="M27 49h8"/>',
};
const mine = /android/i.test(navigator.userAgent) ? 'and' : /iphone|ipad|ipod/i.test(navigator.userAgent) || (/mac/i.test(navigator.platform) && navigator.maxTouchPoints > 1) ? 'ios' : 'win';
const left = () => SLOT.max && used !== null ? Math.max(0, SLOT.max - used) : null;
function getBtn(k) {
  const g = GET[k];
  if (g.url && left() === 0) { const b = el('button', 'btn', t('full')); b.type = 'button'; b.disabled = true; return b; }
  if (!g.url) { const b = el('button', 'btn', t('soon')); b.type = 'button'; b.disabled = true; return b; }
  const a = el('a', 'btn', t('dl_' + k)); a.href = g.url; return a;
}
function drawGet() {
  $('left').textContent = left() === null ? '' : t('left').replace('{n}', left());
  const order = ['win', 'and', 'ios'].sort((a, b) => (b === mine) - (a === mine));
  $('os').replaceChildren(...order.map(k => {
    const r = el('article'), w = el('div'); r.innerHTML = `<svg viewBox="0 0 62 62" aria-hidden="true">${ART[k]}</svg>`;
    w.append(el('h3', '', { win: 'Windows', and: 'Android', ios: 'iPhone, iPad' }[k]), el('p', '', t(k + '_r') + (GET[k].size ? '  ·  ' + GET[k].size : ''))); r.append(w, getBtn(k));
    if (k !== 'ios') { const d = el('details'); d.append(el('summary', '', t('how')), el('p', '', t(k + '_how'))); r.append(d); }
    return r;
  }));
  const m = $('mainget'), g = left() === 0 ? { url: '' } : GET[mine]; m.textContent = g.url ? t('dl_' + mine) : t('nav_get'); m.href = g.url || '#get';
}

async function countUsed() { // 每一個版本、每一個安裝檔的下載次數加起來
  if (!SLOT.max || !SLOT.repo) return;
  try {
    const r = await fetch(`https://api.github.com/repos/${SLOT.repo}/releases?per_page=100`); if (!r.ok) return;
    used = (await r.json()).flatMap(x => x.assets).filter(a => /\.(zip|apk)$/.test(a.name)).reduce((n, a) => n + a.download_count, 0); drawGet();
  } catch { }
}

/* ---------- 三個回報區 ---------- */
function drawForms() {
  all('form').forEach(f => { const b = f.querySelector('.btn'); b.disabled = !FORM.open; if (!FORM.open) b.textContent = t('soon'); });
}
all('form').forEach(f => f.addEventListener('submit', async e => {
  e.preventDefault(); if (!FORM.open) return;
  const b = f.querySelector('.btn'), say = f.querySelector('.say'), q = new URLSearchParams({ [FORM.kind]: f.dataset.kind });
  if (!f.a.value.trim()) { say.textContent = t('need'); f.a.focus(); return; }
  for (const k of ['a', 'b', 'c']) if (f[k] && f[k].value.trim()) q.set(FORM[k], f[k].value.trim());
  b.disabled = true; b.textContent = t('sending'); say.textContent = '';
  try { await fetch(FORM.url + 'formResponse', { method: 'POST', mode: 'no-cors', body: q, signal: AbortSignal.timeout(15000) }); f.reset(); say.textContent = t('sent'); }
  catch { const a = el('a', '', t('open_form')); a.href = `${FORM.url}viewform?usp=pp_url&${FORM.kind}=${encodeURIComponent(f.dataset.kind)}`; a.target = '_blank'; a.rel = 'noopener'; say.replaceChildren(t('fail') + ' ', a); }
  b.disabled = false; b.textContent = t('send');
}));

/* ---------- 影片：預告片、故事有聲音，按了才播；特點的影片沒聲音，看得到就自己播 ---------- */
const film = $('film'), tale = $('tale'), loud = [film, tale, voice];
const tracks = [[film, SUBS], [tale, TALE]].map(([v, list]) => [v.addTextTrack('captions', 'subs', 'en'), list]);
function drawSubs() { for (const [tr, list] of tracks) { tr.mode = 'hidden'; while (tr.cues?.length) tr.removeCue(tr.cues[0]); for (const [a, b, s] of list) tr.addCue(new VTTCue(a, b, s[L])); tr.mode = 'showing'; } }
for (const v of loud) v.addEventListener('play', () => loud.forEach(x => x !== v && x.pause()));
all('.play').forEach(b => { b.onclick = () => { const v = b.previousElementSibling; v.controls = true; b.hidden = true; v.play().catch(() => { }); v.focus(); }; });
const seen = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? e.target.play().catch(() => { }) : e.target.pause()), { rootMargin: '80px' });
all('.reel video,video[data-loop]').forEach(v => { if (!calm) seen.observe(v); else if (v.dataset.loop != null) v.controls = true; });
const day = $('dayvid'), hours = all('#hours li');   // 一天：影片播到幾點，那一段就亮起來
function clock() { const p = day.duration ? day.currentTime / day.duration : 0, s = p < 0.46 ? 0 : p < 0.72 ? 1 : 2; $('sun').style.left = p * 100 + '%'; hours.forEach((e, i) => e.classList.toggle('on', i === s)); if (!day.paused) requestAnimationFrame(clock); }
day.addEventListener('play', clock); day.addEventListener('seeked', clock); clock();

/* ---------- 一頁放一種東西：主頁是特點，其他的按了才進去。網址後面的 #get 就是下載那一頁 ---------- */
const PAGES = all('[data-page]'), MAIN = { home: '', watch: 'nav_watch', story: 'nav_story', map: 'nav_map', people: 'c_folk', guide: 'nav_guide', news: 'nav_news', get: 'nav_get', tell: 'nav_tell' }, spotY = {};
let page = 'home';
const at = () => { const k = location.hash.slice(1); return k in MAIN ? k : 'home'; };
function naming() { document.title = (page === 'home' ? '' : t(MAIN[page]) + ' | ') + 'Whispers in the Mist'; }
function bar() { $('bar').classList.toggle('on', page !== 'home' || scrollY > innerHeight * 0.55); }
function menu(open) { $('bar').classList.toggle('open', open); $('menu').setAttribute('aria-expanded', open); }
function show(k, y) {
  if (k !== page) { spotY[page] = scrollY; loud.forEach(v => v.pause()); }
  page = k; PAGES.forEach(e => { e.hidden = e.dataset.page !== k; }); document.body.classList.toggle('sub', k !== 'home'); menu(false);
  all('nav a').forEach(a => a.hash === '#' + k ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  scrollTo({ top: y || 0, behavior: 'instant' }); naming(); bar(); if (k === 'map') center();
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) { if (!e.target.closest('#bar')) menu(false); return; }
  const k = a.hash.slice(1); if (!(k in MAIN) || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault(); if (k !== page) try { history.pushState(null, '', '#' + k); } catch { } show(k); $('main').focus({ preventScroll: true });
});
try { history.scrollRestoration = 'manual'; } catch { }
addEventListener('popstate', () => { const k = at(); if (k !== page) show(k, spotY[k]); });
$('menu').onclick = () => menu(!$('bar').classList.contains('open'));
addEventListener('keydown', e => { if (e.key === 'Escape' && $('bar').classList.contains('open')) { menu(false); $('menu').focus(); } });
addEventListener('scroll', bar, { passive: true }); addEventListener('resize', bar);

/* ---------- 最上面：跟遊戲主選單同一個畫法（assets/shaders/title_world.gdshader） ---------- */
const FRAG = `precision highp float;uniform sampler2D A,B,N;uniform float K;uniform vec2 R;uniform float F;
const float O1=13.,O2=21.;
float n1(float t){return texture2D(N,vec2(t,.37)).r;}
float gone(float t,float a,float b){return smoothstep(a-.7,a,t)*(1.-smoothstep(a+.7,a+.7+b,t));}
float bolt(float t,float a){return smoothstep(a-.35,a,t)*(1.-smoothstep(a,a+1.2,t));}
float cloud(vec2 p,float t){float a=texture2D(N,p+vec2(-t,t*.13)).r;float b=texture2D(N,p*2.3+vec2(-t*1.7,-t*.21)+a*.12).g;return a*.66+b*.34;}
float grain(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))))-.5;}
void main(){vec2 s=gl_FragCoord.xy/R;s.y=1.-s.y;float r=R.x/R.y,g=16./9.;vec2 U=r>g?vec2(s.x,.5+(s.y-.5)*g/r):vec2(F+(s.x-F)*r/g,s.y);
vec2 lamp=vec2(.795,.664),face=vec2(.812,.232),crack=vec2(.691,.185),W=vec2(1.78,1.);
float t=mod(K,27.),here=step(O1+.35,t)*step(t,O2+.35),dark=max(gone(t,O1,2.4),gone(t,O2,2.));
vec3 c=mix(texture2D(A,U).rgb,texture2D(B,U).rgb,here);
float glow=exp(-length((U-lamp)*W)*5.);c=mix(pow(c,vec3(1.28))*.94,c,glow);
vec2 k=(U-crack)*vec2(2.2,3.2);float sky=exp(-dot(k,k)*3.)*(1.-smoothstep(.38,.52,U.y)),fl=max(bolt(t,6.2),bolt(t,17.6)*.8);
c*=1.+sky*(.1*sin(K*.55)+.85*fl);
float weak=smoothstep(O1-5.,O1-.6,t)*step(t,O1+.35),f=.92+.36*(n1(K*.11)-.5)-weak*.75*smoothstep(.46,.62,n1(K*.16+.5));f=mix(f,.7+.5*(n1(K*.13)-.5),here);
float e=length((U-lamp)*W),warm=smoothstep(.02,.16,c.r-c.b)*exp(-e*2.);c*=mix(1.,max(f,.05),warm);c+=vec3(1.,.46,.14)*exp(-e*9.)*.12*(f-.75);
float hood=1.-smoothstep(.035,.085,length((U-face)*W*vec2(1.,.8)));c*=1.-hood*clamp(.62-.45*smoothstep(.4,.65,n1(K*.05+.2))-.8*fl,0.,.62);
float bh=1.-smoothstep(.737,.767,U.x)*(1.-smoothstep(.93,.96,U.x))*smoothstep(.085,.115,U.y);vec2 p=U*W;
float mid=smoothstep(.34,.56,U.y)*(1.-smoothstep(.7,.86,U.y))*smoothstep(.18,.4,U.x),a=smoothstep(.4,.74,cloud(p*vec2(.55,1.2),K*.0075))*mid*.44*mix(1.,.55,here);
float low=smoothstep(.66,1.,U.y),b=smoothstep(.38,.78,cloud(p*vec2(.42,.95)+.37,K*.015))*low*.52;vec3 fog=vec3(.162,.233,.319);
c=mix(c,fog*.55,a*bh);c=mix(c,fog*.35,b*mix(.45,1.,bh));c*=1.-dark;c+=grain(gl_FragCoord.xy+floor(K*10.)*vec2(17.,31.))*.014;
c*=1.-.92*smoothstep(.86,1.,s.y);gl_FragColor=vec4(max(c,0.),1.);}`;
async function scene() {
  const cv = $('scene'), gl = cv.getContext('webgl', { alpha: false, antialias: false }); if (!gl) return cv.remove();
  const load = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
  const pics = await Promise.all(['img/title.webp', 'img/title_near.webp', 'img/noise.png'].map(load));
  const pr = gl.createProgram(); for (const [k, src] of [[gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(pr, s); }
  gl.linkProgram(pr); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
  pics.forEach((im, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); const w = i === 2 ? gl.REPEAT : gl.CLAMP_TO_EDGE; for (const [a, b] of [[gl.TEXTURE_WRAP_S, w], [gl.TEXTURE_WRAP_T, w], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.uniform1i(gl.getUniformLocation(pr, 'ABN'[i]), i); });
  const u = n => gl.getUniformLocation(pr, n), K = u('K'), R = u('R'), F = u('F'); let on = true, clock = 3, last = 0;
  const draw = ms => {
    if (on && ms - last > 30) {
      clock += last ? Math.min(0.1, (ms - last) / 1000) : 0; last = ms; const d = Math.min(1.25, devicePixelRatio || 1), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); gl.uniform1f(K, clock); gl.uniform2f(R, w, h); gl.uniform1f(F, w < h ? 0.8 : 0.74); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (!calm) requestAnimationFrame(draw);
  };
  new IntersectionObserver(e => { on = e[0].isIntersecting; last = 0; }).observe(cv); requestAnimationFrame(draw); if (calm) addEventListener('resize', () => { last = 0; requestAnimationFrame(draw); });
}
scene().catch(e => { console.warn('scene', e); $('scene').remove(); });

$('lang').append(...LANG.map(l => { const o = el('option', '', NAME[l]); o.value = l; o.lang = l; return o; }));
$('lang').onchange = e => setLang(e.target.value, true);
let saved = 'en'; try { saved = localStorage.getItem('wm_lang') || 'en'; } catch { }
setLang(saved); show(at());
countUsed();
center(); addEventListener('resize', () => center());
