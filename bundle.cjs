// Build a single local HTML file with no server or installation requirement.
const { readFileSync, readdirSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");
const read = (name) => readFileSync(join(__dirname, name));
const embed = (name, type) => "data:image/" + type + ";base64," + read("assets/" + name).toString("base64");
const images = {};
const art = readdirSync(join(__dirname, "assets"));
for (const file of art) {
  if (file.endsWith(".webp") && file !== "belfry.webp" && !art.includes(file.slice(0, -5) + "live.webp"))
    images[file.slice(0, -5)] = embed(file, "webp");
}
// The website keeps the playable page in an inert template until Play is selected.
const page = read("index.html").toString();
const game = page.match(/<template\s+id="arcade"\s*>([\s\S]+?)<\/template\s*>/)[1];
const html = (
  page.slice(0, page.indexOf("<title>")) +
  '<title>Belle Bellwether</title><link rel="icon" href="assets/bell.svg" type="image/svg+xml">' +
  game.replace(/<\/style\s*>/, "</style></head><body>") +
  "</body></html>"
)
  .replace("assets/bell.svg", embed("bell.svg", "svg+xml"))
  .replace(/<script\s+src="([\w/]+\.js)"\s*>\s*<\/script\s*>/g, (_, file) => {
    let js = read(file).toString();
    if (file === "art.js") {
      const sources = "<script>const embedded = " + JSON.stringify(images) + ";</script>";
      js = js.replace(/"assets\/"\s*\+\s*name\s*\+\s*"\.webp"/, "embedded[name]");
      return sources + "<script>\n" + js + "\n</script>";
    }
    return "<script>\n" + js + "\n</script>";
  });
if (html.includes("assets/") || /<script\b[^>]*\bsrc=/.test(html)) throw Error("Not all assets were embedded");
const notice = `<!--
Belle Bellwether by steph4n · https://x.com/steph4n
Source: https://github.com/steph4n-gh/belle-bellwether
Art, music, sound effects and game text: Creative Commons Attribution 4.0
https://creativecommons.org/licenses/by/4.0/
The name and logo are reserved as marks of the official game.

Software:
${read("LICENSE").toString().trim()}
-->`;
writeFileSync(join(__dirname, "Belle-Bellwether.html"), html.replace("<head>", "<head>\n" + notice));
