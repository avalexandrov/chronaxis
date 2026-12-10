export const repo = 'https://github.com/avalexandrov/chronaxis';

export function siteShell(content: string, base: string): string {
  return `<a class="skip-link" href="#main">Skip to content</a>
<header class="site-header"><div class="container nav-inner">
  <a class="brand" href="${base}"><span class="brand-mark" aria-hidden="true">◈</span> Chronaxis</a>
  <nav aria-label="Main navigation">
    <a href="${base}guide/vanilla/">Guide</a>
    <a href="${base}guide/api/">API</a>
    <a href="${base}examples/project-release/">Examples</a>
    <a href="${base}performance/">Performance</a>
    <a href="${repo}">GitHub ↗</a>
    <a href="https://www.npmjs.com/package/@chronaxis/browser">npm ↗</a>
  </nav>
</div></header>
<main id="main">${content}</main>
<footer class="footer"><div class="container">
  <strong>Chronaxis</strong>
  <span>Framework-agnostic timelines for the web.</span>
  <a href="${base}llms.txt">Documentation index</a>
  <a href="${repo}">Source on GitHub ↗</a>
</div></footer>`;
}
