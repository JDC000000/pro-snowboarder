# Jon Cartwright's Washed: Weekends in Whistler


A snowboard game that runs in the browser. Five zones, from a park to double black: ride the jumps, hold your grabs, collect the beers, and stay ahead of the beach crew, the avalanche and now and then the yeti. A Family switch on the first page hides the beers, joints and swimwear. Everyone in the game is invented and an adult. Zone and jump names are a fond nod to real places; the game is not connected with any resort, event or brand. Plain JavaScript modules and three.js, no build step.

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

## A seven-day challenge

"Start a challenge" makes a private link (`?c=CODE-20261226`). Everyone who opens it is on one board for seven days; the best score in each of the five zones counts. `api/feedback.js` keeps what people send with "Tell us", without a name.

## Credits

- "Lucky Ticket", "I'm Asking You" and "Take It To Go" by the Royal Sundowners, and the band's logo. All rights reserved by the band: they are here for this game, not to be reused.
- three.js, MIT licence, in `vendor/LICENSE`.
- Typefaces: Archivo, Barlow, Kaushan Script, Shrikhand and National Park (SIL Open Font License 1.1), Permanent Marker (Apache License 2.0). Details in `assets/fonts.txt`.
- People are built from the CC0 MakeHuman body, skins and hair. Surfaces, sky and rocks start from CC0 scans, Poly Haven among them.
- The voices are computer voices: Kokoro-82M, Apache License 2.0.
- Mountain shapes start from public elevation data: Terrain Tiles on AWS, [sources and attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
