(() => {
  const { el, memory } = GBT;
  const app = document.getElementById('app');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const readNames = text => text.split(/\r?\n/).map(line => line.trim().replace(/\s+/g, ' ')).filter(Boolean);
  const remaining = (list, taken) => {
    const count = new Map();
    for (const name of taken) count.set(name, (count.get(name) || 0) + 1);
    return list.filter(name => {
      const used = count.get(name) || 0;
      if (used) count.set(name, used - 1);
      return !used;
    });
  };
  const pick = (list, taken, unique) => {
    const rest = unique ? remaining(list, taken) : list;
    const fresh = unique && !rest.length;
    const pool = fresh ? list : rest;
    const name = pool[Math.floor(Math.random() * pool.length)];
    return { name, taken: fresh ? [name] : [...taken, name] };
  };
  const stored = key => {
    const value = memory.get(key, []);
    return Array.isArray(value) ? value.filter(item => typeof item === 'string') : [];
  };

  let names = stored('names.list');
  let drawn = stored('picker.drawn').filter(name => names.includes(name));
  let current = '';
  let timer = 0;
  let pending = null;

  const big = el('p', { class: 'picker-name', 'aria-hidden': 'true' });
  const status = el('p', { class: 'picker-status', role: 'status' });
  const button = el('button', { type: 'button', class: 'btn rose picker-draw', on: { click: () => draw() } }, 'İsim çek');
  const unique = el('input', { type: 'checkbox', checked: memory.get('picker.unique', true) !== false, on: { change: () => {
    memory.set('picker.unique', unique.checked);
    paint();
  } } });
  const list = el('ol', { class: 'picker-drawn' });
  const none = el('p', {}, 'Henüz kimse seçilmedi.');
  const reset = el('button', { type: 'button', class: 'btn quiet', on: { click: () => {
    drawn = [];
    current = '';
    memory.set('picker.drawn', drawn);
    paint();
  } } }, 'Seçilenleri sıfırla');
  const area = el('textarea', { id: 'picker-names', rows: 14, spellcheck: false, autocomplete: 'off', value: names.join('\n'), on: {
    input: () => {
      names = readNames(area.value);
      warn.hidden = memory.set('names.list', names);
      paint();
    },
    change: () => prune()
  } });
  const total = el('p', { class: 'picker-total' });
  const warn = el('p', { class: 'note', hidden: true }, 'Bu tarayıcı listeyi saklayamıyor. Sayfayı kapatınca liste silinir.');

  const prune = () => {
    drawn = drawn.filter(name => names.includes(name));
    memory.set('picker.drawn', drawn);
    paint();
  };
  const paint = () => {
    const busy = pending !== null;
    const rest = remaining(names, drawn).length;
    total.textContent = names.length ? `Listede ${names.length} kişi var.` : 'Liste boş.';
    button.disabled = busy || !names.length;
    reset.disabled = busy || !drawn.length;
    area.disabled = unique.disabled = busy;
    if (busy) {
      status.textContent = 'Seçiliyor';
      return;
    }
    big.textContent = current || (names.length ? 'Hazır' : 'Liste boş');
    big.classList.toggle('is-picked', Boolean(current));
    const after = !names.length ? 'Önce isimleri listeye yaz.'
      : !unique.checked ? `Çekilişte ${names.length} kişi var.`
      : rest ? `Sırada ${rest} kişi var.`
      : 'Herkes bir kez seçildi. Sonraki çekiliş yeni turu başlatır.';
    status.textContent = current ? `Seçilen: ${current}. ${after}` : after;
    none.hidden = drawn.length > 0;
    list.replaceChildren(...drawn.map(name => el('li', {}, name)));
  };
  const settle = () => {
    clearTimeout(timer);
    const result = pending;
    pending = null;
    current = result.name;
    drawn = result.taken;
    memory.set('picker.drawn', drawn);
    paint();
    button.focus({ preventScroll: true });
  };
  const draw = () => {
    if (pending || !names.length) return;
    pending = pick(names, drawn, unique.checked);
    if (calm.matches || document.hidden || names.length < 2) {
      settle();
      return;
    }
    big.classList.remove('is-picked');
    paint();
    let step = 0;
    const spin = () => {
      if (step === 16) {
        settle();
        return;
      }
      const others = names.filter(name => name !== big.textContent);
      if (others.length) big.textContent = others[Math.floor(Math.random() * others.length)];
      timer = setTimeout(spin, 50 + step * step);
      step++;
    };
    spin();
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && pending) settle();
  });
  window.addEventListener('storage', event => {
    if (event.key !== 'gbt.names.list' || pending) return;
    names = stored('names.list');
    area.value = names.join('\n');
    prune();
  });

  app.replaceChildren(el('div', { class: 'picker-layout' },
    el('div', {},
      el('section', { class: 'picker-stage', 'aria-label': 'Çekiliş' }, big, status, button),
      el('label', { class: 'picker-option' }, unique, el('span', {}, 'Herkes seçilene kadar aynı kişiyi tekrar seçme')),
      el('section', { class: 'picker-history' },
        el('div', { class: 'row' }, el('h2', {}, 'Seçilenler'), reset),
        none,
        list
      )
    ),
    el('div', { class: 'field picker-list' },
      el('label', { for: 'picker-names' }, 'İsim listesi, her satıra bir isim'),
      area,
      total,
      warn
    )
  ));
  paint();
})();
