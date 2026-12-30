(() => {
  const { el, shuffle, memory } = window.GBT;
  const roundSize = 12;
  const boxes = [
    { id: 'in', name: 'Giriş', text: 'Bilgisayara veri gönderir.', full: 'bir giriş birimidir' },
    { id: 'out', name: 'Çıkış', text: 'Sonucu bize gösterir ya da duyurur.', full: 'bir çıkış birimidir' },
    { id: 'both', name: 'Giriş ve çıkış', text: 'İki işi de yapar.', full: 'hem giriş hem çıkış birimidir' },
    { id: 'store', name: 'Depolama', text: 'Dosyaları saklar.', full: 'bir depolama birimidir' }
  ];
  const devices = [
    { name: 'Klavye', box: 'in', why: 'Bastığın tuşlar bilgisayara harf ve komut olarak gider.', icon: [
      '............',
      '............',
      '............',
      'kkkkkkkkkkkk',
      'kwswswswswsk',
      'kkkkkkkkkkkk',
      'kswswswswswk',
      'kkkkkkkkkkkk',
      'kwswwwwwwswk',
      'kkkkkkkkkkkk',
      '............',
      '............'
    ] },
    { name: 'Fare', box: 'in', why: 'Elinin hareketini ve tıklamalarını bilgisayara iletir.', icon: [
      '.....k......',
      '.....k......',
      '...kkkkkk...',
      '..kwwkkwwk..',
      '..kwwrrwwk..',
      '..kwwrrwwk..',
      '..kkkkkkkk..',
      '..kwwwwwwk..',
      '..kwwwwwwk..',
      '..kwwwwwwk..',
      '...kkkkkk...',
      '............'
    ] },
    { name: 'Mikrofon', box: 'in', why: 'Sesini elektrik sinyaline çevirip bilgisayara gönderir.', icon: [
      '....kkkk....',
      '...kssssk...',
      '...kskksk...',
      '...kssssk...',
      '...kskksk...',
      '.k.kssssk.k.',
      '.k..kkkk..k.',
      '..k......k..',
      '...kkkkkk...',
      '.....kk.....',
      '...kkkkkk...',
      '............'
    ] },
    { name: 'Tarayıcı', box: 'in', why: 'Kâğıttaki yazıyı ya da resmi bilgisayara görüntü olarak aktarır.', icon: [
      '.kkkkkkkkkk.',
      '.kssssssssk.',
      '.kssssssssk.',
      '.kkkkkkkkkk.',
      'kwwwwwwwwwwk',
      'kwbbbbbbbbwk',
      'kwbllllllbwk',
      'kwbbbbbbbbwk',
      'kwwwwwwwwwwk',
      'kssssssssgsk',
      'kkkkkkkkkkkk',
      '............'
    ] },
    { name: 'Web kamerası', box: 'in', why: 'Çektiği görüntüyü bilgisayara gönderir.', icon: [
      '............',
      '...kkkkkk...',
      '..kssssssk..',
      '..kskkkksk..',
      '..kskbbksk..',
      '..kskbwksk..',
      '..kskkkksk..',
      '..kssssrsk..',
      '...kkkkkk...',
      '.....kk.....',
      '...kkkkkk...',
      '..kkkkkkkk..'
    ] },
    { name: 'Barkod okuyucu', box: 'in', why: 'Ürünün üzerindeki çizgileri okuyup kodu kasadaki bilgisayara gönderir.', icon: [
      '............',
      '.kkkkkkk....',
      '.ksssssk.r..',
      '.ksssssk..r.',
      '.kkkkkkk.r..',
      '...kssk.....',
      '..kssk......',
      '..kssk......',
      '..kkkk......',
      '......k.kk.k',
      '......k.kk.k',
      '......k.kk.k'
    ] },
    { name: 'Ekransız çizim tableti', box: 'in', why: 'Kalemin yerini bilgisayara iletir, çizimi ise monitörde görürsün.', icon: [
      '..........oo',
      'kkkkkkkkkook',
      'ksssssssoosk',
      'kswwwwwoowsk',
      'kswwwwoowwsk',
      'kswwwkwwwwsk',
      'kswwwwwwwwsk',
      'kswwwwwwwwsk',
      'kswwwwwwwwsk',
      'kssssssssssk',
      'kkkkkkkkkkkk',
      '............'
    ] },
    { name: 'Parmak izi okuyucu', box: 'in', why: 'Parmağındaki izi okuyup kontrol edilmesi için sisteme gönderir.', icon: [
      '............',
      '.kkkkkkkkkk.',
      '.kddddddddk.',
      '.kddllllddk.',
      '.kdlddddldk.',
      '.kdldlldldk.',
      '.kdldlldldk.',
      '.kdldlldldk.',
      '.kdldlddddk.',
      '.kddddddddk.',
      '.kkkkkkkkkk.',
      '............'
    ] },
    { name: 'Dizüstündeki dokunmatik yüzey', box: 'in', why: 'Farenin işini yapar, parmağının hareketini bilgisayara iletir.', icon: [
      '............',
      'kkkkkkkkkkkk',
      'kskskskskssk',
      'kkkkkkkkkkkk',
      'kskskskskssk',
      'kssssssssssk',
      'ksskkkkkkssk',
      'ksskwwwwkssk',
      'ksskwwwwkssk',
      'ksskkkkkkssk',
      'kssssssssssk',
      'kkkkkkkkkkkk'
    ] },
    { name: 'Dokunmatik olmayan monitör', box: 'out', why: 'Bilgisayarın hazırladığı görüntüyü gösterir, ona veri göndermez.', icon: [
      '............',
      'kkkkkkkkkkkk',
      'kbbbbbbbbbbk',
      'kbbbbbyybbbk',
      'kbbbbbyybbbk',
      'kbgbbbbbbbbk',
      'kgggbbbggbbk',
      'kggggggggggk',
      'kkkkkkkkkkkk',
      '.....kk.....',
      '...kkkkkk...',
      '............'
    ] },
    { name: 'Hoparlör', box: 'out', why: 'Bilgisayardan gelen sinyali duyabileceğin sese çevirir.', icon: [
      '..kkkkkkkk..',
      '..kssssssk..',
      '..ksskkssk..',
      '..kskwwksk..',
      '..ksskkssk..',
      '..kssssssk..',
      '..kskkkksk..',
      '..kkwwwwkk..',
      '..kkwkkwkk..',
      '..kkwwwwkk..',
      '..kskkkksk..',
      '..kkkkkkkk..'
    ] },
    { name: 'Yazıcı', box: 'out', why: 'Bilgisayardaki belgeyi kâğıda basar.', icon: [
      '..kkkkkkkk..',
      '..kwwwwwwk..',
      '..kwwwwwwk..',
      'kkkkkkkkkkkk',
      'kssssssssssk',
      'kssssssssgsk',
      'kkkkkkkkkkkk',
      '..kwwwwwwk..',
      '..kwbbbbwk..',
      '..kwwwwwwk..',
      '..kwbbwwwk..',
      '..kkkkkkkk..'
    ] },
    { name: 'Projeksiyon cihazı', box: 'out', why: 'Bilgisayarın görüntüsünü perdeye büyüterek yansıtır.', icon: [
      '............',
      '............',
      '............',
      'kkkkkkkkkk.y',
      'kwwwwwwwwkyy',
      'kwkkwwkbbkyy',
      'kwwwwwkbbkyy',
      'kwwwwwwwwkyy',
      'kkkkkkkkkk.y',
      '.kk....kk...',
      '............',
      '............'
    ] },
    { name: 'Mikrofonsuz kulaklık', box: 'out', why: 'Bilgisayarın sesini yalnızca kulağına ulaştırır, ses almaz.', icon: [
      '............',
      '...kkkkkk...',
      '..kk....kk..',
      '.kk......kk.',
      '.k........k.',
      '.k........k.',
      'rrr......rrr',
      'rrr......rrr',
      'rrr......rrr',
      'rrr......rrr',
      '.r........r.',
      '............'
    ] },
    { name: 'Çizici', box: 'out', why: 'Afiş ve bina planı gibi büyük çizimleri kâğıda aktarır.', icon: [
      '............',
      'kkkkkkkkkkkk',
      'kssssssssgsk',
      'kkkkkkkkkkkk',
      '.kwwwwwwwwk.',
      '.kwrrwwwwwk.',
      '.kwwwrrwwwk.',
      '.kwwwwwbbwk.',
      '.kwwwwwwwwk.',
      '.kkkkkkkkkk.',
      '.k........k.',
      'kkk......kkk'
    ] },
    { name: '3B yazıcı', box: 'out', why: 'Bilgisayardaki modeli kat kat dizerek elle tutulan bir nesneye çevirir.', icon: [
      'kkkkkkkkkkkk',
      'k..........k',
      'kssssssssssk',
      'k.....kkk..k',
      'k......k...k',
      'k..........k',
      'k...ooo....k',
      'k...ooooo..k',
      'k...oowoo..k',
      'k.bbbbbbbb.k',
      'kssssssssgsk',
      'kkkkkkkkkkkk'
    ] },
    { name: 'Dokunmatik ekran', box: 'both', why: 'Görüntüyü gösterir, parmağının dokunduğu yeri de cihaza iletir.', icon: [
      '.kkkkkkkk...',
      '.kbbbbbbk...',
      '.kbbbbbbk...',
      '.kbbbwbbk...',
      '.kbbwpwbk...',
      '.kbbbpbbk...',
      '.kbbbpppp...',
      '.kbbbppppp..',
      '.kkkpppppp..',
      '...ppppppp..',
      '....pppppp..',
      '.....pppp...'
    ] },
    { name: 'Mikrofonlu kulaklık', box: 'both', why: 'Kulaklık kısmı sesi sana verir, mikrofon kısmı senin sesini bilgisayara gönderir.', icon: [
      '............',
      '...kkkkkk...',
      '..kk....kk..',
      '.kk......kk.',
      '.k........k.',
      'bbb......bbb',
      'bbb......bbb',
      'bbb......bbb',
      '.b........b.',
      '.k..........',
      '..kk.rr.....',
      '....krr.....'
    ] },
    { name: 'Akıllı tahta', box: 'both', why: 'Dersi ekranında gösterir, kalemle ya da parmakla yazdıklarını da algılar.', icon: [
      'kkkkkkkkkkkk',
      'kwwwwwwwwwwk',
      'kwbbwwwwwwwk',
      'kwwwbbwwwwwk',
      'kwwwwwbbwwwk',
      'kwwwwwwwrwwk',
      'kwwwwwwwwrwk',
      'kwwwwwwwwwwk',
      'kkkkkkkkkkkk',
      '..k......k..',
      '..k......k..',
      '.kkk....kkk.'
    ] },
    { name: 'Tarayıcılı yazıcı', box: 'both', why: 'Kâğıdı tarayıp bilgisayara aktarır, bilgisayardaki belgeyi de basar.', icon: [
      '.kkkkkkkkkk.',
      '.kssssssssk.',
      '.kkkkkkkkkk.',
      'kbbbbbbbbbbk',
      'kkkkkkkkkkkk',
      'kssssssssgsk',
      'kssssssssssk',
      'kkkkkkkkkkkk',
      '..kwwwwwwk..',
      '..kwbbbbwk..',
      '..kwwwwwwk..',
      '..kkkkkkkk..'
    ] },
    { name: 'Sanal gerçeklik gözlüğü', box: 'both', why: 'Görüntüyü gözünün önüne getirir, başını çevirdiğini de algılayıp iletir.', icon: [
      '............',
      '............',
      '...kkkkkk...',
      'kkk......kkk',
      'k..........k',
      'kkkkkkkkkkkk',
      'kssssssssssk',
      'ksbbbssbbbsk',
      'ksbbbkkbbbsk',
      'kssskkkksssk',
      '.kkk....kkk.',
      '............'
    ] },
    { name: 'Sabit disk', box: 'store', why: 'Dosyaları ve programları bilgisayar kapansa da saklar.', icon: [
      '............',
      'kkkkkkkkkkkk',
      'kssssssssssk',
      'kssswwwssssk',
      'ksswwwwwsssk',
      'ksswwkwwsssk',
      'ksswwwwwkssk',
      'kssswwwkkssk',
      'ksssssskkssk',
      'kssssssssgsk',
      'kkkkkkkkkkkk',
      '............'
    ] },
    { name: 'SSD', box: 'store', why: 'Sabit disk gibi dosya saklar, içinde dönen parça olmadığı için daha hızlıdır.', icon: [
      '............',
      '.kkkkkkkkkk.',
      '.kddddddddk.',
      '.kdwwwwwwdk.',
      '.kdwbbbbwdk.',
      '.kdwwwwwwdk.',
      '.kddddddddk.',
      '.kddddddddk.',
      '.kkkkkkkkkk.',
      '..yyyyyyyy..',
      '............',
      '............'
    ] },
    { name: 'USB bellek', box: 'store', why: 'Dosyalarını üzerinde saklar, cebinde taşıyıp başka bilgisayarda açarsın.', icon: [
      '............',
      '....ssss....',
      '....skks....',
      '....ssss....',
      '...kkkkkk...',
      '...krrrrk...',
      '...krrrrk...',
      '...krwwrk...',
      '...krrrrk...',
      '...krrrrk...',
      '...kkkkkk...',
      '............'
    ] },
    { name: 'Hafıza kartı', box: 'store', why: 'Fotoğraf makinesi ya da telefonun çektiği resimleri saklar.', icon: [
      '............',
      '..kkkkkk....',
      '..kykykykk..',
      '..kykykybk..',
      '..kbbbbbbk..',
      '..kbwwwwbk..',
      '..kbwwwwbk..',
      '..kbwwwwbk..',
      '..kbbbbbbk..',
      '..kbbbbbbk..',
      '..kkkkkkkk..',
      '............'
    ] },
    { name: 'CD', box: 'store', why: 'Müzik, film ya da programlar yüzeyinde kayıtlı durur.', icon: [
      '....kkkk....',
      '..kkssllkk..',
      '.ksssslllsk.',
      '.kssssllssk.',
      'ksssskksssyk',
      'ksssk..ksyyk',
      'kpssk..kyysk',
      'kpppskksyssk',
      '.kppssssssk.',
      '.kpsssssssk.',
      '..kksssskk..',
      '....kkkk....'
    ] },
    { name: 'Harici disk', box: 'store', why: 'Kabloyla takılır, dosyaların yedeğini bilgisayarın dışında saklar.', icon: [
      '............',
      '.kkkkkkk....',
      '.kbbbbbk....',
      '.kbbbbbk....',
      '.kbwwwbk....',
      '.kbbbbbk....',
      '.kbbbbbk....',
      '.kbbbgbk....',
      '.kkkkkkk.ss.',
      '....k....ss.',
      '....k...kkk.',
      '....kkkkkk..'
    ] },
    { name: 'Disket', box: 'store', why: 'Eski bilgisayarlarda küçük dosyaları saklamak için kullanılırdı.', icon: [
      '............',
      '.kkkkkkkkkk.',
      '.kbbssssbbk.',
      '.kbbssksbbk.',
      '.kbbssssbbk.',
      '.kbbbbbbbbk.',
      '.kbwwwwwwbk.',
      '.kbwkkkkwbk.',
      '.kbwwwwwwbk.',
      '.kbwkkwwwbk.',
      '.kkkkkkkkkk.',
      '............'
    ] }
  ];

  const drawIcon = rows => {
    const parts = [];
    rows.forEach((row, y) => {
      for (const run of row.matchAll(/([a-z])\1*/g)) parts.push(`<rect class="${run[1]}" x="${run.index}" y="${y}" width="${run[0].length}" height="1"/>`);
    });
    return `<svg class="pix" viewBox="0 0 ${rows[0].length} ${rows.length}" aria-hidden="true">${parts.join('')}</svg>`;
  };

  const pickRound = () => {
    const chosen = boxes.flatMap(box => shuffle(devices.filter(item => item.box === box.id)).slice(0, 2));
    const rest = shuffle(devices.filter(item => !chosen.includes(item)));
    return shuffle([...chosen, ...rest.slice(0, roundSize - chosen.length)]);
  };

  const app = document.getElementById('app');
  const boxOf = id => boxes.find(box => box.id === id);
  let play = null;

  const showStart = () => {
    const best = memory.get('sort-devices.best', null);
    const list = el('dl', { class: 'sort-devices-guide' });
    boxes.forEach(box => list.append(el('div', {}, el('dt', {}, box.name), el('dd', {}, box.text))));
    const start = el('button', { type: 'button', class: 'btn rose', on: { click: showPlay } }, 'Başla');
    app.replaceChildren(el('div', { class: 'sort-devices-stage' },
      el('h2', {}, 'Dört kutu, 12 parça'),
      list,
      el('p', {}, best === null ? 'Her doğru kutu bir puan.' : `Her doğru kutu bir puan. En iyi puanın ${best} / ${roundSize}.`),
      el('div', { class: 'row' }, start)
    ));
  };

  const showPlay = () => {
    const round = pickRound();
    const missed = [];
    let turn = 0;
    let score = 0;
    let open = true;

    const count = el('span', {});
    const points = el('span', {});
    const best = el('span', {}, `En iyi: ${memory.get('sort-devices.best', 0)}`);
    const picture = el('div', { class: 'sort-devices-picture' });
    const name = el('h2', { class: 'sort-devices-name', 'aria-live': 'polite' });
    const answer = el('p', { class: 'sort-devices-answer', role: 'status' });
    const next = el('button', { type: 'button', class: 'btn rose', disabled: true, on: { click: () => advance() } }, 'Sıradaki');
    const buttons = boxes.map((box, i) => {
      const small = el('small', {}, box.text);
      const node = el('button', { type: 'button', class: 'sort-devices-box', on: { click: () => choose(box.id) } }, el('b', { 'aria-hidden': 'true' }, String(i + 1)), el('strong', {}, box.name), small);
      return { box, node, small };
    });

    const paintHead = () => {
      count.textContent = `Parça ${turn + 1} / ${roundSize}`;
      points.textContent = `Puan: ${score}`;
    };
    const ask = () => {
      const item = round[turn];
      open = true;
      picture.innerHTML = drawIcon(item.icon);
      name.textContent = item.name;
      answer.textContent = '';
      answer.className = 'sort-devices-answer';
      buttons.forEach(({ box, node, small }) => {
        node.disabled = false;
        node.className = 'sort-devices-box';
        small.textContent = box.text;
      });
      next.disabled = true;
      paintHead();
    };
    const choose = id => {
      if (!open) return;
      open = false;
      const item = round[turn];
      const good = id === item.box;
      if (good) score++;
      else missed.push(item);
      buttons.forEach(({ box, node, small }) => {
        if (box.id === item.box) {
          node.classList.add('is-right');
          small.textContent = good ? 'Doğru seçtin.' : 'Doğru kutu bu.';
        } else if (box.id === id) {
          node.classList.add('is-wrong');
          small.textContent = 'Senin seçimin.';
        }
      });
      answer.classList.add(good ? 'is-right' : 'is-wrong');
      answer.textContent = `${good ? 'Doğru.' : `Yanlış, bu ${boxOf(item.box).full}.`} ${item.why}`;
      next.textContent = turn + 1 === roundSize ? 'Sonucu gör' : 'Sıradaki';
      next.disabled = false;
      paintHead();
      next.focus({ preventScroll: true });
      buttons.forEach(({ node }) => { node.disabled = true; });
    };
    const advance = () => {
      if (open) return;
      turn++;
      if (turn === roundSize) return showEnd(score, missed);
      ask();
      buttons[0].node.focus({ preventScroll: true });
    };

    play = choose;
    app.replaceChildren(el('div', { class: 'sort-devices-stage' },
      el('div', { class: 'sort-devices-head' }, count, points, best),
      el('div', { class: 'sort-devices-item' }, picture, name),
      el('div', { class: 'sort-devices-boxes', role: 'group', 'aria-label': 'Kutular' }, ...buttons.map(({ node }) => node)),
      answer,
      el('div', { class: 'row' }, next)
    ));
    ask();
    buttons[0].node.focus({ preventScroll: true });
  };

  const showEnd = (score, missed) => {
    play = null;
    const before = memory.get('sort-devices.best', null);
    const record = before === null || score > before;
    if (record) memory.set('sort-devices.best', score);
    const again = el('button', { type: 'button', class: 'btn rose', on: { click: showPlay } }, 'Yeni tur');
    const heading = el('h2', { class: 'score', tabIndex: -1 }, `${roundSize} parçadan ${score} tanesini doğru ayırdın.`);
    const stage = el('div', { class: 'sort-devices-stage' }, heading,
      el('p', {}, before !== null && record ? `Yeni en iyi puanın bu. Önceki ${before} idi.` : `En iyi puanın: ${record ? score : before}.`));
    if (missed.length) {
      const list = el('ul', { class: 'sort-devices-missed' });
      missed.forEach(item => {
        const picture = el('div', {});
        picture.innerHTML = drawIcon(item.icon);
        list.append(el('li', {}, picture, el('p', {}, el('strong', {}, `${item.name}: ${boxOf(item.box).name}. `), item.why)));
      });
      stage.append(el('h3', {}, 'Tekrar bakman gerekenler'), list);
    } else stage.append(el('p', {}, 'Hiç yanlışın yok.'));
    stage.append(el('div', { class: 'row' }, again));
    app.replaceChildren(stage);
    heading.focus({ preventScroll: true });
  };

  document.addEventListener('keydown', event => {
    if (event.repeat && event.key === 'Enter' && app.contains(event.target)) return event.preventDefault();
    if (!play || event.repeat || event.ctrlKey || event.altKey || event.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
    const box = boxes[Number(event.key) - 1];
    if (box) play(box.id);
  });

  showStart();
})();
