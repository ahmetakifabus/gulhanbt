(() => {
  const { el, memory } = window.GBT;
  const move = ['forward', 'left', 'right'];
  const loop = [...move, 'repeat'];
  const until = [...loop, 'until'];
  const all = [...until, 'ifWall', 'ifClear'];
  const maxDepth = 3;
  const maxCount = 10;
  const budget = 400;
  const paceFor = count => Math.max(170, Math.min(430, 14000 / count));
  const heads = { u: 0, r: 1, d: 2, l: 3 };
  const headNames = ['yukarı', 'sağa', 'aşağı', 'sola'];
  const kinds = {
    forward: { text: 'İleri', icon: ['..ww..', '.wwww.', 'wwwwww', '..ww..', '..ww..', '..ww..'] },
    left: { text: 'Sola dön', icon: ['..w...', '.ww...', 'wwwwww', '.ww..w', '..w..w', '.....w'] },
    right: { text: 'Sağa dön', icon: ['...w..', '...ww.', 'wwwwww', 'w..ww.', 'w..w..', 'w.....'] },
    repeat: { text: 'Tekrarla', holds: true, icon: ['.www.w', 'w...ww', 'w..www', 'w.....', 'w....w', '.wwww.'] },
    until: { text: 'Hedefe kadar tekrarla', holds: true, icon: ['ww....', 'wwwww.', 'wwwwww', 'wwwww.', 'w.....', 'w.....'] },
    ifWall: { text: 'Önünde duvar varsa', holds: true, icon: ['ww.www', 'ww.www', '......', 'wwww.w', 'wwww.w', '......'] },
    ifClear: { text: 'Önünde duvar yoksa', holds: true, icon: ['wwwwww', 'w....w', 'w....w', 'w....w', 'w....w', 'wwwwww'] }
  };
  const levels = [
    { name: 'İlk adımlar', head: 'r', limit: 4, use: move, note: '“İleri” robotu baktığı yöne bir kare götürür. Sarı uç robotun baktığı yönü gösterir.', map: [
      '#####',
      'R..T#',
      '#####'
    ] },
    { name: 'Köşe', head: 'r', limit: 6, use: move, note: '“Sağa dön” robotu olduğu yerde çevirir, kare atlatmaz.', map: [
      'R..##',
      '##.##',
      '##T##'
    ] },
    { name: 'İki dönüş', head: 'r', limit: 8, use: move, note: 'Sağ ve sol robotun kendi sağı ve soludur.', map: [
      '##.T',
      '##.#',
      'R..#'
    ] },
    { name: 'Geri dönüş', head: 'u', limit: 10, use: move, note: 'Başlamadan önce robotun nereye baktığını kontrol et.', map: [
      'R..',
      '##.',
      'T..'
    ] },
    { name: 'Uzun koridor', head: 'r', limit: 3, use: loop, note: 'Sekiz kez “İleri” yazmak yerine tek “İleri” bloğunu “Tekrarla” içine koy, sayıyı artı düğmesiyle ayarla.', map: [
      '#########',
      'R.......T',
      '#########'
    ] },
    { name: 'İki koridor', head: 'r', limit: 5, use: loop, note: 'İki koridorun uzunluğu farklı, her biri için ayrı tekrar kullanabilirsin.', map: [
      'R.....',
      '#####.',
      '#####.',
      '#####T'
    ] },
    { name: 'Merdiven', head: 'r', limit: 5, use: loop, note: 'Bir basamağı çıkan komutları bul, sonra onları tekrarla.', map: [
      '####T',
      '###..',
      '##..#',
      '#..##',
      'R.###'
    ] },
    { name: 'Kalenin çevresi', head: 'r', limit: 6, use: loop, note: 'Üç kenar birbirinin aynısı. Son adım tekrarın dışında kalabilir.', map: [
      'R...',
      '###.',
      'T##.',
      '....'
    ] },
    { name: 'Büyük kale', head: 'r', limit: 5, use: loop, note: 'Tekrar bloğunun içine bir tekrar bloğu daha koyabilirsin.', map: [
      'R.....',
      '#####.',
      '#####.',
      '#####.',
      'T####.',
      '......'
    ] },
    { name: 'Dev basamaklar', head: 'r', limit: 7, use: loop, note: 'Merdiveni hatırla. Bu kez her basamak üç kare.', map: [
      'R...###',
      '###.###',
      '###.###',
      '###....',
      '######.',
      '######.',
      '######T'
    ] },
    { name: 'Saymadan in', head: 'r', limit: 5, use: until, note: '“Hedefe kadar tekrarla” içindeki komutları robot hedefe varana kadar yineler, sayı istemez.', map: [
      'R.####',
      '#..###',
      '##..##',
      '###..#',
      '####..',
      '#####T'
    ] },
    { name: 'Salyangoz', head: 'r', limit: 5, use: all, note: 'Yalnızca önünde duvar varsa sağa dönsün. Koşul bloğunu tekrarın içine koy.', map: [
      'R......',
      '######.',
      '.....#.',
      '.###T#.',
      '.#####.',
      '.......'
    ] },
    { name: 'Ters salyangoz', head: 'l', limit: 5, use: all, note: 'Robot duvara bakarak başlıyor. Önce kontrol etsin, sonra ilerlesin.', map: [
      'R#.....',
      '.#.###.',
      '.#.###.',
      '.#..T#.',
      '.#####.',
      '.......'
    ] },
    { name: 'Eğri büğrü merdiven', head: 'r', limit: 9, use: all, note: 'Basamakların boyu farklı. Önünde duvar yoksa ilerlemesini çok kez tekrarlarsan her boya uyar.', map: [
      'R...####',
      '###...##',
      '#####.##',
      '#####.##',
      '#####...',
      '#######T'
    ] },
    { name: 'Labirent', head: 'u', limit: 7, use: all, note: 'Sağa dönünce önünde yine duvar varsa yol soldadır. Sola iki kez dönmek robotu oraya çevirir.', map: [
      '##......',
      '##.####.',
      '...####.',
      '.###....',
      '.###.###',
      '.###.###',
      'R###...T'
    ] }
  ];

  const readMap = level => {
    const field = { width: level.map[0].length, height: level.map.length, walls: new Set(), start: null, target: null };
    level.map.forEach((row, y) => [...row].forEach((cell, x) => {
      if (cell === '#') field.walls.add(`${x},${y}`);
      if (cell === 'R') field.start = { x, y, turn: heads[level.head] };
      if (cell === 'T') field.target = { x, y };
    }));
    return field;
  };
  const headOf = turn => ((turn % 4) + 4) % 4;
  const ahead = ({ x, y, turn }) => {
    const head = headOf(turn);
    return { x: x + [0, 1, 0, -1][head], y: y + [-1, 0, 1, 0][head] };
  };
  const blocked = (field, { x, y }) => x < 0 || y < 0 || x >= field.width || y >= field.height || field.walls.has(`${x},${y}`);

  const simulate = (field, program) => {
    const steps = [];
    let state = { ...field.start };
    let left = budget;
    const atTarget = () => state.x === field.target.x && state.y === field.target.y;
    const add = (node, trail, note = '') => {
      steps.push({ ...state, id: node.id, trail, note });
      left--;
    };
    const runList = (list, trail) => {
      for (const node of list) {
        const end = left <= 0 ? 'long' : runNode(node, trail);
        if (end) return end;
      }
      return null;
    };
    const runNode = (node, trail) => {
      if (node.type === 'forward') {
        const next = ahead(state);
        if (blocked(field, next)) {
          add(node, trail, 'Çarptı');
          return 'crash';
        }
        state = { ...state, ...next };
        add(node, trail);
      } else if (node.type === 'left' || node.type === 'right') {
        state = { ...state, turn: state.turn + (node.type === 'left' ? -1 : 1) };
        add(node, trail);
      } else if (node.type === 'repeat') {
        for (let i = 1; i <= node.count; i++) {
          left--;
          const end = left <= 0 ? 'long' : runList(node.body, [...trail, { id: node.id, note: `${i}. tur` }]);
          if (end) return end;
        }
      } else if (node.type === 'until') {
        const seen = new Set();
        while (!atTarget()) {
          const key = `${state.x},${state.y},${headOf(state.turn)}`;
          if (seen.has(key)) return 'loop';
          seen.add(key);
          left--;
          const end = left <= 0 ? 'long' : runList(node.body, [...trail, { id: node.id, note: `${seen.size}. tur` }]);
          if (end) return end;
        }
      } else {
        const wall = blocked(field, ahead(state));
        add(node, trail, wall ? 'Duvar var' : 'Duvar yok');
        if (wall === (node.type === 'ifWall')) return runList(node.body, [...trail, { id: node.id, note: wall ? 'Duvar var' : 'Duvar yok' }]);
      }
      return null;
    };
    const stop = runList(program, []);
    const passed = steps.some(step => step.x === field.target.x && step.y === field.target.y);
    return { steps, end: stop || (atTarget() ? 'win' : passed ? 'passed' : 'short') };
  };
  const countBlocks = list => list.reduce((sum, node) => sum + 1 + (node.body ? countBlocks(node.body) : 0), 0);
  const hasEmpty = list => list.some(node => node.body && (!node.body.length || hasEmpty(node.body)));

  const drawRows = (rows, dx = 0, dy = 0) => {
    const parts = [];
    rows.forEach((row, y) => {
      for (const run of row.matchAll(/([a-z])\1*/g)) parts.push(`<rect class="${run[1]}" x="${dx + run.index}" y="${dy + y}" width="${run[0].length}" height="1"/>`);
    });
    return parts.join('');
  };
  const robotRows = [
    '.....yy.....',
    '....yyyy....',
    '..kkkkkkkk..',
    '.skrrrrrrks.',
    '.skrwrrwrks.',
    '.skrrrrrrks.',
    '.skrrrrrrks.',
    '.skrrrrrrks.',
    '.skrrkkrrks.',
    '..kkkkkkkk..',
    '............',
    '............'
  ];
  const targetRows = [
    '............',
    '...kk.......',
    '...kbbbbb...',
    '...kbbbbbb..',
    '...kbbbbb...',
    '...kbbb.....',
    '...kk.......',
    '...kk.......',
    '...kk.......',
    '..kkkk......',
    '.kkkkkkkk...',
    '............'
  ];
  const checkRows = ['.....w', '....ww', 'w..ww.', 'wwww..', '.ww...', '......'];
  const smallIcon = rows => {
    const node = el('span', { class: 'code-path-icon' });
    node.innerHTML = `<svg class="pix" viewBox="0 0 6 6" aria-hidden="true">${drawRows(rows)}</svg>`;
    return node;
  };

  const app = document.getElementById('app');
  const drafts = levels.map(() => []);
  let done = memory.get('code-path.done', {});
  if (!done || typeof done !== 'object' || Array.isArray(done)) done = {};
  let current = Math.max(0, levels.findIndex((level, i) => !done[i]));
  let field = null;
  let program = [];
  let cursor = { list: 'root', index: 0 };
  let nextId = 1;
  let play = null;
  let timer = 0;
  let marked = [];
  let nodes = new Map();

  const picker = el('div', { class: 'code-path-levels', role: 'group', 'aria-label': 'Bölümler' });
  const heading = el('h2', { tabIndex: -1 });
  const note = el('p', { class: 'code-path-note' });
  const board = el('div', { class: 'code-path-board', role: 'img' });
  const status = el('p', { class: 'code-path-status', role: 'status' });
  const runButton = el('button', { type: 'button', class: 'btn rose', on: { click: () => toggleRun() } }, 'Çalıştır');
  const stepButton = el('button', { type: 'button', class: 'btn', on: { click: () => singleStep() } }, 'Tek adım');
  const resetButton = el('button', { type: 'button', class: 'btn quiet', on: { click: () => { rewind(); say(''); } } }, 'Başa al');
  const nextButton = el('button', { type: 'button', class: 'btn', hidden: true, on: { click: () => openLevel(nextLevel(), true) } }, 'Sonraki bölüm');
  const palette = el('div', { class: 'code-path-palette', role: 'group', 'aria-label': 'Komutlar' });
  const counter = el('h3', {});
  const clearButton = el('button', { type: 'button', class: 'btn quiet', on: { click: () => edit(() => {
    program.length = 0;
    cursor = { list: 'root', index: 0 };
  }) } }, 'Programı temizle');
  const listing = el('div', { class: 'code-path-program' });
  const wipe = el('button', { type: 'button', class: 'btn quiet', on: {
    click: () => {
      if (wipe.dataset.sure) {
        done = {};
        memory.set('code-path.done', done);
        drafts.forEach(list => { list.length = 0; });
        relaxWipe();
        openLevel(0, true);
      } else {
        wipe.dataset.sure = '1';
        wipe.textContent = 'Emin misin? Evet, sil';
      }
    },
    blur: () => relaxWipe()
  } }, 'İlerlemeyi sil');
  const relaxWipe = () => {
    delete wipe.dataset.sure;
    wipe.textContent = 'İlerlemeyi sil';
  };

  const say = (text, tone = '') => {
    status.textContent = text;
    status.className = `code-path-status ${tone}`;
  };
  const nextLevel = () => {
    for (let i = 1; i <= levels.length; i++) {
      const index = (current + i) % levels.length;
      if (!done[index]) return index;
    }
    return (current + 1) % levels.length;
  };

  const paintLevels = () => {
    picker.replaceChildren(...levels.map((level, i) => {
      const node = el('button', { type: 'button', class: `code-path-level${done[i] ? ' is-done' : ''}`, 'aria-label': `${i + 1}. bölüm, ${level.name}${done[i] ? ', tamamlandı' : ''}`, on: { click: () => openLevel(i, true) } }, String(i + 1));
      if (i === current) node.setAttribute('aria-current', 'true');
      if (done[i]) node.append(smallIcon(checkRows));
      return node;
    }));
  };

  let robot = null;
  let robotTurn = null;
  let trailLayer = null;
  const paintBoard = () => {
    const { width, height, walls, target } = field;
    const cells = [];
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      if (walls.has(`${x},${y}`)) cells.push(`<path class="code-path-brick" d="M${x * 12} ${y * 12 + 5.5}h12M${x * 12} ${y * 12 + 11.5}h12M${x * 12 + 7.5} ${y * 12}v5M${x * 12 + 3.5} ${y * 12 + 6}v5"/>`);
      else cells.push(`<rect class="code-path-floor" x="${x * 12 + .3}" y="${y * 12 + .3}" width="11.4" height="11.4"/>`);
    }
    board.style.setProperty('--cols', width + 1);
    board.innerHTML = `<svg class="pix" viewBox="0 0 ${width * 12 + 12} ${height * 12 + 12}" aria-hidden="true"><rect class="d" width="${width * 12 + 12}" height="${height * 12 + 12}"/><g transform="translate(6 6)">${cells.join('')}<g class="code-path-trail"></g><g>${drawRows(targetRows, target.x * 12, target.y * 12)}</g><g class="code-path-robot"><g class="code-path-turn"><rect width="12" height="12" fill="none"/>${drawRows(robotRows)}</g></g></g></svg>`;
    robot = board.querySelector('.code-path-robot');
    robotTurn = board.querySelector('.code-path-turn');
    trailLayer = board.querySelector('.code-path-trail');
  };
  const place = state => {
    robot.style.transform = `translate(${state.x * 12}px, ${state.y * 12}px)`;
    robotTurn.style.transform = `rotate(${state.turn * 90}deg)`;
    board.setAttribute('aria-label', `Robot ${state.x + 1}. sütun, ${state.y + 1}. satırda, ${headNames[headOf(state.turn)]} bakıyor. Hedef ${field.target.x + 1}. sütun, ${field.target.y + 1}. satırda.`);
  };
  const paintTrail = steps => {
    trailLayer.innerHTML = [field.start, ...steps].map(({ x, y }) => `<rect class="p" x="${x * 12 + 4}" y="${y * 12 + 4}" width="4" height="4"/>`).filter((item, i, list) => list.indexOf(item) === i).join('');
  };

  const listOf = (id, list = program) => {
    if (id === 'root') return program;
    for (const node of list) {
      if (!node.body) continue;
      if (node.id === id) return node.body;
      const found = listOf(id, node.body);
      if (found) return found;
    }
    return null;
  };
  const depthOf = (id, list = program, depth = 0) => {
    if (id === 'root') return 0;
    for (const node of list) {
      if (!node.body) continue;
      if (node.id === id) return depth + 1;
      const found = depthOf(id, node.body, depth + 1);
      if (found) return found;
    }
    return 0;
  };

  const paintProgram = () => {
    const key = document.activeElement?.dataset?.key;
    nodes = new Map();
    marked = [];
    const slot = (list, index, active) => {
      const text = active ? 'Yeni blok buraya gelecek' : 'Buraya ekle';
      return el('li', {}, el('button', { type: 'button', class: 'code-path-slot', 'data-key': `slot-${list}`, 'aria-pressed': active, on: { click: () => {
        cursor = { list, index };
        paintProgram();
      } } }, text));
    };
    const build = (list, id) => {
      const holder = el('ol', {});
      list.forEach((node, i) => {
        const kind = kinds[node.type];
        const here = cursor.list === id && cursor.index === i + 1;
        const badge = el('span', { class: 'code-path-badge' });
        const label = el('button', { type: 'button', class: 'code-path-name', title: 'Altına blok eklemek için seç', 'data-key': `name-${node.id}`, 'aria-pressed': here, on: { click: () => {
          cursor = { list: id, index: i + 1 };
          paintProgram();
        } } }, smallIcon(kind.icon), node.type === 'repeat' ? `${node.count} kez tekrarla` : kind.text);
        const bar = el('div', { class: 'code-path-bar' }, label);
        if (node.type === 'repeat') bar.append(...[[-1, '−', 'azalt'], [1, '+', 'artır']].map(([change, sign, word]) => el('button', { type: 'button', class: 'code-path-mini', 'data-key': `count${change}-${node.id}`, 'aria-label': `Tekrar sayısını ${word}, şimdi ${node.count}`, on: { click: () => {
          const count = Math.min(maxCount, Math.max(2, node.count + change));
          if (count === node.count) return say(`Tekrar sayısı 2 ile ${maxCount} arasında olabilir.`);
          edit(() => { node.count = count; });
        } } }, sign)));
        bar.append(badge, el('button', { type: 'button', class: 'code-path-mini', 'aria-label': `${kind.text} bloğunu sil`, on: { click: () => removeNode(id, i) } }, '×'));
        const item = el('li', { class: `code-path-block ${kind.holds ? 'is-control' : 'is-motion'}` }, bar);
        if (node.body) item.append(build(node.body, node.id));
        nodes.set(node.id, { item, bar, badge });
        holder.append(item);
        if (here && i + 1 < list.length) holder.append(el('li', { class: 'code-path-mark' }, 'Yeni blok buraya gelecek'));
      });
      holder.append(slot(id, list.length, cursor.list === id && cursor.index === list.length));
      return holder;
    };
    listing.replaceChildren(build(program, 'root'));
    counter.textContent = `Programın: ${countBlocks(program)} / ${levels[current].limit} blok`;
    if (key) (listing.querySelector(`[data-key="${key}"]`) || listing.querySelector('.code-path-slot[aria-pressed="true"]') || listing.querySelector('.code-path-slot')).focus({ preventScroll: true });
  };
  const edit = change => {
    rewind();
    say('');
    change();
    paintProgram();
  };
  const addNode = type => {
    const { limit } = levels[current];
    if (countBlocks(program) >= limit) return say(`Bu bölümde en fazla ${limit} blok kullanabilirsin. ${levels[current].use.includes('repeat') ? 'Yinelenen komutları tekrar bloğuna koy.' : 'Gereksiz bir blok varsa sil.'}`, 'is-bad');
    if (kinds[type].holds && depthOf(cursor.list) >= maxDepth) return say(`Bloklar en fazla ${maxDepth} kat iç içe girebilir.`, 'is-bad');
    edit(() => {
      const node = { id: nextId++, type };
      if (type === 'repeat') node.count = 2;
      if (kinds[type].holds) node.body = [];
      listOf(cursor.list).splice(cursor.index, 0, node);
      cursor = node.body ? { list: node.id, index: 0 } : { list: cursor.list, index: cursor.index + 1 };
    });
  };
  const removeNode = (id, index) => {
    edit(() => {
      const list = listOf(id);
      list.splice(index, 1);
      if (!listOf(cursor.list)) cursor = { list: id, index };
      else if (cursor.list === id && cursor.index > index) cursor.index--;
    });
    listing.querySelector(`[data-key="slot-${id}"]`).focus({ preventScroll: true });
  };

  const unmark = () => {
    marked.forEach(({ item, bar, badge }) => {
      item.classList.remove('is-inside', 'is-active', 'is-crash');
      bar.removeAttribute('aria-current');
      badge.textContent = '';
    });
    marked = [];
  };
  const mark = step => {
    unmark();
    step.trail.forEach(({ id, note: text }) => {
      const view = nodes.get(id);
      view.item.classList.add('is-inside');
      view.badge.textContent = text;
      marked.push(view);
    });
    const view = nodes.get(step.id);
    view.item.classList.add('is-active');
    view.bar.setAttribute('aria-current', 'step');
    view.badge.textContent = step.note || 'Şimdi';
    if (step.note === 'Çarptı') view.item.classList.add('is-crash');
    marked.push(view);
  };
  const halt = () => {
    clearTimeout(timer);
    timer = 0;
    runButton.textContent = play && !play.over ? 'Sürdür' : 'Çalıştır';
  };
  const rewind = () => {
    play = null;
    halt();
    unmark();
    nextButton.hidden = true;
    place(field.start);
    trailLayer.innerHTML = '';
  };
  const prepare = () => {
    if (play && !play.over) return true;
    if (!program.length) say('Önce komut ekle.', 'is-bad');
    else if (hasEmpty(program)) say('İçi boş bir blok var. İçine komut koy ya da o bloğu sil.', 'is-bad');
    else {
      rewind();
      say('');
      play = { ...simulate(field, program), index: 0, over: false };
      return true;
    }
    return false;
  };
  const forward = () => {
    if (play.index < play.steps.length) {
      const step = play.steps[play.index++];
      place(step);
      mark(step);
      paintTrail(play.steps.slice(0, play.index));
    }
    if (play.index >= play.steps.length) finish();
  };
  const tick = () => {
    timer = 0;
    forward();
    if (play && !play.over) timer = setTimeout(tick, paceFor(play.steps.length));
  };
  const toggleRun = () => {
    if (timer) return halt();
    if (!prepare()) return;
    runButton.textContent = 'Durdur';
    tick();
  };
  const singleStep = () => {
    halt();
    if (!prepare()) return;
    forward();
    if (!play.over) runButton.textContent = 'Sürdür';
  };
  const finish = () => {
    play.over = true;
    halt();
    const texts = {
      crash: `Robot ${play.steps.length}. adımda duvara çarptı. “Çarptı” yazan bloğa bak.`,
      short: 'Program bitti ama robot hedefte değil. Durduğu yere bakıp kalan yolu ekle.',
      passed: 'Robot hedeften geçti ama orada durmadı. Fazla komutu bul.',
      loop: 'Robot aynı yerde dönüp duruyor, böyle hedefe varamaz. Tekrarın içini değiştir.',
      long: 'Program çok uzun sürdü ve durduruldu. Tekrar sayılarını azalt.'
    };
    if (play.end !== 'win') return say(texts[play.end], 'is-bad');
    const used = countBlocks(program);
    const before = done[current];
    done[current] = before ? Math.min(before, used) : used;
    memory.set('code-path.done', done);
    paintLevels();
    const complete = levels.every((level, i) => done[i]);
    const compare = before && before < used ? ` En az ${before} blokla yapmıştın.` : '';
    say(`Bölüm tamam, ${used} blok kullandın.${compare}${complete ? ' Bütün bölümler bitti. İstediğini daha az blokla yeniden dene.' : ''}`, 'is-good');
    nextButton.textContent = complete && current === levels.length - 1 ? 'İlk bölüme dön' : 'Sonraki bölüm';
    nextButton.hidden = false;
    nextButton.focus({ preventScroll: true });
  };

  const openLevel = (index, focus) => {
    halt();
    drafts[current] = program;
    current = index;
    const level = levels[index];
    field = readMap(level);
    program = drafts[index];
    cursor = { list: 'root', index: program.length };
    heading.textContent = `${index + 1}. bölüm: ${level.name}`;
    note.textContent = level.note;
    palette.replaceChildren(...level.use.map(type => el('button', { type: 'button', class: `code-path-add ${kinds[type].holds ? 'is-control' : 'is-motion'}`, on: { click: () => addNode(type) } }, smallIcon(kinds[type].icon), kinds[type].text)));
    paintLevels();
    paintBoard();
    paintProgram();
    rewind();
    say('');
    if (focus) heading.focus({ preventScroll: true });
  };

  app.addEventListener('keydown', event => {
    if (event.repeat && event.key === 'Enter') event.preventDefault();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && timer) halt();
  });

  program = drafts[current];
  app.replaceChildren(
    picker,
    el('div', { class: 'code-path-stage' },
      el('div', { class: 'code-path-view' }, heading, note, board, el('div', { class: 'row' }, runButton, stepButton, resetButton), status, el('div', { class: 'row' }, nextButton)),
      el('div', { class: 'code-path-editor' },
        el('h3', {}, 'Komut ekle'),
        palette,
        el('div', { class: 'code-path-title' }, counter, clearButton),
        listing,
        el('p', { class: 'code-path-tip' }, 'Bir bloğa dokunursan yeni blok onun altına gelir.')
      )
    ),
    el('div', { class: 'row code-path-foot' }, wipe)
  );
  openLevel(current, false);
})();
