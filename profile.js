// 시작할 때 유저의 이름과 생일을 받습니다. 입력값은 이 브라우저의 저장에만 남습니다
(function () {
  const css = document.createElement('style');
  css.textContent = `
    #profile{position:fixed;inset:0;z-index:4;display:flex;align-items:center;justify-content:center;background:rgba(21,18,54,.94);font:15px/1.5 "Malgun Gothic",sans-serif}
    #profile form{background:#fffdf5;color:#1c1724;border:3px solid #1c1724;padding:14px 18px;width:min(300px,92vw);max-height:96%;overflow:auto;display:flex;flex-direction:column;gap:8px}
    #profile input,#profile select,#profile button{font:inherit;font-size:16px;padding:5px 8px;border:2px solid #1c1724;background:#fff;color:#1c1724}
    #profile .row{display:flex;gap:8px}
    #profile .row select{flex:1}
    #profile button{background:#ff9a5c;cursor:pointer}`;
  document.head.appendChild(css);

  const make = (tag, props, ...kids) => {
    const n = Object.assign(document.createElement(tag), props || {});
    n.append(...kids);
    return n;
  };
  const options = (count, unit) => Array.from({ length: count }, (_, i) => make('option', { value: i + 1, textContent: (i + 1) + unit }));

  window.Profile = {
    ask(done) {
      if (document.getElementById('profile')) return;
      const name = make('input', { maxLength: 8, placeholder: '8자까지', required: true, autocomplete: 'off' });
      const month = make('select', { ariaLabel: '태어난 달' }, ...options(12, '월'));
      const day = make('select', { ariaLabel: '태어난 날' }, ...options(31, '일'));
      // 달에 없는 날짜는 고를 수 없게 (2월은 29일까지)
      month.onchange = () => {
        const last = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month.value - 1];
        [...day.options].forEach(o => { o.disabled = Number(o.value) > last; });
        if (Number(day.value) > last) day.value = last;
      };
      const form = make('form', {},
        make('div', { textContent: '안녕! 너를 뭐라고 부르면 좋을까?' }), name,
        make('div', { textContent: '생일도 알려 줄래?' }),
        make('div', { className: 'row' }, month, day),
        make('button', { type: 'submit', textContent: '알려 주기' }));
      const box = make('div', { id: 'profile' }, form);
      // 글자를 치는 동안 게임 단축키가 눌리지 않게
      box.addEventListener('keydown', e => e.stopPropagation());
      form.onsubmit = e => {
        e.preventDefault();
        const n = name.value.trim();
        if (!n) { name.focus(); return; }
        box.remove();
        done({ name: n, month: Number(month.value), day: Number(day.value) });
      };
      document.body.appendChild(box);
      name.focus();
    }
  };
})();
