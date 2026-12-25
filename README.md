# Jon Cartwright Pro Snowboarder

A snowboard game that runs in the browser. Pick a mountain by its sign, from a green circle to a double black diamond. Hold your grabs, stay ahead of the avalanche, the yeti and the snow goblins, and ride into the party at the bottom. Your best moments are cut into a film. Plain JavaScript modules and three.js, no build step.

**Play:** https://pro-snowboarder.vercel.app in Chrome or Edge on a laptop. Or serve this folder with any static web server, for example `npx serve`; scores then stay on your own computer.

| | Keyboard | Controller |
|---|---|---|
| Turn | A D or the arrows | Left stick |
| Jump: hold longer to go higher | Hold and let go of Space | A or Cross |
| Pump for speed | Shift, in the dips | See the Controls page |
| Spin, and butter on snow | Q E | Right stick left or right |
| Grab | J K L I O and the keys beside them | X, and more on the Controls page |
| Signature trick, when the bar is full | X | See the Controls page |
| Look back | Z | See the Controls page |

Every key can be changed in Settings, Controls. F shows the frame rate.

## The leaderboard

`api/scores.js` and `server/table.js` keep one small file for each mountain in a private Vercel Blob store: a name, a score, the best trick and the time. No accounts, and addresses are counted in memory only and never stored. Scores are not proof: the server refuses what no ride could make, but a determined cheat can still get in. To clear a board, delete its file under `boards/` in the store.

## Credits

- "Lucky Ticket", "I'm Asking You" and "Take It To Go" by the Royal Sundowners, and the band's logo. All rights reserved by the band: they are here for this game, not to be reused.
- three.js, MIT licence, in `vendor/LICENSE`.
- Shrikhand and National Park typefaces, SIL Open Font License 1.1. Permanent Marker typeface, Apache License 2.0. Details in `assets/fonts.txt`.
- Mountain shapes start from public elevation data: Terrain Tiles on AWS, [sources and attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
