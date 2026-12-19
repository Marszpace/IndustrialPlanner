# aic-viewer

A read-only, 2D-only cut of IndustrialPlanner for viewing factory layouts produced by the
endfield-aic-planner skill. It is the normal embed page (`?embed=blueprint`) with only the files
that page loads in blueprint view: no 3D top-view sprites, device audio, help, changelog, sample
blueprints or service worker, and item icons scaled down to 64 px.

## Build

```bash
npm run build                                   # or the check runner's build step
node scripts/aic-viewer/build-viewer.mjs        # writes .temp/aic-viewer (about 8 MiB)
node scripts/aic-viewer/build-viewer.mjs --dist dist --out /tmp/viewer --icon-size 64
```

## Open a layout

Put a blueprint JSON next to `index.html` and open:

```
index.html?embed=blueprint&blueprintUrl=design.json&view=blueprint&showAnnotations=1&lang=en-US
```

| Parameter | Meaning |
|---|---|
| `showAnnotations=1` | draw the blueprint's own region annotations (the skill uses them for array fields, gas fields and checker diagnostics) |
| `lang=en-US` / `lang=zh-CN` | interface and device-name language; omitted keeps the app's current language |

Protocol Core and Sub-PAC output ports show the item each port unloads, read from the blueprint's
slot links (`unbuffer_*` cache → `warehouse`), in the viewer and in the main editor alike.
