import { t, type Lang, type Strings } from "./i18n";
import type { Season } from "./seasons";

type Headline = { season: string; eyebrow: string; title: string; intro: string };

// Christmas uses the wording in i18n.ts. The other seasons only replace the headline, which the share card also shows.
const HEADLINES: Record<Exclude<Season, "xmas">, Record<Lang, Headline>> = {
  newyear: {
    en: {
      season: "Year-end rewards season",
      eyebrow: "🎆 New Year Scam Check",
      title: "“Your points expire at midnight”? Check it before you tap.",
      intro:
        "Year-end rewards, refunds and prize messages are easy to fake. Upload a screenshot and an AI model tells you if it looks like a scam, and why.",
    },
    ms: {
      season: "Musim ganjaran hujung tahun",
      eyebrow: "🎆 Semak Scam Tahun Baharu",
      title: "“Mata ganjaran tamat tengah malam ini”? Semak dulu sebelum tekan.",
      intro:
        "Mesej ganjaran, bayaran balik dan hadiah hujung tahun mudah dipalsukan. Muat naik tangkapan skrin, dan AI akan beritahu sama ada ia scam, dan kenapa.",
    },
    zh: {
      season: "年终积分季",
      eyebrow: "🎆 新年防诈检查",
      title: "“积分今晚到期”？点开前先查一查。",
      intro: "年底的积分、退款和中奖信息很容易造假。上传截图，AI 会告诉你是否像诈骗，以及原因。",
    },
    id: {
      season: "Musim poin akhir tahun",
      eyebrow: "🎆 Cek Penipuan Tahun Baru",
      title: "“Poin Anda hangus tengah malam ini”? Cek dulu sebelum klik.",
      intro:
        "Pesan tentang poin, refund, dan hadiah akhir tahun mudah dipalsukan. Unggah tangkapan layar, lalu AI memberi tahu apakah ini penipuan, dan alasannya.",
    },
  },
  cny: {
    en: {
      season: "Chinese New Year season",
      eyebrow: "🧧 Chinese New Year Scam Check",
      title: "Got an e-ang pow link? Check it before you open it.",
      intro:
        "Scammers copy the digital red packets that banks and e-wallets send. Upload a screenshot and an AI model tells you if it looks like a scam, and why.",
    },
    ms: {
      season: "Musim Tahun Baru Cina",
      eyebrow: "🧧 Semak Scam Tahun Baru Cina",
      title: "Dapat pautan e-ang pow? Semak dulu sebelum buka.",
      intro:
        "Penipu meniru ang pow digital daripada bank dan e-dompet. Muat naik tangkapan skrin, dan AI akan beritahu sama ada ia scam, dan kenapa.",
    },
    zh: {
      season: "春节期间",
      eyebrow: "🧧 春节防诈检查",
      title: "收到电子红包链接？点开前先查一查。",
      intro: "骗子会模仿银行和电子钱包发送的电子红包。上传截图，AI 会告诉你是否像诈骗，以及原因。",
    },
    id: {
      season: "Musim Imlek",
      eyebrow: "🧧 Cek Penipuan Imlek",
      title: "Dapat tautan angpao digital? Cek dulu sebelum dibuka.",
      intro:
        "Penipu meniru angpao digital dari bank dan dompet digital. Unggah tangkapan layar, lalu AI memberi tahu apakah ini penipuan, dan alasannya.",
    },
  },
};

export function seasonStrings(season: Season, lang: Lang): Strings {
  return season === "xmas" ? t(lang) : { ...t(lang), ...HEADLINES[season][lang] };
}
