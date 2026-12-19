// OpenNext copies every value in .env files, including .env.local, into the Worker code.
// Empty that file so NEBIUS_API_KEY only ever reaches Cloudflare as a Worker secret.
import { readFileSync, writeFileSync } from "node:fs";

const file = ".open-next/cloudflare/next-env.mjs";
const names = [...readFileSync(file, "utf8").matchAll(/export const (\w+)\s*=/g)].map((m) => m[1]);
if (names.length === 0) throw new Error(`${file} has changed format, so secrets can't be removed safely. Do not deploy.`);
writeFileSync(file, names.map((name) => `export const ${name} = {};`).join("\n") + "\n");
console.log("Removed .env values from the Cloudflare build.");
