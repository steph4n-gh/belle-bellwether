# Contributing to Belle Bellwether

Open [index.html](index.html) in a browser and choose **Play now**. You can edit the files and reload without installing packages. Changes in a local copy use that browser’s local save. To preserve an existing run, try a separate browser profile.

| If you want to change | Start with |
| --- | --- |
| Jump timing, movement, shooting or damage | [game.js](game.js) |
| Stage routes, pickups and race layouts | [levels.js](levels.js) |
| Bells, secret rooms and changing scenery | [bells.js](bells.js), [vaults.js](vaults.js), [living.js](living.js) |
| Sprites and drawing | [art.js](art.js), [world.js](world.js), [art notes](ART.md) |
| Input, menus and the Bell Tower | [ui.js](ui.js), [tower.js](tower.js) |
| Music or effects | [audio.js](audio.js) and [sound](sound/) |
| The website and manual | [index.html](index.html), [manual.html](manual.html), [site](site/) |

## Check a change

Use a current Node.js release. No npm install is required.

```sh
node tests/campaign.cjs
node bundle.cjs
```

The first command plays through the campaign, secret rooms, races and Boss Rush with all 30 Belles. The second creates `Belle-Bellwether.html` for an offline test. After a physics or race layout change, regenerate the opponents with `node tests/campaign.cjs --rivals` before running the checks. See the [build instructions](README.md#editable-version) for audio and print tools.

## Send a fix

[Report a bug](https://github.com/steph4n-gh/belle-bellwether/issues/new) with the stage, Belle, browser, control scheme and steps to reproduce it. For a pull request, describe the change and how you tried it. A short clip helps with movement or animation changes. Keep generated downloads out of the commit.

Submit work you have permission to share under the [project licenses](CREDITS.md). Include the origin of new artwork, audio or fonts and any required notices. Use a distinct identity for an independently published fork.
