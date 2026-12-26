Chronaxis 0.4.0 adds three framework adapters. Each adapter mounts the browser timeline on the client, updates data when collections change and cleans up on unmount.

| Framework | Package | Access to the timeline |
| --- | --- | --- |
| [Angular 21 or 22](https://github.com/avalexandrov/chronaxis/blob/chronaxis-v0.4.0/docs/guides/angular.md) | `@chronaxis/angular` | Read `TimelineComponent.instance` |
| [Svelte 5](https://github.com/avalexandrov/chronaxis/blob/chronaxis-v0.4.0/docs/guides/svelte.md) | `@chronaxis/svelte` | Use `bind:this` and call `getInstance()` |
| [SolidJS ^1.9.0](https://github.com/avalexandrov/chronaxis/blob/chronaxis-v0.4.0/docs/guides/solid.md) | `@chronaxis/solid` | Pass a callback to `ref` |

## Install from npm

All seven packages are available at version `0.4.0` on npm.

[Core](https://www.npmjs.com/package/@chronaxis/core/v/0.4.0), [Browser](https://www.npmjs.com/package/@chronaxis/browser/v/0.4.0), [React](https://www.npmjs.com/package/@chronaxis/react/v/0.4.0), [Vue](https://www.npmjs.com/package/@chronaxis/vue/v/0.4.0), [Angular](https://www.npmjs.com/package/@chronaxis/angular/v/0.4.0), [Svelte](https://www.npmjs.com/package/@chronaxis/svelte/v/0.4.0), [Solid](https://www.npmjs.com/package/@chronaxis/solid/v/0.4.0)

Choose the command for your framework.

```sh
npm install @chronaxis/angular@0.4.0 @chronaxis/browser@0.4.0
npm install @chronaxis/svelte@0.4.0 @chronaxis/browser@0.4.0
npm install @chronaxis/solid@0.4.0 @chronaxis/browser@0.4.0
```

## Install from release assets

All seven packages are available below as npm tarballs. Download the matching core, browser and adapter archives. Install them together in your framework project, for example with Angular.

```sh
npm install ./chronaxis-core-0.4.0.tgz ./chronaxis-browser-0.4.0.tgz ./chronaxis-angular-0.4.0.tgz
```

For Svelte or Solid, substitute the corresponding adapter archive. Import `@chronaxis/browser/styles.css` once in your application. When upgrading an existing project, keep the adapter, browser and core at the same version.

[Changes since 0.3.1](https://github.com/avalexandrov/chronaxis/compare/chronaxis-v0.3.1...chronaxis-v0.4.0)
