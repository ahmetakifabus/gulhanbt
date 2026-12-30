(() => {
  const pool = [
    ['RAM', 'Açık programları geçici olarak tutan bellek'],
    ['İşlemci', 'Komutları çalıştıran, hesap yapan parça'],
    ['Anakart', 'Parçaların takıldığı ana devre kartı'],
    ['Klavye', 'Tuşlarıyla yazı yazdığın giriş birimi'],
    ['Mikrofon', 'Sesi bilgisayara aktaran giriş birimi'],
    ['Hoparlör', 'Sesi dışarı veren çıkış birimi'],
    ['Yazıcı', 'Belgeyi kâğıda basan çıkış birimi'],
    ['SSD', 'Hareketli parçası olmayan depolama birimi'],
    ['İşletim sistemi', 'Donanımı ve programları yöneten temel yazılım'],
    ['Web tarayıcısı', 'İnternet sayfalarını açan program'],
    ['Arama motoru', 'Yazdığın sözcükle ilgili sayfaları bulan hizmet'],
    ['Modem', 'Evdeki ağı internete bağlayan aygıt'],
    ['Wi-Fi', 'Aygıtları ağa kablosuz bağlama yolu'],
    ['Bulut depolama', 'Dosyaları internetteki sunucularda saklama'],
    ['Yedekleme', 'Dosyanın kopyasını başka bir yerde tutma'],
    ['Klasör', 'Dosyaları bir arada düzenleyen bölüm'],
    ['Dosya uzantısı', 'Noktadan sonra gelen ve türü gösteren ek'],
    ['Piksel', 'Dijital resmi oluşturan en küçük nokta'],
    ['Slayt', 'Sunudaki sayfalardan her biri'],
    ['Hücre', 'Satırla sütunun kesiştiği kutu'],
    ['Algoritma', 'Bir işi bitiren sıralı adımlar'],
    ['Akış şeması', 'Adımları şekil ve oklarla gösteren çizim'],
    ['Döngü', 'Komutları tekrar tekrar çalıştıran yapı'],
    ['Koşul', '"Eğer" ile kurulan karar yapısı'],
    ['Değişken', 'Programda değeri saklayan adlı kutu'],
    ['Hata ayıklama', 'Programdaki yanlışı bulup düzeltme'],
    ['Telif hakkı', 'Eseri üretenin o eser üzerindeki yasal hakkı'],
    ['Kimlik avı', 'Sahte mesajla bilgini çalma girişimi'],
    ['Virüs', 'Dosyalara bulaşıp yayılan zararlı yazılım'],
    ['Siber zorbalık', 'Birine internette bilerek, tekrar tekrar zarar verme'],
    ['Dijital ayak izi', 'İnternette yaptıklarından geriye kalan kayıtlar'],
    ['Yapay zekâ', 'Örneklerden öğrenip tahmin üretebilen sistem']
  ];
  const deal = (count, shuffle) => shuffle(shuffle(pool).slice(0, count).flatMap(([term, meaning], pair) => [
    { pair, kind: 'term', text: term },
    { pair, kind: 'meaning', text: meaning }
  ]));
  const isPair = (a, b) => a !== b && a.pair === b.pair && a.kind !== b.kind;
  const isBetter = (now, old) => !old || now.moves < old.moves || (now.moves === old.moves && now.time < old.time);
  const clock = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  const moveFocus = (index, key, columns, total) => {
    const next = { ArrowRight: index + 1, ArrowLeft: index - 1, ArrowDown: index + columns, ArrowUp: index - columns, Home: 0, End: total - 1 }[key];
    return next === undefined || next < 0 || next >= total ? index : next;
  };

  const app = document.getElementById('app');
  const { el, memory, shuffle } = GBT;
  const kinds = { term: 'Terim', meaning: 'Anlam' };
  let size = memory.get('find-pair.size', 6) === 8 ? 8 : 6;
  let cards = [];
  let open = [];
  let found = 0;
  let moves = 0;
  let spent = 0;
  let since = 0;
  let ticker = 0;
  let closing = 0;
  let started = false;

  const bestOf = () => memory.get(`find-pair.best${size}`, null);
  const movesText = el('b', {}, '0');
  const timeText = el('b', {}, '0:00');
  const bestText = el('b', {});
  const live = el('p', { class: 'find-pair-live', role: 'status', 'aria-live': 'polite' });
  const result = el('div', { class: 'find-pair-result', hidden: true });
  const grid = el('div', { class: 'find-pair-grid', role: 'group', 'aria-label': 'Kartlar' });
  const sizes = [6, 8].map(count => el('button', { class: 'btn quiet', type: 'button', on: { click: () => { size = count; memory.set('find-pair.size', count); start(false); } } }, `${count} çift`));

  const seconds = () => Math.floor((spent + (since ? performance.now() - since : 0)) / 1000);
  const paint = () => {
    movesText.textContent = moves;
    timeText.textContent = clock(seconds());
    const best = bestOf();
    bestText.textContent = best ? `${best.moves} hamle, ${clock(best.time)}` : 'henüz yok';
    sizes.forEach((button, i) => button.setAttribute('aria-pressed', [6, 8][i] === size));
  };
  const go = () => {
    if (since || !started || found === size || document.hidden) return;
    since = performance.now();
    ticker = setInterval(() => { timeText.textContent = clock(seconds()); }, 1000);
  };
  const stop = () => {
    if (since) spent += performance.now() - since;
    since = 0;
    clearInterval(ticker);
  };

  const label = card => {
    const place = `Kart ${card.index + 1}`;
    if (card.state === 'closed') return `${place}, kapalı`;
    return `${place}, ${kinds[card.kind].toLocaleLowerCase('tr')}: ${card.text}${card.state === 'found' ? ', eşi bulundu' : ''}`;
  };
  const setState = (card, state) => {
    card.state = state;
    card.node.dataset.state = state;
    card.node.setAttribute('aria-label', label(card));
  };
  const closeOpen = () => {
    clearTimeout(closing);
    open.forEach(card => setState(card, 'closed'));
    open = [];
  };
  const pick = card => {
    if (card.state !== 'closed') return;
    if (open.length === 2) closeOpen();
    started = true;
    go();
    setState(card, 'open');
    open.push(card);
    if (open.length === 1) {
      live.textContent = `${kinds[card.kind]}: ${card.text}`;
      return;
    }
    moves += 1;
    const [first, second] = open;
    if (!isPair(first, second)) {
      live.textContent = `${card.text}. Eşleşmedi, yerlerini aklında tut.`;
      closing = setTimeout(closeOpen, 3500);
      paint();
      return;
    }
    open.forEach(item => setState(item, 'found'));
    open = [];
    found += 1;
    const [term, meaning] = first.kind === 'term' ? [first, second] : [second, first];
    live.textContent = `Eşleşti. ${term.text}: ${meaning.text}`;
    if (found === size) finish();
    paint();
  };
  const finish = () => {
    stop();
    const now = { moves, time: seconds() };
    const record = isBetter(now, bestOf());
    if (record) memory.set(`find-pair.best${size}`, now);
    const again = el('button', { class: 'btn rose', type: 'button', on: { click: () => start(true) } }, 'Yeni kartlarla oyna');
    result.replaceChildren(
      el('p', { class: 'score' }, `${size} çiftin hepsini ${moves} hamlede buldun.`),
      el('p', {}, `Süren ${clock(now.time)}. ${record ? 'Bu, bu boydaki en iyi sonucun.' : 'En iyi sonucunu henüz geçemedin.'}`),
      again
    );
    result.hidden = false;
    again.focus({ preventScroll: true });
    result.scrollIntoView({ block: 'nearest' });
  };

  const focusCard = index => {
    cards.forEach((card, i) => { card.node.tabIndex = i === index ? 0 : -1; });
    cards[index].node.focus();
  };
  const start = focus => {
    stop();
    closeOpen();
    found = 0;
    moves = 0;
    spent = 0;
    started = false;
    result.hidden = true;
    live.textContent = 'Bir kart aç. Süre ilk kartla başlar.';
    cards = deal(size, shuffle).map((card, index) => ({ ...card, index }));
    grid.replaceChildren(...cards.map(card => {
      card.node = el('button', { class: `find-pair-card find-pair-${card.kind}`, type: 'button', tabIndex: card.index ? -1 : 0, on: {
        click: () => pick(card),
        focus: () => cards.forEach(item => { item.node.tabIndex = item === card ? 0 : -1; })
      } },
      el('span', { class: 'find-pair-back' }, String(card.index + 1)),
      el('span', { class: 'find-pair-face' }, el('small', {}, kinds[card.kind]), el('span', { lang: 'tr' }, card.text)));
      setState(card, 'closed');
      return card.node;
    }));
    paint();
    if (focus) cards[0].node.focus({ preventScroll: true });
  };

  grid.addEventListener('keydown', event => {
    const index = cards.findIndex(card => card.node === event.target);
    if (index < 0 || !['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    focusCard(moveFocus(index, event.key, columns, cards.length));
  });
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : go()));

  app.append(
    el('div', { class: 'find-pair-bar' },
      el('div', { class: 'row', role: 'group', 'aria-label': 'Kart sayısı' }, ...sizes),
      el('span', {}, 'Hamle ', movesText),
      el('span', {}, 'Süre ', timeText),
      el('span', {}, 'En iyi ', bestText)),
    live, result, grid,
    el('p', { class: 'find-pair-help' }, 'Klavyede ok tuşlarıyla gez, Enter ile kartı aç.')
  );
  start(false);
})();
