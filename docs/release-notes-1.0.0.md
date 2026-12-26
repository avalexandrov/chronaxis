Chronaxis 1.0.0 brings one visual design to the browser package, all five framework adapters and the [interactive demos](https://avalexandrov.github.io/chronaxis/#guide). All seven packages share the same version. The documented TypeScript APIs and peer dependency ranges carry over from 0.4.0.

## What changed

- Large UTC calendar headings adapt to the viewport. Numbered rows and striped task bars make overlapping work easier to follow.
- Hover inverts a bar without moving it. Selected tasks use a yellow fill and offset shadow. Both states have dedicated theme variables.
- The documentation and framework demos use the new theme and include compact layouts for phones.

## Upgrade

Upgrade your Chronaxis packages together. For example, run `npm install @chronaxis/react@1.0.0 @chronaxis/browser@1.0.0` for React. Keep your existing stylesheet import.

The default browser ruler is now 60–154 pixels tall. Let fixed-height hosts grow or use `rulerHeight: 42` for a single tier. The standalone core layout retains its original default. Review [theme and migration details](https://github.com/avalexandrov/chronaxis/blob/chronaxis-v1.0.0/docs/guides/versions.md#upgrading-from-040) before upgrading.

[Full comparison with 0.4.0](https://github.com/avalexandrov/chronaxis/compare/chronaxis-v0.4.0...chronaxis-v1.0.0)
