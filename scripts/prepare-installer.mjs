import { copyFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";

const filename = "SoundiSetup-7.0.exe";
const source = resolve(process.argv[2] || `../dist/${filename}`);
const folder = resolve("public/downloads");
await mkdir(folder, { recursive: true });
await copyFile(source, resolve(folder, filename));
console.log(`Prepared public/downloads/${filename}`);
