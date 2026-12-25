Chronaxis 0.4.0 adds three framework adapters. Each adapter mounts the browser timeline on the client, updates data when collections change and cleans up on unmount.

| Framework | Package | Access to the timeline |
| --- | --- | --- |
| [Angular 21 or 22](https://github.com/avalexandrov/chronaxis/blob/chronaxis-v0.4.0/docs/guides/angular.md) | `@chronaxis/angular` | Read `TimelineComponent.instance` |
| [Svelte 5](https://github.com/avalexandrov/chronaxis/blob/chronaxis-v0.4.0/docs/guides/svelte.md) | `@chronaxis/svelte` | Use `bind:this` and call `getInstance()` |
| [SolidJS ^1.9.0](https://github.com/avalexandrov/chronaxis/blob/chronaxis-v0.4.0/docs/guides/solid.md) | `@chronaxis/solid` | Pass a callback to `ref` |

## Install from release assets

At release time, npm publication is pending. All seven packages are available below as npm tarballs. Download the matching core, browser and adapter archives. Install them together in your framework project, for example with Angular.

```sh
npm install ./chronaxis-core-0.4.0.tgz ./chronaxis-browser-0.4.0.tgz ./chronaxis-angular-0.4.0.tgz
```

For Svelte or Solid, substitute the corresponding adapter archive. Import `@chronaxis/browser/styles.css` once in your application. When upgrading an existing project, keep the adapter, browser and core at the same version.

[Changes since 0.3.1](https://github.com/avalexandrov/chronaxis/compare/chronaxis-v0.3.1...chronaxis-v0.4.0)
