# Native Webpack sharing identity reproduction

Reproduces Module Federation core `97597532a1f77a7a4f166cb45e311b5e3923c509` treating the final eager boolean in native Webpack consume identifiers as a layer.

This executes real Webpack compilations and the unchanged current `ModuleHandler` plus its utilities. DTS helpers, unused by this collection path, are replaced by adapters that throw if called. It does not run the full StatsPlugin or a browser application.

## Run

Use Node.js and pnpm. Tested with Node 25.2.0, pnpm 10.23.0, Webpack 5.113.0 and esbuild 0.28.1.

```sh
pnpm install --frozen-lockfile
git clone --filter=blob:none --no-checkout https://github.com/module-federation/core.git core
git -C core fetch --depth=1 origin 97597532a1f77a7a4f166cb45e311b5e3923c509
git -C core checkout --detach 97597532a1f77a7a4f166cb45e311b5e3923c509
pnpm repro ./core
```

One unlayered share with an exact required version produces two collector entries. The second has `layer: "false"` for `eager: false`, or `layer: "true"` for `eager: true`. The script asserts this observed defect and exits successfully when reproduced. Expected behavior is one unlayered shared entry.

The fixture and build output use a fresh temporary directory. No upstream files are modified. The supplied core path is only read. `module-handler.cjs` is generated locally.

Prepared with Codex to validate a Tessl Code Review finding. No fix is included.

