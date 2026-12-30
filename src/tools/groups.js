(() => {
  const { el, memory, shuffle } = GBT;
  const app = document.getElementById('app');

  const readNames = text => text.split(/\r?\n/).map(line => line.trim().replace(/\s+/g, ' ')).filter(Boolean);
  const groupCount = (total, mode, value) => {
    if (mode === 'count') return Math.max(1, Math.min(total, value));
    const low = Math.max(1, Math.floor(total / value));
    const high = Math.ceil(total / value);
    const gap = count => Math.max(Math.abs(Math.floor(total / count) - value), Math.abs(Math.ceil(total / count) - value));
    return gap(low) <= gap(high) ? low : high;
  };
  const deal = (list, count) => {
    const groups = Array.from({ length: count }, () => []);
    list.forEach((name, index) => groups[index % count].push(name));
    return groups;
  };
  const describe = groups => {
    const most = groups[0].length;
    const least = groups[groups.length - 1].length;
    if (most === least) return `${groups.length} grup oluştu, her biri ${most} kişilik.`;
    const large = groups.filter(group => group.length === most).length;
    return `${groups.length} grup oluştu: ${large} grup ${most} kişilik, ${groups.length - large} grup ${least} kişilik.`;
  };
  const asText = groups => groups.map((group, index) => [`${index + 1}. grup`, ...group].join('\n')).join('\n\n');
  const storedNames = () => {
    const value = memory.get('names.list', []);
    return Array.isArray(value) ? value.filter(item => typeof item === 'string') : [];
  };
  const storedNumber = (key, fallback) => {
    const value = memory.get(key, fallback);
    return Number.isInteger(value) && value >= 2 ? value : fallback;
  };

  let names = storedNames();
  let mode = memory.get('groups.mode', 'count') === 'size' ? 'size' : 'count';
  const values = { count: storedNumber('groups.count', 4), size: storedNumber('groups.size', 4) };
  let groups = [];
  let stale = true;

  const area = el('textarea', { id: 'groups-names', rows: 12, spellcheck: false, autocomplete: 'off', value: names.join('\n'), on: { input: () => {
    names = readNames(area.value);
    warn.hidden = memory.set('names.list', names);
    stale = true;
    paint();
  } } });
  const total = el('p', { class: 'groups-total' });
  const warn = el('p', { class: 'note', hidden: true }, 'Bu tarayıcı listeyi saklayamıyor. Sayfayı kapatınca liste silinir.');
  const modeButton = (key, text) => el('button', { type: 'button', class: 'btn quiet groups-mode', on: { click: () => {
    mode = key;
    memory.set('groups.mode', mode);
    stale = true;
    paint();
  } } }, text);
  const modes = { count: modeButton('count', 'Grup sayısı'), size: modeButton('size', 'Grup büyüklüğü') };
  const step = by => {
    values[mode] = Math.max(2, Math.min(limit(), Math.min(limit(), values[mode]) + by));
    memory.set('groups.' + mode, values[mode]);
    stale = true;
    paint();
  };
  const limit = () => Math.max(2, names.length);
  const less = el('button', { type: 'button', class: 'btn', 'aria-label': 'Azalt', on: { click: () => step(-1) } }, '−');
  const plus = el('button', { type: 'button', class: 'btn', 'aria-label': 'Artır', on: { click: () => step(1) } }, '+');
  const value = el('output', { class: 'groups-value' });
  const make = el('button', { type: 'button', class: 'btn rose groups-make', on: { click: () => {
    groups = deal(shuffle(names), groupCount(names.length, mode, values[mode]));
    stale = false;
    manual.hidden = true;
    paint();
    status.textContent = describe(groups);
  } } });
  const status = el('p', { class: 'score groups-status', role: 'status' });
  const copy = el('button', { type: 'button', class: 'btn', on: { click: () => copyText() } }, 'Metin olarak kopyala');
  const print = el('button', { type: 'button', class: 'btn', on: { click: () => window.print() } }, 'Yazdır');
  const actions = el('div', { class: 'row groups-actions' }, copy, print);
  const manualText = el('textarea', { id: 'groups-manual', rows: 8, readOnly: true });
  const manual = el('div', { class: 'field groups-manual', hidden: true }, el('label', { for: 'groups-manual' }, 'Metin seçili. Ctrl+C ile kopyala.'), manualText);
  const result = el('ol', { class: 'groups-result' });

  const paint = () => {
    const shown = Math.min(values[mode], limit());
    total.textContent = names.length ? `Listede ${names.length} kişi var.` : 'Liste boş.';
    for (const key of ['count', 'size']) modes[key].setAttribute('aria-pressed', key === mode);
    value.textContent = mode === 'count' ? `${shown} grup` : `${shown} kişi`;
    less.disabled = shown <= 2;
    plus.disabled = shown >= limit();
    make.textContent = stale ? 'Grupları oluştur' : 'Yeniden karıştır';
    make.disabled = names.length < 2;
    actions.hidden = !groups.length;
    if (names.length < 2) status.textContent = 'Listeye en az iki isim yaz.';
    else if (!groups.length) status.textContent = 'Grup sayısını ya da büyüklüğünü seç, sonra grupları oluştur.';
    else if (stale) status.textContent = 'Liste ya da seçim değişti. Yeni gruplar için düğmeye bas.';
    result.replaceChildren(...groups.map((group, index) => el('li', { 'data-t': index % 6 + 1 },
      el('h2', {}, `${index + 1}. grup`),
      el('ul', {}, ...group.map(name => el('li', {}, name)))
    )));
  };

  const copyText = async () => {
    const text = asText(groups);
    let done = false;
    try {
      await navigator.clipboard.writeText(text);
      done = true;
    } catch {
      manual.hidden = false;
      manualText.value = text;
      manualText.focus();
      manualText.select();
      try {
        done = document.execCommand('copy');
      } catch {
        done = false;
      }
      if (done) {
        manual.hidden = true;
        copy.focus();
      }
    }
    status.textContent = done ? 'Gruplar kopyalandı.' : 'Tarayıcı kopyalamaya izin vermedi. Aşağıdaki metni elle kopyala.';
  };

  window.addEventListener('storage', event => {
    if (event.key !== 'gbt.names.list') return;
    names = storedNames();
    area.value = names.join('\n');
    stale = true;
    paint();
  });

  app.replaceChildren(
    el('div', { class: 'groups-setup no-print' },
      el('div', { class: 'field groups-list' },
        el('label', { for: 'groups-names' }, 'İsim listesi, her satıra bir isim'),
        area,
        total,
        warn
      ),
      el('div', { class: 'groups-choice' },
        el('div', { class: 'row', role: 'group', 'aria-label': 'Bölme biçimi' }, modes.count, modes.size),
        el('div', { class: 'groups-stepper' }, less, value, plus),
        make,
        el('p', {}, 'Kişi sayısı tam bölünmezse gruplar arasında en çok bir kişi fark olur.')
      )
    ),
    el('div', { class: 'no-print' }, status, actions, manual),
    result
  );
  paint();
})();
