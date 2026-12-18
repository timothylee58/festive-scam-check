export type CountryCode = "MY" | "SG" | "ID" | "PH" | "GB" | "US" | "OTHER";

export interface Country {
  code: CountryCode;
  name: string;
  flag: string;
  // Fed to the model so it knows which couriers and tricks are common locally.
  patterns: string;
  report: string;
}

export const COUNTRIES: Country[] = [
  {
    code: "MY",
    name: "Malaysia",
    flag: "🇲🇾",
    patterns:
      "Fake Pos Malaysia/Pos Laju, J&T, Ninja Van, Shopee or Lazada delivery notices; RM1-RM5 'redelivery' or customs fees; fake LHDN/PDRM/bank messages; Touch 'n Go eWallet or Maybank2u login links; Malay or Manglish text.",
    report: "Call the National Scam Response Centre at 997 if you already paid, and report the number to your telco.",
  },
  {
    code: "SG",
    name: "Singapore",
    flag: "🇸🇬",
    patterns:
      "Fake SingPost, Ninja Van, Qxpress or Shopee notices; small SGD redelivery fees; impersonation of DBS/OCBC/UOB or government (gov.sg) without the official 'gov.sg' sender ID; Singpass login links.",
    report: "Call the ScamShield Helpline at 1799, or report it in the ScamShield app.",
  },
  {
    code: "ID",
    name: "Indonesia",
    flag: "🇮🇩",
    patterns:
      "Fake J&T, JNE, SiCepat or Pos Indonesia resi/paket notices; APK file attachments ('Lihat Foto Paket.apk'); fake BCA/BRI/Mandiri or e-wallet (DANA, OVO, GoPay) links; Bahasa Indonesia text.",
    report: "Report the number at aduannomor.id and tell your bank right away if you shared any details.",
  },
  {
    code: "PH",
    name: "Philippines",
    flag: "🇵🇭",
    patterns:
      "Fake LBC, J&T, PHLPost or Shopee notices; small PHP redelivery fees; GCash or Maya OTP requests; fake prize or 'ayuda' messages; Filipino or Taglish text.",
    report: "Call the CICC hotline 1326 and report the SIM to your network.",
  },
  {
    code: "GB",
    name: "United Kingdom",
    flag: "🇬🇧",
    patterns:
      "Fake Royal Mail, Evri, DPD or DHL 'missed delivery' texts with a small fee; HMRC tax refund texts; fake bank 'new payee' alerts; gift card requests from a 'boss' or 'family member'.",
    report: "Forward the text to 7726 (free) and report it to Action Fraud.",
  },
  {
    code: "US",
    name: "United States",
    flag: "🇺🇸",
    patterns:
      "Fake USPS, UPS, FedEx or Amazon delivery texts; unpaid toll texts; gift card payment requests; fake bank fraud alerts; 'Hi Mom/Dad, new number' texts.",
    report: "Forward the text to 7726 and report it at reportfraud.ftc.gov.",
  },
  {
    code: "OTHER",
    name: "Somewhere else",
    flag: "🌍",
    patterns: "Fake courier redelivery fees, gift card requests, bank login links and urgent threats are common everywhere.",
    report: "Don't click the link. Contact the company using its official app or website, and report the number to your network.",
  },
];

export const findCountry = (code: string | null | undefined): Country =>
  COUNTRIES.find((c) => c.code === code) ?? COUNTRIES[COUNTRIES.length - 1];
