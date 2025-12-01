const { sanitizeContent } = require('../server');

test('sanitizes html and length', () => {
  expect(sanitizeContent('<script>alert(1)</script>')).toBe('&lt;script&gt;alert(1)&lt;/script&gt;');
  const long = 'a'.repeat(300);
  expect(sanitizeContent(long).length).toBeLessThanOrEqual(100);
});

test('filters banned words', () => {
  expect(sanitizeContent('hello')).toBe('hello');
  expect(sanitizeContent('shit happens')).toBe('');
});
