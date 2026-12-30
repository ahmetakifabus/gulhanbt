(() => {
  const { el } = window.GBT;
  const fold = text => text.toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' })[c]);
  const input = document.getElementById('query');
  const list = document.getElementById('results');
  const status = document.getElementById('status');
  const index = window.GBT_INDEX.map(entry => ({ ...entry, t: fold(entry.title), b: fold(entry.text) }));
  const run = () => {
    const words = fold(input.value).split(/\s+/).filter(word => word.length > 1);
    if (!words.length) {
      list.replaceChildren();
      status.textContent = 'En az iki harf yaz. Örnek: klasör, algoritma, telif';
      return;
    }
    const found = index
      .map(entry => ({ entry, points: words.every(w => entry.t.includes(w) || entry.b.includes(w)) ? words.reduce((sum, w) => sum + (entry.t.includes(w) ? 10 : 1), 0) : 0 }))
      .filter(item => item.points)
      .sort((a, b) => b.points - a.points)
      .slice(0, 40);
    status.textContent = found.length ? `${found.length} sonuç` : 'Sonuç yok. Daha kısa bir kelime dene.';
    list.replaceChildren(...found.map(({ entry }) => el('li', {}, el('time', {}, entry.kind), el('div', {}, el('a', { href: entry.url }, entry.title), el('p', {}, entry.summary)))));
  };
  input.value = new URLSearchParams(location.search).get('q') || '';
  input.addEventListener('input', run);
  run();
})();
