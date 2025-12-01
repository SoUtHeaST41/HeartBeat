const { sanitizeContent, createRateLimiter, assignLane } = require('../danmaku-lib');

test('sanitizeContent removes dangerous chars and truncates', () => {
  expect(sanitizeContent('<b>ok</b>')).toBe('&lt;b&gt;ok&lt;/b&gt;');
  expect(sanitizeContent('傻逼')).toBe('');
  expect(sanitizeContent('x'.repeat(200)).length).toBeLessThanOrEqual(100);
});

test('rate limiter allows within window', () => {
  const allow = createRateLimiter(2, 1000);
  expect(allow()).toBe(true);
  expect(allow()).toBe(true);
  expect(allow()).toBe(false);
});

test('assignLane picks free lane or minimal right', () => {
  const lanes = [null, { right: -100 }, { right: 50 }];
  const idx = assignLane(lanes, 200);
  expect(idx).toBe(0);
});
