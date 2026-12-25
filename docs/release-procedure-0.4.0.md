# Publishing Chronaxis 0.4.0 to npm

Use the verified GitHub release assets for npm publication. The Angular archive comes from `npm pack ./packages/angular/dist` after the package build. Packing the Angular workspace root would skip the generated Angular package exports.

## Verify the archives

Run in a new directory outside the workspace.

```sh
gh release download chronaxis-v0.4.0 --repo avalexandrov/chronaxis --pattern '*.tgz' --pattern SHA256SUMS
shasum -a 256 -c SHA256SUMS
for name in core browser react vue angular svelte solid; do
  npm publish "./chronaxis-$name-0.4.0.tgz" --access public --dry-run || break
done
```

Confirm seven matching checksums and seven successful dry runs. Verify the npm account has publish access to the `@chronaxis` scope and the registry is `https://registry.npmjs.org/`. Check which versions are already available before publishing or resuming.

## Publish after approval

Publish core first, then browser, then the five adapters. Each package pins its Chronaxis dependency to exactly `0.4.0`. For each remaining package, set `name` to the corresponding short name and run the following commands. Complete npm authentication when prompted.

```sh
name=core
npm publish "./chronaxis-$name-0.4.0.tgz" --access public --tag latest
npm view "@chronaxis/$name@0.4.0" version dependencies peerDependencies dist.integrity
```

Confirm each version resolves before publishing its dependents. Compare the registry integrity with the dry run. Test each adapter's quickstart in a fresh project using the registry installation command, then update the GitHub release notes with npm availability.
