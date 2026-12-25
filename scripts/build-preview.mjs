// Builds preview/axion-preview.html from the source, with one copy of three.js
import { readFileSync, writeFileSync } from "node:fs";
import * as esbuild from "esbuild";

// The hero keeps its built-in shapes in the single-file preview, as before
const builtInHero = {
  name: "hero",
  setup: (b) =>
    b.onLoad({ filter: /component-data\.js$/ }, (a) => ({
      contents: readFileSync(a.path, "utf8").replace(/, url: '[^']*'/g, ""),
      loader: "js",
    })),
};
const b64 = (path, type) =>
  `data:${type};base64,${readFileSync(path).toString("base64")}`;
const out = await esbuild.build({
  entryPoints: ["src/js/main.js"],
  bundle: true,
  minify: true,
  format: "iife",
  write: false,
  outdir: "out",
  plugins: [builtInHero],
  loader: { ".jpg": "dataurl", ".webp": "dataurl" },
});
const file = (ext) => out.outputFiles.find((f) => f.path.endsWith(ext)).text;
const names = [
  "housing",
  "input-shaft",
  "gear-assembly",
  "mounting-plate",
  "bearing",
  "retaining-ring",
];
const models = Object.fromEntries(
  names.map((n) => [n, b64(`public/models/${n}.glb`, "model/gltf-binary")]),
);
const js =
  `window.PART_MODELS=${JSON.stringify(models)};\n${file(".js")}`.replace(
    /<\/script/g,
    "<\\/script",
  );

const html = readFileSync("index.html", "utf8")
  .replace(/<script\b[^>]*main\.js[^>]*>\s*<\/script>/, "")
  .replace(/\.\/src\/assets\/parts\/([\w-]+)\.webp/g, (m, n) =>
    b64(`src/assets/parts/${n}.webp`, "image/webp"),
  )
  .replace("</head>", () => `<style>\n${file(".css")}</style>\n</head>`)
  .replace("</body>", () => `<script type="module">\n${js}</script>\n</body>`);
writeFileSync("preview/axion-preview.html", html);
