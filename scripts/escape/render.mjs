// Bygg med npm run escape:render -- grav. --pakk gjenbruker lokale PNG-filer.
import { spawnSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const rot = fileURLToPath(new URL("../../", import.meta.url));
const [kart, ...valg] = process.argv.slice(2);
if (!["grav", "salen", "huset", "kaffebar"].includes(kart) || valg.some((v) => !["--prove", "--pakk"].includes(v))) {
  throw new Error("Bruk npm run escape:render -- <kart> [--prove] [--pakk]");
}

const prove = valg.includes("--prove");
const ra = resolve(rot, "escape-render", prove ? "prove" : "", prove && kart === "grav" ? "" : kart);
const ut = prove ? join(ra, "pakket") : join(rot, "public", "escape", kart);
const lokal = join(process.env.USERPROFILE ?? "", "tools", "blender", "blender.exe");
const blender = process.env.BLENDER_BIN || (existsSync(lokal) ? lokal : "blender");
const visninger = ["rom", "mork", "apen", "sted-1", "sted-2", "sted-3", "sted-4", "sted-5"];
const sum = { avif: 0, webp: 0 };
const storrelser = [];
const utsnitt = {};
await mkdir(ut, { recursive: true });

// Samme fire snitt som i spillet, satt sammen med korridorer i leseretning.
// Steder, rammer og dørpunkter får nøyaktig samme transformasjon som pikslene.
async function oversikt(mappe) {
  await mkdir(mappe, { recursive: true });
  const w = prove ? 720 : 1800;
  const h = w * 23 / 36;
  const mal = { bredde: w, hoyde: h, steder: {}, dorer: {}, rom: {} };
  const klipp = [];
  const gang = '<path d="M 112,64 H 255 V 173 H 111" fill="none" stroke-linejoin="round"';
  const tre = kart === "huset";
  const kant = tre ? "#a25e31" : "#9c7239";
  const gulv = tre ? "#72422b" : "#4f3a2e";
  const bakgrunn = Buffer.from(`<svg width="${w}" height="${h}" viewBox="0 0 360 230" xmlns="http://www.w3.org/2000/svg">
    ${gang} transform="translate(0 1.5)" stroke="#241a14" stroke-width="12"/>
    ${gang} stroke="${kant}" stroke-width="11"/>${gang} stroke="${gulv}" stroke-width="9"/>
    ${gang} stroke="#ebc592" stroke-dasharray=".65 3.35" stroke-opacity=".58" stroke-width="8"/>
    ${gang} stroke="#201409" stroke-dasharray=".45 3.55" stroke-width="8"/>
    ${gang} stroke="#ffdfa4" stroke-opacity=".13" stroke-width="5"/></svg>`);
  for (const [i, [x, y]] of [[0, 0], [.5, 0], [.5, .5], [0, .5]].entries()) {
    const nr = i + 1;
    const fil = join(ra, i ? String(nr) : "", "rom");
    const data = JSON.parse(await readFile(fil + ".json", "utf8"));
    const plasser = (p) => ({ x: x + p.x / 2, y: y + p.y / 2 });
    for (const [j, p] of Object.entries(data.steder)) mal.steder[nr + "-" + j] = plasser(p);
    mal.dorer[nr] = plasser(data.dorer.inngang);
    mal.rom[nr] = [[0,0], [1,0], [1,1], [0,1]].map(([x,y]) => plasser({ x: .025 + .95*x, y: .04 + .92*y }));
    const input = await sharp(fil + ".png").resize(w / 2, h / 2, { fit: "fill" }).png().toBuffer();
    klipp.push({ input, left: w * x, top: h * y });
  }
  await sharp(bakgrunn).composite(klipp).png().toFile(join(mappe, "kart.png"));
  await writeFile(join(mappe, "kart.json"), JSON.stringify(mal));
}

// Ett Blender-kall per rom holder minnet nede på mindre skjermkort.
for (const rom of [1, 2, 3, 4, 0]) {
  const mappe = rom === 1 ? ra : join(ra, String(rom));
  const prefiks = rom > 1 ? "r" + rom + "-" : "";
  if (!rom && kart !== "grav") await oversikt(mappe);
  else if (!valg.includes("--pakk")) {
    const args = ["-b", "--factory-startup", "--python-exit-code", "1",
      "-P", join(rot, "scripts", "escape", kart + ".py"), "--", "--ut", mappe, "--rom", String(rom)];
    if (prove) args.push("--prove");
    const resultat = spawnSync(blender, args, { stdio: "inherit", cwd: rot });
    if (resultat.error) throw resultat.error;
    if (resultat.status !== 0) throw new Error("Blender ble ikke ferdig");
  }

  const manifest = { kart, rom, bilder: {} };
  const liste = rom === 0 ? ["kart"] : rom === 1 && kart === "grav" ? ["oversikt", ...visninger] : visninger;
  for (const navn of liste) {
    const fil = join(mappe, navn);
    const { bredde, hoyde, ...data } = JSON.parse(await readFile(fil + ".json", "utf8"));
    const original = sharp(fil + ".png");
    const { width, height } = await original.metadata();
    if (width !== bredde || height !== hoyde) throw new Error("Feil dimensjon i " + navn);
    const sted = navn.startsWith("sted-");
    const plasser = !rom
      ? Array.from({ length: 20 }, (_, i) => Math.floor(i / 5 + 1) + "-" + (i % 5 + 1))
      : sted ? [navn.slice(5)] : ["1", "2", "3", "4", "5"];
    for (const p of plasser) {
      const pos = data.steder[p];
      if (!pos || ![pos.x, pos.y].every((v) => v > 0 && v < 1)) throw new Error("Mangler markør " + p + " i " + navn);
    }
    if (!sted && Object.keys(data.dorer).length < (rom ? 2 : 4)) throw new Error("Mangler dør i " + navn);
    if (!rom && Object.values(data.rom).some((ramme) =>
      ramme.some(({ x, y }) => x <= 0 || y <= 0 || x >= 1 || y >= 1)
    )) throw new Error("En romramme går utenfor oversikten");
    const varianter = [];
    for (const tetthet of [1, 2]) {
      // Nærbilder på mobil beholder fine streker og små trykte detaljer.
      const bredde = prove ? width / 2 * tetthet : sted ? (tetthet === 1 ? 768 : 1280) : 756 * tetthet;
      const hoyde = Math.round(bredde * 23 / 36);
      const kilde = original.clone().resize(bredde, hoyde, { fit: "fill" });
      const variant = { bredde, hoyde };
      for (const format of ["avif", "webp"]) {
        const sti = prefiks + navn + "@" + tetthet + "x." + format;
        const kodet = format === "avif"
          ? kilde.clone().avif({ quality: kart === "grav" ? 58 : 62, effort: 3 })
          : kilde.clone().webp({ quality: kart === "grav" ? 82 : 85, effort: 4, smartSubsample: true });
        const { size } = await kodet.toFile(join(ut, sti));
        variant[format] = { sti, byte: size };
        sum[format] += size;
      }
      varianter.push(variant);
      storrelser.push({ navn: prefiks + navn, bredde, hoyde, avif: variant.avif.byte, webp: variant.webp.byte });
    }
    utsnitt[prefiks + navn] = data;
    manifest.bilder[navn] = { ...data, varianter };
  }

  const filnavn = kart !== "grav" ? (rom ? "rom-" + rom : "oversikt") : ["oversikt","forkammeret","sidekammeret","gravkammeret","skattkammeret"][rom];
  await writeFile(join(ut, filnavn + ".json"), JSON.stringify(manifest, null, 2) + "\n");
}
await writeFile(join(ut, "kart.json"), JSON.stringify(utsnitt) + "\n");
console.table(storrelser);
console.log("Byte for alle varianter", sum);
