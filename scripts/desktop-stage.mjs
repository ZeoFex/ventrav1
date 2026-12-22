// Prepares a small folder for electron-builder with only the desktop shell.
// The desktop app opens the live site, so it needs none of the web app's
// packages; building from this folder keeps the installer small and stops
// electron-builder from installing the whole project.
//
//   node scripts/desktop-stage.mjs      -> desktop-build/
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, "desktop-build");
const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(path.join(root, "electron"), path.join(out, "electron"), {
  recursive: true,
  filter: (src) => !src.endsWith("prepare-icons.js"),
});
cpSync(path.join(root, "electron-builder.json"), path.join(out, "electron-builder.json"));
writeFileSync(
  path.join(out, "package.json"),
  JSON.stringify(
    {
      name: pkg.name,
      productName: "VentraPOS",
      version: pkg.version,
      description: pkg.description,
      // Shown as the publisher in Windows "Apps", the installer and Linux menus.
      author: { name: "ZeoFex Technologies" },
      homepage: "https://www.ventrapos.com",
      main: "electron/main.js",
      devDependencies: {
        electron: pkg.devDependencies.electron,
        "electron-builder": pkg.devDependencies["electron-builder"],
      },
    },
    null,
    2,
  ) + "\n",
);
console.log(`desktop-build ready (v${pkg.version})`);
