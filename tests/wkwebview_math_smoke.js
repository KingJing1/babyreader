(async () => {
  const failures = [];
  const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

  function assert(condition, message) {
    if (!condition) failures.push(message);
  }

  const markdown = [
    '长期收益可以简化为：',
    '',
    '$$ \\text{总回报} \\approx \\text{EPS 增长} + \\text{PE 变化} + \\text{股息率} $$',
    '',
    '行内公式 $a_1 + b_2$ 应正常渲染，价格 $5 and $10 应保持原样。',
    '',
    '$$',
    '\\begin{aligned}',
    'a &= b_1 \\\\',
    'c &= d_2',
    '\\end{aligned}',
    '$$',
    '',
    'More math:',
    '\\[',
    'x^2',
    '- 1',
    '= 0',
    '\\]',
    '',
    'Escaped \\$x\\$ and invalid $\\unknowncommand{<b>}$',
    '',
    '`$x_1$` and',
    '',
    '```',
    '$$a_1$$',
    '```'
  ].join('\n');

  await window.appHost.receiveDocument({
    path: '/tmp/babyreader-math-smoke.md',
    name: 'babyreader-math-smoke.md',
    type: 'text',
    content: markdown
  });
  await sleep(300);
  if (document.fonts && document.fonts.ready) await document.fonts.ready;

  const article = document.querySelector('#article');
  const displayNodes = article.querySelectorAll('.katex-display');
  const inlineNodes = article.querySelectorAll('.katex:not(.katex-display .katex)');
  const codeNodes = article.querySelectorAll('code');
  const visibleText = article.innerText;

  assert(displayNodes.length === 3, `Expected 3 display formulas, got ${displayNodes.length}`);
  assert(inlineNodes.length === 1, 'Expected inline math to render');
  assert(!visibleText.includes('\\text{总回报}'), 'Display formula remained as raw source');
  assert(!visibleText.includes('a_1 + b_2'), 'Inline formula remained as raw source');
  assert(visibleText.includes('$5 and $10'), 'Dollar amounts were changed by math rendering');
  assert(visibleText.includes('Escaped $x$'), 'Escaped dollars were changed');
  assert(!article.querySelector('ul'), 'A subtraction was parsed as a list');
  const fallback = article.querySelector('.math-fallback');
  assert(fallback?.textContent === '$\\unknowncommand{<b>}$', 'Invalid math should keep its literal source');
  assert(visibleText.includes('$x_1$'), 'Inline code containing dollars was changed');
  assert(visibleText.includes('$$a_1$$'), 'Code fence containing dollars was changed');
  assert(codeNodes.length === 2, `Expected 2 code nodes, got ${codeNodes.length}`);
  assert(getComputedStyle(displayNodes[0]).display === 'block', 'Display math is not a block');
  assert(displayNodes[0].getBoundingClientRect().height > 20, 'Display math has no rendered height');
  assert(document.fonts.check('16px KaTeX_Main'), 'KaTeX fonts did not load');

  return {
    ok: failures.length === 0,
    failures,
    details: {
      displayFormulas: displayNodes.length,
      inlineFormulas: inlineNodes.length,
      katexFontLoaded: document.fonts.check('16px KaTeX_Main'),
      visibleText: visibleText.trim()
    }
  };
})()
