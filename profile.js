// 시작할 때 유저의 이름, 키를 부를 이름, 생일을 차례로 받습니다. 입력값은 이 브라우저의 저장에만 남습니다
(function () {
  const css = document.createElement('style');
  css.textContent = `
    #profile{position:fixed;inset:0;z-index:4;display:flex;align-items:center;justify-content:center;background:rgba(21,18,54,.94);font:calc(var(--k,2)*10px)/1.5 Galmuri9,Galmuri11,"Malgun Gothic",sans-serif}
    #profile form{background:#fffdf5;color:#1c1724;border:3px solid #1c1724;padding:14px 18px;width:min(380px,92vw);max-height:96%;overflow:auto;display:flex;flex-direction:column;gap:8px}
    #profile input,#profile select,#profile button{font:inherit;padding:5px 8px;border:3px solid #1c1724;border-radius:0;background:#fffdf5;color:#1c1724;outline:none}
    #profile input,#profile select{font-size:max(16px,calc(var(--k,2)*10px))}
    #profile button{box-shadow:4px 4px 0 #1c1724;margin:0 4px 4px 0}
    #profile input:focus,#profile select:focus,#profile button:focus-visible{border-color:#ff9a5c}
    #profile .row{display:flex;gap:8px}
    #profile .row select{flex:1}
    #profile .picks{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px}
    #profile .picks button:last-child{grid-column:1/-1}
    #profile .picks button{background:#fff;cursor:pointer}
    #profile button.go,#profile .picks button.on{background:#ff9a5c;cursor:pointer}
    #profile [hidden]{display:none}`;
  document.head.appendChild(css);

  const make = (tag, props, ...kids) => {
    const n = Object.assign(document.createElement(tag), props || {});
    n.append(...kids);
    return n;
  };
  const options = (count, unit) => Array.from({ length: count }, (_, i) => make('option', { value: i + 1, textContent: (i + 1) + unit }));
  const NICKS = ['키', '기범이', '버미', '대장', '귀요미', '말랑이'];

  window.Profile = {
    // saved: 이름과 생일은 있고 부를 이름만 없는 이전 저장
    ask(done, saved) {
      if (document.getElementById('profile')) return;
      const result = Object.assign({}, saved);
      const form = make('form', {});
      const box = make('div', { id: 'profile' }, form);
      let submit = () => {};
      form.onsubmit = e => { e.preventDefault(); submit(); };
      // 글자를 치는 동안 게임 단축키가 눌리지 않게
      box.addEventListener('keydown', e => e.stopPropagation());
      const finish = () => { box.remove(); done(result); };
      const next = () => make('button', { type: 'submit', className: 'go', textContent: '다음' });

      function askName() {
        const name = make('input', { maxLength: 8, placeholder: '8자까지', autocomplete: 'off' });
        form.replaceChildren(make('div', { textContent: '안녕! 네 이름이 뭐야?' }), name, next());
        submit = () => {
          result.name = name.value.trim();
          if (!result.name) return name.focus();
          askBirthday();
        };
        name.focus();
      }

      function askNick() {
        const input = make('input', { maxLength: 8, placeholder: '8자까지', autocomplete: 'off', hidden: true, ariaLabel: '부를 이름' });
        let nick = '', custom = false;
        const buttons = NICKS.concat('직접 적을게').map((label, i) => make('button', { type: 'button', textContent: label }));
        buttons.forEach((b, i) => {
          b.onclick = () => {
            buttons.forEach(x => x.classList.toggle('on', x === b));
            custom = i === NICKS.length;
            nick = custom ? '' : NICKS[i];
            input.hidden = !custom;
            if (custom) input.focus();
          };
        });
        form.replaceChildren(make('div', { textContent: '나를 뭐라고 부르고 싶어?' }), make('div', { className: 'picks' }, ...buttons), input, next());
        submit = () => {
          result.nick = custom ? input.value.trim() : nick;
          if (!result.nick) return custom ? input.focus() : undefined;
          finish();
        };
      }

      function askBirthday() {
        const month = make('select', { ariaLabel: '태어난 달' }, ...options(12, '월'));
        const day = make('select', { ariaLabel: '태어난 날' }, ...options(31, '일'));
        // 달에 없는 날짜는 고를 수 없게 (2월은 29일까지)
        month.onchange = () => {
          const last = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month.value - 1];
          [...day.options].forEach(o => { o.disabled = Number(o.value) > last; });
          if (Number(day.value) > last) day.value = last;
        };
        form.replaceChildren(make('div', { textContent: '네 생일도 알려 줄래?' }),
          make('div', { className: 'row' }, month, day),
          make('button', { type: 'submit', className: 'go', textContent: '다음' }));
        submit = () => {
          result.month = Number(month.value);
          result.day = Number(day.value);
          askNick();
        };
      }

      document.body.appendChild(box);
      if (saved) askNick(); else askName();
    }
  };
})();