import type { Lang } from "./i18n";

export type CountryCode = "MY" | "SG" | "ID" | "PH" | "GB" | "US" | "OTHER";

export interface Country {
  code: CountryCode;
  name: string;
  flag: string;
  // Lets the model spot sender numbers from another country. Unset for "Somewhere else".
  callingCode?: string;
  // Fed to the model so it knows which couriers and tricks are common locally.
  patterns: string;
  report: Record<Lang, string>;
}

export const COUNTRIES: Country[] = [
  {
    code: "MY",
    name: "Malaysia",
    flag: "🇲🇾",
    callingCode: "+60",
    patterns:
      "Fake Pos Malaysia/Pos Laju, J&T, Ninja Van, Shopee or Lazada delivery notices; RM1-RM5 'redelivery' or customs fees; fake LHDN/PDRM/bank messages; Touch 'n Go eWallet or Maybank2u login links; Malay or Manglish text.",
    report: {
      en: "Call the National Scam Response Centre at 997 if you already paid, and report the number to your telco.",
      ms: "Hubungi Pusat Respons Scam Kebangsaan (NSRC) di 997 jika anda sudah membayar, dan laporkan nombor itu kepada syarikat telekomunikasi anda.",
      zh: "如果已经付款，请拨打 997 联系国家诈骗应对中心（NSRC），并向你的电信公司举报该号码。",
      id: "Hubungi National Scam Response Centre (NSRC) di 997 jika Anda sudah membayar, dan laporkan nomor itu ke operator seluler Anda.",
    },
  },
  {
    code: "SG",
    name: "Singapore",
    flag: "🇸🇬",
    callingCode: "+65",
    patterns:
      "Fake SingPost, Ninja Van, Qxpress or Shopee notices; small SGD redelivery fees; impersonation of DBS/OCBC/UOB or government (gov.sg) without the official 'gov.sg' sender ID; Singpass login links.",
    report: {
      en: "Call the ScamShield Helpline at 1799, or report it in the ScamShield app.",
      ms: "Hubungi Talian Bantuan ScamShield di 1799, atau laporkan melalui aplikasi ScamShield.",
      zh: "拨打 ScamShield 热线 1799，或在 ScamShield 应用中举报。",
      id: "Hubungi ScamShield Helpline di 1799, atau laporkan lewat aplikasi ScamShield.",
    },
  },
  {
    code: "ID",
    name: "Indonesia",
    flag: "🇮🇩",
    callingCode: "+62",
    patterns:
      "Fake J&T, JNE, SiCepat or Pos Indonesia resi/paket notices; APK file attachments ('Lihat Foto Paket.apk'); fake BCA/BRI/Mandiri or e-wallet (DANA, OVO, GoPay) links; Bahasa Indonesia text.",
    report: {
      en: "Report the number at aduannomor.id and tell your bank right away if you shared any details.",
      ms: "Laporkan nombor itu di aduannomor.id dan maklumkan bank anda segera jika anda telah berkongsi sebarang maklumat.",
      zh: "在 aduannomor.id 举报该号码；如果已透露任何信息，请立即通知你的银行。",
      id: "Laporkan nomor itu di aduannomor.id dan segera hubungi bank Anda jika Anda sudah membagikan data apa pun.",
    },
  },
  {
    code: "PH",
    name: "Philippines",
    flag: "🇵🇭",
    callingCode: "+63",
    patterns:
      "Fake LBC, J&T, PHLPost or Shopee notices; small PHP redelivery fees; GCash or Maya OTP requests; fake prize or 'ayuda' messages; Filipino or Taglish text.",
    report: {
      en: "Call the CICC hotline 1326 and report the SIM to your network.",
      ms: "Hubungi talian CICC di 1326 dan laporkan SIM itu kepada syarikat telekomunikasi anda.",
      zh: "拨打 CICC 热线 1326，并向你的电信公司举报该 SIM 卡。",
      id: "Hubungi hotline CICC di 1326 dan laporkan SIM itu ke operator seluler Anda.",
    },
  },
  {
    code: "GB",
    name: "United Kingdom",
    flag: "🇬🇧",
    callingCode: "+44",
    patterns:
      "Fake Royal Mail, Evri, DPD or DHL 'missed delivery' texts with a small fee; HMRC tax refund texts; fake bank 'new payee' alerts; gift card requests from a 'boss' or 'family member'.",
    report: {
      en: "Forward the text to 7726 (free) and report it to Action Fraud.",
      ms: "Majukan SMS itu ke 7726 (percuma) dan laporkan kepada Action Fraud.",
      zh: "将短信转发至 7726（免费），并向 Action Fraud 举报。",
      id: "Teruskan SMS itu ke 7726 (gratis) dan laporkan ke Action Fraud.",
    },
  },
  {
    code: "US",
    name: "United States",
    flag: "🇺🇸",
    callingCode: "+1",
    patterns:
      "Fake USPS, UPS, FedEx or Amazon delivery texts; unpaid toll texts; gift card payment requests; fake bank fraud alerts; 'Hi Mom/Dad, new number' texts.",
    report: {
      en: "Forward the text to 7726 and report it at reportfraud.ftc.gov.",
      ms: "Majukan SMS itu ke 7726 dan laporkan di reportfraud.ftc.gov.",
      zh: "将短信转发至 7726，并在 reportfraud.ftc.gov 举报。",
      id: "Teruskan SMS itu ke 7726 dan laporkan di reportfraud.ftc.gov.",
    },
  },
  {
    code: "OTHER",
    name: "Somewhere else",
    flag: "🌍",
    patterns: "Fake courier redelivery fees, gift card requests, bank login links and urgent threats are common everywhere.",
    report: {
      en: "Don't click the link. Contact the company using its official app or website, and report the number to your network.",
      ms: "Jangan klik pautan itu. Hubungi syarikat berkenaan melalui aplikasi atau laman web rasminya, dan laporkan nombor itu kepada syarikat telekomunikasi anda.",
      zh: "不要点击链接。请通过官方应用或网站联系该公司，并向你的电信公司举报该号码。",
      id: "Jangan klik tautannya. Hubungi perusahaan tersebut lewat aplikasi atau situs resminya, dan laporkan nomor itu ke operator seluler Anda.",
    },
  },
];

export const findCountry = (code: string | null | undefined): Country =>
  COUNTRIES.find((c) => c.code === code) ?? COUNTRIES[COUNTRIES.length - 1];
