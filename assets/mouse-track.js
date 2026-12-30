(() => {
  const floors = 10;
  const wheelState = () => ({ sum: 0, at: -1000 });
  const wheelStep = (state, delta, mode, now) => {
    const pixels = delta * ([1, 34, 400][mode] || 1);
    if (Math.sign(pixels) !== Math.sign(state.sum)) state.sum = 0;
    state.sum += pixels;
    if (Math.abs(state.sum) < 50 || now - state.at < 60) return 0;
    const step = state.sum < 0 ? 1 : -1;
    state.sum = 0;
    state.at = now;
    return step;
  };
  const pickFloors = (count, random = Math.random) => {
    const list = [];
    let from = 1;
    for (let i = 0; i < count; i++) {
      const far = Array.from({ length: floors }, (_, n) => n + 1).filter(n => Math.abs(n - from) >= 3 && !list.includes(n));
      from = far[Math.floor(random() * far.length)];
      list.push(from);
    }
    return list;
  };
  const inside = (box, x, y) => x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
  const total = times => (times.some(time => time === null) ? null : times.reduce((sum, time) => sum + time, 0));
  const say = time => `${(Math.floor(time / 100) / 10).toFixed(1).replace('.', ',')} sn`;

  const app = document.getElementById('app');
  const { el, memory, shuffle } = GBT;
  const drawings = {
    folder: ['............', '.yyyy.......', '.yyyyy......', '.yyyyyyyyyy.', '.yyyyyyyyyy.', '.yyyyyyyyyy.', '.yyyyyyyyyy.', '.yyyyyyyyyy.', '.kkkkkkkkkk.', '............'],
    opened: ['............', '.yyyy.......', '.yyyyy......', '.yyyyyyyyyy.', '.ywwwwwwwwy.', '.ywkkkkkwwy.', '.ywwwwwwwwy.', 'yyyyyyyyyyyy', '.yyyyyyyyyy.', '.kkkkkkkkkk.'],
    file: ['..kkkkkk....', '..kwwwkkk...', '..kwwwwwk...', '..kwbbbwk...', '..kwwwwwk...', '..kwbbbwk...', '..kwwwwwk...', '..kwbbwwk...', '..kwwwwwk...', '..kkkkkkk...']
  };
  const icon = name => {
    const space = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(space, 'svg');
    svg.setAttribute('class', 'pix mouse-track-icon');
    svg.setAttribute('viewBox', '0 0 12 10');
    svg.setAttribute('aria-hidden', 'true');
    drawings[name].forEach((line, y) => {
      for (const part of line.matchAll(/([a-z])\1*/g)) {
        const rect = document.createElementNS(space, 'rect');
        for (const [key, value] of Object.entries({ class: part[1], x: part.index, y, width: part[0].length, height: 1 })) rect.setAttribute(key, value);
        svg.append(rect);
      }
    });
    return svg;
  };

  const runClick = (area, done, tell) => {
    const count = 8;
    let hits = 0;
    let old = [0.5, 0.5];
    const target = el('button', { class: 'mouse-track-target', type: 'button' });
    const move = () => {
      let next = old;
      for (let i = 0; i < 20 && Math.hypot(next[0] - old[0], next[1] - old[1]) < 0.35; i++) next = [Math.random(), Math.random()];
      old = next;
      const size = (4.6 - hits * 0.24).toFixed(2);
      target.style.cssText = `width:${size}rem;height:${size}rem;left:calc((100% - ${size}rem) * ${next[0]});top:calc((100% - ${size}rem) * ${next[1]})`;
      target.textContent = hits + 1;
      target.setAttribute('aria-label', `${hits + 1}. kare`);
    };
    const miss = event => { if (event.target === area) tell('Kareyi kaçırdın. İmleci karenin üstüne getir, sonra tıkla.'); };
    target.addEventListener('click', () => {
      hits += 1;
      if (hits === count) return done();
      tell(`${hits} / ${count} kare`);
      move();
    });
    area.addEventListener('click', miss);
    move();
    area.append(target);
    return () => area.removeEventListener('click', miss);
  };

  const runDouble = (area, done, tell) => {
    let left = 5;
    let timer = 0;
    const list = el('div', { class: 'mouse-track-items' });
    for (let i = 1; i <= left; i++) {
      const text = el('span', {}, `Klasör ${i}`);
      const folder = el('button', { class: 'mouse-track-item', type: 'button' }, icon('folder'), text);
      folder.addEventListener('click', event => {
        clearTimeout(timer);
        if (event.detail < 2 && !folder.dataset.done) timer = setTimeout(() => tell('Tek tıklama klasörü yalnızca seçer. İki tıklamayı art arda, hızlıca yap.'), 550);
      });
      folder.addEventListener('dblclick', () => {
        clearTimeout(timer);
        if (folder.dataset.done) return;
        folder.dataset.done = 'yes';
        folder.firstChild.replaceWith(icon('opened'));
        text.textContent = 'Açıldı';
        left -= 1;
        if (!left) return done();
        tell(`Klasör açıldı, ${left} klasör kaldı.`);
      });
      list.append(folder);
    }
    area.append(list);
    return () => clearTimeout(timer);
  };

  const runDrag = (area, done, tell) => {
    const files = [['kedi.png', 'Resimler'], ['manzara.jpg', 'Resimler'], ['şarkı.mp3', 'Müzikler'], ['ninni.ogg', 'Müzikler'], ['ödev.odt', 'Belgeler'], ['şiir.odt', 'Belgeler']];
    let left = files.length;
    const folders = ['Resimler', 'Müzikler', 'Belgeler'].map(name => ({ name, node: el('div', { class: 'mouse-track-folder' }, icon('folder'), el('span', {}, name)) }));
    const list = el('div', { class: 'mouse-track-items' });
    for (const [name, home] of shuffle(files)) {
      const file = el('div', { class: 'mouse-track-item mouse-track-file' }, icon('file'), el('span', {}, name));
      let from = null;
      let boxes = [];
      const over = event => boxes.findIndex(box => inside(box, event.clientX, event.clientY));
      const drop = () => {
        from = null;
        file.classList.remove('is-held');
        file.style.transform = '';
        folders.forEach(folder => folder.node.classList.remove('is-over'));
      };
      file.addEventListener('pointerdown', event => {
        if (event.button !== 0 || from || file.dataset.done) return;
        event.preventDefault();
        from = { id: event.pointerId, x: event.clientX, y: event.clientY };
        boxes = folders.map(folder => folder.node.getBoundingClientRect());
        file.setPointerCapture(event.pointerId);
        file.classList.add('is-held');
      });
      file.addEventListener('pointermove', event => {
        if (!from || event.pointerId !== from.id) return;
        file.style.transform = `translate(${event.clientX - from.x}px, ${event.clientY - from.y}px)`;
        const index = over(event);
        folders.forEach((folder, i) => folder.node.classList.toggle('is-over', i === index));
      });
      file.addEventListener('pointerup', event => {
        if (!from || event.pointerId !== from.id) return;
        const target = folders[over(event)];
        drop();
        if (!target) return tell('Dosyayı klasörün üstüne kadar götür, düğmeyi orada bırak.');
        if (target.name !== home) return tell(`${name} bu klasöre ait değil. Uzantısına bak.`);
        file.dataset.done = 'yes';
        left -= 1;
        if (!left) return done();
        tell(`${name} yerine kondu, ${left} dosya kaldı.`);
      });
      file.addEventListener('pointercancel', drop);
      list.append(file);
    }
    area.append(list, el('div', { class: 'mouse-track-folders' }, ...folders.map(folder => folder.node)));
    return () => {};
  };

  const runRight = (area, done, tell) => {
    const commands = [['Kopyala', 'kopyala', 'Kopyalandı'], ['Yeniden adlandır', 'yeniden adlandır', 'Adı değişti'], ['Sil', 'sil', 'Silindi']];
    const names = shuffle(['gezi.png', 'taslak.odt', 'liste.ods', 'şarkı.mp3']);
    const jobs = shuffle(commands).map((command, i) => ({ command, name: names[i] }));
    const task = el('p', { class: 'mouse-track-task' });
    const list = el('div', { class: 'mouse-track-items' });
    let step = 0;
    let menu = null;
    const paint = () => { task.textContent = `${step + 1} / ${jobs.length}: ${jobs[step].name} dosyasını ${jobs[step].command[1]}.`; };
    const close = () => { menu?.remove(); menu = null; };
    const choose = (command, name, label) => {
      const job = jobs[step];
      close();
      if (name !== job.name) return tell(`Bu ${name}. Aradığın dosya ${job.name}.`);
      if (command !== job.command) return tell(`${command[0]} değil, ${job.command[0]} komutunu seç.`);
      label.textContent = command[2];
      step += 1;
      if (step === jobs.length) return done();
      tell('Doğru komut. Sıradaki işe geç.');
      paint();
    };
    for (const name of shuffle(names)) {
      const label = el('span', {}, name);
      const file = el('button', { class: 'mouse-track-item', type: 'button' }, icon('file'), label);
      file.addEventListener('click', () => { close(); tell('Bu sol tuştu. Menü için farenin sağ tuşuna bas.'); });
      file.addEventListener('contextmenu', event => {
        event.preventDefault();
        close();
        menu = el('div', { class: 'mouse-track-menu', role: 'group', 'aria-label': `${name} menüsü` }, ...commands.map(command => el('button', { type: 'button', on: { click: () => choose(command, name, label) } }, command[0])));
        area.append(menu);
        const box = area.getBoundingClientRect();
        const spot = event.clientX || event.clientY ? event : { clientX: box.left + 20, clientY: box.top + 20 };
        menu.style.left = `${Math.max(0, Math.min(spot.clientX - box.left + 4, area.clientWidth - menu.offsetWidth))}px`;
        menu.style.top = `${Math.max(0, Math.min(spot.clientY - box.top + 4, area.clientHeight - menu.offsetHeight))}px`;
      });
      list.append(file);
    }
    const away = event => { if (menu && !menu.contains(event.target)) close(); };
    area.addEventListener('pointerdown', away);
    paint();
    area.append(task, list);
    return () => area.removeEventListener('pointerdown', away);
  };

  const runWheel = (area, done, tell) => {
    const stops = pickFloors(3);
    const state = wheelState();
    let step = 0;
    let floor = 1;
    let timer = 0;
    const task = el('p', { class: 'mouse-track-task' });
    const cells = Array.from({ length: floors }, (_, i) => el('div', { class: 'mouse-track-floor' }, el('span', {}, `${floors - i}. kat`), el('b', {})));
    const paint = () => {
      task.textContent = `${step + 1} / ${stops.length}: Asansörü ${stops[step]}. kata götür ve orada bekle.`;
      cells.forEach((cell, i) => {
        const here = floors - i === floor;
        const goal = floors - i === stops[step];
        cell.classList.toggle('is-here', here);
        cell.classList.toggle('is-goal', goal);
        cell.lastChild.textContent = here && goal ? 'Asansör hedefte' : here ? 'Asansör' : goal ? 'Hedef' : '';
      });
    };
    const arrive = () => {
      step += 1;
      if (step === stops.length) return done();
      tell('Tam yerinde durdun. Sıradaki kata geç.');
      paint();
    };
    const roll = event => {
      event.preventDefault();
      const move = wheelStep(state, event.deltaY, event.deltaMode, performance.now());
      if (!move) return;
      floor = Math.max(1, Math.min(floors, floor + move));
      clearTimeout(timer);
      if (floor === stops[step]) timer = setTimeout(arrive, 700);
      paint();
    };
    area.addEventListener('wheel', roll, { passive: false });
    paint();
    area.append(task, el('div', { class: 'mouse-track-tower' }, ...cells));
    return () => {
      clearTimeout(timer);
      area.removeEventListener('wheel', roll);
    };
  };

  const stations = [
    { name: 'Tıklama', task: 'Sol tuşa bir kez bas. Sekiz kare sırayla çıkacak ve giderek küçülecek.', run: runClick },
    { name: 'Çift tıklama', task: 'Sol tuşa hızlıca iki kez bas. Beş klasörü bu yolla aç.', run: runDouble },
    { name: 'Sürükle ve bırak', task: 'Dosyanın üstünde sol tuşu basılı tut, klasöre götür, orada bırak. Dosyanın uzantısı doğru klasörü söyler: .png ve .jpg resim, .mp3 ve .ogg müzik, .odt belge dosyasıdır.', run: runDrag },
    { name: 'Sağ tıklama', task: 'Dosyaya sağ tuşla tıkla. Açılan menüden istenen komutu sol tuşla seç.', run: runRight },
    { name: 'Tekerlek', task: 'İmleci oyun alanında tut, farenin tekerleğini çevir. Asansör istenen katta durunca hedefe varırsın.', run: runWheel }
  ];

  let best = memory.get('mouse-track.best', null);
  let times = [];
  let index = 0;
  let spent = 0;
  let since = 0;
  let ticker = 0;
  let cleanup = null;

  const noMouse = () => !matchMedia('(any-pointer: fine)').matches;
  const stationText = el('b', {}, 'başlamadı');
  const timeText = el('b', {}, say(0));
  const bestText = el('b', {});
  const live = el('p', { class: 'mouse-track-live', role: 'status', 'aria-live': 'polite' });
  const area = el('div', { class: 'mouse-track-area', role: 'group', 'aria-label': 'Oyun alanı' });
  const skipButton = el('button', { class: 'btn quiet', type: 'button', hidden: true, on: { click: () => leave(null) } }, 'Bu durağı atla');
  const tell = text => { live.textContent = text; };

  const elapsed = () => spent + (since ? performance.now() - since : 0);
  const paint = () => {
    timeText.textContent = say(times.reduce((sum, time) => sum + (time || 0), 0) + elapsed());
    bestText.textContent = best === null ? 'henüz yok' : say(best);
  };
  const go = () => {
    if (since || !cleanup || document.hidden) return;
    since = performance.now();
    ticker = setInterval(paint, 200);
  };
  const stop = () => {
    if (since) spent += performance.now() - since;
    since = 0;
    clearInterval(ticker);
  };
  const panel = (focus, ...children) => {
    area.classList.remove('is-playing');
    area.replaceChildren(el('div', { class: 'mouse-track-panel' }, ...children));
    if (focus) area.querySelector('.btn').focus({ preventScroll: true });
  };
  const button = (text, action, look = 'rose') => el('button', { class: `btn ${look}`, type: 'button', on: { click: event => { if (event.detail < 2) action(); } } }, text);

  const intro = station => {
    stationText.textContent = `${index + 1} / ${stations.length}`;
    skipButton.hidden = true;
    panel(true,
      el('h2', {}, `${index + 1}. durak: ${station.name}`),
      el('p', {}, station.task),
      noMouse() ? el('p', { class: 'mouse-track-warn' }, 'Bu durak için fare gerekir. Faren yoksa durağı atla.') : null,
      el('div', { class: 'row' }, button('Durağı başlat', play), button('Bu durağı atla', () => leave(null), 'quiet')));
  };
  const play = () => {
    area.replaceChildren();
    area.classList.add('is-playing');
    skipButton.hidden = false;
    tell('Süre başladı.');
    let ended = false;
    const done = () => {
      if (ended) return;
      ended = true;
      stop();
      leave(spent);
    };
    spent = 0;
    cleanup = stations[index].run(area, done, tell);
    app.scrollIntoView({ block: 'start' });
    go();
  };
  const leave = time => {
    stop();
    cleanup?.();
    cleanup = null;
    spent = 0;
    times.push(time);
    tell(time === null ? `${stations[index].name} durağını atladın.` : `${stations[index].name} durağı ${say(time)} sürdü.`);
    index += 1;
    paint();
    if (index < stations.length) intro(stations[index]);
    else finish();
  };
  const finish = () => {
    stationText.textContent = 'bitti';
    skipButton.hidden = true;
    const sum = total(times);
    const record = sum !== null && (best === null || sum < best);
    if (record) {
      best = sum;
      memory.set('mouse-track.best', best);
    }
    paint();
    const done = times.filter(time => time !== null).length;
    panel(true,
      el('p', { class: 'score' }, sum === null ? `${done} durağı tamamladın, ${stations.length - done} durağı atladın.` : `Parkuru ${say(sum)} içinde bitirdin.`),
      el('p', {}, sum === null ? 'En iyi süre için beş durağın hepsini tamamlaman gerekir.' : record ? 'Bu, şimdiye kadarki en iyi süren.' : `En iyi süren ${say(best)}.`),
      el('ol', { class: 'mouse-track-times' }, ...stations.map((station, i) => el('li', {}, el('span', {}, station.name), el('b', {}, times[i] === null ? 'Atlandı' : say(times[i]))))),
      button('Yeniden oyna', start));
  };
  const start = () => {
    times = [];
    index = 0;
    spent = 0;
    paint();
    tell('');
    intro(stations[0]);
  };

  area.addEventListener('contextmenu', event => event.preventDefault());
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : go()));

  app.append(
    el('div', { class: 'mouse-track-hud' },
      el('span', {}, 'Durak ', stationText),
      el('span', {}, 'Süre ', timeText),
      el('span', {}, 'En iyi ', bestText)),
    live, area,
    el('div', { class: 'row mouse-track-foot' }, skipButton)
  );
  paint();
  panel(false,
    el('h2', {}, 'Parkur hazır'),
    noMouse() ? el('p', { class: 'mouse-track-warn' }, 'Bu aygıtta fare görünmüyor. Bu oyun fareyi öğretir, bu yüzden fareli bir bilgisayarda oynaman gerekir. Yine de duraklara bakabilir, yapamadığını atlayabilirsin.') : null,
    el('p', {}, 'Durakların sırası: tıklama, çift tıklama, sürükleme, sağ tıklama ve tekerlek.'),
    el('p', {}, 'Süre yalnızca durağın içinde işler. Açıklamaları rahatça oku.'),
    button('Parkura başla', start));
})();
