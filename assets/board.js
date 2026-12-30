(() => {
  const { el, memory } = GBT;
  const app = document.getElementById('app');
  const WIDTH = 1600;
  const HEIGHT = 900;
  const bases = {
    green: { name: 'Yeşil tahta', fill: '#0f4a36', rule: '#35705a', pens: [['Beyaz', '#f4fbf7'], ['Sarı', '#ffd84d'], ['Pembe', '#ff9fc0'], ['Açık mavi', '#9fd0ff'], ['Açık yeşil', '#8fe6b2']] },
    white: { name: 'Beyaz tahta', fill: '#ffffff', rule: '#c3d0c9', pens: [['Siyah', '#251730'], ['Turuncu', '#b04e00'], ['Kırmızı', '#c8185a'], ['Mavi', '#1f5fc0'], ['Yeşil', '#17704a']] }
  };
  const patterns = { plain: 'Düz', lined: 'Çizgili', grid: 'Kareli' };
  const widths = [['İnce', 4], ['Orta', 9], ['Kalın', 18]];
  const eraserScale = 5;

  let base = memory.get('board.base', 'green') === 'white' ? 'white' : 'green';
  let pattern = ['lined', 'grid'].find(key => key === memory.get('board.pattern', 'plain')) || 'plain';
  let pen = 0;
  let width = 1;
  let erasing = false;
  let history = [];
  let fitted = '';
  const live = new Map();

  const visible = () => {
    let from = history.length;
    while (from > 0 && !history[from - 1].clear) from--;
    return history.slice(from);
  };

  const prepare = (ctx, stroke) => {
    ctx.globalCompositeOperation = stroke.erase ? 'destination-out' : 'source-over';
    ctx.strokeStyle = stroke.erase ? '#000' : bases[base].pens[stroke.pen][1];
    ctx.lineWidth = stroke.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  };
  const drawFrom = (ctx, stroke, first) => {
    const { points } = stroke;
    prepare(ctx, stroke);
    for (let i = first; i < points.length; i++) {
      const [x, y] = points[i];
      ctx.beginPath();
      if (i === 0) {
        ctx.moveTo(x, y);
        ctx.lineTo(x + .01, y);
      } else {
        const [px, py] = points[i - 1];
        if (i === 1) ctx.moveTo(px, py);
        else ctx.moveTo((points[i - 2][0] + px) / 2, (points[i - 2][1] + py) / 2);
        ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
      }
      ctx.stroke();
    }
  };
  const drawTail = (ctx, stroke) => {
    const { points } = stroke;
    if (points.length < 2) return;
    const [x, y] = points[points.length - 1];
    const [px, py] = points[points.length - 2];
    prepare(ctx, stroke);
    ctx.beginPath();
    ctx.moveTo((px + x) / 2, (py + y) / 2);
    ctx.lineTo(x, y);
    ctx.stroke();
  };
  const reset = (ctx, scale) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  };
  const paintBase = (ctx, scale) => {
    reset(ctx, scale);
    ctx.fillStyle = bases[base].fill;
    ctx.fillRect(0, 0, WIDTH + 2, HEIGHT + 2);
    ctx.fillStyle = bases[base].rule;
    const gap = pattern === 'lined' ? 75 : 50;
    if (pattern !== 'plain') for (let y = gap; y < HEIGHT; y += gap) ctx.fillRect(0, y - 1, WIDTH + 2, 2);
    if (pattern === 'grid') for (let x = gap; x < WIDTH; x += gap) ctx.fillRect(x - 1, 0, 2, HEIGHT + 2);
  };
  const paintInk = (ctx, scale) => {
    reset(ctx, scale);
    for (const stroke of visible()) {
      drawFrom(ctx, stroke, 0);
      if (stroke.done) drawTail(ctx, stroke);
    }
  };

  const under = el('canvas', { 'aria-hidden': 'true' });
  const ink = el('canvas', { role: 'img', 'aria-label': 'Çizim alanı' });
  const underContext = under.getContext('2d');
  const inkContext = ink.getContext('2d');
  const sheet = el('div', { class: 'board-sheet' }, under, ink);

  const choice = (label, items, chosen, pickItem) => {
    const buttons = items.map(([key, text]) => el('button', { type: 'button', class: 'btn quiet', on: { click: () => {
      pickItem(key);
      paintTools();
    } } }, text));
    return {
      node: el('div', { class: 'board-set', role: 'group', 'aria-label': label }, ...buttons),
      buttons,
      paint: () => buttons.forEach((button, index) => button.setAttribute('aria-pressed', items[index][0] === chosen()))
    };
  };
  const pens = choice('Kalem rengi', bases.green.pens.map((_, index) => [index, '']), () => erasing ? null : pen, index => {
    pen = index;
    erasing = false;
  });
  pens.buttons.forEach(button => button.classList.add('board-pen'));
  const sizes = choice('Kalınlık', widths.map(([name], index) => [index, name]), () => width, index => { width = index; });
  const boards = choice('Tahta', Object.entries(bases).map(([key, item]) => [key, item.name]), () => base, key => {
    base = key;
    memory.set('board.base', key);
    paintAll();
  });
  const rules = choice('Zemin', Object.entries(patterns), () => pattern, key => {
    pattern = key;
    memory.set('board.pattern', key);
    paintAll();
  });
  const eraser = el('button', { type: 'button', class: 'btn quiet', on: { click: () => {
    erasing = !erasing;
    paintTools();
  } } }, 'Silgi');
  const undo = el('button', { type: 'button', class: 'btn quiet', on: { click: () => goBack() } }, 'Geri al');
  const clear = el('button', { type: 'button', class: 'btn quiet', on: { click: () => ask(true) } }, 'Temizle');
  const save = el('button', { type: 'button', class: 'btn quiet', on: { click: () => download() } }, 'PNG indir');
  const full = el('button', { type: 'button', class: 'btn quiet', on: { click: () => toggleFull() } }, 'Tam ekran');
  const keep = el('button', { type: 'button', class: 'btn quiet', on: { click: () => ask(false) } }, 'Vazgeç');
  const wipe = el('button', { type: 'button', class: 'btn rose', on: { click: () => {
    history = [...visible(), { clear: true }];
    paintInk(inkContext, ink.width / WIDTH);
    paintTools();
    ask(false);
    status.textContent = 'Tahta temizlendi. Geri al düğmesi çizimi geri getirir.';
  } } }, 'Evet, temizle');
  const confirm = el('div', {
    class: 'board-confirm',
    role: 'alertdialog',
    'aria-labelledby': 'board-question',
    hidden: true,
    on: { keydown: event => { if (event.key === 'Escape') ask(false); } }
  }, el('p', { id: 'board-question' }, 'Tahtadaki çizim silinsin mi?'), el('div', { class: 'row' }, wipe, keep));
  const status = el('p', { class: 'board-message', role: 'status' });
  const area = el('div', { class: 'board-area' }, sheet, confirm);
  const stage = el('section', { class: 'board-stage', 'aria-label': 'Yazı tahtası' },
    el('div', { class: 'board-tools' }, pens.node, sizes.node, el('div', { class: 'board-set' }, eraser, undo, clear)),
    el('div', { class: 'board-tools' }, boards.node, rules.node, el('div', { class: 'board-set' }, save, full)),
    area
  );

  const paintTools = () => {
    for (const set of [pens, sizes, boards, rules]) set.paint();
    pens.buttons.forEach((button, index) => {
      const [name, colour] = bases[base].pens[index];
      button.style.setProperty('--pen', colour);
      button.setAttribute('aria-label', name);
      button.title = name;
    });
    eraser.setAttribute('aria-pressed', erasing);
    undo.disabled = !history.length;
    clear.disabled = !visible().length;
  };
  const paintAll = () => {
    const scale = ink.width / WIDTH;
    paintBase(underContext, scale);
    paintInk(inkContext, scale);
  };
  const ask = open => {
    if (open && live.size) return;
    confirm.hidden = !open;
    if (open) keep.focus();
    else (clear.disabled ? undo : clear).focus();
  };
  const goBack = () => {
    if (live.size || !history.length || !confirm.hidden) return;
    history.pop();
    status.textContent = '';
    paintInk(inkContext, ink.width / WIDTH);
    paintTools();
  };

  const fit = () => {
    const room = document.fullscreenElement === stage ? area.clientHeight : Math.max(220, window.innerHeight * .78);
    const wide = Math.floor(Math.min(area.clientWidth, room * WIDTH / HEIGHT));
    const density = Math.min(window.devicePixelRatio || 1, 3);
    const key = `${wide} ${density}`;
    if (wide < 1 || key === fitted) return;
    fitted = key;
    const high = Math.round(wide * HEIGHT / WIDTH);
    sheet.style.width = `${wide}px`;
    sheet.style.height = `${high}px`;
    for (const canvas of [under, ink]) {
      canvas.width = Math.round(wide * density);
      canvas.height = Math.round(high * density);
    }
    paintAll();
  };

  const place = (event, box) => [
    Math.round((event.clientX - box.left) / box.width * WIDTH * 10) / 10,
    Math.round((event.clientY - box.top) / box.height * HEIGHT * 10) / 10
  ];
  const extend = (event, entry) => {
    const { stroke } = entry;
    const batch = event.getCoalescedEvents ? event.getCoalescedEvents() : [];
    const first = stroke.points.length;
    for (const item of batch.length ? batch : [event]) {
      const point = place(item, entry.box);
      const last = stroke.points[stroke.points.length - 1];
      if (Math.hypot(point[0] - last[0], point[1] - last[1]) >= 1) stroke.points.push(point);
    }
    if (stroke.points.length > first) drawFrom(inkContext, stroke, first);
  };
  const lift = event => {
    const entry = live.get(event.pointerId);
    if (!entry) return;
    live.delete(event.pointerId);
    entry.stroke.done = true;
    drawTail(inkContext, entry.stroke);
  };
  ink.addEventListener('pointerdown', event => {
    const tip = event.pointerType === 'pen' && event.button === 5;
    if ((event.button !== 0 && !tip) || !confirm.hidden) return;
    event.preventDefault();
    ink.setPointerCapture(event.pointerId);
    const box = ink.getBoundingClientRect();
    const erase = erasing || tip;
    const stroke = { erase, pen, width: widths[width][1] * (erase ? eraserScale : 1), points: [place(event, box)], done: false };
    history.push(stroke);
    live.set(event.pointerId, { stroke, box });
    drawFrom(inkContext, stroke, 0);
    status.textContent = '';
    paintTools();
  });
  ink.addEventListener('pointermove', event => {
    const entry = live.get(event.pointerId);
    if (entry) extend(event, entry);
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) ink.addEventListener(name, lift);
  ink.addEventListener('contextmenu', event => event.preventDefault());

  const download = () => {
    const page = el('canvas', { width: 1920, height: 1080 });
    const layer = el('canvas', { width: 1920, height: 1080 });
    const pageContext = page.getContext('2d');
    paintBase(pageContext, page.width / WIDTH);
    paintInk(layer.getContext('2d'), page.width / WIDTH);
    pageContext.setTransform(1, 0, 0, 1, 0, 0);
    pageContext.drawImage(layer, 0, 0);
    page.toBlob(blob => {
      if (!blob) {
        status.textContent = 'Resim hazırlanamadı. Yeniden dene.';
        return;
      }
      const now = new Date();
      const pad = value => String(value).padStart(2, '0');
      const url = URL.createObjectURL(blob);
      const link = el('a', { href: url, download: `tahta-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}.png` });
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      status.textContent = 'Çizim PNG olarak indirildi.';
    }, 'image/png');
  };

  const toggleFull = () => {
    const change = document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen();
    if (change) change.catch(() => {});
  };
  full.hidden = !(document.fullscreenEnabled && stage.requestFullscreen);
  document.addEventListener('fullscreenchange', () => {
    full.textContent = document.fullscreenElement ? 'Tam ekrandan çık' : 'Tam ekran';
    fit();
  });
  document.addEventListener('keydown', event => {
    if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.key.toLowerCase() !== 'z') return;
    if (event.target.closest('input, textarea')) return;
    event.preventDefault();
    goBack();
  });

  app.replaceChildren(stage, status);
  paintTools();
  fit();
  window.addEventListener('resize', fit);
  if (window.ResizeObserver) new ResizeObserver(fit).observe(area);
})();
