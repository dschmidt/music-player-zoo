import { chromium } from "playwright";
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";

const PORT = process.env.HTTP_PORT || "8380";
const ALBUM = process.env.SHOT_ALBUM || "Super Eurobit 1";
const ARTIST = process.env.SHOT_ARTIST || "Rainbowdragoneyes";
const ONLY = process.env.SHOT_ONLY ? process.env.SHOT_ONLY.split(",") : null;
const OUT = new URL("./", import.meta.url).pathname;
const VIEWPORT = { width: 1440, height: 900 };

const host = (name) => `http://${name}.localhost:${PORT}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function subsonic(base, endpoint, params = {}) {
  const q = new URLSearchParams({ u: "admin", p: "admin", v: "1.16.1", c: "zoo", f: "json", ...params });
  const res = await fetch(`${base}/rest/${endpoint}?${q}`);
  return (await res.json())["subsonic-response"];
}

async function ids(base) {
  const r = await subsonic(base, "search3", { query: ALBUM, albumCount: 20, artistCount: 0, songCount: 0 });
  const album = r.searchResult3.album.find((a) => a.name === ALBUM && a.artist === ARTIST);
  if (!album) throw new Error(`album "${ALBUM}" by "${ARTIST}" not found on ${base}`);
  return { album: album.id, artist: album.artistId };
}

const numeric = (id) => String(id).replace(/^\D+-/, "");

async function settle(page, ms = 1500) {
  await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
  await sleep(ms);
}

async function fillLogin(page, { user, password, submit }) {
  await page.locator(user).first().fill("admin");
  await page.locator(password).first().fill("admin");
  if (submit) await page.locator(submit).first().click();
  else await page.locator(password).first().press("Enter");
  await settle(page, 2500);
}

async function clickPlay(page, selector, options = {}) {
  await page.locator(selector).first().click({ timeout: 10000, ...options });
  await sleep(4000);
}

async function reveal(page, selector) {
  for (let i = 0; i < 30 && !(await page.locator(selector).count()); i++) {
    await page.evaluate(() => {
      for (const el of [document.scrollingElement, document.querySelector("#app-content")]) el?.scrollBy(0, 3000);
    });
    await sleep(300);
  }
  await page.locator(selector).first().evaluate((el) => el.scrollIntoView({ block: "start" }));
  await sleep(1000);
}

async function ncMusic(shot, page, base) {
  const { album, artist } = await ids(`${base}/index.php/apps/music/subsonic`);
  await ocLogin(page, base);
  await shot("home", `${base}/index.php/apps/music/#/`);
  await reveal(page, `#artist-${numeric(artist)}`);
  await shot("artist");
  await reveal(page, `#album-${numeric(album)}`);
  await shot("album");
  await clickPlay(page, `#album-${numeric(album)} .albumart`, { force: true });
  await shot("playing");
}

async function ocLogin(page, base) {
  await page.goto(`${base}/login`);
  await fillLogin(page, { user: "#user", password: "#password", submit: "[type=submit]" });
  await page.keyboard.press("Escape");
}

const navidrome = host("navidrome");

const apps = [
  {
    id: "navidrome",
    name: "Navidrome",
    async run(shot, page) {
      const { album, artist } = await ids(navidrome);
      await page.goto(`${navidrome}/app/#/login`);
      await fillLogin(page, { user: "input[name=username]", password: "input[name=password]" });
      await shot("home", `${navidrome}/app/#/album/recentlyAdded`);
      await shot("artists", `${navidrome}/app/#/artist`);
      await shot("artist", `${navidrome}/app/#/artist/${artist}/show`);
      await shot("album", `${navidrome}/app/#/album/${album}/show`);
      await clickPlay(page, "[aria-label='Play'], button:has(svg[data-testid=PlayArrowIcon])");
      await shot("playing");
    },
  },
  {
    id: "nextcloud-music",
    name: "Nextcloud Music",
    run: (shot, page) => ncMusic(shot, page, host("nextcloud")),
  },
  {
    id: "nextcloud-audioplayer",
    name: "Nextcloud Audio Player",
    async run(shot, page) {
      const base = host("nextcloud");
      await ocLogin(page, base);
      await shot("home", `${base}/index.php/apps/audioplayer/`);
    },
  },
  {
    id: "owncloud-music",
    name: "ownCloud Music",
    run: (shot, page) => ncMusic(shot, page, host("owncloud")),
  },
  {
    id: "aonsoku",
    name: "Aonsoku",
    async run(shot, page) {
      const { album, artist } = await ids(navidrome);
      const base = host("aonsoku");
      await shot("home", `${base}/#/`);
      await shot("albums", `${base}/#/library/albums`);
      await shot("artist", `${base}/#/library/artists/${artist}`);
      await shot("album", `${base}/#/library/albums/${album}`);
      await clickPlay(page, "button.rounded-full.w-14.h-14");
      await shot("playing");
    },
  },
  {
    id: "feishin",
    name: "Feishin",
    async run(shot, page) {
      const { album, artist } = await ids(navidrome);
      const base = host("feishin");
      await page.goto(`${base}/`);
      await settle(page, 3000);
      await page.getByRole("button", { name: "Dismiss" }).click({ timeout: 10000 }).catch(() => {});
      await sleep(1000);
      await fillLogin(page, { user: "input:not([type=password]):not([type=hidden]):visible", password: "input[type=password]:visible" });
      await sleep(6000);
      await shot("home", `${base}/#/`);
      await shot("albums", `${base}/#/library/albums`);
      await shot("artist", `${base}/#/library/album-artists/${artist}`);
      await shot("album", `${base}/#/library/albums/${album}`);
      await clickPlay(page, "button[class*=play-button-module]:visible");
      await shot("playing");
    },
  },
  {
    id: "airsonic-refix",
    name: "airsonic-refix",
    async run(shot, page) {
      const { album, artist } = await ids(navidrome);
      const base = host("refix");
      await page.goto(`${base}/login`);
      await settle(page);
      await fillLogin(page, { user: "input[name=username], #username, input[type=text]", password: "input[type=password]" });
      await shot("home", `${base}/`);
      await shot("albums", `${base}/albums`);
      await shot("artist", `${base}/artists/id/${artist}`);
      await shot("album", `${base}/albums/id/${album}`);
      await clickPlay(page, "main button:has-text('Play')");
      await shot("playing");
    },
  },
  {
    id: "airdrome",
    name: "Airdrome",
    async run(shot, page) {
      const { album, artist } = await ids(navidrome);
      const base = host("airdrome");
      await page.goto(`${base}/login`);
      await settle(page);
      await fillLogin(page, { user: "input[type=text]", password: "input[type=password]" });
      await shot("home", `${base}/`);
      await shot("albums", `${base}/albums`);
      await shot("artist", `${base}/artists/id/${artist}`);
      await shot("album", `${base}/albums/id/${album}`);
      await clickPlay(page, "[title='Album Play']");
      await shot("playing");
    },
  },
  {
    id: "mist",
    name: "Mist",
    async run(shot, page) {
      const base = host("mist");
      await page.goto(`${base}/login`);
      await settle(page);
      await fillLogin(page, { user: "input[autocomplete=username]", password: "input[type=password]" });
      await shot("home", `${base}/app/home`);
      await page.getByText(ALBUM, { exact: true }).first().click();
      await settle(page);
      await shot("album");
      await clickPlay(page, "main [title=Play], main button[aria-label*=Play]");
      await shot("playing");
      await page.getByText(ARTIST, { exact: true }).first().click();
      await settle(page);
      await shot("artist");
    },
  },
  {
    id: "tinysub",
    name: "tinysub",
    async run(shot, page) {
      const base = host("tinysub");
      await page.goto(`${base}/`);
      await settle(page);
      await page.getByRole("button", { name: "Login" }).click();
      await settle(page, 3000);
      await shot("home");
      await page.getByRole("button", { name: ARTIST, exact: true }).click();
      await settle(page);
      await page.getByRole("button", { name: new RegExp(`^${ALBUM}`) }).first().click();
      await settle(page);
      await shot("album");
      await clickPlay(page, "[title=Play]");
      await shot("playing");
    },
  },
  {
    id: "ampcast",
    name: "ampcast",
    async run(shot, page) {
      const base = host("ampcast");
      await page.goto(`${base}/`);
      await settle(page, 5000);
      await shot("home");
    },
  },
];

const VIEWS = ["home", "albums", "artists", "artist", "album", "playing"];

async function writeGallery() {
  const rows = [];
  for (const app of apps) {
    const files = new Set(await readdir(`${OUT}${app.id}`).catch(() => []));
    const cells = VIEWS.map((v) =>
      files.has(`${v}.png`)
        ? `<a href="screenshots/${app.id}/${v}.png"><img src="screenshots/${app.id}/${v}.png" width="160"></a>`
        : "",
    );
    rows.push(`| <a id="${app.id}"></a>**${app.name}** | ${cells.join(" | ")} |`);
  }
  const md = [
    "# Gallery",
    "",
    `Generated by \`./zoo screenshots\` at ${VIEWPORT.width}x${VIEWPORT.height}, dark color scheme, album "${ALBUM}" by ${ARTIST}. Click an image for full size.`,
    "",
    `| | ${VIEWS.join(" | ")} |`,
    `| --- | ${VIEWS.map(() => "---").join(" | ")} |`,
    ...rows,
    "",
  ].join("\n");
  await writeFile(new URL("../GALLERY.md", import.meta.url), md);
}

if (process.env.SHOT_GALLERY_ONLY) {
  await writeGallery();
  process.exit(0);
}

const browser = await chromium.launch({
  args: ["--autoplay-policy=no-user-gesture-required", "--host-resolver-rules=MAP *.localhost caddy"],
});
let failed = 0;

for (const app of apps) {
  if (ONLY && !ONLY.includes(app.id)) continue;
  const dir = `${OUT}${app.id}`;
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  const context = await browser.newContext({ viewport: VIEWPORT, colorScheme: "dark" });
  const page = await context.newPage();
  const shot = async (name, url) => {
    if (url) {
      await page.goto(url);
      await settle(page);
    }
    await page.screenshot({ path: `${dir}/${name}.png` });
    console.log(`  ${app.id}/${name}.png`);
  };
  console.log(app.name);
  try {
    await app.run(shot, page);
  } catch (err) {
    failed++;
    console.error(`  failed: ${err.message.split("\n").slice(0, 8).join("\n    ")}`);
    await page.screenshot({ path: `${dir}/_error.png` }).catch(() => {});
  }
  await context.close();
}

await browser.close();
await writeGallery();
process.exit(failed ? 1 : 0);
