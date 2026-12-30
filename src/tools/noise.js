(() => {
  const { el, memory } = GBT;
  const app = document.getElementById('app');
  const beat = 100;
  const patience = 2000;

  const toLevel = (rms, sense) => {
    if (!rms) return 0;
    const loud = 20 * Math.log10(rms) + 65 + (sense - 5) * 4;
    return Math.max(0, Math.min(100, loud * 2));
  };
  const smooth = (from, to, ms) => from + (to - from) * (1 - Math.exp(-ms / (to > from ? 180 : 650)));
  const zoneOf = (level, limit, last) => {
    if (level >= limit - (last === 'high' ? 4 : 0)) return 'high';
    return level >= limit / 2 - (last === 'quiet' ? 0 : 4) ? 'fine' : 'quiet';
  };
  const zoneNames = { quiet: 'Sessiz', fine: 'Uygun', high: 'Yüksek' };
  const explain = name => ({
    NotAllowedError: 'Mikrofon izni verilmedi. Adres çubuğundaki mikrofon ya da kilit simgesinden izin ver, sonra yeniden başlat. Sayfa dosyadan ya da http ile açıldıysa tarayıcı izin vermeyebilir, siteyi https adresinden aç.',
    SecurityError: 'Tarayıcı bu sayfada mikrofonu engelliyor. Siteyi https adresinden açmayı dene.',
    NotFoundError: 'Mikrofon bulunamadı. Mikrofonu tak ya da ses ayarlarından açık olduğuna bak, sonra yeniden başlat.',
    NotReadableError: 'Mikrofon açılamadı. Başka bir program kullanıyor olabilir. O programı kapatıp yeniden başlat.'
  })[name] || 'Mikrofon açılamadı. Sayfayı yenileyip yeniden dene.';
  const storedNumber = (key, fallback, low, high) => {
    const value = memory.get(key, fallback);
    return Number.isFinite(value) ? Math.max(low, Math.min(high, value)) : fallback;
  };

  let sense = storedNumber('noise.sense', 5, 1, 10);
  let limit = storedNumber('noise.limit', 65, 40, 80);
  let stream = null;
  let audio = null;
  let source = null;
  let meter = null;
  let samples = null;
  let timer = 0;
  let level = 0;
  let seen = 0;
  let above = 0;
  let below = 0;
  let mute = 0;
  let waiting = false;
  let zone = 'quiet';

  const word = el('p', { class: 'noise-word' });
  const fill = el('div', { class: 'noise-fill' });
  const zones = ['quiet', 'fine', 'high'].map(key => el('div', { class: `noise-zone is-${key}` }, el('span', {}, zoneNames[key])));
  const gauge = el('div', { class: 'noise-gauge' }, ...zones, fill);
  const alert = el('p', { class: 'noise-alert', role: 'status' });
  const start = el('button', { type: 'button', class: 'btn rose', on: { click: () => open() } }, 'Mikrofonu aç');
  const stop = el('button', { type: 'button', class: 'btn', on: { click: () => {
    release();
    info.textContent = 'Ölçüm durdu, mikrofon kapatıldı.';
    start.focus();
  } } }, 'Durdur');
  const info = el('p', { class: 'noise-info', role: 'status' });

  const slider = (id, label, low, high, value, hint, change) => {
    const input = el('input', { type: 'range', id, min: low, max: high, step: 1, 'aria-describedby': `${id}-hint`, on: { input: () => change(Number(input.value)) } });
    input.value = value;
    return el('div', { class: 'noise-slider' }, el('label', { for: id }, label), input, el('p', { id: `${id}-hint` }, hint));
  };

  const paint = () => {
    zone = zoneOf(level, limit, zone);
    const text = stream ? zoneNames[zone] : 'Kapalı';
    if (word.textContent !== text) word.textContent = text;
    gauge.dataset.zone = zone;
    fill.style.transform = `scaleX(${level / 100})`;
  };
  const paintZones = () => {
    zones[0].style.width = zones[1].style.width = `${limit / 2}%`;
    zones[2].style.width = `${100 - limit}%`;
    paint();
  };
  const paintButtons = () => {
    start.disabled = waiting || Boolean(stream);
    stop.disabled = !stream;
  };
  const warn = on => {
    const text = on ? 'Ses yükseldi, biraz alçaltalım.' : '';
    if (alert.textContent !== text) alert.textContent = text;
    alert.classList.toggle('is-on', on);
  };

  const measure = () => {
    const now = performance.now();
    const passed = Math.min(500, now - seen);
    seen = now;
    meter.getFloatTimeDomainData(samples);
    let sum = 0;
    for (const value of samples) sum += value * value;
    const rms = Math.sqrt(sum / samples.length);
    level = smooth(level, toLevel(rms, sense), passed);
    if (level >= limit) {
      above += passed;
      below = 0;
    } else {
      below += passed;
      if (below > 700) above = 0;
    }
    if (above >= patience) warn(true);
    else if (below > 1500) warn(false);
    mute = rms ? 0 : mute + passed;
    const text = mute > 3000 ? 'Mikrofon açık ama ses gelmiyor. Kapalı ya da kısık olabilir.' : 'Mikrofon açık.';
    if (info.textContent !== text) info.textContent = text;
    paint();
  };
  const listen = () => {
    clearInterval(timer);
    if (!stream || document.hidden) return;
    seen = performance.now();
    timer = setInterval(measure, beat);
  };

  const release = () => {
    clearInterval(timer);
    if (stream) stream.getTracks().forEach(track => track.stop());
    if (source) source.disconnect();
    if (audio) audio.close().catch(() => {});
    stream = audio = source = meter = null;
    level = above = below = mute = 0;
    zone = 'quiet';
    warn(false);
    paint();
    paintButtons();
  };
  const open = async () => {
    if (waiting || stream) return;
    const AudioMaker = window.AudioContext || window.webkitAudioContext;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !AudioMaker) {
      info.textContent = 'Tarayıcı bu sayfada mikrofona erişemiyor. Sayfa dosyadan ya da http ile açıldıysa siteyi https adresinden aç. Olmazsa tarayıcıyı güncelle.';
      return;
    }
    waiting = true;
    paintButtons();
    info.textContent = 'Tarayıcı izin isteyecek. Mikrofona izin ver.';
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      audio = new AudioMaker();
      source = audio.createMediaStreamSource(stream);
      meter = audio.createAnalyser();
      meter.fftSize = 2048;
      samples = new Float32Array(meter.fftSize);
      source.connect(meter);
      stream.getAudioTracks()[0].addEventListener('ended', () => {
        release();
        info.textContent = 'Mikrofon bağlantısı kesildi. Yeniden başlatabilirsin.';
      });
      audio.resume().catch(() => {});
      waiting = false;
      info.textContent = 'Mikrofon açık.';
      paint();
      paintButtons();
      listen();
      stop.focus();
    } catch (problem) {
      waiting = false;
      release();
      info.textContent = explain(problem.name);
    }
  };

  document.addEventListener('visibilitychange', listen);
  window.addEventListener('pagehide', release);

  app.replaceChildren(
    el('section', { class: 'noise-stage', 'aria-label': 'Ses göstergesi' }, word, gauge, alert),
    el('div', { class: 'row noise-buttons' }, start, stop),
    info,
    el('div', { class: 'noise-settings' },
      slider('noise-sense', 'Hassasiyet', 1, 10, sense, 'Gösterge az oynuyorsa artır, hep doluysa azalt.', value => {
        sense = value;
        memory.set('noise.sense', value);
      }),
      slider('noise-limit', 'Uyarı sınırı', 40, 80, limit, 'Ses iki saniye boyunca bu sınırın üstünde kalırsa uyarı çıkar.', value => {
        limit = value;
        memory.set('noise.limit', value);
        paintZones();
      })
    ),
    el('p', { class: 'note' }, 'Bu araç desibel ölçmez, yalnızca kabaca bir seviye gösterir. Sonuç mikrofona ve odaya göre değişir. Ses kaydedilmez ve hiçbir yere gönderilmez.')
  );
  paintZones();
  paintButtons();
})();
