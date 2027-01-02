# Stomp Island

Camera games for children and grown-ups, starring dinosaur pirates. Everything runs in the browser, and the camera video never leaves the device.

- **Stomp Island** (`site/stomp`): run on the spot to run, then jump, duck, dodge, punch and kick. Every run is a new island.
- **Wiggle Wall** (`site/wall`): copy the shape of the hole before the wall arrives. Three levels, with holes that get roomier for younger players. Every round mixes new poses and new walls.

## How it deploys

Cloudflare watches this repository. Every merge to `main` goes live in a minute or two, and other branches can get a preview link. There are no secrets or tokens to look after.

To connect it once, in the Cloudflare dashboard:

1. Go to **Workers & Pages**, then **Create application**, then **GitHub**, and pick this repository.
2. Set the project name to `stompisland`. It has to match `name` in `wrangler.jsonc`, or the build fails.
3. Set the build command to `npm test`, so a broken version is never deployed. Keep the deploy command as `npx wrangler deploy`.
4. Select **Save and Deploy**.

`.github/workflows/check.yml` runs the same tests on every pull request.

## Working on it

There is no build step: the files in `site` are what visitors get.

```
npm install
npm start     # runs the site on your computer
npm test      # checks the move detection, the poses, thousands of random runs and the files
```

| To change | Look in |
|---|---|
| How a move is recognised | `site/shared/moves.js` |
| Length, pace and mix of moves in a Stomp Island run | `RULES` in `site/stomp/course.js` |
| Places and obstacles in Stomp Island | `LOOKS` in `site/stomp/course.js`, and the models in `site/stomp/places.js` |
| Poses, and how strict each level is | `ARMS`, `LEGS` and `LEVELS` in `site/wall/poses.js` |
| Wall designs and outlines | `SKINS` and `SHAPES` in `site/wall/skins.js` |
| Dinosaurs, critters and weather | `site/shared/world.js` |
| Music and sounds | `site/shared/sound.js` |

Both games build each run from a random seed (`site/shared/random.js`). The same seed always gives the same run, which is how "Start again" works.

To add a game, put it in its own folder in `site` and link to it from `site/index.html`.

## Credits

Body tracking is Google's [MediaPipe Pose](https://www.npmjs.com/package/@mediapipe/pose) (Apache 2.0), and the 3D is [three.js](https://threejs.org) (MIT). Their licences are in `site/shared`.
