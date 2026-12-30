(() => {
  const pool = [
    ['FARE', 'İmleci hareket ettiren giriş birimidir.'],
    ['KLAVYE', 'Tuşlarına basarak yazı ve komut girdiğin birimdir.'],
    ['EKRAN', 'Görüntüyü gösteren çıkış birimidir.'],
    ['YAZICI', 'Belgeyi kâğıda basan çıkış birimidir.'],
    ['İŞLEMCİ', 'Komutları çalıştırır ve hesapları yapar.'],
    ['BELLEK', 'Bilgisayarın veriyi tuttuğu yerdir.'],
    ['ANAKART', 'İşlemci ve bellek gibi parçaların takıldığı devre kartıdır.'],
    ['MİKROFON', 'Sesi bilgisayara aktaran giriş birimidir.'],
    ['HOPARLÖR', 'Sesi dışarı veren çıkış birimidir.'],
    ['DONANIM', 'Bilgisayarın elle dokunabildiğin parçalarının genel adıdır.'],
    ['YAZILIM', 'Bilgisayara ne yapacağını söyleyen programların genel adıdır.'],
    ['MODEM', 'Evdeki ağı internete bağlayan aygıttır.'],
    ['İNTERNET', 'Dünyadaki bilgisayar ağlarını birbirine bağlayan büyük ağdır.'],
    ['SUNUCU', 'Ağdaki başka bilgisayarlara hizmet veren bilgisayardır.'],
    ['VERİ', 'İşlenmeye hazır sayı, yazı, ses ya da görüntüdür.'],
    ['DOSYA', 'Bilgisayarda bir adla saklanan yazı, resim ya da sestir.'],
    ['KLASÖR', 'Dosyaları bir arada düzenli tutmaya yarar.'],
    ['UZANTI', 'Dosya adında noktadan sonra gelir ve dosyanın türünü gösterir.'],
    ['YEDEK', 'Dosyanın kaybolma ihtimaline karşı saklanan kopyasıdır.'],
    ['PENCERE', 'Açık bir programın ekranda kapladığı çerçevedir.'],
    ['SİMGE', 'Bir programı ya da dosyayı gösteren küçük resimdir.'],
    ['MENÜ', 'Seçebileceğin komutların listesidir.'],
    ['İMLEÇ', 'Farenin ekrandaki yerini gösteren işarettir.'],
    ['ALGORİTMA', 'Bir işi bitirmek için izlenen sıralı adımlardır.'],
    ['DÖNGÜ', 'Komutları tekrar tekrar çalıştıran yapıdır.'],
    ['KOŞUL', 'Programın duruma göre karar vermesini sağlar.'],
    ['DEĞİŞKEN', 'Programda bir değeri saklayan adlı kutudur.'],
    ['KUKLA', 'Scratch sahnesinde kodla yönettiğin karakterdir.'],
    ['ROBOT', 'Programlanan işleri yapabilen makinedir.'],
    ['SENSÖR', 'Işık, sıcaklık ya da uzaklık gibi bilgileri algılayan parçadır.'],
    ['ŞİFRE', 'Hesabını başkalarından koruyan gizli anahtardır.'],
    ['VİRÜS', 'Dosyalara bulaşarak yayılan zararlı yazılımdır.'],
    ['TELİF', 'Bir eseri üreten kişinin o eser üzerindeki hakkıdır.'],
    ['PİKSEL', 'Dijital resmi oluşturan en küçük noktadır.'],
    ['SLAYT', 'Sunudaki sayfalardan her biridir.'],
    ['HÜCRE', 'Tabloda satırla sütunun kesiştiği kutudur.'],
    ['TABLO', 'Bilgiyi satır ve sütunlar hâlinde gösterir.'],
    ['GRAFİK', 'Sayıları çubuk, çizgi ya da dilimlerle gösteren çizimdir.'],
    ['PARDUS', 'Türkiye\'de geliştirilen, Linux tabanlı işletim sistemidir.']
  ];
  const alphabet = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ';
  const size = 10;
  const ways = [
    { kind: 'across', dx: 1, dy: 0 },
    { kind: 'down', dx: 0, dy: 1 },
    { kind: 'slant', dx: 1, dy: 1 },
    { kind: 'slant', dx: 1, dy: -1 }
  ];
  const around = [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1], [-1, 1]];
  const apart = ['Sİ', 'İK', 'GÖ', 'ÖT', 'Pİ', 'İÇ', 'AM', 'OÇ', 'BO', 'OK', 'DÖ', 'ÖL', 'SI', 'IÇ', 'GA', 'AY', 'ŞT', 'İB', 'BN'];
  const clash = new Set(apart.flatMap(pair => [pair, pair[1] + pair[0]]));
  const within = (x, y) => x >= 0 && y >= 0 && x < size && y < size;
  const turn = word => [...word].reverse().join('');
  const cellsOf = (word, x, y, way) => [...word].map((_, i) => ({ x: x + way.dx * i, y: y + way.dy * i }));
  const between = (from, to) => {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    if (dx && dy && Math.abs(dx) !== Math.abs(dy)) return null;
    const length = Math.max(Math.abs(dx), Math.abs(dy));
    return Array.from({ length: length + 1 }, (_, i) => ({ x: from.x + Math.sign(dx) * i, y: from.y + Math.sign(dy) * i }));
  };
  const snap = (from, dx, dy) => {
    const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
    const sx = Math.round(Math.cos(angle));
    const sy = Math.round(Math.sin(angle));
    let left = Math.round(Math.max(Math.abs(dx), Math.abs(dy)));
    let { x, y } = from;
    while (left > 0 && within(x + sx, y + sy)) {
      x += sx;
      y += sy;
      left -= 1;
    }
    return { x, y };
  };
  const chooseWords = (count, shuffle) => {
    const picked = [];
    let letters = 0;
    for (const [word, meaning] of shuffle(pool)) {
      if (picked.length === count) break;
      if (letters + word.length > count * 6.4) continue;
      if (picked.some(item => [word, turn(word)].some(text => item.word.includes(text) || text.includes(item.word) || turn(text).includes(item.word)))) continue;
      picked.push({ word, meaning });
      letters += word.length;
    }
    for (const [word, meaning] of [...pool].sort((a, b) => a[0].length - b[0].length)) {
      if (picked.length === count) break;
      if (!picked.some(item => item.word.includes(word) || word.includes(item.word))) picked.push({ word, meaning });
    }
    return picked;
  };
  const count = (grid, word) => {
    let found = 0;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      if (grid[y][x] !== word[0]) continue;
      for (const [dx, dy] of around) {
        if ([...word].every((letter, i) => grid[y + dy * i]?.[x + dx * i] === letter)) found += 1;
      }
    }
    return found;
  };
  const badPair = (grid, owner, x, y) => around.some(([dx, dy]) => {
    const other = grid[y + dy]?.[x + dx];
    if (!other || !clash.has(grid[y][x] + other)) return false;
    return !owner[y][x].some(word => owner[y + dy][x + dx].includes(word));
  });
  const layout = (words, shuffle, plain) => {
    const grid = Array.from({ length: size }, () => Array(size).fill(''));
    const owner = Array.from({ length: size }, () => Array.from({ length: size }, () => []));
    const placed = [];
    const order = plain ? words : shuffle(words).sort((a, b) => b.word.length - a.word.length);
    const wish = shuffle(['across', 'down', 'slant']);
    for (const [index, item] of order.entries()) {
      const letters = [...item.word];
      const spots = [];
      for (const way of plain ? [ways[0]] : ways) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        if (plain && (y !== index || x + letters.length > size)) continue;
        const cells = cellsOf(item.word, x, y, way);
        if (!within(cells.at(-1).x, cells.at(-1).y)) continue;
        if (!cells.every((cell, i) => !grid[cell.y][cell.x] || grid[cell.y][cell.x] === letters[i])) continue;
        const shared = cells.flatMap(cell => owner[cell.y][cell.x]);
        if (new Set(shared).size !== shared.length || shared.some(other => placed[other].way === way)) continue;
        spots.push({ cells, way, shared: shared.length });
      }
      if (!spots.length) return null;
      const liked = spots.filter(spot => spot.way.kind === wish[index % 3]);
      const crossing = (liked.length ? liked : spots).filter(spot => spot.shared);
      const from = crossing.length && index % 2 ? crossing : liked.length ? liked : spots;
      const put = spot => {
        spot.old = spot.cells.map(cell => grid[cell.y][cell.x]);
        spot.cells.forEach((cell, i) => {
          grid[cell.y][cell.x] = letters[i];
          owner[cell.y][cell.x].push(index);
        });
      };
      const lift = spot => spot.cells.forEach((cell, i) => {
        grid[cell.y][cell.x] = spot.old[i];
        owner[cell.y][cell.x].pop();
      });
      const spot = shuffle(from).slice(0, 40).find(item => {
        put(item);
        if (!item.cells.some(cell => badPair(grid, owner, cell.x, cell.y))) return true;
        lift(item);
        return false;
      });
      if (!spot) return null;
      placed.push({ ...item, cells: spot.cells, way: spot.way });
    }
    return { grid, owner, placed };
  };
  const fill = ({ grid, owner, placed }, shuffle) => {
    const used = placed.map(item => item.word).join('');
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      if (grid[y][x]) {
        if (badPair(grid, owner, x, y)) return false;
        continue;
      }
      const letters = [...shuffle([...used]).slice(0, 6), ...shuffle([...alphabet])];
      const fits = letters.find(letter => {
        grid[y][x] = letter;
        return !badPair(grid, owner, x, y);
      });
      if (!fits) return false;
    }
    return placed.every(item => count(grid, item.word) === 1);
  };
  const generate = (total, shuffle) => {
    for (let attempt = 0; attempt < 120; attempt++) {
      const board = layout(chooseWords(total, shuffle), shuffle, attempt >= 100);
      if (!board || !fill(board, shuffle)) continue;
      if (attempt >= 100 || new Set(board.placed.map(item => item.way.kind)).size === 3) return { ...board, attempt };
    }
    const words = chooseWords(total, shuffle);
    const grid = Array.from({ length: size }, (_, y) => [...(words[y]?.word || '').padEnd(size, 'J')]);
    const placed = words.map((item, y) => ({ ...item, way: ways[0], cells: cellsOf(item.word, 0, y, ways[0]) }));
    return { grid, placed, attempt: 120 };
  };
  const matchWord = (placed, from, to) => placed.find(item => {
    const ends = [item.cells[0], item.cells.at(-1)];
    const same = (a, b) => a.x === b.x && a.y === b.y;
    return (same(ends[0], from) && same(ends[1], to)) || (same(ends[0], to) && same(ends[1], from));
  });
  const clock = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

  const app = document.getElementById('app');
  const { el, memory, shuffle } = GBT;
  const colours = ['#ffd0df', '#cfe0ff', '#ffe3a1', '#c9ecd8', '#e3d3fb', '#ffd9b8'];
  const penalty = 15;
  let total = memory.get('word-hunt.total', 8) === 10 ? 10 : 8;
  let board = null;
  let cells = [];
  let focused = 0;
  let anchor = null;
  let drag = null;
  let spent = 0;
  let since = 0;
  let ticker = 0;
  let running = false;

  const svgNode = (tag, props) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(props)) node.setAttribute(key, value);
    return node;
  };
  const foundText = el('b', {});
  const timeText = el('b', {}, '0:00');
  const bestText = el('b', {});
  const live = el('p', { class: 'word-hunt-live', role: 'status', 'aria-live': 'polite' });
  const result = el('div', { class: 'word-hunt-result', hidden: true });
  const marks = svgNode('svg', { viewBox: `0 0 ${size} ${size}`, 'aria-hidden': 'true', class: 'word-hunt-marks' });
  const pointer = svgNode('line', { class: 'word-hunt-pointer', visibility: 'hidden' });
  const grid = el('div', { class: 'word-hunt-grid', role: 'group', 'aria-label': 'Harf tablosu' });
  const list = el('ul', { class: 'word-hunt-list' });
  const hintButton = el('button', { class: 'btn quiet', type: 'button', on: { click: () => hint() } }, `İpucu al (+${penalty} sn)`);
  const sizes = [8, 10].map(number => el('button', { class: 'btn quiet', type: 'button', on: { click: () => { total = number; memory.set('word-hunt.total', number); start(); } } }, `${number} kelime`));

  const seconds = () => Math.floor((spent + (since ? performance.now() - since : 0)) / 1000);
  const bestOf = () => memory.get(`word-hunt.best${total}`, null);
  const paint = () => {
    foundText.textContent = `${board.placed.filter(item => item.found).length} / ${board.placed.length}`;
    timeText.textContent = clock(seconds());
    const best = bestOf();
    bestText.textContent = best === null ? 'henüz yok' : clock(best);
    sizes.forEach((button, i) => button.setAttribute('aria-pressed', [8, 10][i] === total));
  };
  const go = () => {
    if (since || !running || document.hidden) return;
    since = performance.now();
    ticker = setInterval(() => { timeText.textContent = clock(seconds()); }, 1000);
  };
  const stop = () => {
    if (since) spent += performance.now() - since;
    since = 0;
    clearInterval(ticker);
  };
  const drawLine = (node, from, to) => {
    for (const [key, value] of Object.entries({ x1: from.x + 0.5, y1: from.y + 0.5, x2: to.x + 0.501, y2: to.y + 0.5 })) node.setAttribute(key, value);
  };
  const preview = (from, to) => {
    pointer.setAttribute('visibility', from ? 'visible' : 'hidden');
    if (from) drawLine(pointer, from, to);
  };
  const setAnchor = cell => {
    anchor = cell;
    cells.forEach((node, i) => node.classList.toggle('is-anchor', Boolean(cell) && i === cell.y * size + cell.x));
    preview(cell, cell);
  };
  const paintList = () => {
    list.replaceChildren(...board.placed.map(item => el('li', { class: item.found ? 'is-found' : '' }, el('span', {}, item.word), item.found ? el('small', {}, 'bulundu') : null)));
  };

  const check = (from, to) => {
    setAnchor(null);
    if (!running) return;
    go();
    const item = matchWord(board.placed, from, to);
    if (!item) {
      const path = between(from, to);
      live.textContent = path ? `${path.map(cell => board.grid[cell.y][cell.x]).join('')} listede yok, aramayı sürdür.` : 'İki uç aynı doğru üzerinde olmalı: yatay, dikey ya da çapraz.';
      return;
    }
    if (item.found) {
      live.textContent = `${item.word} zaten bulundu.`;
      return;
    }
    item.found = true;
    const done = board.placed.filter(other => other.found).length;
    const mark = svgNode('line', { class: 'word-hunt-mark', stroke: colours[(done - 1) % colours.length] });
    drawLine(mark, item.cells[0], item.cells.at(-1));
    marks.insertBefore(mark, pointer);
    item.cells.forEach(cell => cells[cell.y * size + cell.x].classList.add('is-found'));
    live.textContent = `${item.word}: ${item.meaning}`;
    paintList();
    if (done === board.placed.length) finish();
    paint();
  };
  const tap = cell => {
    if (!running) return;
    go();
    if (!anchor) {
      setAnchor(cell);
      live.textContent = `${board.grid[cell.y][cell.x]} seçildi. Şimdi kelimenin öbür ucunu seç.`;
      return;
    }
    if (anchor.x === cell.x && anchor.y === cell.y) {
      setAnchor(null);
      live.textContent = 'Seçim kaldırıldı.';
      return;
    }
    check(anchor, cell);
  };
  const hint = () => {
    const left = board.placed.filter(item => !item.found);
    if (!running || !left.length) return;
    go();
    spent += penalty * 1000;
    const item = shuffle(left)[0];
    const [first] = item.cells;
    setAnchor(null);
    cells.forEach(node => node.classList.remove('is-hint'));
    cells[first.y * size + first.x].classList.add('is-hint');
    live.textContent = `${item.word} ${first.y + 1}. satır, ${first.x + 1}. sütunda başlıyor. Harfin çevresi çizildi.`;
    paint();
  };
  const finish = () => {
    stop();
    running = false;
    hintButton.disabled = true;
    cells.forEach(node => node.classList.remove('is-hint'));
    const time = seconds();
    const best = bestOf();
    const record = best === null || time < best;
    if (record) memory.set(`word-hunt.best${total}`, time);
    const again = el('button', { class: 'btn rose', type: 'button', on: { click: () => { start(); cells[0].focus({ preventScroll: true }); } } }, 'Yeni tabloyla oyna');
    result.replaceChildren(
      el('p', { class: 'score' }, `${board.placed.length} kelimenin hepsini ${clock(time)} sürede buldun.`),
      el('p', {}, record ? `Bu, ${total} kelimedeki en iyi süren.` : `En iyi süren ${clock(best)}.`),
      el('dl', {}, ...board.placed.flatMap(item => [el('dt', {}, item.word), el('dd', {}, item.meaning)])),
      again
    );
    result.hidden = false;
    again.focus({ preventScroll: true });
    result.scrollIntoView({ block: 'nearest' });
  };

  const cellAt = event => {
    const box = grid.getBoundingClientRect();
    const clamp = value => Math.max(0, Math.min(size - 1, value));
    return {
      x: clamp(Math.floor((event.clientX - box.left - grid.clientLeft) / grid.clientWidth * size)),
      y: clamp(Math.floor((event.clientY - box.top - grid.clientTop) / grid.clientHeight * size))
    };
  };
  const moveFocus = index => {
    cells[focused].tabIndex = -1;
    focused = index;
    cells[focused].tabIndex = 0;
  };
  grid.addEventListener('pointerdown', event => {
    if (event.button !== 0 || drag || !running) return;
    event.preventDefault();
    const from = cellAt(event);
    drag = { id: event.pointerId, from, to: from, moved: false };
    moveFocus(from.y * size + from.x);
    cells[focused].focus({ preventScroll: true });
    grid.setPointerCapture(event.pointerId);
  });
  grid.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const at = cellAt(event);
    drag.to = snap(drag.from, at.x - drag.from.x, at.y - drag.from.y);
    if (drag.to.x !== drag.from.x || drag.to.y !== drag.from.y) {
      if (!drag.moved) setAnchor(null);
      drag.moved = true;
    }
    if (drag.moved) preview(drag.from, drag.to);
  });
  grid.addEventListener('pointerup', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const { from, to, moved } = drag;
    drag = null;
    if (!moved) tap(from);
    else if (from.x === to.x && from.y === to.y) setAnchor(null);
    else check(from, to);
  });
  grid.addEventListener('pointercancel', () => {
    drag = null;
    setAnchor(null);
  });
  grid.addEventListener('click', event => {
    const index = cells.indexOf(event.target);
    if (event.detail === 0 && index >= 0) tap({ x: index % size, y: Math.floor(index / size) });
  });
  grid.addEventListener('keydown', event => {
    if (event.key === 'Escape' && anchor) {
      setAnchor(null);
      live.textContent = 'Seçim kaldırıldı.';
      return;
    }
    const way = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[event.key];
    if (!way) return;
    event.preventDefault();
    const x = focused % size + way[0];
    const y = Math.floor(focused / size) + way[1];
    if (!within(x, y)) return;
    moveFocus(y * size + x);
    cells[focused].focus({ preventScroll: true });
    if (anchor) preview(anchor, between(anchor, { x, y }) ? { x, y } : anchor);
  });

  const start = () => {
    stop();
    board = generate(total, shuffle);
    spent = 0;
    running = true;
    drag = null;
    focused = 0;
    hintButton.disabled = false;
    result.hidden = true;
    marks.replaceChildren(pointer);
    cells = board.grid.flatMap((row, y) => row.map((letter, x) => el('button', { class: 'word-hunt-cell', type: 'button', tabIndex: x || y ? -1 : 0, 'aria-label': `${letter}, ${y + 1}. satır ${x + 1}. sütun` }, letter)));
    grid.replaceChildren(marks, ...cells);
    setAnchor(null);
    paintList();
    paint();
    live.textContent = 'Bir kelime bulunca anlamı burada yazar. Süre ilk seçiminle başlar.';
  };
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : spent && go()));

  app.append(
    el('div', { class: 'word-hunt-bar' },
      el('div', { class: 'row', role: 'group', 'aria-label': 'Kelime sayısı' }, ...sizes),
      el('span', {}, 'Bulunan ', foundText),
      el('span', {}, 'Süre ', timeText),
      el('span', {}, 'En iyi ', bestText)),
    live, result,
    el('div', { class: 'word-hunt-play' }, grid,
      el('div', { class: 'word-hunt-side' }, el('h2', {}, 'Aranan kelimeler'), list, hintButton,
        el('p', { class: 'word-hunt-help' }, 'Kelimeler yatay, dikey ve çapraz yazıldı. Klavyede ok tuşlarıyla gez, kelimenin iki ucunda Enter\'a bas, vazgeçmek için Esc\'e bas.')))
  );
  start();
})();
