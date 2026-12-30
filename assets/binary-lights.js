(() => {
  const { el, shuffle, memory } = window.GBT;
  const perLevel = 6;
  const levels = [
    { id: 'four', lamps: 4, low: 1, high: 15, sum: true, text: 'Yanan lambaların toplamını görürsün.' },
    { id: 'five', lamps: 5, low: 16, high: 31, sum: false, text: 'Toplamı aklından yaparsın.' },
    { id: 'eight', lamps: 8, low: 33, high: 255, sum: false, text: 'Sekiz lamba, yani bir bayt.' }
  ];
  const full = perLevel * 2;

  const valuesOf = lamps => Array.from({ length: lamps }, (_, i) => 2 ** (lamps - 1 - i));
  const toLamps = (number, lamps) => valuesOf(lamps).map(value => Math.floor(number / value) % 2 === 1);
  const toNumber = lit => valuesOf(lit.length).reduce((sum, value, i) => sum + (lit[i] ? value : 0), 0);
  const toDigits = lit => lit.map(on => (on ? '1' : '0')).join('');
  const sumText = lit => {
    const parts = valuesOf(lit.length).filter((value, i) => lit[i]);
    return parts.length > 1 ? `${parts.join(' + ')} = ${toNumber(lit)}` : String(toNumber(lit));
  };
  const pickNumbers = level => {
    const pool = [];
    for (let n = level.low; n <= level.high; n++) {
      const lit = toLamps(n, level.lamps).filter(Boolean).length;
      if (level.lamps < 8 || (lit >= 2 && lit <= 5)) pool.push(n);
    }
    return shuffle(pool).slice(0, perLevel);
  };
  const pickOptions = (number, lamps) => {
    const lit = toLamps(number, lamps);
    const near = shuffle([
      ...valuesOf(lamps).map((value, i) => number + (lit[i] ? -value : value)),
      number - 1,
      number + 1,
      toNumber([...lit].reverse())
    ].filter(n => n > 0 && n < 2 ** lamps && n !== number));
    return [number, ...new Set(near)].slice(0, 4).sort((a, b) => a - b);
  };

  const bulbRows = [
    '...xxxxxx...',
    '..xzzxxxxx..',
    '.xzzxxxxxxx.',
    '.xzxxxxxxxx.',
    '.xxxxxxxxxx.',
    '.xxxxxxxxxx.',
    '..xxxxxxxx..',
    '...xxxxxx...',
    '...ssssss...',
    '...kkkkkk...',
    '...ssssss...',
    '....kkkk....'
  ];
  const drawBulb = () => {
    const parts = [];
    bulbRows.forEach((row, y) => {
      for (const run of row.matchAll(/([a-z])\1*/g)) {
        const name = { x: 'binary-lights-glass', z: 'binary-lights-shine' }[run[1]] || run[1];
        parts.push(`<rect class="${name}" x="${run.index}" y="${y}" width="${run[0].length}" height="1"/>`);
      }
    });
    return `<svg class="pix" viewBox="0 0 12 12" aria-hidden="true">${parts.join('')}</svg>`;
  };

  const app = document.getElementById('app');
  const bestOf = level => memory.get(`binary-lights.best.${level.id}`, null);
  const swap = (...children) => app.replaceChildren(el('div', { class: 'binary-lights-stage' }, ...children));

  const showStart = () => {
    swap(
      el('h2', {}, 'Lambalarla sayı yaz'),
      el('p', {}, 'Yanan lamba 1, sönük lamba 0 demektir. En sağdaki lambanın değeri 1\'dir, sola gittikçe değer iki katına çıkar: 1, 2, 4, 8.'),
      el('p', {}, `Her seviyede ${perLevel} soru var. İlk denemede bilirsen 2, ikincide bilirsen 1 puan alırsın.`),
      el('div', { class: 'binary-lights-levels', role: 'group', 'aria-label': 'Seviyeler' }, ...levels.map((level, i) => {
        const best = bestOf(level);
        return el('button', { type: 'button', class: 'binary-lights-level', on: { click: () => showPlay(i) } },
          el('strong', {}, `${i + 1}. seviye: ${level.lamps} lamba`),
          el('span', {}, level.text),
          el('span', {}, best === null ? 'Daha oynamadın.' : `En iyi: ${best} / ${full}`));
      }))
    );
  };

  const showPlay = index => {
    const level = levels[index];
    const values = valuesOf(level.lamps);
    const modes = shuffle(Array.from({ length: perLevel }, (_, i) => (i % 2 ? 'read' : 'light')));
    const questions = pickNumbers(level).map((number, i) => ({ number, mode: modes[i] }));
    let turn = 0;
    let score = 0;
    let tries = 0;
    let open = true;
    let lit = [];
    let options = [];

    const count = el('span', {});
    const points = el('span', {});
    const best = el('span', {}, `En iyi: ${bestOf(level) ?? 0}`);
    const task = el('h2', { class: 'binary-lights-task', tabIndex: -1 });
    const board = el('div', { class: `binary-lights-board${level.lamps === 8 ? ' is-eight' : ''}`, role: 'group', 'aria-label': 'Lambalar' });
    board.style.setProperty('--lamps', level.lamps);
    const total = el('p', { class: 'binary-lights-total' });
    const reply = el('div', { class: 'binary-lights-reply' });
    const answer = el('p', { class: 'binary-lights-answer', role: 'status' });
    const checkButton = el('button', { type: 'button', class: 'btn', on: { click: () => judge(toNumber(lit)) } }, 'Kontrol et');
    const next = el('button', { type: 'button', class: 'btn rose', disabled: true, on: { click: () => advance() } }, 'Sıradaki');
    const lamps = values.map((value, i) => {
      const digit = el('b', {});
      const picture = el('span', { class: 'binary-lights-bulb' });
      picture.innerHTML = drawBulb();
      const node = el('button', { type: 'button', class: 'binary-lights-lamp', on: { click: () => {
        if (!open || questions[turn].mode !== 'light') return;
        lit[i] = !lit[i];
        paintLamps();
      } } }, el('span', { class: 'binary-lights-value' }, String(value)), picture, digit);
      return { node, digit };
    });
    board.append(...lamps.map(({ node }) => node));

    const paintHead = () => {
      count.textContent = `Soru ${turn + 1} / ${perLevel}`;
      points.textContent = `Puan: ${score}`;
    };
    const paintLamps = () => {
      const active = open && questions[turn].mode === 'light';
      lamps.forEach(({ node, digit }, i) => {
        node.classList.toggle('is-on', lit[i]);
        node.setAttribute('aria-pressed', lit[i]);
        node.setAttribute('aria-disabled', !active);
        node.tabIndex = active ? 0 : -1;
        node.setAttribute('aria-label', `${values[i]} değerli lamba, ${lit[i] ? 'yanıyor, 1' : 'sönük, 0'}`);
        digit.textContent = lit[i] ? '1' : '0';
      });
      if (!open) total.textContent = `${sumText(lit)}, ikilik yazılışı ${toDigits(lit)}`;
      else if (questions[turn].mode === 'light' && level.sum) total.textContent = `Toplam: ${sumText(lit)}`;
      else total.textContent = '';
    };
    const say = (text, tone) => {
      answer.className = `binary-lights-answer ${tone}`;
      answer.textContent = text;
    };
    const ask = () => {
      const { number, mode } = questions[turn];
      open = true;
      tries = 0;
      lit = mode === 'light' ? values.map(() => false) : toLamps(number, level.lamps);
      task.textContent = mode === 'light' ? `Lambaları yak: ${number}` : 'Yanan lambalar hangi sayıyı gösteriyor?';
      options = mode === 'light' ? [] : pickOptions(number, level.lamps).map(option => ({ option, node: el('button', { type: 'button', class: 'binary-lights-option', on: { click: () => judge(option) } }, String(option)) }));
      reply.replaceChildren(...(mode === 'light' ? [checkButton] : options.map(({ node }) => node)));
      checkButton.disabled = false;
      next.disabled = true;
      say('', '');
      paintHead();
      paintLamps();
    };
    const close = (text, tone) => {
      open = false;
      lit = toLamps(questions[turn].number, level.lamps);
      paintLamps();
      paintHead();
      say(text, tone);
      next.textContent = turn + 1 === perLevel ? 'Sonucu gör' : 'Sıradaki';
      next.disabled = false;
      next.focus({ preventScroll: true });
      checkButton.disabled = true;
      options.forEach(({ option, node }) => {
        node.disabled = true;
        if (option === questions[turn].number) {
          node.classList.add('is-right');
          node.textContent = `${option}, doğru`;
        }
      });
    };
    const judge = given => {
      if (!open) return;
      const { number, mode } = questions[turn];
      if (given === number) {
        const gain = 2 - tries;
        score += gain;
        return close(`Doğru, ${gain} puan aldın.`, 'is-right');
      }
      tries++;
      const picked = options.find(({ option }) => option === given);
      if (picked) {
        picked.node.classList.add('is-wrong');
        picked.node.textContent = `${given}, değil`;
      }
      if (tries === 2) return close(mode === 'light' ? `Lambaların toplamı ${given} oldu. ${number} böyle yazılır, lambalara bak.` : `${given} de değil. Doğru cevap ${number}.`, 'is-wrong');
      say(mode === 'light' ? `Yanan lambaların toplamı ${given}, istenen ${number}. ${given < number ? 'Toplamı büyütmen gerek.' : 'Toplamı küçültmen gerek.'} Bir hakkın daha var.` : `${given} değil. Yalnızca yanan lambaların değerlerini topla. Bir hakkın daha var.`, 'is-wrong');
      if (picked) {
        options.find(({ option, node }) => option !== given && !node.disabled).node.focus({ preventScroll: true });
        picked.node.disabled = true;
      }
    };
    const advance = () => {
      if (open) return;
      turn++;
      if (turn === perLevel) return showEnd(index, score);
      ask();
      task.focus({ preventScroll: true });
    };

    swap(
      el('div', { class: 'binary-lights-head' }, el('span', {}, `${index + 1}. seviye`), count, points, best),
      task, board, total, reply, answer,
      el('div', { class: 'row' }, next, el('button', { type: 'button', class: 'btn quiet', on: { click: showStart } }, 'Seviyelere dön'))
    );
    ask();
    task.focus({ preventScroll: true });
  };

  const showEnd = (index, score) => {
    const level = levels[index];
    const before = bestOf(level);
    const record = before === null || score > before;
    if (record) memory.set(`binary-lights.best.${level.id}`, score);
    const heading = el('h2', { class: 'score', tabIndex: -1 }, `${level.lamps} lambalı seviyeden ${full} üzerinden ${score} puan aldın.`);
    const last = index === levels.length - 1;
    swap(
      heading,
      el('p', {}, before !== null && record ? `Yeni en iyi puanın bu. Önceki ${before} idi.` : `En iyi puanın: ${record ? score : before}.`),
      el('p', {}, `${level.lamps} lambayla yazabileceğin en büyük sayı ${2 ** level.lamps - 1}. Hepsi sönükken sayı 0 olur.`),
      el('div', { class: 'row' },
        last ? null : el('button', { type: 'button', class: 'btn rose', on: { click: () => showPlay(index + 1) } }, 'Sonraki seviye'),
        el('button', { type: 'button', class: last ? 'btn rose' : 'btn', on: { click: () => showPlay(index) } }, 'Yeniden oyna'),
        el('button', { type: 'button', class: 'btn quiet', on: { click: showStart } }, 'Seviyelere dön'))
    );
    heading.focus({ preventScroll: true });
  };

  app.addEventListener('keydown', event => {
    if (event.repeat && event.key === 'Enter') event.preventDefault();
  });

  showStart();
})();
