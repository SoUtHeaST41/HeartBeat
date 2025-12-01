(() => {
  const wsProto = location.protocol === 'https:' ? 'wss' : 'ws';
  const wsUrl = `${wsProto}://${location.host}/`;
  const lanesCount = 8;
  const lanes = new Array(lanesCount).fill(null);
  const maxActive = 200;
  const sendAllowed = DanmakuLib.createRateLimiter(6, 3000);
  let active = 0;
  let socket;
  let reconnectDelay = 500;
  let onlineCount = 0;
  const pending = [];

  const container = document.createElement('div');
  container.id = 'danmaku-container';
  container.style.position = 'absolute';
  container.style.pointerEvents = 'none';
  function syncContainerRect() {
    const canvas = document.getElementById('heartCanvas');
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      container.style.left = rect.left + 'px';
      container.style.top = rect.top + 'px';
      container.style.width = rect.width + 'px';
      container.style.height = rect.height + 'px';
    } else {
      container.style.left = '0';
      container.style.top = '0';
      container.style.width = '100%';
      container.style.height = '100%';
    }
  }
  container.style.overflow = 'hidden';
  container.style.zIndex = '200';
  document.body.appendChild(container);
  syncContainerRect();
  window.addEventListener('resize', syncContainerRect);

  const ui = document.createElement('div');
  ui.id = 'danmaku-ui';
  ui.style.position = 'fixed';
  ui.style.left = '50%';
  ui.style.bottom = '20px';
  ui.style.transform = 'translateX(-50%)';
  ui.style.display = 'flex';
  ui.style.gap = '8px';
  ui.style.zIndex = '300';
  ui.style.background = 'rgba(0,0,0,0.4)';
  ui.style.padding = '8px 12px';
  ui.style.borderRadius = '999px';
  const nickInput = document.createElement('input');
  nickInput.type = 'text';
  nickInput.maxLength = 20;
  nickInput.placeholder = '昵称';
  nickInput.style.width = 'min(25vw, 160px)';
  nickInput.style.padding = '8px 12px';
  nickInput.style.borderRadius = '999px';
  nickInput.style.border = '1px solid rgba(255,255,255,0.3)';
  nickInput.style.outline = 'none';
  nickInput.style.background = 'rgba(255,255,255,0.08)';
  nickInput.style.color = '#fff';
  const input = document.createElement('input');
  input.type = 'text';
  input.maxLength = 100;
  input.placeholder = '输入弹幕，Enter发送';
  input.style.width = 'min(70vw, 420px)';
  input.style.padding = '8px 12px';
  input.style.borderRadius = '999px';
  input.style.border = '1px solid rgba(255,255,255,0.3)';
  input.style.outline = 'none';
  input.style.background = 'rgba(255,255,255,0.08)';
  input.style.color = '#fff';
  const sendBtn = document.createElement('button');
  sendBtn.textContent = '发送';
  sendBtn.style.padding = '8px 16px';
  sendBtn.style.borderRadius = '999px';
  sendBtn.style.border = 'none';
  sendBtn.style.cursor = 'pointer';
  sendBtn.style.background = 'rgba(255,105,180,0.9)';
  sendBtn.style.color = '#fff';
  const countBadge = document.createElement('span');
  countBadge.id = 'online-count';
  countBadge.textContent = '在线: 0';
  countBadge.style.color = '#ff69b4';
  countBadge.style.alignSelf = 'center';
  const savedNick = localStorage.getItem('dm:nick') || '';
  if (savedNick) nickInput.value = savedNick;
  nickInput.addEventListener('input', ()=>{
    localStorage.setItem('dm:nick', nickInput.value.trim());
  });
  ui.appendChild(nickInput);
  ui.appendChild(input);
  ui.appendChild(sendBtn);
  ui.appendChild(countBadge);
  document.body.appendChild(ui);

  function addDanmaku(text, nick, opts) {
    if (active >= maxActive) return;
    const el = document.createElement('div');
    el.className = 'danmaku-item';
    el.textContent = (nick ? `【${nick}】` : '') + text;
    el.style.position = 'absolute';
    el.style.whiteSpace = 'nowrap';
    el.style.fontSize = '20px';
    el.style.fontWeight = 'bold';
    el.style.color = '#fff';
    el.style.textShadow = '0 0 6px rgba(255,105,180,0.8)';
    el.style.opacity = (opts && typeof opts.opacity==='number') ? String(opts.opacity) : '0.9';
    el.style.willChange = 'transform';
    el.style.transform = 'translateX(0)';
    el.style.left = container.clientWidth + 'px';
    const laneIdx = DanmakuLib.assignLane(lanes, el.offsetWidth || 200);
    const laneHeight = container.clientHeight / lanesCount;
    el.style.top = Math.floor(laneHeight * laneIdx + laneHeight * 0.15) + 'px';
    container.appendChild(el);
    const width = el.offsetWidth;
    const total = container.clientWidth + width + 20;
    const speed = 120;
    const dur = total / speed;
    active++;
    const start = performance.now();
    function step(now) {
      const t = Math.min(1, (now - start) / (dur * 1000));
      const x = -t * total;
      el.style.transform = 'translateX(' + x + 'px)';
      lanes[laneIdx] = { right: x + container.clientWidth - 10 };
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        container.removeChild(el);
        active--;
        if (lanes[laneIdx] && lanes[laneIdx].right === x + container.clientWidth - 10) lanes[laneIdx] = null;
      }
    }
    requestAnimationFrame(step);
  }

  function trySend() {
    const safe = DanmakuLib.sanitizeContent(input.value || '');
    if (!safe) return;
    const nick = DanmakuLib.sanitizeContent((nickInput.value || '').slice(0,20));
    addDanmaku(safe, nick);
    input.value = '';
    pending.push({ text: safe, nick, ts: Date.now() });
    flushPending();
  }

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') trySend();
  });
  sendBtn.addEventListener('click', trySend);

  function connect() {
    socket = new WebSocket(wsUrl);
    socket.onopen = () => { reconnectDelay = 500; };
    socket.onmessage = (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      if (msg.type === 'danmaku') addDanmaku(msg.payload.text, msg.payload.nick);
      if (msg.type === 'history') {
        const list = (msg.payload && msg.payload.list) || [];
        list.forEach(item => addDanmaku(item.text, item.nick, { opacity: 0.6 }));
      }
      if (msg.type === 'user_count') {
        onlineCount = msg.payload.count || 0;
        countBadge.textContent = '在线: ' + onlineCount;
      }
    };
    socket.onclose = () => {
      setTimeout(() => { reconnectDelay = Math.min(8000, reconnectDelay * 2); connect(); }, reconnectDelay);
    };
    socket.onerror = () => {};
  }

  function flushPending() {
    if (!socket || socket.readyState !== WebSocket.OPEN) return;
    while (pending.length) {
      const msg = pending.shift();
      if (!sendAllowed()) break;
      socket.send(JSON.stringify(msg));
    }
  }

  connect();
})();
