import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { marked } from 'marked';
import type { Plugin } from 'vite';
import { siteShell } from './src/shell';

const guides = {
  vanilla: 'Vanilla TypeScript quickstart',
  react: 'React quickstart',
  vue: 'Vue quickstart',
  angular: 'Angular quickstart (preview)',
  svelte: 'Svelte quickstart (preview)',
  solid: 'Solid quickstart (preview)',
  api: 'Package and API reference',
  versions: 'Release documentation',
};
const docsDirectory = resolve(import.meta.dirname, '../docs/guides');

export const guidePages = Object.keys(guides).map((slug) => `guide/${slug}/index.html`);

function readGuide(slug: string): string {
  return readFileSync(resolve(docsDirectory, `${slug}.md`), 'utf8');
}

const index = `# Chronaxis

> Chronaxis is an ESM TypeScript library for interactive deployment, project release, resource booking, and event timelines. Use it with Vanilla TypeScript, React, Vue, or the preview adapters for Angular, Svelte, and Solid.

## Guides and API

${Object.entries(guides).map(([slug, name]) => `- [${name}](guide/${slug}.md)`).join('\n')}
`;

export function staticDocs(): Plugin {
  let base = '/';
  const assets = new Map<string, () => string>([
    ['llms.txt', () => index],
    ...Object.keys(guides).map((slug): [string, () => string] => [`guide/${slug}.md`, () => readGuide(slug)]),
  ]);

  return {
    name: 'chronaxis-static-docs',
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml(html, { filename }) {
      const guide = guidePages.find((page) => resolve(import.meta.dirname, page) === filename);
      if (!guide) return;

      const slug = guide.split('/')[1]!;
      const body = marked.parse(readGuide(slug), {
        async: false,
        walkTokens(token) {
          if (token.type !== 'link') return;
          const target = /^\.\/([a-z]+)\.md$/.exec(token.href)?.[1];
          if (target && Object.hasOwn(guides, target)) token.href = `${base}guide/${target}/`;
        },
      });
      const nav = Object.entries(guides).map(([key, name]) =>
        `<a href="${base}guide/${key}/"${slug === key ? ' aria-current="page"' : ''}>${name}</a>`).join('\n');
      const demo = ['vanilla', 'react', 'vue', 'angular', 'svelte', 'solid'].includes(slug)
        ? `<a href="${base}try/${slug}/">Try the live demo</a>` : '';
      const content = `<div class="container guide-body">
  <article class="guide-main prose">${body}</article>
  <nav class="guide-aside" aria-label="Documentation">
    ${nav}
    <a href="${base}guide/${slug}.md">View as Markdown</a>
    ${demo}
  </nav>
</div>`;
      return {
        html: html.replace('<!-- guide -->', () => siteShell(content, base)),
        tags: [
          { tag: 'link', attrs: { rel: 'alternate', type: 'text/markdown', href: `${base}guide/${slug}.md` } },
          { tag: 'link', attrs: { rel: 'describedby', href: `${base}llms.txt` } },
        ],
      };
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = request.url?.split('?')[0];
        if (!path?.startsWith(base)) return next();
        const getSource = assets.get(path.slice(base.length));
        if (!getSource) return next();
        response.setHeader('Content-Type', path.endsWith('.md') ? 'text/markdown; charset=utf-8' : 'text/plain; charset=utf-8');
        response.end(getSource());
      });
    },
    generateBundle() {
      for (const [fileName, getSource] of assets) {
        this.emitFile({ type: 'asset', fileName, source: getSource() });
      }
    },
  };
}
