/**
 * Baut die PC-Anwendung: Hauptprozess und Preload (esbuild), Oberfläche (Vite).
 * Mit --paket zusätzlich den Windows-Installer (electron-builder, NSIS) – nur unter Windows bzw. in GitHub Actions.
 */
import { execSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build as esbuild } from "esbuild";
import { build as vite } from "vite";

const wurzel = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(wurzel, "dist");
const pkg = JSON.parse(readFileSync(join(wurzel, "package.json"), "utf8"));

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
const gemeinsam = { bundle: true, platform: "node", format: "cjs", target: "node22", sourcemap: false, logLevel: "warning", legalComments: "none" };
await esbuild({ ...gemeinsam, entryPoints: [join(wurzel, "src/main/main.ts")], outfile: join(dist, "main.cjs"), external: ["electron", "better-sqlite3-multiple-ciphers"] });
await esbuild({ ...gemeinsam, entryPoints: [join(wurzel, "src/preload/preload.ts")], outfile: join(dist, "preload.cjs"), external: ["electron"] });
await vite({ configFile: join(wurzel, "vite.config.ts"), logLevel: "warn" });
cpSync(join(wurzel, "build/icon.png"), join(dist, "icon.png"));
console.log("PC-Anwendung gebaut:", dist);

if (process.argv.includes("--paket")) {
  // Eigenes App-Verzeichnis mit npm statt pnpm: electron-builder sammelt so zuverlässig nur die Laufzeit-Abhängigkeit
  const app = join(wurzel, "release/app");
  rmSync(join(wurzel, "release"), { recursive: true, force: true });
  mkdirSync(app, { recursive: true });
  cpSync(dist, join(app, "dist"), { recursive: true });
  writeFileSync(join(app, "package.json"), JSON.stringify({
    name: "polobox-sales-desk", productName: pkg.productName, version: pkg.version, description: pkg.description,
    author: "POLOPLAST (Test – nicht freigegeben)", main: "dist/main.cjs", private: true, dependencies: pkg.dependencies,
  }, null, 2));
  execSync("npm install --omit=dev --no-audit --no-fund --ignore-scripts", { cwd: app, stdio: "inherit" });
  const { build, Platform, Arch } = await import("electron-builder");
  await build({
    projectDir: app,
    targets: Platform.WINDOWS.createTarget("nsis", Arch.x64),
    config: {
      appId: "at.poloplast.polobox-sales-desk",
      productName: pkg.productName,
      electronVersion: pkg.devDependencies.electron,
      directories: { output: join(wurzel, "release/out"), buildResources: join(wurzel, "build") },
      npmRebuild: false, // SQLite liegt als N-API-Binärdatei bei, passt zu jeder Electron-Version
      asar: true,
      asarUnpack: ["**/*.node"],
      files: ["dist/**", "package.json", "node_modules/**",
        "!node_modules/better-sqlite3-multiple-ciphers/{deps,src,docs,benchmark}/**",
        "!node_modules/better-sqlite3-multiple-ciphers/prebuilds/{darwin,linux,linuxmusl,win32-arm64}*"],
      executableName: "POLO-BOX Sales-Desk",
      win: { target: [{ target: "nsis", arch: ["x64"] }], icon: join(wurzel, "build/icon.png") },
      nsis: {
        oneClick: true, perMachine: false, // ohne Adminrechte ins Benutzerprofil
        artifactName: "POLO-BOX-Sales-Desk-Setup-${version}.${ext}",
        shortcutName: "POLO-BOX Sales-Desk", createDesktopShortcut: true, createStartMenuShortcut: true,
        deleteAppDataOnUninstall: false,
      },
      publish: null,
    },
  });
  console.log("Installer:", join(wurzel, "release/out"));
}
