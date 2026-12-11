import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, expect } from '@playwright/test';
import { preview } from 'vite';

const fixtures = dirname(fileURLToPath(import.meta.url));
const root = fileURLToPath(new URL('../../../', import.meta.url));
const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'));
const frameworks = {
  vanilla: { packages: ['core', 'browser'], tooling: [], compiler: 'tsc' },
  react: { packages: ['core', 'browser', 'react'], tooling: ['react', 'react-dom', '@types/react', '@types/react-dom'], compiler: 'tsc' },
  vue: { packages: ['core', 'browser', 'vue'], tooling: ['vue', 'vue-tsc', '@vitejs/plugin-vue'], compiler: 'vue-tsc' },
};
const browserEntryCheck = 'vanilla-entry-styles';

function buildConsumer(framework, config, scratch, tarballs) {
  const project = join(scratch, framework);
  mkdirSync(project);
  const guide = readFileSync(join(root, 'docs', 'guides', `${framework}.md`), 'utf8');
  const files = [...guide.matchAll(/^```(?:html|ts|tsx|vue) file=(index\.html|src\/[\w.-]+)\r?\n([\s\S]*?)^```\r?$/gm)];
  const filenames = files.map(([, filename]) => filename);
  assert(filenames.includes('index.html'), `${framework} guide needs an index.html block`);
  assert.equal(new Set(filenames).size, filenames.length, `${framework} guide has duplicate file blocks`);
  for (const [, filename, source] of files) {
    const target = join(project, filename);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, source);
  }

  const dependencies = Object.fromEntries(['typescript', 'vite', ...config.tooling].map((name) =>
    [name, lock.packages[`node_modules/${name}`].version]));
  for (const name of config.packages) {
    dependencies[`@chronaxis/${name}`] = `file:${relative(project, tarballs.get(name))}`;
  }
  writeFileSync(join(project, 'package.json'), JSON.stringify({ private: true, type: 'module', dependencies }));
  copyFileSync(join(fixtures, 'tsconfig.json'), join(project, 'tsconfig.json'));
  if (framework === 'vue') copyFileSync(join(fixtures, 'vite.vue.config.ts'), join(project, 'vite.config.ts'));

  const options = { cwd: project, stdio: 'inherit' };
  execFileSync('npm', ['install', '--no-audit', '--no-fund', '--ignore-scripts', '--prefer-offline'], options);
  const consumerLock = JSON.parse(readFileSync(join(project, 'package-lock.json'), 'utf8'));
  const chronaxisEntries = Object.keys(consumerLock.packages).filter((path) => /(?:^|\/)node_modules\/@chronaxis\/[^/]+$/.test(path));
  const packagePaths = config.packages.map((name) => `node_modules/@chronaxis/${name}`);
  assert.deepEqual(chronaxisEntries.sort(), packagePaths.sort(), `Expected one local install per Chronaxis package in ${framework}`);
  for (const name of config.packages) {
    const dependency = `@chronaxis/${name}`;
    assert.equal(consumerLock.packages[`node_modules/${dependency}`]?.resolved, dependencies[dependency],
      `Expected ${dependency} to resolve from its tarball in ${framework}`);
    const installed = realpathSync(join(project, 'node_modules', '@chronaxis', name));
    assert(installed.startsWith(`${realpathSync(project)}${sep}node_modules${sep}`), `Expected a packed ${name} install in ${project}`);
  }
  execFileSync(process.execPath, [join(project, 'node_modules', '.bin', config.compiler), '--noEmit'], options);

  function build(name) {
    execFileSync(process.execPath, [join(project, 'node_modules', '.bin', 'vite'), 'build', '--base', './'], options);
    renameSync(join(project, 'dist'), join(scratch, 'built', name));
  }

  build(framework);
  if (framework === 'vanilla') {
    const entry = join(project, 'src', 'main.ts');
    const original = readFileSync(entry, 'utf8');
    const browserEntryOnly = original.replace(/^import ['"]@chronaxis\/browser\/styles\.css['"];?[ \t]*\r?\n/m, '');
    assert.notEqual(browserEntryOnly, original, 'Vanilla quickstart must import the stylesheet explicitly');
    writeFileSync(entry, browserEntryOnly);
    build(browserEntryCheck);
  }
}

async function checkBrowser(scratch) {
  const server = await preview({ configFile: false, root: scratch, build: { outDir: 'built' }, preview: { host: '127.0.0.1', port: 0 } });
  try {
    const browser = await chromium.launch();
    try {
      const { port } = server.httpServer.address();
      for (const framework of [...Object.keys(frameworks), browserEntryCheck]) {
        const page = await browser.newPage();
        try {
          await page.goto(`http://127.0.0.1:${port}/${framework}/`);
          const timeline = page.getByRole('region', { name: 'Release timeline' });
          const prepare = timeline.getByRole('button', { name: 'Prepare release' });
          const verify = timeline.getByRole('button', { name: 'Verify release' });
          const milestone = timeline.getByRole('button', { name: 'Release milestone' });
          await expect(milestone).toBeVisible();
          await expect(prepare).toHaveCSS('position', 'absolute');
          await expect(verify).toBeVisible();
          const first = await prepare.boundingBox();
          const second = await verify.boundingBox();
          assert(first && second, `${framework} ranges must have visible bounds`);
          assert(first.x < second.x + second.width && second.x < first.x + first.width,
            `${framework} ranges must overlap in time`);
          assert(first.y + first.height <= second.y, `${framework} ranges must occupy distinct lanes`);
          await prepare.focus();
          await prepare.press('Enter');
          await expect(prepare).toHaveAttribute('aria-pressed', 'true');
          await expect(page.getByRole('status')).toHaveText('Prepare release');
          await page.getByRole('button', { name: 'Week view' }).click();
          await expect(milestone).toHaveCount(0);
          await expect(prepare).toBeVisible();
          console.log(`Verified ${framework} quickstart in Chromium`);
        } finally {
          await page.close();
        }
      }
    } finally {
      await browser.close();
    }
  } finally {
    await new Promise((resolve, reject) => server.httpServer.close((error) => error ? reject(error) : resolve()));
  }
}

const scratch = mkdtempSync(join(tmpdir(), 'chronaxis-quickstarts-'));
try {
  mkdirSync(join(scratch, 'built'));
  const tarballs = new Map();
  for (const name of ['core', 'browser', 'react', 'vue']) {
    const workspace = `@chronaxis/${name}`;
    const output = JSON.parse(execFileSync('npm', [
      'pack', '--json', '--ignore-scripts', '--cache', join(scratch, 'pack-cache'), '--pack-destination', scratch, '-w', workspace,
    ], { cwd: root, encoding: 'utf8' }));
    const packed = Array.isArray(output) ? output[0] : output[workspace];
    assert(packed?.filename, `No tarball reported for ${workspace}`);
    tarballs.set(name, join(scratch, packed.filename));
  }
  for (const [framework, config] of Object.entries(frameworks)) {
    buildConsumer(framework, config, scratch, tarballs);
  }
  if (process.argv.includes('--browser')) await checkBrowser(scratch);
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
