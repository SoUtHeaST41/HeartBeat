function sanitizeContent(str) {
  if (typeof str !== 'string') return '';
  let s = str.slice(0, 100);
  s = s.replace(/[\u0000-\u001F\u007F]/g, '');
  s = s.replace(/[\r\n\t]+/g, ' ');
  s = s.replace(/[<>"'&]/g, c => ({ '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '&': '&amp;' }[c]));
  const banned = ["fuck", "shit", "操", "傻逼"];
  if (banned.some(w => s.toLowerCase().includes(w))) return '';
  return s.trim();
}

function createRateLimiter(maxPerInterval, intervalMs) {
  let windowStart = Date.now();
  let count = 0;
  return () => {
    const now = Date.now();
    if (now - windowStart > intervalMs) {
      windowStart = now;
      count = 0;
    }
    count++;
    return count <= maxPerInterval;
  };
}

function assignLane(lanes, width) {
  for (let i = 0; i < lanes.length; i++) {
    const last = lanes[i];
    if (!last) return i;
    const space = last.right - width;
    if (space < -40) return i;
  }
  let idx = 0;
  let minRight = Infinity;
  for (let i = 0; i < lanes.length; i++) {
    const r = lanes[i] ? lanes[i].right : -Infinity;
    if (r < minRight) { minRight = r; idx = i; }
  }
  return idx;
}

if (typeof window !== 'undefined') {
  window.DanmakuLib = { sanitizeContent, createRateLimiter, assignLane };
}

module.exports = { sanitizeContent, createRateLimiter, assignLane };
