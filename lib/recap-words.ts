/** Wording for the yearly recap, shared by the story and the shared picture. */

const PERSONAS: { genres: string[]; name: string; line: string }[] = [
  {
    genres: ["Хаан хатан", "Язгууртан"],
    name: "Ордны зочин",
    line: "Титэм, явуулга, нууц гэрээ байвал та тэнд байдаг.",
  },
  {
    genres: ["Дахин төрөлт"],
    name: "Хоёр дахь боломж",
    line: "Дахин төрөөд бүхнийг өөрөөр хийх түүхэнд та үргэлж итгэдэг.",
  },
  {
    genres: ["Өөр ертөнц"],
    name: "Ертөнц хоорондын аялагч",
    line: "Нэг ертөнц танд хэзээ ч хангалттай байгаагүй.",
  },
  {
    genres: ["Ид шид", "Шулам", "Чөтгөр"],
    name: "Шулмын шавь",
    line: "Тарни, гэрээ, чөтгөрийн хаан. Та юунаас ч айдаггүй.",
  },
  {
    genres: ["Учир битүүлэг", "Гэмт хэрэг", "Нууцлаг"],
    name: "Шөнийн мөрдөгч",
    line: "Хариуг нь олохгүйгээр та унтаж чаддаггүй.",
  },
  {
    genres: ["Өшөө авалт", "Хорон санаатан"],
    name: "Хорон санаатны талынх",
    line: "Муу дүр болгон цаанаа шалтгаантай гэдгийг та мэднэ.",
  },
  {
    genres: ["Инээдмийн"],
    name: "Инээд хайгч",
    line: "Хамгийн сайхан бүлэг бол чанга инээлгэсэн бүлэг.",
  },
  {
    genres: ["Адал явдалт", "Мурим", "Сэлмийн урлаг"],
    name: "Адал явдал хайгч",
    line: "Тайван бүлэг бол зүгээр л дараагийн тулааны өмнөх амралт.",
  },
  {
    genres: ["Түүхэн"],
    name: "Эрт цагийн аялагч",
    line: "Хуучин цагийн хайр танд илүү ойр санагддаг.",
  },
];

const DEFAULT_PERSONA = {
  name: "Романтик зүрхтэн",
  line: "Эцэст нь хоёулаа хамт байх ёстой. Өөрөөр байж болохгүй.",
};

export function personaFor(genre: string | null) {
  return (
    PERSONAS.find((entry) => genre !== null && entry.genres.includes(genre)) ??
    DEFAULT_PERSONA
  );
}

export function peakIndex(values: number[]): number {
  return values.reduce((best, value, index) => (value > values[best] ? index : best), 0);
}

export function hourLine(hour: number): string {
  if (hour < 5) return "Бүгд унтсан байхад та дараагийн бүлгээ нээж байв.";
  if (hour < 11) return "Та өдрөө мангагаар эхлүүлдэг.";
  if (hour < 17) return "Завсарлага бүр нэг бүлэг.";
  if (hour < 21) return "Ажил, хичээл тарангуут нэг бүлэг.";
  return "Унтахын өмнө ганцхан бүлэг гэж хэлээд л...";
}

/** 20486 → "20,486". */
export function grouped(value: number): string {
  return value.toLocaleString("en-US");
}
