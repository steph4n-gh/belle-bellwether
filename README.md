<h1 align="center">
  <a href="https://steph4n-gh.github.io/belle-bellwether/"><img src="assets/logo.webp" width="420" alt="Belle Bellwether"></a>
</h1>

<p align="center">
  <b><a href="https://steph4n-gh.github.io/belle-bellwether/#play">Play now</a></b> ·
  <a href="https://steph4n-gh.github.io/belle-bellwether/">Official site</a> ·
  <a href="https://steph4n-gh.github.io/belle-bellwether/site/trailer.mp4">Watch the trailer</a> ·
  <a href="https://steph4n-gh.github.io/belle-bellwether/manual.html">Player’s manual</a> ·
  <a href="https://github.com/steph4n-gh/belle-bellwether/releases/latest">Downloads</a>
</p>

The Hush King stole the valley’s song. He missed one bell.

**Belle Bellwether** is a 2D run-and-gun platformer by [steph4n](https://x.com/steph4n) ([steph4n-gh](https://github.com/steph4n-gh)). Pick three Belles, switch between them mid-jump and ring the world back to life. Every stage hides a room where the bells move the scenery.

[![Belle and her partners racing through Morning Glory](Preview.webp)](https://steph4n-gh.github.io/belle-bellwether/#play)

## Try it

- **[Start the campaign](https://steph4n-gh.github.io/belle-bellwether/#play).** Hold **D + J** to run and fire. Double-tap **Space** to jump twice, dash with **K** and ring with **L**. Hit **Q** for auto fire. Gamepads and touch work too.
- **[Find the first secret](https://steph4n-gh.github.io/belle-bellwether/#stage-1).** Shoot the Apple bell above the first arch in Morning Glory. Press **Down** beneath it. Bring the crown back and look up.
- **[Try all 30 Belles](https://steph4n-gh.github.io/belle-bellwether/#belles).** Take a trio into Soundcheck. Switch with **R** or **T** while holding fire.
- **[Play the Bell Tower](https://steph4n-gh.github.io/belle-bellwether/#tower).** Play 56 instruments, loop a phrase or set your own checkpoint chime.

There are 12 stages across four worlds, 12 secret rooms, four races, Boss Rush and Bell Run. See the [field guide](GUIDE.md) for moves, hidden bells, routes and printable extras.

## Take it offline

[Download the standalone game](https://github.com/steph4n-gh/belle-bellwether/releases/download/v1.0.0/Belle-Bellwether.html) and open the HTML file in a browser. All levels, music and effects are included. Progress stays in your browser, so moving between the site and a downloaded file can start a separate save.

The [Complete Edition](https://github.com/steph4n-gh/belle-bellwether/releases/download/v1.0.0/Belle-Bellwether-Complete.zip) also includes the 56-page manual, original art, 19 songs, 56 WAVs, six videos, printable packaging and stickers. Extract it and open **Start Here.txt**.

## Editable version

Clone or extract this repository and open `index.html`. Choose **Play now**, edit the JavaScript and reload. The game and site work without a server or package installation. The large downloads come from [GitHub Releases](https://github.com/steph4n-gh/belle-bellwether/releases).

Run the campaign tests and build a standalone copy from the project root with Node.js.

```sh
node tests/campaign.cjs
node bundle.cjs
```

The tests play through all 12 stages, races and Boss Rush with every Belle. They also check the 360 character and secret room combinations, the 72 outdoor decks and the 6,000 ordered trios in Soundcheck. The build writes `Belle-Bellwether.html`.

See [Contributing](CONTRIBUTING.md) for a map of the code and [Art notes](ART.md) for the images and generation prompts.

<details>
<summary>Rebuild the music, print kit and offline website</summary>

The audio tools use Python 3, NumPy, SciPy and FFmpeg. To change the music or effects, edit [sound](sound/) and run `python3 sound/album.py` or `python3 sound/effects.py`. This replaces the corresponding audio bank. Run `node bundle.cjs` again to include your changes.

The downloads use the bundled audio banks. The print shop needs Python 3 with ReportLab, Pillow with WebP support, pypdf, FFmpeg, pdftoppm and cwebp. After building the standalone game, run these commands from the project root.

```sh
python3 sound/package.py
python3 print/edition.py
python3 print/release.py dist
```

The last command writes the art pack, Complete Edition and a self-contained website in `dist/Belle-Bellwether-Website.zip`. Omit `dist` if you only need the player downloads. The website archive uses local download links. The packager uses videos from `site/` unless higher-bitrate copies of the same names are present in `masters/`.

GitHub Pages serves the root of `main` with `.nojekyll`. The published pages link to versioned GitHub Release assets. When publishing a new version, update the download links and file sizes in the site, manual and guides.

</details>

## Credits and licensing

- **Code, level data and tools** use the [MIT License](LICENSE).
- **Original art, music, effects and other creative content** use [CC BY 4.0](LICENSE-ASSETS.txt). Credit steph4n and identify your changes.
- **Rubik** is distributed under the [SIL Open Font License](site/Rubik-LICENSE.txt).

The **Belle Bellwether** name and logo identify the official game. Trademark rights are reserved by steph4n. You can make and sell forks. Give your release its own identity and make its origin clear. See [credits, attribution examples and brand guidance](CREDITS.md) for details, including how AI tools were used.
