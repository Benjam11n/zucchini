// Downloads Satoshi into both apps. Its license lets us use the font but not
// share the files, so they are not in the repository.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = path.join(import.meta.dirname, "..");
const DESKTOP = path.join(ROOT, "apps/desktop/src/renderer/assets/fonts");
const WEB = path.join(ROOT, "apps/web/public/fonts");

const FONTS = [
  {
    file: "satoshi-400.woff2",
    folders: [DESKTOP, WEB],
    sha256: "50dca57f0b77918e0fb7dac998c3f5ef6b0c2a29657da97658a04f98ac532fc5",
    url: "https://cdn.fontshare.com/wf/TTX2Z3BF3P6Y5BQT3IV2VNOK6FL22KUT/7QYRJOI3JIMYHGY6CH7SOIFRQLZOLNJ6/KFIAZD4RUMEZIYV6FQ3T3GP5PDBDB6JY.woff2",
  },
  {
    file: "satoshi-500.woff2",
    folders: [DESKTOP],
    sha256: "af02a72246f53ad49c44a591921edbd39ec8258a03d8cc2e0532aa1e497e85b4",
    url: "https://cdn.fontshare.com/wf/P2LQKHE6KA6ZP4AAGN72KDWMHH6ZH3TA/ZC32TK2P7FPS5GFTL46EU6KQJA24ZYDB/7AHDUZ4A7LFLVFUIFSARGIWCRQJHISQP.woff2",
  },
  {
    file: "satoshi-700.woff2",
    folders: [DESKTOP, WEB],
    sha256: "353a7fbfb4475f0c31470a7449226006cb64211c71055ca9db860a8acdaa9f68",
    url: "https://cdn.fontshare.com/wf/LAFFD4SDUCDVQEXFPDC7C53EQ4ZELWQI/PXCT3G6LO6ICM5I3NTYENYPWJAECAWDD/GHM6WVH6MILNYOOCXHXB5GTSGNTMGXZR.woff2",
  },
];
const matches = (data, font) =>
  createHash("sha256").update(data).digest("hex") === font.sha256;

const isInstalled = async (target, font) => {
  try {
    return matches(await readFile(target), font);
  } catch {
    return false;
  }
};

const download = async (font) => {
  const response = await fetch(font.url);
  if (!response.ok) {
    throw new Error(`${font.url} answered ${response.status}`);
  }
  const data = Buffer.from(await response.arrayBuffer());
  if (!matches(data, font)) {
    throw new Error(`${font.url} is not the expected ${font.file}`);
  }
  return data;
};

const install = async (font) => {
  const targets = font.folders.map((folder) => path.join(folder, font.file));
  const installed = await Promise.all(
    targets.map((target) => isInstalled(target, font))
  );
  const missing = targets.filter((_, index) => !installed[index]);
  if (missing.length === 0) {
    return;
  }
  const data = await download(font);
  await Promise.all(missing.map((target) => writeFile(target, data)));
};

await Promise.all(
  [DESKTOP, WEB].map((folder) => mkdir(folder, { recursive: true }))
);
await Promise.all(FONTS.map(install));
