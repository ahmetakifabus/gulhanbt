(() => {
  const { el, shuffle, memory } = window.GBT;
  const roundSize = 10;
  const weakSize = 6;
  const reasons = {
    short: 'Kısa',
    common: 'Çok yaygın',
    personal: 'Kişisel bilgi',
    keyboard: 'Klavye sırası',
    reused: 'Tekrar kullanılmış',
    long: 'Uzun ve bağlantısız',
    random: 'Uzun ve rastgele'
  };
  const examples = [
    { pass: 'Kt7!', note: 'Yalnızca oyun hesabında kullanılıyor.', weak: true, reason: 'short', why: 'Sembolü ve rakamı var ama dört karakteri bir program çok çabuk dener.' },
    { pass: 'm4V?2', note: 'Yalnızca e-posta hesabında kullanılıyor.', weak: true, reason: 'short', why: 'Karışık görünüyor, yine de beş karakter denenecek seçenek sayısını az tutar.' },
    { pass: 'x9#Qa', note: 'Yalnızca bulut deposunda kullanılıyor.', weak: true, reason: 'short', why: 'Sembol eklemek beş karakterlik bir şifreyi kurtarmaz, uzunluk gerekir.' },
    { pass: '123456', note: 'Yalnızca bir forumda kullanılıyor.', weak: true, reason: 'common', why: 'En çok kullanılan şifrelerdendir, ilk denenenler arasında yer alır.' },
    { pass: 'sifre123', note: 'Yalnızca kütüphane hesabında kullanılıyor.', weak: true, reason: 'common', why: '“Şifre” kelimesi ve sonuna 123 eklemek herkesin aklına gelir.' },
    { pass: 'password1', note: 'Yalnızca oyun hesabında kullanılıyor.', weak: true, reason: 'common', why: 'İngilizce “şifre” demektir ve hazır şifre listelerinde bulunur.' },
    { pass: 'pamuk2014', note: 'Elif 2014 doğumlu, kedisinin adı Pamuk.', weak: true, reason: 'personal', why: 'Elif\'i tanıyan biri kedisinin adını ve doğum yılını kolayca dener.' },
    { pass: 'denizbasket7', note: 'Deniz okulun basketbol takımında, forma numarası 7.', weak: true, reason: 'personal', why: 'Adını, sporunu ve forma numarasını bütün okul biliyor.' },
    { pass: 'karanfil12b', note: 'Mert, Karanfil Sokak\'ta 12B numarada oturuyor.', weak: true, reason: 'personal', why: 'Adresini bilen herkes bu şifreyi tahmin edebilir.' },
    { pass: 'qwerty12345', note: 'Yalnızca e-posta hesabında kullanılıyor.', weak: true, reason: 'keyboard', why: 'Klavyenin üst sırasında yan yana duran tuşlardan oluşuyor.' },
    { pass: 'asdfghjkl', note: 'Yalnızca oyun hesabında kullanılıyor.', weak: true, reason: 'keyboard', why: 'Orta sıradaki harfler soldan sağa basılmış, bu diziler erken denenir.' },
    { pass: '1q2w3e4r5t', note: 'Yalnızca bir alışveriş sitesinde kullanılıyor.', weak: true, reason: 'keyboard', why: 'Karışık görünüyor ama tuşlar klavyede düzenli bir zikzak çiziyor.' },
    { pass: 'vapur-limon-satranç-bulut', note: 'Oyun, e-posta ve forum hesaplarının üçünde de aynı.', weak: true, reason: 'reused', why: 'Şifrenin kendisi iyi, ama bir site çaldırırsa üç hesap birden açılır.' },
    { pass: 'Fener.Turşu.Roket.Halı', note: 'İki yıldır bütün hesaplarda bu kullanılıyor.', weak: true, reason: 'reused', why: 'Uzun olması yetmez, her hesabın şifresi ayrı olmalı.' },
    { pass: 'kaktüs-tramvay-bulut-mandalina', note: 'Yalnızca e-posta hesabında kullanılıyor.', weak: false, reason: 'long', why: 'Dört alakasız kelime yan yana gelince uzun oluyor, akılda da kalıyor.' },
    { pass: 'Pusula Zeytin Merdiven Radyo', note: 'Yalnızca oyun hesabında kullanılıyor.', weak: false, reason: 'long', why: 'Kelimelerin birbiriyle ya da sahibiyle ilgisi yok, uzunluk da yeterli.' },
    { pass: 'robot.limon.köprü.defter', note: 'Yalnızca bulut deposunda kullanılıyor.', weak: false, reason: 'long', why: 'Tek bir sembol çeşidi var ama uzun olduğu için tahmin etmesi zor.' },
    { pass: 'penguen+makarna+satranç+çadır', note: 'Yalnızca forum hesabında kullanılıyor.', weak: false, reason: 'long', why: 'Bu dört kelimeyi yan yana getiren bir cümle ya da bilgi yok.' },
    { pass: 'nehir7-cetvel-baykuş-turşu', note: 'Yalnızca okul hesabında kullanılıyor.', weak: false, reason: 'long', why: 'Asıl gücü rakamdan değil, uzunluğundan ve alakasız kelimelerden geliyor.' },
    { pass: 'V9r!tQ2z#Lm8Wx4k', note: 'Şifre yöneticisi programı üretti ve saklıyor, başka yerde kullanılmıyor.', weak: false, reason: 'random', why: 'On altı rastgele karakter tahmin edilemez, ezberlemeyi de program üstleniyor.' }
  ];

  const person = ['elif', 'pamuk', '2014', 'lale'];
  const common = ['sifre', 'parola', 'password', 'passwd', 'admin', 'iloveyou', 'welcome', 'letmein', 'galatasaray', 'fenerbahce', 'besiktas', 'trabzonspor'];
  const rows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', '1q2w3e4r5t6y', 'abcdefghijklmnopqrstuvwxyz'];
  const groups = {
    renk: 'kirmizi mavi yesil sari mor turuncu pembe siyah beyaz gri kahverengi lacivert',
    hayvan: 'kedi kopek kus balik at inek koyun tavuk aslan kaplan fil zurafa penguen baykus tilki ayi tavsan kartal yilan',
    meyve: 'elma armut muz cilek kiraz portakal mandalina limon karpuz kavun uzum seftali kayisi',
    gün: 'pazartesi sali carsamba persembe cuma cumartesi pazar',
    ay: 'ocak subat mart nisan mayis haziran temmuz agustos eylul ekim kasim aralik',
    sayı: 'bir iki uc dort bes alti yedi sekiz dokuz on'
  };
  for (const key of Object.keys(groups)) groups[key] = groups[key].split(' ');
  const safeWords = ['fener', 'pusula', 'turşu', 'kaktüs', 'tramvay', 'bulut', 'merdiven', 'satranç', 'radyo', 'zeytin', 'çadır', 'roket', 'düdük', 'sandalye', 'yağmur', 'kürek', 'vapur', 'makas', 'halı', 'köprü', 'makarna', 'cetvel', 'nehir', 'gözlük', 'davul', 'çorap', 'kumbara', 'yelken'];
  const trapPairs = [['mavi', 'yeşil'], ['kedi', 'köpek'], ['elma', 'armut'], ['nisan', 'mayıs'], ['cuma', 'pazar'], ['turuncu', 'pembe']];
  const trapNames = ['Elif', 'Pamuk', 'lale'];

  const fold = text => text.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
  const unmask = text => text.replace(/[4@]/g, 'a').replace(/3/g, 'e').replace(/[1!]/g, 'i').replace(/0/g, 'o').replace(/[5$]/g, 's').replace(/7/g, 't');
  const hasAny = (text, list) => list.find(item => fold(text).includes(item) || unmask(fold(text)).includes(item));
  const hasRun = text => {
    const plain = fold(text);
    const back = [...plain].reverse().join('');
    const long = [plain, back].some(side => rows.some(row => {
      for (let i = 0; i + 4 <= row.length; i++) if (side.includes(row.slice(i, i + 4))) return true;
      return false;
    }));
    return long || [plain, back].some(side => /012|123|234|345|456|567|678|789|890/.test(side));
  };
  const wordsOf = text => [...new Set(fold(text).split(/[^a-z]+/).filter(word => word.length >= 3 && /[aeiou]/.test(word)))];
  const sameGroup = words => Object.entries(groups).find(([, list]) => words.filter(word => list.includes(word)).length > 1);

  const check = text => {
    const length = [...text].length;
    const words = wordsOf(text);
    const twins = sameGroup(words);
    const known = hasAny(text, common);
    const own = hasAny(text, person);
    const empty = length === 0;
    return [
      { id: 'length', ok: length >= 20, text: 'En az 20 karakter', detail: `Şu an ${length} karakter.` },
      { id: 'words', ok: words.length >= 4, text: 'En az dört farklı kelime, aralarında tire, nokta ya da boşluk', detail: `Şu an ${words.length} kelime.` },
      { id: 'group', ok: !empty && !twins, text: 'Kelimeler birbiriyle ilgisiz', detail: twins ? `Aynı gruptan iki kelime var (${twins[0]}).` : 'Aynı gruptan kelime yok.' },
      { id: 'person', ok: !empty && !own, text: 'Elif\'in bilgileri yok', detail: own ? 'Elif\'i tanıyan biri bunu tahmin eder.' : 'Elif\'e ait bilgi yok.' },
      { id: 'common', ok: !empty && !known && !hasRun(text) && !/(.)\1\1/u.test(text), text: 'Yaygın şifre, klavye sırası ya da tekrar eden karakter yok', detail: known ? 'Yaygın bir şifre kelimesi var.' : hasRun(text) ? 'Sıralı tuşlar ya da rakamlar var.' : /(.)\1\1/u.test(text) ? 'Aynı karakter üç kez arka arkaya geliyor.' : 'Kolay dizi yok.' }
    ];
  };
  const pickRound = () => {
    const weak = examples.filter(item => item.weak);
    const kinds = [...new Set(weak.map(item => item.reason))];
    const chosen = kinds.map(kind => shuffle(weak.filter(item => item.reason === kind))[0]);
    chosen.push(...shuffle(weak.filter(item => !chosen.includes(item))).slice(0, weakSize - chosen.length));
    return shuffle([...chosen, ...shuffle(examples.filter(item => !item.weak)).slice(0, roundSize - weakSize)]);
  };
  const pickWords = () => shuffle([...shuffle(safeWords).slice(0, 6), ...shuffle(trapPairs)[0], shuffle(trapNames)[0]]);

  const app = document.getElementById('app');
  let sortKey = null;
  let wipeInput = () => {};
  const swap = (...children) => {
    sortKey = null;
    wipeInput();
    wipeInput = () => {};
    app.replaceChildren(el('div', { class: 'password-lab-stage' }, ...children));
  };
  const warning = () => el('p', { class: 'password-lab-warning' }, el('strong', {}, 'Buraya gerçek şifreni yazma. '), 'Bu sayfa yalnızca alıştırma içindir. Yazdıkların kaydedilmez ve hiçbir yere gönderilmez.');

  const showStart = () => {
    const best = memory.get('password-lab.best', null);
    swap(
      el('h2', {}, 'İki bölümlü deney'),
      warning(),
      el('ol', { class: 'password-lab-plan' },
        el('li', {}, `${roundSize} örnek şifreyi zayıf ve güçlü diye ayır.`),
        el('li', {}, 'Elif adlı hayalî bir öğrenci için güçlü bir şifre kur.')),
      best === null ? null : el('p', {}, `Birinci bölümde en iyi puanın: ${best} / ${roundSize}.`),
      el('div', { class: 'row' },
        el('button', { type: 'button', class: 'btn rose', on: { click: showSort } }, 'Başla'),
        el('button', { type: 'button', class: 'btn quiet', on: { click: () => showBuild(null) } }, 'Doğrudan şifre kur'))
    );
  };

  const showSort = () => {
    const round = pickRound();
    let turn = 0;
    let score = 0;
    let open = true;
    const count = el('span', {});
    const points = el('span', {});
    const best = el('span', {}, `En iyi: ${memory.get('password-lab.best', 0)}`);
    const pass = el('p', { class: 'password-lab-pass', translate: false });
    const note = el('p', { class: 'password-lab-note' });
    const question = el('div', { class: 'password-lab-question', 'aria-live': 'polite' }, pass, note);
    const answer = el('p', { class: 'password-lab-answer', role: 'status' });
    const next = el('button', { type: 'button', class: 'btn rose', disabled: true, on: { click: () => advance() } }, 'Sıradaki');
    const choices = [[true, 'Zayıf'], [false, 'Güçlü']].map(([weak, text]) => {
      const small = el('small', {});
      return { weak, small, node: el('button', { type: 'button', class: 'password-lab-choice', on: { click: () => choose(weak) } }, el('strong', {}, text), small) };
    });
    const paintHead = () => {
      count.textContent = `Şifre ${turn + 1} / ${roundSize}`;
      points.textContent = `Puan: ${score}`;
    };
    const ask = () => {
      open = true;
      pass.textContent = round[turn].pass;
      note.textContent = round[turn].note;
      answer.textContent = '';
      answer.className = 'password-lab-answer';
      choices.forEach(({ node, small }, i) => {
        node.disabled = false;
        node.className = 'password-lab-choice';
        small.textContent = `Klavyede ${i + 1}`;
      });
      next.disabled = true;
      paintHead();
    };
    const choose = weak => {
      if (!open) return;
      open = false;
      const item = round[turn];
      const good = weak === item.weak;
      if (good) score++;
      choices.forEach(({ weak: side, node, small }) => {
        if (side === item.weak) {
          node.classList.add('is-right');
          small.textContent = good ? 'Doğru seçtin.' : 'Doğru cevap bu.';
        } else {
          small.textContent = side === weak ? 'Senin seçimin.' : '';
          if (side === weak) node.classList.add('is-wrong');
        }
      });
      answer.classList.add(good ? 'is-right' : 'is-wrong');
      answer.replaceChildren(`${good ? 'Doğru' : 'Yanlış'}, bu şifre ${item.weak ? 'zayıf' : 'güçlü'}. `, el('strong', {}, `${reasons[item.reason]}: `), item.why);
      next.textContent = turn + 1 === roundSize ? 'Sonucu gör' : 'Sıradaki';
      next.disabled = false;
      paintHead();
      next.focus({ preventScroll: true });
      choices.forEach(({ node }) => { node.disabled = true; });
    };
    const advance = () => {
      if (open) return;
      turn++;
      if (turn === roundSize) return showMiddle(score);
      ask();
      choices[0].node.focus({ preventScroll: true });
    };
    swap(
      el('div', { class: 'password-lab-head' }, count, points, best),
      el('h2', {}, 'Bu şifre zayıf mı, güçlü mü?'),
      question,
      el('div', { class: 'password-lab-choices', role: 'group', 'aria-label': 'Cevabın' }, ...choices.map(({ node }) => node)),
      answer,
      el('div', { class: 'row' }, next)
    );
    sortKey = key => {
      if (key === '1') choose(true);
      if (key === '2') choose(false);
    };
    ask();
    choices[0].node.focus({ preventScroll: true });
  };

  const showMiddle = score => {
    const before = memory.get('password-lab.best', null);
    const record = before === null || score > before;
    if (record) memory.set('password-lab.best', score);
    const heading = el('h2', { class: 'score', tabIndex: -1 }, `${roundSize} şifreden ${score} tanesini doğru ayırdın.`);
    swap(
      heading,
      el('p', {}, before !== null && record ? `Yeni en iyi puanın bu. Önceki ${before} idi.` : `En iyi puanın: ${record ? score : before}.`),
      el('p', {}, 'Zayıf şifrelerin beş nedeni vardı: kısa olması, çok yaygın olması, kişisel bilgi içermesi, klavye sırası olması ve başka hesapta da kullanılması.'),
      el('p', {}, 'Buradaki güçlü örnekleri de kendine alma, artık herkes görüyor.'),
      el('div', { class: 'row' },
        el('button', { type: 'button', class: 'btn rose', on: { click: () => showBuild(score) } }, 'İkinci bölüme geç'),
        el('button', { type: 'button', class: 'btn quiet', on: { click: showSort } }, 'Yeniden ayır'))
    );
    heading.focus({ preventScroll: true });
  };

  const showBuild = score => {
    const heading = el('h2', { tabIndex: -1 }, 'Elif için bir şifre kur');
    const input = el('input', { type: 'text', id: 'password-lab-input', maxLength: 80, autocomplete: 'off', autocapitalize: 'off', spellcheck: false, 'aria-describedby': 'password-lab-warning', on: { input: () => paint() } });
    const label = el('label', { for: 'password-lab-input' }, 'Elif\'in deneme şifresi');
    const alarm = warning();
    alarm.id = 'password-lab-warning';
    const tray = el('div', { class: 'password-lab-tray', role: 'group', 'aria-label': 'Kelime kutusu' });
    const rules = el('ul', { class: 'password-lab-rules' });
    const status = el('p', { class: 'password-lab-answer', role: 'status' });
    const finish = el('button', { type: 'button', class: 'btn rose', disabled: true, on: { click: () => showEnd(score, [...input.value].length) } }, 'Bitir');
    const items = check('').map(rule => {
      const state = el('b', {});
      const detail = el('small', {});
      const node = el('li', {}, state, el('span', {}, rule.text), detail);
      rules.append(node);
      return { node, state, detail };
    });
    let ready = false;
    const paint = () => {
      const result = check(input.value);
      result.forEach((rule, i) => {
        items[i].node.classList.toggle('is-ok', rule.ok);
        items[i].state.textContent = rule.ok ? 'Tamam' : 'Eksik';
        items[i].detail.textContent = input.value ? rule.detail : '';
      });
      const now = result.every(rule => rule.ok);
      if (now !== ready) {
        ready = now;
        finish.disabled = !ready;
        status.className = `password-lab-answer${ready ? ' is-right' : ''}`;
        status.textContent = ready ? 'Beş kural da tamam. Bu şifre uzun, tahmini zor ve akılda kalır.' : '';
      }
    };
    const put = value => {
      input.value = value;
      paint();
    };
    const fillTray = () => tray.replaceChildren(...pickWords().map(word => el('button', { type: 'button', class: 'password-lab-word', on: { click: () => {
      const joined = input.value ? `${input.value.replace(/[-. ]$/, '')}-${word}` : word;
      if (joined.length <= input.maxLength) put(joined);
    } } }, word)));
    fillTray();
    swap(
      heading,
      alarm,
      el('p', {}, 'Elif 2014 doğumlu. Kedisinin adı Pamuk, Lale Sokak\'ta oturuyor. Kelimeleri kutudan seç ya da kendin yaz. Kutuda tuzak kelimeler de var.'),
      el('div', { class: 'field' }, label, input),
      tray,
      el('div', { class: 'row' },
        el('button', { type: 'button', class: 'btn quiet', on: { click: () => put(input.value.replace(/[-. ]*[^-. ]*[-. ]*$/, '')) } }, 'Son kelimeyi sil'),
        el('button', { type: 'button', class: 'btn quiet', on: { click: () => put('') } }, 'Temizle'),
        el('button', { type: 'button', class: 'btn quiet', on: { click: fillTray } }, 'Kutuyu değiştir')),
      el('h3', {}, 'Kurallar'),
      rules,
      el('p', { class: 'password-lab-note' }, 'Rakam ve sembol serbest ama zorunlu değil. Bazı siteler ister, o zaman bir tane eklemen yeter. Şifreyi asıl güçlendiren uzunluğudur.'),
      status,
      el('div', { class: 'row' }, finish)
    );
    wipeInput = () => { input.value = ''; };
    paint();
    heading.focus({ preventScroll: true });
  };

  const showEnd = (score, length) => {
    const heading = el('h2', { class: 'score', tabIndex: -1 }, `Elif\'in şifresi hazır, ${length} karakter.`);
    swap(
      heading,
      score === null ? null : el('p', {}, `Birinci bölümdeki puanın: ${score} / ${roundSize}.`),
      el('div', { class: 'password-lab-compare' },
        el('div', {}, el('code', {}, 'P@muk!14'), el('p', {}, 'Sembolü var ama kısa. Pamuk\'u bilen biri a yerine @ yazmayı da dener.')),
        el('div', {}, el('strong', {}, 'Dört alakasız kelime'), el('p', {}, 'Uzun olduğu için denemesi zor, gözünde canlandırabildiğin için hatırlaması kolay.'))),
      el('h3', {}, 'Kendi hesapların için'),
      el('ul', { class: 'password-lab-tips' },
        el('li', {}, 'Her hesapta ayrı bir şifre kullan.'),
        el('li', {}, 'Kelimeleri sen seçme, bir kitabın sayfalarını rastgele açarak belirle.'),
        el('li', {}, 'Şifreni arkadaşlarınla paylaşma. Unutmaktan korkuyorsan ailenle birlikte güvenli bir yere kaydet.')),
      el('div', { class: 'row' },
        el('button', { type: 'button', class: 'btn rose', on: { click: showSort } }, 'Baştan oyna'),
        el('button', { type: 'button', class: 'btn quiet', on: { click: () => showBuild(score) } }, 'Bir şifre daha kur'))
    );
    heading.focus({ preventScroll: true });
  };

  document.addEventListener('keydown', event => {
    if (event.repeat && event.key === 'Enter' && app.contains(event.target)) return event.preventDefault();
    if (!sortKey || event.repeat || event.ctrlKey || event.altKey || event.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
    sortKey(event.key);
  });
  window.addEventListener('pagehide', () => {
    if (document.getElementById('password-lab-input')) showStart();
  });

  showStart();
})();
