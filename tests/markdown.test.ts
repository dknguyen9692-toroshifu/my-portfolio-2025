// The text versions of the case studies (src/lib/markdown.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bodyToMarkdown } from '../src/lib/markdown.ts';

const ctx = { url: (p: string) => new URL(p, 'https://example.com').href };
const md = (body: string, data = {}) => bodyToMarkdown(body, data, ctx);

test('prose passes through; comments and drawings are left out', () => {
  assert.equal(md('## A\n\nText with **bold**.\n\n{/* <Hidden /> secret */}\n\n<ComingSoon />\n'), '## A\n\nText with **bold**.');
});

test('components read frontmatter, strings and literals', () => {
  assert.equal(
    md('<Insights items={frontmatter.x} decisionLabel="In the > design" />', { x: [{ title: 'T.', text: 'Why', decision: 'So' }] }),
    '### T.\n\nWhy\n\n**In the > design:** So',
  );
  assert.equal(md('<Principles lead="Three." items={["a } b", "c />"]} label="x" />'), 'Three.\n\n- a } b\n- c />');
  assert.equal(md('<Figure src="/a.png" alt={"It\'s"} caption="C" width={1} height={2} />'), "![It's](https://example.com/a.png)\n\n*C*");
});

test('links and quote attributions become Markdown', () => {
  assert.equal(md('By <a href="https://a.com" target="_blank">Suff</a>\n\n> "Q"\n>\n> <cite>S</cite>'), 'By [Suff](https://a.com)\n\n> "Q"\n>\n> — S');
});

test('a component with no Markdown form fails the build', () => {
  assert.throws(() => md('<Mystery label="x" />'), /<Mystery> has no Markdown form/);
});
