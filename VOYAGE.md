# Yacht Voyage · immersive homepage

Run with the existing Express server. The client has no new runtime dependency on a CDN. The previous booking form and its request parameters remain in views/client/home.ejs. No data migration is required. The sunset panorama and motor yacht are illustrative assets. Do not use them as photographs or inventory specifications.

## Rebuilding the local bundle

From the project root with Node 22 on macOS or Linux, install build tools outside the app and rebuild the browser bundle:

```sh
tools=$(mktemp -d)
npm install --prefix "$tools" three@0.180.0 esbuild@0.28.2
NODE_PATH="$tools/node_modules" "$tools/node_modules/.bin/esbuild" public/voyage/scene.js --bundle --minify --global-name=Voyage --outfile=public/voyage/tour.js
```

Keep THREE-LICENSE.txt alongside the compiled asset. For matching stills, render the first frame with no page overlay at 1680 × 1000 and 760 × 1540.

## Acceptance checks

- Compare TR and EN, narrow portrait and desktop. Use wheel, touch, keyboard and the three chapter buttons. Reverse from the salon.
- Verify reduced motion, data saver and WebGL failure show the still and keep search available.
- Pick a departure, date and guests, return to the boat then use the skip link. Check that state is preserved on the same page and submitted to /yachts.
- Before promotion, validate WebKit on hardware, run cold-load tests, verify that the visuals are approved, and perform a separate staging checkout test. Do not treat this design branch as a release candidate.
