import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const draft = process.argv.includes('--draft');
const keep = !draft || process.argv.includes('--keep');
const out = keep ? join(root, 'dist') : mkdtempSync(join(tmpdir(), 'gulhanbt-'));
const read = path => readFileSync(join(root, path), 'utf8');
const json = path => {
  try {
    return JSON.parse(read(path));
  } catch (error) {
    throw new Error(`${path}: ${error.message}`);
  }
};
const problems = [];

const plan = json('content/plan.json');
const outcomes = json('content/outcomes.json');
const icons = json('content/icons.json');
const apps = json('content/apps.json');

const months = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const pad = n => String(n).padStart(2, '0');
const iso = date => date.toISOString().slice(0, 10);
const shift = (text, days) => {
  const date = new Date(text + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + days);
  return iso(date);
};
const dayText = text => {
  const [, m, d] = text.split('-').map(Number);
  return `${d} ${months[m - 1]}`;
};
const rangeText = (a, b) => (a.slice(5, 7) === b.slice(5, 7) ? `${Number(a.slice(8))}–${dayText(b)}` : `${dayText(a)} – ${dayText(b)}`);
const longDate = text => `${dayText(text)} ${text.slice(0, 4)}`;

const esc = text => String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const rich = text => esc(text).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
const plain = text => String(text).replace(/`|\*\*/g, '');
const data = value => JSON.stringify(value).replace(/</g, '\\u003c');
const slugText = text => text.toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' })[c]).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const icon = (name, extra = '') => {
  const rows = icons[name];
  const width = rows[0].length;
  const parts = [];
  rows.forEach((row, y) => {
    if (row.length !== width) problems.push(`icon ${name}: row ${y} has ${row.length} cells, expected ${width}`);
    let x = 0;
    while (x < row.length) {
      const c = row[x];
      let end = x + 1;
      while (row[end] === c) end++;
      if (c !== '.') parts.push(`<rect class="${c}" x="${x}" y="${y}" width="${end - x}" height="1"${extra ? ` style="--i:${rows.length - y}"` : ''}/>`);
      x = end;
    }
  });
  return `<svg class="pix ${extra}" viewBox="0 0 ${width} ${rows.length}" aria-hidden="true">${parts.join('')}</svg>`;
};

const shapes = ['start', 'input', 'process', 'decision', 'end'];
const blockKinds = ['event', 'motion', 'looks', 'sound', 'control', 'sensing', 'operator', 'data', 'own'];
const renderBlock = (block, where) => {
  if (typeof block === 'string') return `<p>${rich(block)}</p>`;
  const kind = Object.keys(block)[0];
  const value = block[kind];
  if (kind === 'list') return `<ul>${value.map(item => `<li>${rich(item)}</li>`).join('')}</ul>`;
  if (kind === 'steps') return `<ol>${value.map(item => `<li>${rich(item)}</li>`).join('')}</ol>`;
  if (kind === 'note') return `<p class="note">${rich(value)}</p>`;
  if (kind === 'table') {
    value.rows.forEach(row => row.length !== value.head.length && problems.push(`${where}: table row width`));
    return `<div class="scroll"><table><thead><tr>${value.head.map(cell => `<th scope="col">${rich(cell)}</th>`).join('')}</tr></thead><tbody>${value.rows.map(row => `<tr>${row.map(cell => `<td>${rich(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  if (kind === 'blocks') return `<ol class="blocks">${value.map(item => {
    if (!blockKinds.includes(item.kind)) problems.push(`${where}: unknown block kind ${item.kind}`);
    return `<li class="k-${item.kind}" style="--d:${item.depth || 0}">${rich(item.text)}</li>`;
  }).join('')}</ol>`;
  if (kind === 'flow') return `<ol class="flow">${value.map(item => {
    if (!shapes.includes(item.shape)) problems.push(`${where}: unknown shape ${item.shape}`);
    const answer = item.shape === 'decision' ? `<small>Evet: ${rich(item.yes)}<br>Hayır: ${rich(item.no)}</small>` : '';
    return `<li class="s-${item.shape}"><div class="shape"><span>${rich(item.text)}</span></div>${answer}</li>`;
  }).join('')}</ol>`;
  problems.push(`${where}: unknown block ${kind}`);
  return '';
};
const blockText = block => {
  if (typeof block === 'string') return plain(block);
  const value = Object.values(block)[0];
  if (typeof value === 'string') return plain(value);
  if (Array.isArray(value)) return value.map(item => plain(item.text || item)).join(' ');
  return [value.head, ...value.rows].flat().map(plain).join(' ');
};

const nav = [
  ['grade5/index.html', '5. sınıf'],
  ['grade6/index.html', '6. sınıf'],
  ['tests/index.html', 'Testler'],
  ['games/index.html', 'Oyunlar'],
  ['tools/index.html', 'Sınıf araçları'],
  ['posts/index.html', 'Yazılar']
];
const favicon = 'data:image/svg+xml,' + encodeURIComponent(icon('rose').replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"').replace(/class="pix "/, '').replace(/class="(\w)"/g, (_, c) => `fill="${{ m: '#8e0f40', r: '#c8185a', p: '#ff9fc0', g: '#2f9e62', l: '#7fd3a2' }[c]}"`));

const pages = [];
const emit = (path, { title, description, body, scripts = [], styles = [] }) => {
  const up = '../'.repeat(path.split('/').length - 1);
  const section = path.split('/')[0];
  const html = `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="icon" href="${favicon}">
<link rel="stylesheet" href="${up}assets/fonts.css">
<link rel="stylesheet" href="${up}assets/site.css">
${styles.map(href => `<link rel="stylesheet" href="${up}${href}">\n`).join('')}</head>
<body>
<a class="skip" href="#main">İçeriğe geç</a>
<header class="top"><div class="wrap">
<a class="brand" href="${up}index.html">${icon('rose')}<span>GülhanBT</span></a>
<button class="btn quiet menu" type="button" aria-expanded="false">Menü</button>
<nav class="nav" aria-label="Ana menü">${nav.map(([href, label]) => `<a href="${up}${href}"${href.startsWith(section + '/') ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
<button class="btn quiet size" type="button" aria-pressed="false">Büyük yazı</button>
<form class="find" action="${up}search.html" role="search"><input type="search" name="q" aria-label="Sitede ara" placeholder="Konu ya da terim"><button>Ara</button></form>
</div></header>
<main id="main">
${body.replaceAll('{up}', up)}
</main>
<footer class="foot"><div class="wrap">
<div><a class="brand" href="${up}index.html">${icon('rose')}<span>GülhanBT</span></a><p>Bilişim Teknolojileri ve Yazılım dersi için ücretsiz notlar, testler, oyunlar ve sınıf araçları. Üyelik ve reklam yok.</p></div>
<ul>${nav.slice(0, 3).map(([href, label]) => `<li><a href="${up}${href}">${label}</a></li>`).join('')}</ul>
<ul>${nav.slice(3).map(([href, label]) => `<li><a href="${up}${href}">${label}</a></li>`).join('')}<li><a href="${up}about.html">Hakkında</a></li></ul>
</div></footer>
<script src="${up}assets/site.js"></script>
${scripts.map(item => (item.startsWith('<') ? item : `<script src="${up}${item}"></script>`)).join('\n')}
</body>
</html>
`;
  const file = join(out, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
  pages.push(path);
};
const index = [];
const note = (kind, title, summary, url, text) => index.push({ kind, title, summary, url, text });

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'assets'), { recursive: true });

const starts = [];
for (const term of plan.terms) {
  for (let day = term.start; day <= term.end; day = shift(day, 7)) {
    if (!plan.breaks.some(item => day >= item.start && day <= item.end)) starts.push(day);
  }
}

const lessonKey = (grade, week) => `${grade}-${pad(week)}`;
const checkLesson = (lesson, key) => {
  const fail = text => problems.push(`lesson ${key}: ${text}`);
  for (const field of ['summary', 'goals', 'sections', 'terms', 'activity', 'worksheet', 'quiz']) if (!lesson[field]) fail(`missing ${field}`);
  if (lesson.quiz.length < 6) fail(`only ${lesson.quiz.length} questions`);
  lesson.quiz.forEach((item, i) => {
    if (item.options.length !== 4 || new Set(item.options).size !== 4) fail(`question ${i + 1} needs 4 different options`);
    if (!Number.isInteger(item.answer) || item.answer < 0 || item.answer > 3) fail(`question ${i + 1} answer index`);
    if (!item.why) fail(`question ${i + 1} has no explanation`);
    if (item.options.some(text => /hepsi|hiçbiri|yukarıdaki/i.test(text))) fail(`question ${i + 1} uses an option that breaks when shuffled`);
  });
  if (/\p{Extended_Pictographic}/u.test(JSON.stringify(lesson))) fail('emoji found');
};

const lessons = {};
for (const grade of ['5', '6']) {
  plan.grades[grade].forEach((entry, i) => {
    entry.start = starts[i];
    entry.end = shift(starts[i], 4);
    entry.range = rangeText(entry.start, entry.end);
    entry.path = entry.special ? null : `grade${grade}/week-${pad(entry.week)}.html`;
    if (entry.special) return;
    const key = lessonKey(grade, entry.week);
    const file = `content/lessons/${key}.json`;
    if (existsSync(join(root, file))) {
      const lesson = json(file);
      checkLesson(lesson, key);
      lessons[key] = lesson;
    } else {
      entry.path = null;
      if (!draft) problems.push(`lesson ${key}: file missing`);
    }
  });
}
if (starts.length !== 37) problems.push(`calendar gives ${starts.length} weeks`);

const yearMap = (grade, up) => {
  const items = [];
  plan.grades[grade].forEach((entry, i) => {
    if (i && shift(starts[i - 1], 7) !== entry.start) items.push('<li class="gap" aria-hidden="true"></li>');
    const label = `${entry.week}. hafta, ${entry.range}: ${entry.title}`;
    const inner = entry.path ? `<a href="${up}${entry.path}" aria-label="${esc(label)}" data-label="${esc(label)}">${entry.week}</a>` : `<span title="${esc(label)}" data-label="${esc(label)}">${entry.week}</span>`;
    items.push(`<li data-t="${entry.theme || 0}" data-week="${entry.week}">${inner}</li>`);
  });
  return `<ol class="weeks">${items.join('')}</ol>`;
};
const legend = `<ul class="legend">${Object.entries(plan.themes).map(([id, name]) => `<li data-t="${id}">${name}</li>`).join('')}<li data-t="0">Okul temelli planlama ve yıl sonu</li></ul>`;
const weekData = up => `<script type="application/json" id="weeks">${data({
  breaks: plan.breaks,
  weeks: starts.map((start, i) => ({
    n: i + 1, start, until: shift(start, 6), range: rangeText(start, shift(start, 4)), startText: dayText(start),
    grades: Object.fromEntries(['5', '6'].map(grade => {
      const entry = plan.grades[grade][i];
      return [grade, { title: entry.title, theme: entry.theme || 0, url: up + (entry.path || `grade${grade}/index.html`) }];
    }))
  }))
})}</script>`;

const lessonQuiz = lesson => lesson.quiz.map(({ question, options, answer, why }) => ({ question: plain(question), options: options.map(plain), answer, why: plain(why) }));
const testSets = [];

for (const grade of ['5', '6']) {
  const entries = plan.grades[grade];
  const live = entries.filter(entry => entry.path);
  const groups = Object.entries(plan.themes).map(([id, name]) => ({ id, name, items: entries.filter(entry => entry.theme === Number(id)) }));
  emit(`grade${grade}/index.html`, {
    title: `${grade}. sınıf dersleri | GülhanBT`,
    description: `${grade}. sınıf Bilişim Teknolojileri ve Yazılım dersi, hafta hafta konular, etkinlikler ve testler.`,
    body: `<div class="title plain"><div class="wrap"><h1>${grade}. sınıf dersleri</h1><p>Haftada iki ders saati. Konular MEB'in 2025 öğretim programındaki temalara, haftalar 2026-2027 çalışma takvimine göre dizildi. Okulun yıllık planı farklıysa konunun haftası kayabilir.</p></div></div>
<div class="wrap page"><div class="year">${yearMap(grade, '../')}</div><p class="peek" id="peek">Kareye tıklayınca o haftanın dersi açılır.</p>
<div class="themes" style="margin-top:2rem">${groups.map(group => `<section class="theme" data-t="${group.id}"><h2>${group.name}</h2><ol>${group.items.map(entry => `<li data-week="${entry.week}"><span>${entry.week}. hafta</span><span>${entry.range}</span>${entry.path ? `<a href="../${entry.path}">${entry.title}</a>` : `<span>${entry.title}</span>`}</li>`).join('')}</ol><p style="margin-top:.9rem"><a href="../tests/${grade}-${group.id}.html">Bu temanın testini çöz</a></p></section>`).join('')}</div></div>
${weekData('../')}`
  });
  note('Ders listesi', `${grade}. sınıf dersleri`, 'Bütün haftalar ve temalar', `grade${grade}/index.html`, Object.values(plan.themes).join(' '));

  live.forEach((entry, i) => {
    const key = lessonKey(grade, entry.week);
    const lesson = lessons[key];
    const previous = live[i - 1];
    const next = live[i + 1];
    const sections = lesson.sections.map(section => ({ ...section, id: slugText(section.heading) }));
    const toc = [...sections.map(section => [section.id, section.heading]), ['kavramlar', 'Kavramlar'], ['etkinlik', 'Etkinlik'], ['calisma', 'Çalışma kâğıdı'], ['test', 'Mini test']];
    if (new Set(toc.map(item => item[0])).size !== toc.length) problems.push(`lesson ${key}: repeated section heading`);
    emit(entry.path, {
      title: `${entry.title} | ${grade}. sınıf | GülhanBT`,
      description: plain(lesson.summary),
      scripts: [`<script type="application/json" id="questions">${data(lessonQuiz(lesson))}</script>`, 'assets/quiz.js'],
      body: `<div class="title" data-t="${entry.theme}"><div class="wrap"><p class="crumb"><a href="index.html">${grade}. sınıf</a>, ${entry.week}. hafta (${entry.range})</p><h1>${entry.title}</h1><p>${rich(lesson.summary)}</p></div></div>
<div class="wrap lesson" data-t="${entry.theme}"><div>
<section class="goals"><h2>Bu derste</h2><ul>${lesson.goals.map(goal => `<li>${rich(goal)}</li>`).join('')}</ul></section>
${sections.map(section => `<section id="${section.id}"><h2>${rich(section.heading)}</h2>${section.body.map(block => renderBlock(block, `lesson ${key}`)).join('\n')}</section>`).join('\n')}
<section id="kavramlar"><h2>Kavramlar</h2><dl class="terms">${lesson.terms.map(item => `<dt>${rich(item.term)}</dt><dd>${rich(item.meaning)}</dd>`).join('')}</dl></section>
<section id="etkinlik" class="activity"><h2>Etkinlik: ${rich(lesson.activity.title)}</h2><p class="meta">${rich(lesson.activity.duration)}. Gerekenler: ${lesson.activity.materials.map(rich).join(', ')}</p><ol>${lesson.activity.steps.map(step => `<li>${rich(step)}</li>`).join('')}</ol></section>
<section id="calisma" class="sheet"><h2>Çalışma kâğıdı</h2><div class="who paper"><span>Ad soyad: ______________________</span><span>Sınıf: ______</span><span>Tarih: ______</span></div><ol>${lesson.worksheet.map(item => `<li>${rich(item)}<div class="lines"></div></li>`).join('')}</ol><button class="btn quiet no-print" type="button" data-print-sheet>Çalışma kâğıdını yazdır</button></section>
<section id="test" class="screen"><h2>Mini test</h2><div class="quiz" id="mini"></div></section>
<section class="no-print"><h2>Öğretmen için</h2>${lesson.teacher ? `<details><summary>Etkinliğin cevapları</summary>${renderBlock({ list: lesson.teacher }, `lesson ${key}`)}</details>` : ''}<dl class="codes">${entry.outcomes.map(code => `<dt>${code}</dt><dd>${outcomes[code]}</dd>`).join('')}</dl></section>
<div class="path">${previous ? `<a href="../${previous.path}"><small>Önceki ders</small>${previous.title}</a>` : '<span></span>'}${next ? `<a href="../${next.path}" style="text-align:right"><small>Sonraki ders</small>${next.title}</a>` : ''}</div>
</div>
<aside class="side"><nav aria-label="Sayfa içi"><strong>Bu sayfada</strong><ul>${toc.map(([id, name]) => `<li><a href="#${id}">${rich(name)}</a></li>`).join('')}</ul><a href="../tests/${grade}-${entry.theme}.html">Tema testini çöz</a></nav></aside></div>`
    });
    note(`${grade}. sınıf, ${entry.week}. hafta`, entry.title, plain(lesson.summary), entry.path, [plain(lesson.summary), ...lesson.sections.flatMap(section => [section.heading, ...section.body.map(blockText)]), ...lesson.terms.map(item => `${item.term} ${item.meaning}`)].map(plain).join(' '));
  });

  for (const group of groups) {
    const pool = group.items.filter(entry => entry.path).flatMap(entry => lessonQuiz(lessons[lessonKey(grade, entry.week)]));
    const path = `tests/${grade}-${group.id}.html`;
    testSets.push({ grade, ...group, path, count: pool.length });
    emit(path, {
      title: `${group.name} testi | ${grade}. sınıf | GülhanBT`,
      description: `${grade}. sınıf ${group.name} teması için 10 soruluk test, yazdırılabilir kâğıt ve cevap anahtarı.`,
      scripts: [`<script type="application/json" id="questions">${data(pool)}</script>`, 'assets/quiz.js'],
      body: `<div class="title" data-t="${group.id}"><div class="wrap"><p class="crumb no-print"><a href="index.html">Testler</a>, ${grade}. sınıf</p><h1>${group.name}</h1><p class="no-print">${pool.length} soruluk havuzdan her seferinde rastgele 10 soru gelir. Kâğıdı yazdırınca cevap anahtarı ayrı sayfada çıkar.</p></div></div>
<div class="wrap page"><div class="row no-print" style="margin-bottom:2rem"><button class="btn quiet" type="button" id="print">Bu testi yazdır</button><button class="btn quiet" type="button" id="again">Yeni sorular getir</button></div>
<div class="quiz prose screen" id="exam"></div>
<div class="row no-print" style="margin-top:2rem"><button class="btn rose" type="button" id="finish">Testi bitir</button><span id="left" role="status"></span><p class="score" id="score" tabindex="-1" hidden></p></div>
<div class="paper" id="paper"></div></div>`
    });
    if (pool.length) note(`${grade}. sınıf testi`, `${group.name} testi`, '10 soruluk test ve yazdırılabilir kâğıt', path, `test sınav soru ${group.name}`);
  }
}

emit('tests/index.html', {
  title: 'Testler | GülhanBT',
  description: '5. ve 6. sınıf için tema tema testler, yazdırılabilir kâğıtlar ve cevap anahtarları.',
  body: `<div class="title plain"><div class="wrap"><h1>Testler</h1><p>Her tema için ekranda çözülen ve kâğıda yazdırılabilen testler. Sonuçlar hiçbir yere gönderilmez.</p></div></div>
<div class="wrap page themes">${['5', '6'].map(grade => `<section><h2 style="margin-bottom:.8rem">${grade}. sınıf</h2><ul class="posts">${testSets.filter(set => set.grade === grade).map(set => `<li><time>${set.count} soruluk havuz</time><div><a href="${grade}-${set.id}.html">${set.name}</a></div></li>`).join('')}</ul></section>`).join('')}</div>`
});

const tile = (folder, item, up) => `<li><a href="${up}${folder}/${item.slug}.html">${icon(item.slug)}<strong>${item.title}</strong><span>${item.text}</span></a></li>`;
const sectionInfo = {
  games: ['Oyunlar', 'Derste öğrendiğini oynayarak dene. En iyi puanın yalnızca bu bilgisayarda saklanır.'],
  tools: ['Sınıf araçları', 'Akıllı tahtada açıp hemen kullanabileceğin araçlar. Yazdığın listeler bu bilgisayardan çıkmaz.']
};
for (const folder of ['games', 'tools']) {
  const [heading, text] = sectionInfo[folder];
  const ready = apps[folder].filter(item => {
    const there = existsSync(join(root, `src/${folder}/${item.slug}.js`));
    if (!there && !draft) problems.push(`${folder}/${item.slug}: script missing`);
    return there;
  });
  apps[folder] = draft ? apps[folder] : ready;
  emit(`${folder}/index.html`, {
    title: `${heading} | GülhanBT`, description: text,
    body: `<div class="title plain"><div class="wrap"><h1>${heading}</h1><p>${text}</p></div></div><div class="wrap page"><ul class="tiles">${apps[folder].map(item => tile(folder, item, '../')).join('')}</ul></div>`
  });
  for (const item of ready) {
    const css = `src/${folder}/${item.slug}.css`;
    writeFileSync(join(out, 'assets', `${item.slug}.js`), read(`src/${folder}/${item.slug}.js`));
    const styles = existsSync(join(root, css)) ? [`assets/${item.slug}.css`] : [];
    if (styles.length) writeFileSync(join(out, styles[0]), read(css));
    emit(`${folder}/${item.slug}.html`, {
      title: `${item.title} | GülhanBT`, description: item.text, styles, scripts: [`assets/${item.slug}.js`],
      body: `<div class="wrap page"><p class="crumb"><a href="index.html">${heading}</a></p><h1>${item.title}</h1><p class="how">${item.how}</p><div class="app" id="app"><noscript>Bu sayfa için JavaScript gerekli.</noscript></div></div>`
    });
    note(folder === 'games' ? 'Oyun' : 'Sınıf aracı', item.title, item.text, `${folder}/${item.slug}.html`, `${item.text} ${item.how} ${item.skill || ''}`);
  }
}

const posts = readdirSync(join(root, 'content/posts')).filter(name => name.endsWith('.json')).map(name => ({ slug: name.replace('.json', ''), ...json(`content/posts/${name}`) })).sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title, 'tr'));
const postItem = (post, up) => `<li><time datetime="${post.date}">${longDate(post.date)}</time><div><a href="${up}posts/${post.slug}.html">${post.title}</a><p>${rich(post.summary)}</p></div></li>`;
emit('posts/index.html', {
  title: 'Yazılar | GülhanBT', description: 'Bilişim dersi üzerine kısa yazılar.',
  body: `<div class="title plain"><div class="wrap"><h1>Yazılar</h1><p>Ders kitabına sığmayan, ama derste sık sorulan konular.</p></div></div><div class="wrap page"><ul class="posts">${posts.map(post => postItem(post, '../')).join('')}</ul></div>`
});
for (const post of posts) {
  emit(`posts/${post.slug}.html`, {
    title: `${post.title} | GülhanBT`, description: plain(post.summary),
    body: `<div class="title plain"><div class="wrap"><p class="crumb"><a href="index.html">Yazılar</a>, ${longDate(post.date)}</p><h1>${post.title}</h1><p>${rich(post.summary)}</p></div></div>
<article class="wrap page"><div class="prose">${post.sections.map(section => `${section.heading ? `<h2>${rich(section.heading)}</h2>` : ''}${section.body.map(block => renderBlock(block, `post ${post.slug}`)).join('\n')}`).join('\n')}</div></article>`
  });
  note('Yazı', post.title, plain(post.summary), `posts/${post.slug}.html`, post.sections.flatMap(section => [section.heading || '', ...section.body.map(blockText)]).join(' '));
}

emit('about.html', {
  title: 'Hakkında | GülhanBT', description: 'GülhanBT nedir, içerik nereden geliyor, hangi bilgiler saklanıyor?',
  body: `<div class="title plain"><div class="wrap"><h1>Hakkında</h1></div></div><div class="wrap page"><div class="prose">
<p>GülhanBT, ortaokul Bilişim Teknolojileri ve Yazılım dersi için hazırlanmış ücretsiz bir sitedir. Derste tahtada açmak, evde tekrar etmek ve sınava hazırlanmak için kullanılabilir.</p>
<h2>İçerik nereden geliyor?</h2>
<p>Temalar ve öğrenme çıktıları MEB'in <a href="${plan.source}">Bilişim Teknolojileri ve Yazılım Dersi (5-6) öğretim programından</a>, tarihler <a href="${plan.calendarSource}">2026-2027 çalışma takviminden</a> alındı. Ders notları, sorular ve oyunlar bu site için yazıldı. Metinler yapay zekâ yardımıyla hazırlandı; bir yanlış görürsen öğretmenine söyle.</p>
<p>Bu site MEB'in resmî sitesi değildir.</p>
<h2>Hangi bilgiler saklanıyor?</h2>
<p>Site senden ad, e-posta ya da şifre istemez. Oyun puanların, yazı boyutu seçimin ve sınıf araçlarına yazdığın listeler yalnızca kullandığın bilgisayarın tarayıcısında durur. Tarayıcı verilerini silersen onlar da silinir.</p>
<h2>Yazı tipi</h2><p>Lexend, SIL Open Font License ile kullanılıyor.</p></div></div>`
});
emit('search.html', {
  title: 'Ara | GülhanBT', description: 'Ders, test, oyun ve yazılarda ara.', scripts: ['assets/index.js', 'assets/search.js'],
  body: `<div class="wrap page"><h1>Ara</h1><div class="field" style="max-width:32rem;margin:1.2rem 0"><label for="query">Konu ya da terim</label><input type="search" id="query" autofocus></div><p id="status" role="status"></p><ul class="posts" id="results"></ul></div>`
});
emit('index.html', {
  title: 'GülhanBT | Bilişim Teknolojileri dersi',
  description: 'Ortaokul Bilişim Teknolojileri ve Yazılım dersi için haftalık notlar, testler, oyunlar ve sınıf araçları.',
  body: `<div class="hero"><div class="wrap"><div><h1 id="now-title">Bilişim dersinde bu hafta</h1><p><span id="now-line"></span> Not, etkinlik ve mini test derslerin içinde.</p>
<div class="now">${['5', '6'].map(grade => `<a id="now-${grade}" href="grade${grade}/index.html" data-t="0"><b>${grade}</b><span>${grade}. sınıf</span><strong>Bütün dersler</strong></a>`).join('')}</div></div>${icon('rose', 'rose')}</div></div>
<section class="band"><div class="wrap"><div class="head"><h2>Yılın haritası</h2><p>Her kare bir hafta, her renk bir tema.</p></div><div class="year">${['5', '6'].map(grade => `<div><h3><a href="grade${grade}/index.html">${grade}. sınıf</a></h3>${yearMap(grade, '')}</div>`).join('')}</div><p class="peek" id="peek">Kareye tıklayınca o haftanın dersi açılır.</p>${legend}</div></section>
<section class="band tint"><div class="wrap"><div class="head"><h2>Oyunlar</h2></div><ul class="tiles">${apps.games.map(item => tile('games', item, '')).join('')}</ul></div></section>
<section class="band"><div class="wrap"><div class="head"><h2>Sınıf araçları</h2><p>Akıllı tahtada aç, kullan.</p></div><ul class="tiles">${apps.tools.map(item => tile('tools', item, '')).join('')}</ul></div></section>
<section class="band tint"><div class="wrap"><div class="head"><h2>Son yazılar</h2><a href="posts/index.html">Bütün yazılar</a></div><ul class="posts">${posts.slice(0, 4).map(post => postItem(post, '')).join('')}</ul></div></section>
${weekData('')}`
});

for (const name of ['site.css', 'site.js', 'quiz.js', 'search.js']) writeFileSync(join(out, 'assets', name), read(`src/${name}`));
writeFileSync(join(out, 'assets/index.js'), `window.GBT_INDEX = ${JSON.stringify(index)};\n`);
const faces = [
  ['Lexend', 'lexend-latin-wght-normal', '100 900', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'],
  ['Lexend', 'lexend-latin-ext-wght-normal', '100 900', 'U+0100-0130,U+0132-0151,U+0154-02BA,U+1E00-1E9F,U+1EF2-1EFF,U+20A0-20AB']
];
writeFileSync(join(out, 'assets/fonts.css'), faces.map(([family, file, weight, range]) => `@font-face{font-family:"${family}";font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${readFileSync(join(root, 'src/fonts', file + '.woff2')).toString('base64')}) format("woff2");unicode-range:${range}}`).join('\n'));

const known = new Set(pages);
for (const path of pages) {
  const html = readFileSync(join(out, path), 'utf8');
  for (const [, href] of html.matchAll(/<a[^>]* href="([^"#?]+)/g)) {
    if (/^(https?|mailto|data):/.test(href)) continue;
    const target = join(dirname(path), href);
    if (!known.has(target) && !(draft && /^(games|tools)\//.test(target))) problems.push(`${path}: broken link ${href}`);
  }
}

if (!keep) rmSync(out, { recursive: true, force: true });
console.log(`${pages.length} pages, ${Object.keys(lessons).length} lessons, ${Object.values(lessons).reduce((sum, lesson) => sum + lesson.quiz.length, 0)} questions`);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exitCode = 1;
}
