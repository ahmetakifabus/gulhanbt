(() => {
  const root = document.documentElement;
  const memory = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem('gbt.' + key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem('gbt.' + key, JSON.stringify(value));
        return true;
      } catch {
        return false;
      }
    }
  };
  const shuffle = list => {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };
  const el = (tag, props = {}, ...children) => {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (key === 'class') node.className = value;
      else if (key === 'on') for (const [name, handler] of Object.entries(value)) node.addEventListener(name, handler);
      else if (key in node && !key.includes('-')) node[key] = value;
      else node.setAttribute(key, value);
    }
    node.append(...children.filter(child => child !== null && child !== undefined));
    return node;
  };
  window.GBT = { memory, shuffle, el };

  const size = document.querySelector('.size');
  const paintSize = big => {
    root.classList.toggle('big', big);
    size.setAttribute('aria-pressed', big);
    size.textContent = big ? 'Normal yazı' : 'Büyük yazı';
  };
  paintSize(memory.get('big', false));
  size.addEventListener('click', () => {
    const big = !root.classList.contains('big');
    memory.set('big', big);
    paintSize(big);
  });

  const top = document.querySelector('.top');
  const menu = document.querySelector('.menu');
  menu.addEventListener('click', () => menu.setAttribute('aria-expanded', top.classList.toggle('open')));

  const source = document.getElementById('weeks');
  if (source) {
    const data = JSON.parse(source.textContent);
    const now = new Date();
    const pad = n => String(n).padStart(2, '0');
    const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const first = data.weeks[0];
    const last = data.weeks[data.weeks.length - 1];
    const upcoming = data.weeks.find(week => today <= week.until);
    const week = upcoming || last;
    const running = upcoming && today >= week.start;
    if (running) document.querySelectorAll(`[data-week="${week.n}"]`).forEach(node => {
      node.classList.add('is-now');
      node.querySelector('a, span').setAttribute('aria-current', 'date');
    });
    const line = document.getElementById('now-line');
    if (line) {
      const rest = data.breaks.find(item => today >= item.start && today < week.start);
      if (running) line.textContent = `${week.n}. hafta, ${week.range}.`;
      else if (today < first.start) line.textContent = `Dersler ${week.startText} günü başlıyor. İlk haftanın konuları:`;
      else if (rest) line.textContent = `${rest.name}. Dersler ${week.startText} günü ${week.n}. haftayla sürüyor:`;
      else line.textContent = 'Ders yılı bitti. Son haftanın konuları:';
      document.getElementById('now-title').textContent = running ? 'Bilişim dersinde bu hafta' : 'Bilişim dersinde sırada ne var?';
      for (const grade of ['5', '6']) {
        const card = document.getElementById('now-' + grade);
        const entry = week.grades[grade];
        card.dataset.t = entry.theme;
        card.href = entry.url;
        card.querySelector('strong').textContent = entry.title;
        card.querySelector('span').textContent = `${grade}. sınıf`;
      }
    }
    const peek = document.getElementById('peek');
    if (peek) {
      const rest = peek.textContent;
      const show = event => {
        const node = event.target.closest('.weeks a, .weeks [title]');
        if (node) peek.textContent = node.dataset.label;
      };
      document.querySelectorAll('.weeks').forEach(list => {
        list.addEventListener('pointerover', show);
        list.addEventListener('focusin', show);
        list.addEventListener('pointerleave', () => { peek.textContent = rest; });
      });
    }
  }

  document.querySelectorAll('[data-print-sheet]').forEach(button => button.addEventListener('click', () => {
    document.body.classList.add('only-sheet');
    window.print();
    document.body.classList.remove('only-sheet');
  }));
})();
