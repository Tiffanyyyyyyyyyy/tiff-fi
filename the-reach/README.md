# Tiff.fi · The Reach

The committed dist folder is ready to serve at a site root. For local review run `python3 -m http.server 8000 --directory dist` and open http://localhost:8000/?orbit. The site needs an HTTP server for modules and textures. No build is needed to run it.

Use `node --test` for the camera, projection, material, content, scrolling and navigation checks. After changing the shared HTML, refresh the copies in the three route directories. Running `npm ci` and `npm run build` also refreshes the vendored Three.js core and fonts.

## Review the journeys

- /?replay plays the 7.4 second opening. Sound is optional. The playback bar has pause, replay, skip and scrubbing controls.
- /?at=.78 holds the reaching hand as it passes the sun.
- /?orbit starts at the planets. Choose a planet with a pointer or Tab and Enter. Skip flight takes you to its destination.
- /projects opens the lighthouse coast. View gallery moves 0.82 viewport heights and Seabed takes you down to the hand. Both also respond to normal document scrolling.
- /cv opens the cover. The orbital sun becomes the gold cube as the original planet flight resolves. It circles the cover name, then follows the reading rail as the cover scrolls seamlessly into the editorial CV. Open a linked role or case study to view details; use Previous, Next or Close to browse. Continue past the end of the document for the unchanged pixel gather. The same cube falls from the reading rail into the pixelated palm and remains in the original photographic hand reveal over the rose dunes. The persistent menu links to CV, Projects and the configured contact email. A scroll past the timeline triggers the same ending. Timeline returns to the page.
- /hello and the link in orbit always open the underwater hand.
- /?reduce&replay and the system reduced motion preference use still compositions and crossfades. The switch in the tuning panel overrides motion for the current page session.

## Art direction

For art-direction review only, add ?tune (or &tune alongside an existing query) to reveal the 27-control tuning panel; the normal visitor interface shows the persistent navigation instead. Parameters live in dist/js/camera.js.

- Planet flight takes 3.85 seconds for Earth and about 3.6 for CV. Coast reveal overlaps the last part of the flight and continues with the same projection and clock. Earth reflection controls the strength of the mirrored limb.
- Dive length defaults to 1×. All four labels are available together between 0.6 and 1.2 viewport heights. The seabed is two viewport heights below the coast.
- Beacon trail controls the length of the gold streak. The path in dist/js/journeys/ocean/beacon.js uses separate portrait and landscape curves, with the same tower and palm anchors as the scene.
- CV gather defaults to 2.15 seconds. The exit samples the timeline into cells, pairs them spatially with the palm and moves each one through an arc. The last part of the movement drops the same gold cube from its reading-rail position into the new silhouette, on the original catch timing. Its path is in dist/js/journeys/cv/cube-journey.js.
- Hand transition controls 1.8 seconds of skin reveal after a short hold. Palm light adjusts the gold spill. The two endings share a pose and use different photographed backdrops.

## Content

Edit dist/content.json for identity, contact, planet settings and journeys. The configured contact.email supplies the mailto links; the menu also provides a copy-email action. Contact also accepts linkedin, booking and review. Keep static headings in dist/index.html in sync.

The four entries in journeys.ocean.slots define the gallery prompts. A null URL hides the outbound link. The gallery draws the four quadrants of dist/assets/coast/projects.png in reading order. The CV profile, impact figures, timeline, case studies, metrics and credentials live in journeys.cv in dist/content.json. The long editorial paper and hit regions are produced by dist/js/journeys/cv/document.js. The original cover and closing snapshot are in paper.js; scroll-map.js inserts document reading time between the existing transitions. Accessible case controls are in exhibits.js.

## Rendering

Three.js handles the opening hand, camera, sphere intersections, star field, gallery geometry, cube and motion curve. A custom Canvas 2D renderer projects these geometries and bounds pixel work. The terrain is a continuous elevation mesh centred on a fictional lighthouse. The source generator in tools/terrain.cpp recreates dist/assets/coast/headland.bin. The renderer caches the detailed final shore and only recalculates it while moving. The sky is reflected in the ripples. A reversible, refracting waterline separates air and sea. The sky and waves stop rendering under the surface.

The photo-style opening, skies, nebula, ocean, dunes and receiving hands were generated for this project. The photo and voxel materials share landmarks in a 1672 × 941 reference frame. Adjust dist/js/receiver.js and dist/js/ending.js when changing the pose or the cube position. All assets are local. No video file is played by the site.

## Coast walk

Open /projects/ and choose Walk the coast. Use WASD or up/down to move, left/right to turn and drag to look around. A touch joystick appears on narrow or touch screens. Escape or Back to Projects restores the gallery entrance. The walk loads on demand and uses WebGL 2 with a software renderer for browsers without WebGL 2. Reduced motion holds the sky and water still.
