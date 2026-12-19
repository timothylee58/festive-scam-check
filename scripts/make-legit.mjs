// Draws two fictional genuine delivery messages, used to test for false alarms.
// Run from the project root: node scripts/make-legit.mjs public/samples
import sharp from "sharp";

const W = 750;
const H = 1100;
const LINE = 42;
const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

function wrap(text, width) {
  const lines = [""];
  for (const word of text.split(" ")) {
    const next = `${lines.at(-1)} ${word}`.trim();
    if (next.length > width) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  return lines;
}

async function make(out, sender, message) {
  const lines = wrap(message, 34);
  const body = lines.map((l, i) => `<text x="60" y="${298 + i * LINE}" font-size="30">${escape(l)}</text>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="Arial, DejaVu Sans, sans-serif">
<rect width="${W}" height="${H}" fill="#f2f2f7"/><rect width="${W}" height="170" fill="#fff"/>
<text x="30" y="46" font-size="28" font-weight="bold">9:41</text>
<circle cx="${W / 2}" cy="90" r="40" fill="#9aa0a6"/>
<text x="${W / 2}" y="154" font-size="24" text-anchor="middle">${escape(sender)}</text>
<text x="${W / 2}" y="217" font-size="20" fill="#8e8e93" text-anchor="middle">Text Message · Today 10:02 AM</text>
<rect x="30" y="250" width="600" height="${LINE * lines.length + 40}" rx="36" fill="#e5e5ea"/>${body}</svg>`;
  await sharp(Buffer.from(svg)).png().toFile(out);
}

const dir = process.argv[2] ?? "public/samples";
await make(
  `${dir}/legit-delivery-sms.png`,
  "PosExpres",
  "PosExpres MY: Your parcel MY29384712 from Kedai Buku Ceria is out for delivery today between 2pm and 6pm. No payment is needed. You can track it in the PosExpres app. Do not share your OTP with anyone.",
);
await make(
  `${dir}/legit-pickup-sms.png`,
  "+60 12-000 0000",
  "Hi, this is Amir, your PosExpres rider. I'm outside your block now with your parcel. I'll leave it with the guardhouse if no one is home. Thanks!",
);
