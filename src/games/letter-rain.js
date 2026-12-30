(() => {
  const rows = [
    { name: 'üst sıra', keys: 'qwertyuıopğü' },
    { name: 'orta sıra', keys: 'asdfghjklşi' },
    { name: 'alt sıra', keys: 'zxcvbnmöç' }
  ];
  const levels = [
    { name: 'Parmakların durduğu tuşlar', add: 'asdfjklş' },
    { name: 'Orta sıranın tamamı', add: 'ghi' },
    { name: 'Üst sıraya geçiş', add: 'ertuıo' },
    { name: 'Üst sıranın tamamı', add: 'ypğü' },
    { name: 'Alt sıra da geldi', add: 'zcvbnmöç' }
  ];
  const hitsPerLevel = 12;
  const startLives = 5;
  const lower = key => key.normalize('NFC').replace(/İ/g, 'i').replace(/I/g, 'ı').toLocaleLowerCase('tr');
  const upper = letter => letter.toLocaleUpperCase('tr');
  const isLetter = key => key.length === 1 && rows.some(row => row.keys.includes(key));
  const lettersAt = level => levels.slice(0, level).map(item => item.add).join('');
  const levelName = level => (levels[level - 1] || { name: 'Bütün harfler, daha hızlı' }).name;
  const fallTime = level => Math.max(3.2, 9.5 - level * 0.7);
  const gapTime = level => Math.max(0.95, 2.35 - level * 0.17);
  const rowOf = letter => rows.findIndex(row => row.keys.includes(letter));
  const pickLetter = (level, busy, random = Math.random) => {
    const free = text => [...text].filter(letter => !busy.includes(letter));
    const fresh = free((levels[level - 1] || { add: '' }).add);
    const all = free(lettersAt(level));
    const from = fresh.length && random() < 0.45 ? fresh : all;
    return from.length ? from[Math.floor(random() * from.length)] : null;
  };

  const app = document.getElementById('app');
  const { el, memory } = GBT;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const slots = 6;

  let status = 'ready';
  let best = memory.get('letter-rain.best', 0);
  let score = 0;
  let lives = startLives;
  let level = 1;
  let hits = 0;
  let drops = [];
  let missed = new Map();
  let wait = 0;
  let last = 0;
  let frameId = 0;
  let recent = [];
  let room = 0;
  let hinted = null;

  const scoreText = el('b', {}, '0');
  const levelText = el('b', {}, '1');
  const bestText = el('b', {}, String(best));
  const livesText = el('b', {}, String(startLives));
  const livesBar = el('span', { class: 'letter-rain-lives', 'aria-hidden': 'true' });
  const pauseButton = el('button', { class: 'btn quiet', type: 'button', disabled: true, on: { click: () => (status === 'paused' ? resume() : pause()) } }, 'Duraklat');
  const stage = el('div', { class: 'letter-rain-stage', tabIndex: -1, role: 'group', 'aria-label': 'Oyun alanı' });
  const hint = el('p', { class: 'letter-rain-hint' }, 'Ekrandaki klavyeye dokunarak da oynayabilirsin.');
  const live = el('p', { class: 'letter-rain-live', role: 'status', 'aria-live': 'polite' });
  const keys = new Map();
  const rowNodes = rows.map((row, index) => {
    const node = el('div', { class: `letter-rain-row letter-rain-row-${index + 1}` });
    for (const letter of row.keys) {
      const button = el('button', {
        class: 'letter-rain-key', type: 'button', tabIndex: -1, 'aria-label': `${upper(letter)} tuşu`,
        on: {
          pointerdown: event => { event.preventDefault(); press(letter); },
          mousedown: event => event.preventDefault(),
          click: event => { if (event.detail === 0) press(letter); }
        }
      }, upper(letter));
      if (letter === 'f' || letter === 'j') button.classList.add('has-bump');
      keys.set(letter, button);
      node.append(button);
    }
    return node;
  });
  const board = el('div', { class: 'letter-rain-board', role: 'group', 'aria-label': 'Türkçe Q klavye' }, ...rowNodes);

  const paintStats = () => {
    scoreText.textContent = score;
    levelText.textContent = level;
    bestText.textContent = best;
    livesText.textContent = lives;
    livesBar.replaceChildren(...Array.from({ length: startLives }, (_, i) => el('i', { class: i < lives ? 'on' : '' })));
  };
  const paintPool = () => {
    const open = lettersAt(level);
    keys.forEach((button, letter) => button.classList.toggle('is-off', !open.includes(letter)));
  };
  const showHint = () => {
    const lowest = drops.reduce((top, drop) => (!top || drop.at > top.at ? drop : top), null);
    const letter = lowest ? lowest.letter : null;
    if (letter === hinted) return;
    hinted = letter;
    const index = letter ? rowOf(letter) : -1;
    rowNodes.forEach((node, i) => node.classList.toggle('is-row', i === index));
    if (letter) hint.textContent = `En alttaki harf: ${upper(letter)}, ${rows[index].name}`;
  };
  const measure = () => {
    const sample = drops[0];
    room = stage.clientHeight - (sample ? sample.node.offsetHeight : 48);
  };
  const place = drop => {
    const at = calm.matches ? Math.floor(drop.at * 14) / 14 : drop.at;
    drop.node.style.transform = `translateY(${Math.round(at * room)}px)`;
  };
  const spawn = () => {
    const letter = pickLetter(level, drops.map(drop => drop.letter));
    if (!letter) return;
    const open = Array.from({ length: slots }, (_, i) => i).filter(i => !recent.includes(i));
    const slot = open[Math.floor(Math.random() * open.length)];
    recent = [...recent, slot].slice(-3);
    const node = el('span', { class: 'letter-rain-drop', 'data-row': rowOf(letter) + 1, 'aria-hidden': 'true' }, upper(letter));
    node.style.left = `calc((100% - 3rem) * ${slot / (slots - 1)})`;
    const drop = { letter, node, at: 0, time: fallTime(level) };
    drops.push(drop);
    stage.append(node);
    if (drops.length === 1) measure();
    place(drop);
  };
  const remove = drop => {
    drop.node.remove();
    drops = drops.filter(item => item !== drop);
  };
  const flash = (letter, name) => {
    const button = keys.get(letter);
    if (!button) return;
    button.classList.remove('is-right', 'is-wrong');
    button.classList.add(name);
    clearTimeout(button.timer);
    button.timer = setTimeout(() => button.classList.remove(name), 220);
  };

  const press = letter => {
    if (status !== 'playing') return;
    const match = drops.filter(drop => drop.letter === letter).sort((a, b) => b.at - a.at)[0];
    if (!match) {
      score = Math.max(0, score - 2);
      flash(letter, 'is-wrong');
      const twin = { i: 'ı', ı: 'i' }[letter];
      hint.textContent = twin && drops.some(drop => drop.letter === twin)
        ? `Noktaya dikkat: ${upper(twin)} ile ${upper(letter)} ayrı tuşlar.`
        : `Ekranda ${upper(letter)} yok, 2 puan gitti.`;
      hinted = null;
      paintStats();
      return;
    }
    remove(match);
    flash(letter, 'is-right');
    score += 10;
    hits += 1;
    if (hits % hitsPerLevel === 0) {
      level += 1;
      wait = Math.max(wait, 1.4);
      paintPool();
      live.textContent = `${level}. bölüm: ${levelName(level)}`;
    }
    paintStats();
    showHint();
  };

  const frame = now => {
    if (status !== 'playing') return;
    const step = Math.min(now - last, 100) / 1000;
    last = now;
    wait -= step;
    if (wait <= 0) {
      spawn();
      wait = gapTime(level);
    }
    for (const drop of [...drops]) {
      drop.at += step / drop.time;
      if (drop.at < 1) {
        place(drop);
        continue;
      }
      remove(drop);
      lives -= 1;
      missed.set(drop.letter, (missed.get(drop.letter) || 0) + 1);
      live.textContent = `${upper(drop.letter)} yere değdi. Kalan can: ${lives}`;
      paintStats();
      if (lives === 0) {
        finish();
        return;
      }
    }
    showHint();
    frameId = requestAnimationFrame(frame);
  };
  const run = () => {
    status = 'playing';
    pauseButton.disabled = false;
    pauseButton.textContent = 'Duraklat';
    last = performance.now();
    cancelAnimationFrame(frameId);
    frameId = requestAnimationFrame(frame);
  };

  const panel = (title, lines, label, action, focus = true) => {
    const button = el('button', { class: 'btn rose', type: 'button', on: { click: action } }, label);
    const node = el('div', { class: 'letter-rain-panel' }, el('h2', {}, title), ...lines.map(line => el('p', {}, line)), button);
    closePanel();
    stage.append(node);
    stage.classList.add('has-panel');
    if (focus) button.focus({ preventScroll: true });
  };
  const closePanel = () => {
    stage.querySelector('.letter-rain-panel')?.remove();
    stage.classList.remove('has-panel');
  };
  const start = () => {
    drops.forEach(drop => drop.node.remove());
    drops = [];
    missed = new Map();
    recent = [];
    score = 0;
    lives = startLives;
    level = 1;
    hits = 0;
    wait = 0.6;
    hinted = null;
    closePanel();
    paintStats();
    paintPool();
    live.textContent = `1. bölüm: ${levelName(1)}`;
    hint.textContent = 'Hazır ol, harfler geliyor.';
    stage.focus({ preventScroll: true });
    app.scrollIntoView({ block: 'start' });
    run();
  };
  const pause = () => {
    if (status !== 'playing') return;
    status = 'paused';
    cancelAnimationFrame(frameId);
    pauseButton.textContent = 'Sürdür';
    panel('Oyun durdu', ['Hazır olunca kaldığın yerden sürer. Esc tuşu da durdurur ve sürdürür.'], 'Sürdür', resume);
  };
  const resume = () => {
    if (status !== 'paused') return;
    closePanel();
    stage.focus({ preventScroll: true });
    run();
  };
  const finish = () => {
    status = 'over';
    cancelAnimationFrame(frameId);
    pauseButton.disabled = true;
    drops.forEach(drop => drop.node.remove());
    drops = [];
    showHint();
    const record = score > best;
    if (record) {
      best = score;
      memory.set('letter-rain.best', best);
    }
    paintStats();
    const hard = [...missed].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([letter]) => upper(letter)).join(', ');
    hint.textContent = 'Yeniden oynamak için düğmeye bas.';
    live.textContent = `Oyun bitti. Puanın ${score}.`;
    panel('Oyun bitti', [
      `${score} puan topladın, ${level}. bölüme ulaştın.`,
      record ? 'Bu, şimdiye kadarki en iyi puanın.' : `En iyi puanın ${best}.`,
      `Kaçırdığın harfler: ${hard}. Yerlerine klavyede bir bak.`
    ], 'Yeniden oyna', start);
  };

  addEventListener('keydown', event => {
    if (status !== 'playing' && status !== 'paused') return;
    if (event.ctrlKey || event.altKey || event.metaKey || event.target.closest?.('input, textarea, select')) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      if (!event.repeat) status === 'playing' ? pause() : resume();
      return;
    }
    if (status !== 'playing') return;
    const onButton = event.target.closest?.('button, a');
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'].includes(event.key) || (event.key === ' ' && !onButton)) event.preventDefault();
    const letter = lower(event.key);
    if (!isLetter(letter)) return;
    event.preventDefault();
    if (!event.repeat) press(letter);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  addEventListener('blur', pause);
  addEventListener('resize', () => { measure(); drops.forEach(place); });
  new ResizeObserver(() => { measure(); drops.forEach(place); }).observe(stage);

  app.append(
    el('div', { class: 'letter-rain-hud' },
      el('span', {}, 'Puan ', scoreText),
      el('span', {}, 'Bölüm ', levelText),
      el('span', {}, 'Can ', livesText, livesBar),
      el('span', {}, 'En iyi ', bestText),
      pauseButton),
    live, stage, hint, board
  );
  paintStats();
  paintPool();
  panel('Harf Yağmuru', [
    'Sol elini A S D F, sağ elini J K L Ş tuşlarına koy. F ve J tuşlarındaki çıkıntı yerini bulmana yardım eder.',
    `Her harf 10 puan. Yanlış tuş 2 puan götürür. ${startLives} canın var, ${hitsPerLevel} harfte bir bölüm atlarsın.`
  ], 'Başla', start, false);
})();
