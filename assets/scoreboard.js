(() => {
  const { el, memory } = GBT;
  const app = document.getElementById('app');
  const least = 2;
  const most = 8;

  const clean = value => {
    if (!Array.isArray(value)) return null;
    const ids = new Set();
    const list = value.filter(team => {
      const good = team && Number.isInteger(team.id) && team.id >= 0 && team.id < most && !ids.has(team.id) && typeof team.name === 'string' && Number.isInteger(team.points);
      if (good) ids.add(team.id);
      return good;
    });
    return list.length >= least ? list : null;
  };
  const byPoints = list => [...list].sort((a, b) => b.points - a.points);
  const rankOf = (list, team) => list.filter(other => other.points > team.points).length + 1;
  const freeId = list => {
    let id = 0;
    while (list.some(team => team.id === id)) id++;
    return id;
  };
  const newTeam = id => ({ id, name: `${id + 1}. takım`, points: 0 });
  const show = points => String(points).replace('-', '−');

  let teams = clean(memory.get('scoreboard.teams', null)) || [newTeam(0), newTeam(1)];
  let sorted = memory.get('scoreboard.sorted', false) === true;
  let past = [];
  let timer = 0;
  const cards = new Map();

  const status = el('p', { class: 'scoreboard-status', role: 'status' });
  const add = el('button', { type: 'button', class: 'btn rose', on: { click: () => {
    const team = newTeam(freeId(teams));
    change([...teams, team], `${team.name} eklendi.`);
    arrange();
  } } }, 'Takım ekle');
  const undo = el('button', { type: 'button', class: 'btn quiet', on: { click: () => {
    if (!past.length) return;
    teams = past.pop();
    save();
    paint();
    arrange();
    status.textContent = 'Son değişiklik geri alındı.';
  } } }, 'Geri al');
  const sort = el('button', { type: 'button', class: 'btn quiet', on: { click: () => {
    sorted = !sorted;
    memory.set('scoreboard.sorted', sorted);
    paint();
    arrange();
  } } }, 'Puana göre sırala');
  const reset = el('button', { type: 'button', class: 'btn quiet', on: { click: () => ask(true) } }, 'Puanları sıfırla');
  const keep = el('button', { type: 'button', class: 'btn quiet', on: { click: () => ask(false) } }, 'Vazgeç');
  const wipe = el('button', { type: 'button', class: 'btn rose', on: { click: () => {
    change(teams.map(team => ({ ...team, points: 0 })), 'Puanlar sıfırlandı. Geri al düğmesi eski puanları getirir.');
    arrange();
    ask(false);
  } } }, 'Evet, sıfırla');
  const confirm = el('div', {
    class: 'scoreboard-confirm',
    role: 'alertdialog',
    'aria-labelledby': 'scoreboard-question',
    hidden: true,
    on: { keydown: event => { if (event.key === 'Escape') ask(false); } }
  }, el('p', { id: 'scoreboard-question' }, 'Bütün puanlar sıfırlansın mı? Takımlar ve adları kalır.'), el('div', { class: 'row' }, wipe, keep));
  const grid = el('ul', { class: 'scoreboard-grid' });

  const ask = open => {
    confirm.hidden = !open;
    (open ? keep : reset.disabled ? undo : reset).focus();
  };
  const save = () => memory.set('scoreboard.teams', teams);
  const change = (next, text) => {
    past = [...past.slice(-99), teams];
    teams = next;
    status.textContent = save() ? text : `${text} Bu tarayıcı puanları saklayamıyor, sayfayı kapatınca silinir.`;
    paint();
  };
  const award = (id, by) => {
    const next = teams.map(team => team.id === id ? { ...team, points: team.points + by } : team);
    const team = next.find(item => item.id === id);
    change(next, `${team.name}: ${show(team.points)} puan.`);
    clearTimeout(timer);
    if (sorted) timer = setTimeout(arrange, 1500);
  };

  const build = id => {
    const name = el('input', { type: 'text', class: 'scoreboard-name', maxLength: 24, autocomplete: 'off', spellcheck: false, 'aria-label': 'Takım adı', on: {
      change: () => {
        const text = name.value.trim() || `${id + 1}. takım`;
        const team = teams.find(item => item.id === id);
        if (text === team.name) name.value = text;
        else change(teams.map(item => item.id === id ? { ...item, name: text } : item), `Takımın adı ${text} oldu.`);
      },
      keydown: event => { if (event.key === 'Enter') name.blur(); }
    } });
    const rank = el('p', { class: 'scoreboard-rank' });
    const points = el('p', { class: 'scoreboard-points' });
    const button = (text, by) => el('button', { type: 'button', class: by === 1 ? 'btn rose' : 'btn', on: { click: () => award(id, by) } }, text);
    const buttons = [button('−1', -1), button('+1', 1), button('+5', 5)];
    const remove = el('button', { type: 'button', class: 'btn quiet scoreboard-remove', on: { click: () => {
      const team = teams.find(item => item.id === id);
      change(teams.filter(item => item.id !== id), `${team.name} çıkarıldı. Geri al düğmesi takımı geri getirir.`);
      arrange();
      undo.focus();
    } } }, 'Takımı çıkar');
    const node = el('li', { class: 'scoreboard-team', 'data-id': id },
      name,
      rank,
      points,
      el('div', { class: 'scoreboard-buttons' }, ...buttons),
      remove
    );
    return { node, name, rank, points, buttons, remove };
  };
  const paint = () => {
    for (const [id, card] of cards) if (!teams.some(team => team.id === id)) {
      card.node.remove();
      cards.delete(id);
    }
    for (const team of teams) {
      if (!cards.has(team.id)) {
        cards.set(team.id, build(team.id));
        grid.append(cards.get(team.id).node);
      }
      const card = cards.get(team.id);
      card.name.value = team.name;
      card.points.textContent = show(team.points);
      card.points.classList.toggle('is-long', show(team.points).length > 3);
      card.rank.textContent = `${rankOf(teams, team)}. sırada`;
      card.rank.hidden = !sorted;
      ['Bir puan sil', 'Bir puan ver', 'Beş puan ver'].forEach((text, index) => card.buttons[index].setAttribute('aria-label', `${team.name}: ${text}`));
      card.remove.setAttribute('aria-label', `${team.name}: Takımı çıkar`);
      card.remove.hidden = teams.length <= least;
    }
    add.disabled = teams.length >= most;
    undo.disabled = !past.length;
    reset.disabled = teams.every(team => team.points === 0);
    sort.setAttribute('aria-pressed', sorted);
  };
  const arrange = () => {
    clearTimeout(timer);
    const order = (sorted ? byPoints(teams) : teams).map(team => cards.get(team.id).node);
    if (order.every((node, index) => grid.children[index] === node)) return;
    const focus = document.activeElement;
    grid.append(...order);
    if (focus && grid.contains(focus)) focus.focus({ preventScroll: true });
  };

  app.replaceChildren(
    el('div', { class: 'row scoreboard-tools' }, add, undo, sort, reset),
    confirm,
    status,
    grid
  );
  paint();
  arrange();
})();
