import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, expect } from '@playwright/test';
import { preview } from 'vite';
import { checkHydration } from './check-hydration.mjs';

const fixtures = dirname(fileURLToPath(import.meta.url));
const root = fileURLToPath(new URL('../../../', import.meta.url));
const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'));
const frameworks = {
  angular: {
    packages: ['core', 'browser', 'angular'],
    tooling: ['@angular/build', '@angular/cli', '@angular/common', '@angular/compiler',
      '@angular/compiler-cli', '@angular/core', '@angular/platform-browser',
      '@angular/platform-server', '@angular/router', '@angular/ssr', 'rxjs', 'tslib'],
  },
  solid: {
    packages: ['core', 'browser', 'solid'],
    tooling: ['solid-js', 'vite-plugin-solid'],
    compiler: 'tsc',
    typeTest: 'usage.tsx',
    runtime: 'solid-js',
    minimum: '1.9.0',
  },
  svelte: {
    typeTest: 'Usage.svelte',
    runtime: 'svelte',
    minimum: '5.0.0',
    packages: ['core', 'browser', 'svelte'],
    tooling: ['svelte', 'svelte-check', '@sveltejs/vite-plugin-svelte'],
  },
  vanilla: { packages: ['core', 'browser'], tooling: [], compiler: 'tsc' },
  react: { packages: ['core', 'browser', 'react'], tooling: ['react', 'react-dom', '@types/react', '@types/react-dom'], compiler: 'tsc' },
  vue: { packages: ['core', 'browser', 'vue'], tooling: ['vue', 'vue-tsc', '@vitejs/plugin-vue'], compiler: 'vue-tsc' },
};

const browserEntryCheck = 'vanilla-entry-styles';

// The normal quickstart covers the workspace's locked Angular 21 toolchain.
// Keep other compilers in temporary consumers, separate from the library build.
const angularVersions = [
  { core: '21.0.0', cli: '21.0.0', typescript: '5.9.3' },
  { core: '22.0.0', cli: '22.0.0', typescript: '6.0.3' },
  { core: '22.3.3', cli: '22.3.1', typescript: '6.0.3' },
];

function buildConsumer(framework, config, scratch, tarballs, versions) {
  const project = join(scratch, framework);
  mkdirSync(project);
  const guide = readFileSync(join(root, 'docs', 'guides', `${framework}.md`), 'utf8');
  const files = [...guide.matchAll(/^```(?:html|js|ts|tsx|vue|svelte|css) file=(index\.html|svelte\.config\.js|src\/[\w-][\w.-]*)\r?\n([\s\S]*?)^```\r?$/gm)];
  const filenames = files.map(([, filename]) => filename);
  assert(filenames.includes('index.html'), `${framework} guide needs an index.html block`);
  assert.equal(new Set(filenames).size, filenames.length, `${framework} guide has duplicate file blocks`);
  for (const [, filename, source] of files) {
    const target = join(project, filename);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, source);
  }

  const dependencies = Object.fromEntries(['typescript', ...(framework === 'angular' ? [] : ['vite']), ...config.tooling].map((name) =>
    [name, (lock.packages[`packages/${framework}/node_modules/${name}`] ?? lock.packages[`node_modules/${name}`]).version]));
  if (minimum.length) {
    dependencies[config.runtime] = config.minimum;
    // Newer JSX presets require a later Solid patch than the oldest runtime we test.
    if (framework === 'solid') dependencies['babel-preset-solid'] = config.minimum;
  }
  if (versions) {
    dependencies.typescript = versions.typescript;
    for (const name of config.tooling) {
      if (!name.startsWith('@angular/')) continue;
      dependencies[name] = ['@angular/build', '@angular/cli', '@angular/ssr'].includes(name)
        ? versions.cli : versions.core;
    }
    console.log(`Testing Angular ${versions.core}, CLI ${versions.cli}, TypeScript ${versions.typescript}`);
  }
  for (const name of config.packages) {
    dependencies[`@chronaxis/${name}`] = `file:${relative(project, tarballs.get(name))}`;
  }
  writeFileSync(join(project, 'package.json'), JSON.stringify({ private: true, type: 'module', dependencies }));
  if (framework === 'angular') {
    cpSync(join(fixtures, 'angular', 'hydration'), join(project, 'hydration'), { recursive: true });
    copyFileSync(join(root, 'packages/angular/type-tests/usage.ts'), join(project, 'usage.ts'));
    for (const file of ['angular.json', 'tsconfig.json', 'tsconfig.types.json']) {
      copyFileSync(join(fixtures, 'angular', file), join(project, file));
    }
  } else if (config.typeTest) {
    cpSync(join(fixtures, framework), project, { recursive: true });
    copyFileSync(join(root, 'packages', framework, 'type-tests', config.typeTest), join(project, 'src', config.typeTest));
  } else {
    copyFileSync(join(fixtures, 'tsconfig.json'), join(project, 'tsconfig.json'));
  }
  if (framework === 'vue') copyFileSync(join(fixtures, 'vite.vue.config.ts'), join(project, 'vite.config.ts'));

  const options = { cwd: project, stdio: 'inherit' };
  execFileSync('npm', ['install', '--no-audit', '--no-fund', '--ignore-scripts', versions || framework === 'solid' ? '--prefer-online' : '--prefer-offline'], options);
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
  if (framework === 'angular') {
    assert.equal(consumerLock.packages['node_modules/@angular/core'].version, dependencies['@angular/core']);
    assert.equal(consumerLock.packages['node_modules/typescript'].version, dependencies.typescript);
    const bin = join(project, 'node_modules', '.bin');
    execFileSync(process.execPath, [join(bin, 'ngc'), '-p', 'tsconfig.types.json', '--noEmit'], options);
    const ng = join(bin, 'ng');
    execFileSync(process.execPath, [ng, 'build'], options);
    renameSync(join(project, 'dist', 'browser'), join(scratch, 'built', framework));
    execFileSync(process.execPath, [ng, 'build', '--configuration', 'hydration'], options);
    const output = join(project, 'dist', 'browser');
    const html = readFileSync(join(output, 'index.html'), 'utf8');
    assert.match(html, /<chronaxis-timeline\b[^>]*><\/chronaxis-timeline>/, 'SSR must leave an empty timeline host');
    assert.doesNotMatch(html, /data-chronaxis-item-id/);
    renameSync(output, join(scratch, 'built', 'hydration'));
    return;
  }
  if (config.runtime) {
    assert.equal(consumerLock.packages[`node_modules/${config.runtime}`].version, dependencies[config.runtime]);
    console.log(`Testing ${config.runtime} ${dependencies[config.runtime]}`);
  }
  if (framework === 'svelte') {
    execFileSync(process.execPath, [join(project, 'node_modules', '.bin', 'svelte-check'), '--tsconfig', './tsconfig.json'], options);
  } else {
    execFileSync(process.execPath, [join(project, 'node_modules', '.bin', config.compiler), '--noEmit'], options);
  }
  function build(name) {
    execFileSync(process.execPath, [join(project, 'node_modules', '.bin', 'vite'), 'build', '--base', './'], options);
    if (config.runtime) {
      execFileSync(process.execPath, [join(project, 'node_modules', '.bin', 'vite'), 'build',
        '--ssr', 'hydration/render.js', '--outDir', 'server'], options);
      execFileSync(process.execPath, ['server/render.js'], options);
    }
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

async function checkBrowser(scratch, consumers) {
  const server = await preview({ configFile: false, root: scratch, build: { outDir: 'built' }, preview: { host: '127.0.0.1', port: 0 } });
  try {
    const browser = await chromium.launch();
    try {
      const { port } = server.httpServer.address();
      const origin = `http://127.0.0.1:${port}`;
      if (consumers.angular) await checkHydration(browser, `${origin}/hydration/`, 'chronaxis-timeline');
      const pages = consumers.vanilla ? { ...consumers, [browserEntryCheck]: {} } : consumers;
      for (const [framework, config] of Object.entries(pages)) {
        if (config.runtime) await checkHydration(browser, `${origin}/${framework}/hydration/`, '#timeline');
        const page = await browser.newPage();
        try {
          await page.goto(`${origin}/${framework}/`);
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

const compatibility = process.argv.includes('--angular-compat');
const minimum = Object.keys(frameworks).filter(name => frameworks[name].minimum && process.argv.includes(`--${name}-min`));
assert(minimum.length + Number(compatibility) <= 1, 'Choose one compatibility check at a time');
const selected = compatibility ? 'angular' : minimum[0];
const consumers = selected ? { [selected]: frameworks[selected] } : frameworks;
const scratch = mkdtempSync(join(tmpdir(), 'chronaxis-quickstarts-'));
try {
  const tarballs = new Map();
  for (const name of new Set(Object.values(consumers).flatMap(config => config.packages))) {
    const workspace = `@chronaxis/${name}`;
    const output = JSON.parse(execFileSync('npm', [
      'pack', '--json', '--ignore-scripts', '--cache', join(scratch, 'pack-cache'), '--pack-destination', scratch,
      ...(name === 'angular' ? ['./packages/angular/dist'] : ['-w', workspace]),
    ], { cwd: root, encoding: 'utf8' }));
    const packed = Array.isArray(output) ? output[0] : output[workspace];
    assert(packed?.filename, `No tarball reported for ${workspace}`);
    tarballs.set(name, join(scratch, packed.filename));
  }
  for (const versions of compatibility ? angularVersions : [undefined]) {
    const run = join(scratch, versions?.core ?? 'workspace');
    mkdirSync(join(run, 'built'), { recursive: true });
    for (const [framework, config] of Object.entries(consumers)) {
      buildConsumer(framework, config, run, tarballs, versions);
    }
    if (process.argv.includes('--browser')) await checkBrowser(run, consumers);
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
