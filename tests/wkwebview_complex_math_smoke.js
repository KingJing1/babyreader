(async () => {
  const failures = [];
  const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

  function assert(condition, message) {
    if (!condition) failures.push(message);
  }

  const formulas = {
    alignedMatrix: String.raw`\begin{aligned}\mathcal{L}[f(t)] &= \int_{-\infty}^{\infty} f(t)e^{-st}\,dt,\\[2pt]\frac{\partial^2 u}{\partial t^2} &= c^2\nabla^2 u,\\[2pt]\begin{pmatrix}a&b\\c&d\end{pmatrix}\begin{pmatrix}x\\y\end{pmatrix}&=\begin{pmatrix}ax+by\\cx+dy\end{pmatrix}.\end{aligned}`,
    cases: String.raw`f(x)=\begin{cases}\dfrac{\sin x}{x}, & x\ne 0,\\[6pt]1, & x=0.\end{cases}`,
    statistics: String.raw`\sum_{k=0}^{n}\binom{n}{k}p^k(1-p)^{n-k}=1,\qquad \mathbb{E}[X]=\mu,\quad \operatorname{Var}(X)=\sigma^2.`,
    regression: String.raw`\hat{\boldsymbol{\beta}}=\left(\mathbf{X}^{\mathsf{T}}\mathbf{W}\mathbf{X}\right)^{-1}\mathbf{X}^{\mathsf{T}}\mathbf{W}\mathbf{y},\qquad \widehat{\mathrm{SE}}(\hat\beta_j)=\sqrt{\widehat{\sigma^2}\left[(\mathbf{X}^{\mathsf{T}}\mathbf{W}\mathbf{X})^{-1}\right]_{jj}}.`,
    arrows: String.raw`\lim_{n\to\infty}\left(1+\frac1n\right)^n=e,\qquad A \xrightarrow[\text{线性化}]{T\to 0} A_0,\qquad \overset{\text{定义}}{\underset{n\ge1}{F(x)}}=\sum_{n=1}^{\infty}a_n x^n.`,
    integrals: String.raw`\int_0^1 \frac{x^2}{\sqrt{1-x^2}}\,dx=\frac{\pi}{4},\qquad \sqrt[3]{\frac{1}{1+\frac{1}{x}}}=\frac{x}{x+1}.`,
    matrix: String.raw`\det(\lambda I-A)=\lambda^n+c_{n-1}\lambda^{n-1}+\cdots+c_0,\qquad A=\begin{bmatrix}2&-1\\-1&2\end{bmatrix},\quad \lambda_{1,2}=1,3.`,
    epsilon: String.raw`\forall \varepsilon>0\;\exists N\in\mathbb{N}\;\text{s.t.}\;\forall n>N,\quad |a_n-L|<\varepsilon \iff a_n\to L.`,
    finance: String.raw`\text{年化收益率}=\left(\frac{\text{期末净值}}{\text{期初净值}}\right)^{1/T}-1.`,
    tag: String.raw`\mathbb{P}(X\in A)=\int_A f_X(x)\,dx,\tag{2}`
  };

  const markdown = [
    '# 复杂公式渲染测试',
    '',
    ...Object.entries(formulas).flatMap(([name, latex]) => [`## ${name}`, '', '$$', latex, '$$', '']),
    '## 行内公式',
    '',
    String.raw`行内夏普比率 $\displaystyle \mathrm{Sharpe}=\frac{\mathbb E[R_p-R_f]}{\sigma_{R_p-R_f}}$，以及 \(E=mc^2\)。`,
    '',
    '价格示例：$5 and $10；行内代码：`$x_1$`。',
    '',
    '```latex',
    '$$a_1$$',
    '```'
  ].join('\n');

  await window.appHost.receiveDocument({
    path: '/tmp/babyreader-complex-math-smoke.md',
    name: 'babyreader-complex-math-smoke.md',
    type: 'text',
    content: markdown
  });
  await sleep(350);
  const fonts = await document.fonts.load('16px KaTeX_Main');
  await document.fonts.ready;

  const article = document.querySelector('#article');
  const displayNodes = Array.from(article.querySelectorAll('.katex-display'));
  const inlineNodes = Array.from(article.querySelectorAll('.katex:not(.katex-display .katex)'));
  const visibleText = article.innerText;

  assert(displayNodes.length === 10, `Expected 10 display formulas, got ${displayNodes.length}`);
  assert(inlineNodes.length === 2, `Expected 2 inline formulas, got ${inlineNodes.length}`);
  assert(displayNodes.every(node => node.getBoundingClientRect().height > 20), 'A display formula has no rendered height');
  assert(displayNodes.every(node => node.querySelector('.katex-html')), 'A display formula is missing KaTeX visual HTML');
  assert(inlineNodes.every(node => node.getBoundingClientRect().height > 0), 'An inline formula has no rendered height');
  assert(!article.querySelector('.katex-error'), 'KaTeX produced an error node');
  assert(!article.querySelector('.math-fallback'), 'A formula fell back to raw source');
  assert(!visibleText.includes('\\begin{aligned}'), 'An aligned block remained as raw source');
  assert(!visibleText.includes('\\operatorname'), 'A complex operator remained as raw source');
  assert(visibleText.includes('年化收益率'), 'Chinese math text did not render');
  assert(visibleText.includes('$5 and $10'), 'Dollar amounts were changed');
  assert(visibleText.includes('$x_1$'), 'Inline code was changed');
  assert(visibleText.includes('$$a_1$$'), 'Fenced code was changed');
  assert(fonts.length > 0, 'KaTeX fonts did not load');

  const symbols = Array.from(article.querySelectorAll('.katex svg'));
  assert(symbols.length > 0 && symbols.every(svg => getComputedStyle(svg).marginTop === '0px'
    && svg.getBoundingClientRect().height > 0), 'Article image styles displaced a math symbol');

  const displayHeights = displayNodes.map(node => Math.round(node.getBoundingClientRect().height));

  // The editor's live preview uses the same rendering path; verify it as well.
  document.querySelector('#btnEdit').click();
  await sleep(150);
  const editor = document.querySelector('#editor');
  editor.value = '# Preview check\n\nInline $\\sqrt{x^2+1}$ and $$\\sum_{n=1}^{\\infty}\\frac{1}{n^2}=\\frac{\\pi^2}{6}$$';
  editor.dispatchEvent(new Event('input', { bubbles: true }));
  await sleep(500);
  const preview = document.querySelector('#preview');
  assert(preview.querySelectorAll('.katex').length === 2, 'Editor preview did not render math');
  assert(preview.querySelector('.katex-display'), 'Editor preview did not render display math');

  return {
    ok: failures.length === 0,
    failures,
    details: {
      displayFormulas: displayNodes.length,
      inlineFormulas: inlineNodes.length,
      displayHeights,
      katexErrors: article.querySelectorAll('.katex-error').length,
      fallbackNodes: article.querySelectorAll('.math-fallback').length,
      katexFontLoaded: fonts.length > 0,
      editorPreviewFormulas: preview.querySelectorAll('.katex').length
    }
  };
})()
