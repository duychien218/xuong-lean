window.mountPushPull = (ctx, {engine, format, thresholds}) => {
  const {THR, X2, X, ROB} = thresholds;
  const saved = ctx.data.pushPullDesk ??= {seed: 1, cards: 12, buffer: 11};
  const body = ctx.body;
  const section = body.closest('#lvx');
  section.classList.add('pp-level');
  const classic = new URL(location.href);
  classic.searchParams.set('classic', '1');
  const query = selector => body.querySelector(selector);
  const pct = value => format(value * 100, 1) + '%';
  const push = {mode: 'push'};
  const pull = () => ({mode: 'pull', N: saved.cards, K: saved.buffer === 11 ? Infinity : saved.buffer});
  const phases = ['Ca Đẩy', 'Ca Kéo', 'So sánh'];
  let mode = saved.baseline ? 'pull' : 'push';
  let view = 'floor';
  let sim, frame = 0, running = false, last = 0, elapsed = 0, validation = 0;

  body.innerHTML = `
    <div class="pp-shell">
      <div class="pp-heading">
        <div><h3>Giữ sản lượng,<br class="pp-title-break"> giảm hàng chờ</h3><p>Chạy một ca Đẩy, rồi thiết lập ca Kéo để so sánh.</p></div>
        <a class="pp-link" id="pp-classic">Thử thách và chế độ tự do</a>
      </div>
      <ol class="pp-steps" aria-label="Tiến trình"></ol>
      <div id="pp-floor">
        <div class="pp-board" aria-label="Bàn điều hành chuyền">
          <div class="pp-board-head">
            <div><h3>Dòng sản xuất</h3><span id="pp-feed"></span><span id="pp-run-state">Sẵn sàng</span></div>
            <div class="pp-live"><div><b id="pp-output">0</b><span>Đã giao · sp</span></div><div><b id="pp-wip">0</b><span>WIP · sp</span></div></div>
          </div>
          <ol class="pp-line" aria-label="Bốn công đoạn">
            ${engine.ST.map((station, i) => `<li class="pp-station${i === engine.BN ? ' pp-bottleneck' : ''}">
              <div class="pp-queue"><span>Chờ trước trạm</span><b data-queue>0</b><div class="pp-units" aria-hidden="true"></div></div>
              <div class="pp-machine"><div class="pp-machine-title"><span class="pp-station-index" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span><strong>${station.n}</strong>${i === engine.BN ? '<span class="pp-flag">Nút thắt</span>' : ''}</div>
              <span class="pp-cycle">Chu kỳ ${station.m} giây</span><div class="pp-state"><span class="pp-lamp"></span><span data-state>Chờ việc</span></div>
              <div class="pp-meter"><span></span></div></div>
            </li>`).join('')}
          </ol>
          <p class="pp-floor-note" id="pp-floor-note"></p>
        </div>
        <div class="pp-controls">
          <div class="pp-clock"><span>Giờ trong ca</span><b id="pp-time">07:00</b><span class="pp-shift-track" aria-hidden="true"><i></i></span></div>
          <div class="pp-actions"><button class="pp-button pp-primary" id="pp-play">Chạy ca Đẩy</button><button class="pp-button" id="pp-finish">Chạy hết ca</button></div>
          <label class="pp-speed">Tốc độ <select id="pp-speed"><option value="160">Chậm</option><option value="720" selected>Vừa</option><option value="1440">Nhanh</option></select></label>
        </div>
        <div class="pp-settings" id="pp-settings" hidden>
          <label for="pp-cards">Thẻ Kanban <output id="pp-cards-value"></output><input id="pp-cards" type="range" min="2" max="30"></label>
          <label for="pp-buffer">Hàng chờ mỗi trạm <output id="pp-buffer-value"></output><input id="pp-buffer" type="range" min="1" max="11"></label>
          <p>Tổng số thẻ giới hạn hàng dở trên chuyền. Giới hạn hàng chờ áp dụng cho từng trạm.</p>
        </div>
      </div>
      <section id="pp-result" hidden aria-labelledby="pp-result-title"></section>
    </div>`;
  query('#pp-classic').href = classic.href;
  const stations = [...body.querySelectorAll('.pp-station')];
  const play = query('#pp-play');
  const cards = query('#pp-cards');
  const buffer = query('#pp-buffer');

  function settings() {
    cards.value = saved.cards;
    buffer.value = saved.buffer;
    query('#pp-cards-value').textContent = saved.cards + ' thẻ';
    query('#pp-buffer-value').textContent = saved.buffer === 11 ? 'Không giới hạn' : saved.buffer + ' sp';
  }

  function paint() {
    const minutes = Math.floor(sim.t / 60);
    query('#pp-time').textContent = `${String(7 + Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
    query('.pp-shift-track i').style.transform = `scaleX(${Math.min(sim.t / engine.T, 1)})`;
    query('#pp-output').textContent = sim.done.length;
    query('#pp-wip').textContent = sim.wip;
    for (const [i, node] of stations.entries()) {
      const count = sim.q[i].length;
      const station = sim.st[i];
      const state = station.item ? (station.fin ? 'blocked' : 'working') : 'waiting';
      node.dataset.state = state;
      node.querySelector('[data-state]').textContent = {blocked: 'Bị chặn', working: 'Đang làm', waiting: 'Chờ việc'}[state];
      const label = node.querySelector('[data-queue]');
      if (label.textContent !== String(count)) {
        label.textContent = count;
        node.querySelector('.pp-units').innerHTML = '<i></i>'.repeat(Math.min(count, 8)) + (count > 8 ? `<small>+${count - 8}</small>` : '');
      }
      const progress = station.item ? Math.max(0, Math.min(1, 1 - station.left / station.tot)) : 0;
      node.querySelector('.pp-meter span').style.transform = `scaleX(${progress})`;
    }
    const free = Math.max(0, saved.cards - sim.wip);
    query('#pp-floor-note').textContent = mode === 'push'
      ? `Cứ ${engine.PUSH_REL} giây, Cắt nhận thêm 1 sản phẩm theo lịch.`
      : `${free}/${saved.cards} thẻ rảnh · Đóng gói xong thì thẻ quay về đầu chuyền.`;
  }

  function showFloor() {
    view = 'floor';
    query('#pp-result').hidden = true;
    query('#pp-floor').hidden = false;
    query('#pp-settings').hidden = mode !== 'pull';
    query('#pp-feed').textContent = (mode === 'push' ? 'Thả theo lịch' : 'Thả theo thẻ Kanban') + ` · Ca số ${saved.seed}`;
    sim = engine.run(mode === 'push' ? push : pull(), saved.seed, true);
    update();
    paint();
  }

  function update() {
    const current = view === 'result' ? 2 : mode === 'push' ? 0 : 1;
    query('.pp-steps').innerHTML = phases.map((title, i) => `<li${i === current ? ' aria-current="step"' : ''}><span>${i < current ? '✓' : i + 1}</span>${title}</li>`).join('');
    play.textContent = running ? 'Tạm dừng' : sim?.t > 0 ? 'Chạy tiếp' : mode === 'push' ? 'Chạy ca Đẩy' : 'Chạy ca Kéo';
    query('#pp-run-state').textContent = running ? 'Đang chạy' : sim?.t > 0 && !sim.fin ? 'Tạm dừng' : 'Sẵn sàng';
    cards.disabled = buffer.disabled = Boolean(sim?.t || running);
  }

  function snapshot() {
    const {out, lt, wipAvg, hist, st, bn} = sim.stats();
    return {out, lt, wipAvg, hist, queue: st[bn].q};
  }

  function finish() {
    running = false;
    cancelAnimationFrame(frame);
    while (!sim.drained) sim.step();
    if (mode === 'push') saved.baseline = snapshot();
    else saved.result = snapshot();
    ctx.save();
    showResult(true);
  }

  function tick(now) {
    if (!running) return;
    elapsed += Math.min(0.12, (now - last) / 1000) * Number(query('#pp-speed').value);
    last = now;
    while (elapsed >= engine.DT && !sim.fin) {
      sim.step();
      elapsed -= engine.DT;
    }
    if (sim.fin) finish();
    else {
      paint();
      frame = requestAnimationFrame(tick);
    }
  }

  function showResult(focus = false) {
    view = 'result';
    const box = query('#pp-result');
    query('#pp-floor').hidden = true;
    box.hidden = false;
    const before = saved.baseline;
    const after = saved.result;
    const compare = after && engine.cmp(after, before);
    const second = compare && compare.th >= THR && compare.lt >= X2 && compare.wip >= X2;
    const ready = second && compare.lt >= X && compare.wip >= X;
    const third = ready && saved.robust && saved.robust.ok / 30 >= ROB;
    const stars = compare ? (third ? 3 : second ? 2 : 1) : 0;
    const metrics = [
      ['Sản lượng', 'out', 'sp', 0, compare && pct(compare.th), compare && compare.th >= THR],
      ['WIP trung bình', 'wipAvg', 'sp', 1, compare && delta(compare.wip), compare && compare.wip >= X2],
      ['Lead time', 'lt', 'phút', 1, compare && delta(compare.lt), compare && compare.lt >= X2]
    ];
    function delta(value) {
      return value === 0 ? '0%' : (value > 0 ? '−' : '+') + pct(Math.abs(value));
    }
    box.innerHTML = `
      <div class="pp-result-head"><div><span>Ca số ${saved.seed} · 07:00–15:00</span>
        <h3 id="pp-result-title" tabindex="-1">${compare ? 'Kết quả Đẩy và Kéo' : 'Ca Đẩy đã hoàn tất'}</h3></div>
        ${compare ? `<strong class="pp-score">${stars}/3 sao</strong>` : ''}</div>
      <div class="pp-results-grid">${metrics.map(([title,key,unit,dp,change,met]) => `
        <article><h4>${title}</h4><div class="pp-values">
          <div><span>Đẩy</span><b>${format(before[key],dp)}</b> <small>${unit}</small></div>
          ${compare ? `<div><span>Kéo</span><b>${format(after[key],dp)}</b> <small>${unit}</small></div>` : ''}
        </div>${compare ? `<p class="pp-delta" data-met="${met}">${change}${key === 'out' ? ' sản lượng Đẩy' : ' so với Đẩy'}</p>` : ''}</article>`).join('')}</div>
      ${compare ? chart(before.hist,after.hist) : ''}
      <div class="pp-insight"><strong>${compare ? (second ? 'Đạt mục tiêu của ca' : 'Chưa đạt mục tiêu của ca') : 'Quan sát trước khi đổi cách thả'}</strong>
        <p>${compare ? `Hàng chờ trước Sơn trung bình từ ${format(before.queue)} ${after.queue <= before.queue ? 'xuống' : 'tăng lên'} ${format(after.queue)} sp.` : `Trước Sơn có trung bình ${format(before.queue)} sp chờ. Thử giới hạn số thẻ để xem hàng chờ và sản lượng thay đổi thế nào.`}</p>
        ${compare ? `<ul><li>★ Đã chạy đủ hai ca cùng seed.</li><li>★★ ${second ? 'Đạt' : 'Chưa đạt'} · Giữ ≥98% sản lượng, giảm ≥40% WIP và lead time.</li><li>★★★ ${third ? 'Đạt' : 'Chưa đạt'} · Giảm ≥60% WIP và lead time, đạt tiêu chí ở ít nhất 27/30 ca kiểm tra.</li></ul>` : ''}
      </div>
      <div class="pp-result-actions">
        <button class="pp-button pp-primary" id="pp-next">${compare ? 'Thử cấu hình khác' : 'Thiết lập ca Kéo'}</button>
        ${compare ? '<button class="pp-button" id="pp-new">Bắt đầu cặp ca mới</button>' : ''}
      </div>
      ${compare ? `<details class="pp-analysis"${validation ? ' open' : ''}><summary>Phân tích ca</summary>
        <p>So sánh cùng ca số ${saved.seed}. Lead time tính cả phần hàng hoàn tất sau 15:00.</p>
        <p>Thiết lập Kéo: ${saved.cards} thẻ · ${saved.buffer === 11 ? 'hàng chờ không giới hạn' : 'tối đa ' + saved.buffer + ' sp chờ mỗi trạm'}.</p>
        <button class="pp-button" id="pp-robust" ${validation ? 'disabled' : ''}>Kiểm tra 30 ca</button>
        <p id="pp-check" role="status">${saved.robust ? `${saved.robust.ok}/30 ca đạt tiêu chí 3 sao.` : ''}</p>
      </details>` : ''}`;
    update();
    ctx.done(stars);
    if (focus) {
      query('#pp-result-title').focus({preventScroll:true});
      box.scrollIntoView({block:'nearest'});
    }
  }

  function chart(before, after) {
    const max = Math.max(1, ...before, ...after);
    const points = values => values.map((v,i)=>`${36 + i * 448 / (values.length - 1)},${94 - v / max * 76}`).join(' ');
    return `<figure class="pp-chart"><figcaption>WIP trong ca (sp) <span class="pp-chart-key"><span>Đẩy</span><b>Kéo</b></span></figcaption>
      <svg viewBox="0 0 500 122" role="img" aria-label="So sánh hàng dở dang từ 07:00 đến 15:00"><path d="M36 12V94H484" fill="none" stroke="currentColor" opacity=".3"/>
      <text x="32" y="19" text-anchor="end">${max}</text><text x="32" y="97" text-anchor="end">0</text>
      <polyline points="${points(before)}" fill="none" stroke="#ac531f" stroke-width="2.5"/><polyline points="${points(after)}" fill="none" stroke="#178075" stroke-width="2.5" stroke-dasharray="5 3"/>
      <text x="36" y="112">07:00</text><text x="484" y="112" text-anchor="end">15:00</text></svg></figure>`;
  }

  function checkRobustness(button) {
    button.disabled = true;
    const cfg = pull();
    const status = query('#pp-check');
    let i = 0, ok = 0;
    const check = () => {
      const seed = 1000 + i * 101;
      const c = engine.cmp(engine.run(cfg, seed), engine.run(push, seed));
      if (c.th >= THR && c.lt >= X && c.wip >= X) ok++;
      status.textContent = `Đã kiểm ${++i}/30 ca…`;
      if (i < 30) validation = setTimeout(check, 0);
      else {
        saved.robust = {ok};
        ctx.save();
        validation = 0;
        showResult();
        query('.pp-analysis').open = true;
      }
    };
    validation = setTimeout(check, 0);
  }

  function configure() {
    clearTimeout(validation);
    validation = 0;
    delete saved.result;
    delete saved.robust;
    ctx.save();
    showFloor();
    play.focus();
  }

  body.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    switch (button.id) {
      case 'pp-play':
        running = !running;
        cancelAnimationFrame(frame);
        if (running) {
          last = performance.now();
          elapsed = 0;
          frame = requestAnimationFrame(tick);
        }
        update();
        break;
      case 'pp-finish': finish(); break;
      case 'pp-next': mode = 'pull'; configure(); break;
      case 'pp-new':
        mode = 'push';
        saved.seed++;
        delete saved.baseline;
        configure();
        break;
      case 'pp-robust': checkRobustness(button); break;
    }
  });

  body.addEventListener('input', event => {
    if (event.target !== cards && event.target !== buffer) return;
    if (running || sim.t) return;
    saved.cards = Number(cards.value);
    saved.buffer = Number(buffer.value);
    ctx.save();
    settings();
    showFloor();
  });

  settings();
  if (saved.baseline) showResult();
  else showFloor();
  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(validation);
    section.classList.remove('pp-level');
  };
};
