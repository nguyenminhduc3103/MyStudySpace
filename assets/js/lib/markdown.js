// Markdown + công thức $...$ + khối :::key, :::example, :::deep, :::widget
import { marked } from '../../vendor/marked/marked.esm.js';
import hljs from '../../vendor/highlight/core.min.js';
import python from '../../vendor/highlight/python.min.js';
import { esc } from './dom.js';

hljs.registerLanguage('python', python);

marked.use({
  renderer: {
    code({ text, lang }) {
      const body = hljs.getLanguage(lang) ? hljs.highlight(text, { language: lang }).value : esc(text);
      return `<div class="code"><button class="copy" type="button">Chép</button><pre tabindex="0"><code>${body}</code></pre></div>`;
    },
    table(token) {
      const row = (cells, tag) => `<tr>${cells.map((c, i) => `<${tag} data-l="${esc(token.header[i].text.replace(/[$*`\\]/g, ''))}">${this.parser.parseInline(c.tokens)}</${tag}>`).join('')}</tr>`;
      return `<div class="tbl"><table><thead>${row(token.header, 'th')}</thead><tbody>${token.rows.map((r) => row(r, 'td')).join('')}</tbody></table></div>`;
    },
  },
});

const tex = (src, displayMode) => window.katex.renderToString(src, { displayMode, throwOnError: false });

// Cất code và công thức trước khi chạy Markdown để ký tự _ * \ không bị hiểu nhầm
function withMath(src, render) {
  const kept = [];
  const keep = (html) => `@@M${kept.push(html) - 1}@@`;
  const text = src.split(/(```[\s\S]*?```|`[^`\n]+`)/).map((part, i) => (i % 2 ? part : part
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, m) => keep(`<span class="math">${tex(m.trim(), true)}</span>`))
    .replace(/\$([^$\n]+?)\$/g, (_, m) => keep(tex(m, false))))).join('');
  return render(text).replace(/@@M(\d+)@@/g, (_, i) => kept[i]);
}

export const inline = (src) => withMath(src, (t) => marked.parseInline(t));
const block = (src) => withMath(src, (t) => marked.parse(t));

const BOX = {
  key: (_, body) => `<div class="key">${block(body)}</div>`,
  example: (arg, body) => `<div class="example"><h4>${esc(arg || 'Ví dụ số')}</h4>${block(body)}</div>`,
  deep: (arg, body) => `<details class="deep"><summary>${esc(arg)}</summary><div>${block(body)}</div></details>`,
  widget: (arg) => `<figure class="widget" data-widget="${esc(arg)}"></figure>`,
};

export function renderLesson(src) {
  return src.split(/^(:::[a-z]+[^\n]*\n[\s\S]*?^:::[ \t]*$)/m).map((part) => {
    const m = part.match(/^:::([a-z]+)[ \t]*([^\n]*)\n([\s\S]*?)^:::[ \t]*$/m);
    if (!m || !BOX[m[1]]) return block(part);
    return BOX[m[1]](m[2].trim(), m[3]);
  }).join('');
}
