# Credits

The Living Tree stands on the work of many kind people. The full licence texts that must travel with the page are in [NOTICES.txt](NOTICES.txt).

## Inside every page

| What | Who made it | Licence | How it is used |
| --- | --- | --- | --- |
| [three.js](https://threejs.org/) 0.188.0, with its bloom effect | three.js authors | MIT | Draws the tree and the globe |
| [world-atlas](https://github.com/topojson/world-atlas) 2.0.2 | Michael Bostock | ISC | The package the coastlines were made from |
| [Natural Earth](https://www.naturalearthdata.com/) | Natural Earth contributors | Public domain | The shapes of the land, in `src/journeys/coast.js` |
| [Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont/), packed by [Fontsource](https://fontsource.org/) 5.3.1 | Braille Institute of America, Inc. | SIL Open Font License 1.1 | Words you need to read |
| [IM Fell English](https://iginomarini.com/), packed by [Fontsource](https://fontsource.org/) 5.3.1 | Igino Marini | SIL Open Font License 1.1 | Titles |
| [Salamander Grand Piano](https://rytmenpinne.wordpress.com/sounds-and-such/salamander-grandpiano/) | Alexander Holm | Public domain since 4 March 2022 (before that, CC BY 3.0) | Four single notes, `src/notes/p*.mp3` |
| VSCO 2 Community Edition, harp | Versilian Studios | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | Five single notes, `src/notes/h*.mp3` |

**What we changed.** The piano and harp notes were made mono, shortened, faded out and saved as MP3. The page plays them at other pitches, through a filter and a room sound.

## The music

The music was written for this project, as code, with the help of an AI model (Claude). It is in `src/score.js` and comes under the same licence as the rest of the code. It is played live from the notes above. There is no recording of any other music in the page. The soft pad and the room sound are worked out by the browser.

## Used to build and test, not inside the page

| What | Who made it | Licence |
| --- | --- | --- |
| [esbuild](https://esbuild.github.io/) 0.28.2 | Evan Wallace | MIT |
| [puppeteer-core](https://pptr.dev/) 26.3.0 | The Chromium Authors | Apache 2.0 |
| [topojson-client](https://github.com/topojson/topojson-client) 3.1.0, only when the coastlines are made again | Michael Bostock | ISC |

These bring a few small packages of their own. Their licences are in `node_modules` after `npm install`.

## If you share a page or change this project

Keep NOTICES.txt with it. The piano and harp notes no longer ask for credit. We name Alexander Holm and Versilian Studios with thanks.
