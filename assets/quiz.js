(() => {
  const { el, shuffle } = window.GBT;
  const letters = ['A', 'B', 'C', 'D'];
  const prepare = item => ({ ...item, choices: shuffle(item.options.map((text, i) => ({ text, right: i === item.answer }))) });

  const draw = (item, number, onPick) => {
    const why = el('p', { class: 'why', hidden: true });
    why.setAttribute('role', 'status');
    const buttons = item.choices.map((choice, i) => el('button', { type: 'button', on: { click: () => onPick(i) } }, el('b', {}, letters[i]), el('span', {}, choice.text)));
    const node = el('fieldset', { class: 'q' }, el('legend', {}, `${number}. ${item.question}`), el('div', { class: 'opts' }, ...buttons), why);
    const reveal = picked => {
      buttons.forEach((button, i) => {
        button.disabled = true;
        button.setAttribute('aria-pressed', i === picked);
        if (item.choices[i].right) button.classList.add('right');
        else if (i === picked) button.classList.add('wrong');
      });
      const good = picked !== null && item.choices[picked].right;
      why.textContent = `${good ? 'Doğru.' : picked === null ? 'Boş bıraktın.' : 'Yanlış.'} ${item.why}`;
      why.hidden = false;
      return good;
    };
    const mark = picked => buttons.forEach((button, i) => button.setAttribute('aria-pressed', i === picked));
    return { node, reveal, mark };
  };

  const mini = document.getElementById('mini');
  if (mini) {
    JSON.parse(document.getElementById('questions').textContent).map(prepare).forEach((item, i) => {
      const view = draw(item, i + 1, picked => view.reveal(picked));
      mini.append(view.node);
    });
  }

  const exam = document.getElementById('exam');
  if (exam) {
    const pool = JSON.parse(document.getElementById('questions').textContent);
    const paper = document.getElementById('paper');
    const finish = document.getElementById('finish');
    const score = document.getElementById('score');
    const left = document.getElementById('left');
    let items = [];
    let picks = [];
    const status = () => {
      const empty = picks.filter(pick => pick === null).length;
      left.textContent = empty ? `${empty} soru boş.` : 'Bütün sorular işaretli.';
    };
    const start = () => {
      items = shuffle(pool).slice(0, 10).map(prepare);
      picks = items.map(() => null);
      score.hidden = true;
      left.hidden = false;
      finish.disabled = false;
      const views = items.map((item, i) => {
        const view = draw(item, i + 1, picked => {
          picks[i] = picked;
          view.mark(picked);
          status();
        });
        return view;
      });
      exam.replaceChildren(...views.map(view => view.node));
      finish.onclick = () => {
        const right = views.filter((view, i) => view.reveal(picks[i])).length;
        score.textContent = `${items.length} sorudan ${right} doğru`;
        score.hidden = false;
        left.hidden = true;
        finish.disabled = true;
        score.focus();
      };
      paper.replaceChildren(
        el('div', { class: 'who' }, el('span', {}, 'Ad soyad: ______________________'), el('span', {}, 'Sınıf: ______'), el('span', {}, 'Tarih: ______')),
        el('ol', {}, ...items.map(item => el('li', {}, item.question, el('div', { class: 'opts' }, ...item.choices.map((choice, i) => el('span', {}, `${letters[i]}) ${choice.text}`)))))),
        el('div', { class: 'key' }, el('h2', {}, 'Cevap anahtarı'), el('p', {}, items.map((item, i) => `${i + 1}-${letters[item.choices.findIndex(choice => choice.right)]}`).join(', ')))
      );
      status();
    };
    document.getElementById('again').addEventListener('click', () => {
      start();
      exam.scrollIntoView();
    });
    document.getElementById('print').addEventListener('click', () => window.print());
    start();
  }
})();
