import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Нууцлалын бодлого — ЮҮМЭ Орчуулагч",
  description:
    "ЮҮМЭ Орчуулагч (yumemanga.mn) ямар мэдээлэл цуглуулж, хэрхэн ашиглаж, хэрхэн устгадаг тухай.",
};

const INSTAGRAM_HANDLE = "yume_orchuulagch";
const UPDATED = "2026 оны 12-р сарын 13";

const STYLES = `
.yume-privacy {
  min-height: 100vh; padding: 40px 16px 72px;
  color: var(--home-plum);
  font-size: 15px; line-height: 1.75;
}
.yume-privacy .yp-wrap { max-width: 760px; margin: 0 auto; display: grid; gap: 22px; }
.yume-privacy .yp-back {
  display: inline-flex; align-items: center; gap: 6px; width: fit-content;
  font-size: 12px; letter-spacing: 0.16em; text-transform: uppercase;
  color: var(--home-plum-soft); text-decoration: none;
  transition: color 0.2s;
}
.yume-privacy .yp-back:hover { color: var(--home-rose-deep); }
.yume-privacy h1 { margin: 0; font-size: 32px; line-height: 1.2; font-weight: 700; color: var(--home-plum); }
.yume-privacy .yp-updated { margin: 6px 0 0; font-size: 13px; color: var(--home-plum-soft); }
.yume-privacy section {
  border-radius: 20px; padding: 20px 22px;
  background: color-mix(in srgb, var(--home-paper) 92%, transparent);
  border: 1px solid var(--home-line);
  box-shadow: 0 16px 36px -28px var(--home-shadow-strong);
}
.yume-privacy h2 { margin: 0 0 8px; font-size: 18px; font-weight: 600; color: var(--home-rose-deep); }
.yume-privacy p { margin: 0 0 10px; }
.yume-privacy p:last-child { margin-bottom: 0; }
.yume-privacy ul { margin: 0; padding-left: 20px; display: grid; gap: 6px; }
.yume-privacy a { color: var(--home-rose-deep); text-underline-offset: 3px; }
.yume-privacy strong { color: var(--home-plum); font-weight: 600; }
`;

/**
 * Public privacy policy. Meta requires a privacy policy URL, and a data
 * deletion URL (#delete below), before a Facebook Login app can go Live.
 * Keep it true to what the code does: lib/auth, lib/reading-access, the Clerk
 * webhook and the subscribe flow.
 */
export default function PrivacyPage() {
  return (
    <main className="yume-surface yume-privacy">
      <style>{STYLES}</style>
      <div className="yp-wrap">
        <Link href="/" className="yp-back">
          <ArrowLeft size={15} />
          Нүүр хуудас руу буцах
        </Link>

        <header>
          <h1>Нууцлалын бодлого</h1>
          <p className="yp-updated">Сүүлд шинэчилсэн: {UPDATED}</p>
        </header>

        <section>
          <h2>Бид хэн бэ</h2>
          <p>
            ЮҮМЭ Орчуулагч (yumemanga.mn) нь Монгол хэл дээрх манга, манхва
            унших сайт юм. Энэхүү бодлого нь сайтыг ашиглах үед бид ямар
            мэдээлэл цуглуулж, хэрхэн ашиглаж, хадгалж, устгадгийг тайлбарлана.
          </p>
          <p>
            Асуулт, хүсэлтээ Instagram-аар илгээнэ үү:{" "}
            <a href={`https://instagram.com/${INSTAGRAM_HANDLE}`} target="_blank" rel="noreferrer">
              @{INSTAGRAM_HANDLE}
            </a>
          </p>
        </section>

        <section>
          <h2>Бидний цуглуулдаг мэдээлэл</h2>
          <ul>
            <li>
              <strong>Бүртгэлийн мэдээлэл:</strong> имэйл хаяг, хэрэглэгчийн нэр,
              профайл зураг. Google эсвэл Facebook-ээр нэвтэрвэл тухайн үйлчилгээ
              таны имэйл, нэр, профайл зургийг бидэнд дамжуулна. Таны Google,
              Facebook-ийн нууц үгийг бид хэзээ ч харахгүй.
            </li>
            <li>
              <strong>Уншлагын мэдээлэл:</strong> уншсан бүлгүүд, уншлагын явц,
              хадгалсан цувралууд, өгсөн үнэлгээ, бичсэн сэтгэгдэл, авсан шагнал.
            </li>
            <li>
              <strong>Эрх, төлбөрийн мэдээлэл:</strong> авсан багц, үнийн дүн,
              эрхийн хугацаа. Банкны картын болон дансны мэдээллийг сайт
              хадгалдаггүй.
            </li>
            <li>
              <strong>IP хаяг:</strong> өдөр бүрийн үнэгүй бүлгийн хязгаарыг
              урвуулан ашиглахаас сэргийлэхийн тулд IP хаягийг шууд биш,
              нууцалсан (hash) хэлбэрээр хадгална.
            </li>
            <li>
              <strong>Таны төхөөрөмж дээр:</strong> нэвтрэлтийн cookie болон
              сонгосон загвар, уншигчийн горим зэрэг тохиргоог браузерт тань
              хадгална.
            </li>
          </ul>
        </section>

        <section>
          <h2>Мэдээллийг хэрхэн ашигладаг</h2>
          <ul>
            <li>Бүртгэлд тань нэвтрүүлж, уншлагын явцыг тань хадгалах.</li>
            <li>Өдрийн үнэгүй бүлэг болон төлбөртэй эрхийг тань тооцох.</li>
            <li>Сэтгэгдэл, үнэлгээг харуулж, дүрэм зөрчсөнийг хянах.</li>
            <li>Шинэ бүлэг, мэдээ, шагналын тухай сайт дээр мэдэгдэх.</li>
          </ul>
          <p>Бид таны хувийн мэдээллийг бусдад худалдахгүй.</p>
        </section>

        <section>
          <h2>Бидний ашигладаг үйлчилгээнүүд</h2>
          <p>Сайтыг ажиллуулахад дараах үйлчилгээнүүд таны мэдээллийг боловсруулна:</p>
          <ul>
            <li><strong>Clerk</strong> — бүртгэл, нэвтрэлт</li>
            <li><strong>Vercel</strong> — сайтын сервер</li>
            <li><strong>Neon</strong> — өгөгдлийн сан</li>
            <li><strong>Cloudflare R2</strong> — манга, профайлын зураг</li>
            <li><strong>Google, Facebook</strong> — тэдгээрээр нэвтэрвэл</li>
          </ul>
        </section>

        <section id="delete">
          <h2>Мэдээллээ устгуулах</h2>
          <p>
            Бүртгэл болон түүнтэй холбоотой мэдээллээ устгуулах бол Instagram-аар{" "}
            <a href={`https://instagram.com/${INSTAGRAM_HANDLE}`} target="_blank" rel="noreferrer">
              @{INSTAGRAM_HANDLE}
            </a>{" "}
            хаягт бүртгэлтэй имэйл хаягаа бичээд хүсэлт илгээнэ үү. Бид бүртгэл,
            уншлагын явц, хадгалсан цуврал, сэтгэгдлийг тань устгаад хариу
            мэдэгдэнэ.
          </p>
          <p>
            Төлбөр, эрхийн түүхийг (багц, дүн, огноо) тооцооны зорилгоор
            хадгалж болно.
          </p>
          <p>
            Facebook-ээр нэвтэрсэн бол Facebook-ийн тохиргооны “Apps and
            Websites” хэсгээс манай сайтын холболтыг өөрөө салгаж болно.
          </p>
        </section>

        <section>
          <h2>Өөрчлөлт</h2>
          <p>
            Энэхүү бодлогыг шинэчилбэл энэ хуудсанд нийтэлж, дээрх огноог
            өөрчилнө.
          </p>
        </section>
      </div>
    </main>
  );
}
