(() => {
  const { el } = GBT;
  const app = document.getElementById('app');
  const minute = 60000;
  const longest = 999 * minute;
  const presets = [1, 3, 5, 10, 20, 40];

  const format = ms => {
    const seconds = Math.max(0, Math.ceil(ms / 1000));
    return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  };
  const speak = ms => {
    const seconds = Math.max(0, Math.ceil(ms / 1000));
    return `${Math.floor(seconds / 60)} dakika ${seconds % 60} saniye`;
  };
  const parseMinutes = text => {
    const clean = text.trim().replace(',', '.');
    if (!/^\d+(\.\d+)?$/.test(clean)) return null;
    const value = Number(clean);
    return value >= 0.5 && value <= 180 ? Math.round(value * 60) * 1000 : null;
  };

  let state = 'ready';
  let chosen = 5 * minute;
  let span = chosen;
  let kept = chosen;
  let endAt = 0;
  let timer = 0;
  let audio = null;
  let tones = [];

  const left = () => state === 'running' ? Math.max(0, endAt - performance.now()) : kept;

  const presetButtons = presets.map(value => el('button', {
    type: 'button',
    class: 'btn quiet countdown-preset',
    on: { click: () => choose(value * minute) }
  }, `${value} dk`));
  const field = el('input', { type: 'text', id: 'countdown-minutes', inputMode: 'decimal', autocomplete: 'off', maxLength: 5, placeholder: '15', 'aria-describedby': 'countdown-error' });
  const apply = el('button', { type: 'submit', class: 'btn quiet' }, 'Ayarla');
  const error = el('p', { class: 'countdown-error', id: 'countdown-error', role: 'alert' });
  const form = el('form', {
    class: 'countdown-form',
    noValidate: true,
    on: {
      submit: event => {
        event.preventDefault();
        const ms = parseMinutes(field.value);
        if (ms === null) {
          error.textContent = 'Yarım dakika ile 180 dakika arasında bir sayı yaz. Örnek: 15 ya da 2,5.';
          field.focus();
        } else choose(ms);
      }
    }
  }, el('label', { for: 'countdown-minutes' }, 'Dakikayı kendin yaz'), field, apply);

  const digits = el('div', { class: 'countdown-digits', role: 'timer' });
  const status = el('p', { class: 'countdown-status', role: 'status' });
  const fill = el('div', { class: 'countdown-fill' });
  const main = el('button', { type: 'button', class: 'btn rose', on: { click: () => toggle() } });
  const reset = el('button', { type: 'button', class: 'btn', on: { click: () => choose(chosen) } }, 'Sıfırla');
  const more = el('button', { type: 'button', class: 'btn', on: { click: () => addMinute() } }, '1 dakika ekle');
  const full = el('button', { type: 'button', class: 'btn', on: { click: () => toggleFull() } }, 'Tam ekran');
  const stage = el('section', { class: 'countdown-stage', 'aria-label': 'Geri sayım' },
    status,
    digits,
    el('div', { class: 'countdown-bar', 'aria-hidden': 'true' }, fill),
    el('div', { class: 'countdown-controls' }, main, reset, more, full)
  );
  const sound = el('input', { type: 'checkbox', on: { change: () => sound.checked ? arm() : hush() } });
  const soundLine = el('label', { class: 'countdown-sound' }, sound, el('span', {}, 'Süre bitince ses çal'));

  const setText = (node, text) => {
    if (node.textContent !== text) node.textContent = text;
  };

  const paint = () => {
    const now = left();
    const text = format(now);
    if (digits.childElementCount !== text.length) {
      digits.replaceChildren(...[...text].map(mark => el('span', { class: mark === ':' ? 'countdown-colon' : '', 'aria-hidden': 'true' })));
      digits.classList.toggle('is-long', text.length > 5);
    }
    [...text].forEach((mark, index) => setText(digits.children[index], mark));
    digits.setAttribute('aria-label', speak(now));
    fill.style.transform = `scaleX(${span ? Math.min(1, now / span) : 0})`;
    stage.classList.toggle('is-done', state === 'done');
    const last = state === 'running' && now <= minute && span > minute;
    setText(status, { ready: 'Hazır', running: last ? 'Son bir dakika' : 'Süre işliyor', paused: 'Durakladı', done: 'Süre doldu' }[state]);
    setText(main, { ready: 'Başlat', running: 'Duraklat', paused: 'Devam et', done: 'Yeniden başlat' }[state]);
    presetButtons.forEach((button, index) => {
      button.disabled = state === 'running';
      button.setAttribute('aria-pressed', presets[index] * minute === chosen);
    });
    field.disabled = apply.disabled = state === 'running';
  };

  const tick = () => {
    clearTimeout(timer);
    if (state !== 'running') return;
    const now = left();
    if (now <= 0) {
      finish();
      return;
    }
    if (!document.hidden) paint();
    timer = setTimeout(tick, document.hidden ? now : now - (Math.ceil(now / 1000) - 1) * 1000 + 5);
  };

  const run = ms => {
    hush();
    arm();
    state = 'running';
    endAt = performance.now() + ms;
    tick();
  };
  const toggle = () => {
    if (state === 'running') {
      kept = left();
      state = 'paused';
      clearTimeout(timer);
      paint();
    } else {
      if (state === 'done') kept = span = chosen;
      run(kept);
    }
  };
  const choose = ms => {
    clearTimeout(timer);
    hush();
    error.textContent = '';
    state = 'ready';
    chosen = span = kept = ms;
    paint();
  };
  const addMinute = () => {
    if (left() + minute > longest) return;
    if (state === 'done') {
      span = kept = minute;
      run(minute);
      return;
    }
    if (state === 'running') endAt += minute;
    else kept += minute;
    if (state === 'ready') chosen = kept;
    span += minute;
    if (state === 'running') tick();
    else paint();
  };
  const finish = () => {
    clearTimeout(timer);
    state = 'done';
    kept = 0;
    paint();
    ring();
  };

  const AudioMaker = window.AudioContext || window.webkitAudioContext;
  if (!AudioMaker) soundLine.hidden = true;
  const arm = () => {
    if (!sound.checked || audio) return;
    audio = new AudioMaker();
    audio.suspend();
  };
  const hush = () => {
    tones.forEach(tone => tone.stop());
    tones = [];
  };
  const ring = async () => {
    if (!sound.checked) return;
    arm();
    await audio.resume();
    if (state !== 'done' || !sound.checked) return;
    const start = audio.currentTime + .05;
    tones = [660, 880, 660, 880].map((pitch, index) => {
      const from = start + index * .55;
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.type = 'triangle';
      tone.frequency.value = pitch;
      volume.gain.setValueAtTime(.0001, from);
      volume.gain.exponentialRampToValueAtTime(.5, from + .03);
      volume.gain.exponentialRampToValueAtTime(.0001, from + .5);
      tone.connect(volume).connect(audio.destination);
      tone.start(from);
      tone.stop(from + .52);
      return tone;
    });
    const batch = tones;
    batch[batch.length - 1].onended = () => {
      if (tones === batch) tones = [];
      if (!tones.length) audio.suspend();
    };
  };

  const toggleFull = () => {
    const change = document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen();
    if (change) change.catch(() => {});
  };
  full.hidden = !(document.fullscreenEnabled && stage.requestFullscreen);
  document.addEventListener('fullscreenchange', () => {
    full.textContent = document.fullscreenElement ? 'Tam ekrandan çık' : 'Tam ekran';
  });
  document.addEventListener('visibilitychange', tick);

  app.replaceChildren(
    el('div', { class: 'countdown-setup' },
      el('div', { class: 'row', role: 'group', 'aria-label': 'Hazır süreler' }, ...presetButtons),
      form,
      error
    ),
    stage,
    soundLine
  );
  paint();
})();
