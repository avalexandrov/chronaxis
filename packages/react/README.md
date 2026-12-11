# `@chronaxis/react`

A thin React adapter for the framework-independent Chronaxis browser engine.

[Complete React quickstart](https://avalexandrov.github.io/chronaxis/guide/react/)

Reactive props are `rows`, `items`, event callbacks, and DOM customization callbacks. `initialRange`, `viewport`, `interactions`, `overlap`, and geometry props are read when the component mounts. `overlap` defaults to `overlay`; set `overlap={{ mode: 'stack' }}` for separate lanes and automatic row growth when work overlaps in a row. Changing a creation-time prop after mount does not reconfigure the existing timeline. Viewport and selection state remain inside Chronaxis and are available through the forwarded `TimelineInstance` ref.

Import base styles once from `@chronaxis/browser/styles.css`. The outer React-owned `div` still needs application-appropriate dimensions.

Customization callbacks return DOM `Node`, string, or null values. React elements, portals, controlled range/selection, and server rendering of the timeline are not supported by this first adapter.

The supported peer range is React 18.2 through React 19. See the [repository README](https://github.com/avalexandrov/chronaxis#readme) for the complete API and support policy.

## Coding agents

Install the Chronaxis skill in your project for package selection and integration examples.

```sh
npx skills add avalexandrov/chronaxis --skill chronaxis
```
