import Link from "next/link";
import { CardBack } from "@/app/_components/CardBack";
import { RECAP_PATH, RECAP_YEAR } from "@/lib/recap-year";
import { thumb } from "@/lib/thumb";

const BAND_STYLES = `
.yhb {
  position: relative; overflow: hidden;
  display: grid; align-items: center; gap: 8px 32px;
  border-radius: 22px; text-decoration: none; color: #fff7ee;
  isolation: isolate;
}
.yhb:focus-visible { outline: 3px solid #d9a54a; outline-offset: 3px; }
.yhb-title {
  font-family: 'Cormorant Garamond', serif; font-weight: 700; font-style: italic;
  font-size: clamp(25px, 3.4vw, 38px); line-height: 1.04; text-wrap: balance;
}
.yhb-text { margin-top: 8px; font-size: 14px; line-height: 1.55; max-width: 44ch; color: rgba(255, 247, 238, 0.86); }
.yhb-go {
  display: inline-flex; margin-top: 16px; padding: 10px 20px; border-radius: 999px;
  font-size: 13.5px; font-weight: 700;
}

/* The year, with a cover showing through each digit. */
.yhb-year { background: #8f1d2e; padding: 26px clamp(20px, 4vw, 44px); }
.yhb-year .yhb-go { background: #fff7ee; color: #7d1626; }
.yhb-digits {
  display: flex; justify-content: center; gap: 0.01em;
  font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 800;
  font-size: clamp(104px, 31vw, 200px); line-height: 0.8; letter-spacing: -0.07em;
  user-select: none;
}
.yhb-digits span {
  display: block; padding: 0.06em 0.05em 0.1em 0;
  color: #e3bd72;
  background-size: cover; background-position: 50% 22%;
}
@supports ((background-clip: text) or (-webkit-background-clip: text)) {
  .yhb-digits span.has-art {
    color: transparent; -webkit-text-fill-color: transparent;
    -webkit-background-clip: text; background-clip: text;
    transition: background-position 0.9s cubic-bezier(0.22, 1, 0.36, 1);
  }
}
.yhb-year:hover .yhb-digits span.has-art { background-position: 50% 48%; }

/* The deck. */
.yhb-deck { background: #4a1c3d; padding: 24px clamp(20px, 4vw, 44px) 0; }
.yhb-deck .yhb-go { background: #e3bd72; color: #3a1530; }
.yhb-fan { position: relative; height: 150px; margin-top: 10px; }
.yhb-fan span {
  position: absolute; left: 50%; top: 8px; width: 120px; aspect-ratio: 3 / 4;
  margin-left: -60px; border-radius: 12px; overflow: hidden;
  box-shadow: 0 12px 26px -10px rgba(0, 0, 0, 0.7);
  transform-origin: 50% 130%;
  transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}
.yhb-fan span:nth-child(1) { transform: rotate(-19deg); }
.yhb-fan span:nth-child(2) { transform: rotate(0deg); }
.yhb-fan span:nth-child(3) { transform: rotate(19deg); }
.yhb-deck:hover .yhb-fan span:nth-child(1) { transform: rotate(-25deg); }
.yhb-deck:hover .yhb-fan span:nth-child(2) { transform: translateY(-10px); }
.yhb-deck:hover .yhb-fan span:nth-child(3) { transform: rotate(25deg); }

@media (min-width: 768px) {
  .yhb-year { grid-template-columns: minmax(0, 1fr) auto; min-height: 216px; padding-block: 24px; }
  .yhb-deck { grid-template-columns: minmax(0, 1fr) 340px; min-height: 190px; padding-top: 0; }
  .yhb-deck > div:first-child { padding-block: 26px; }
  .yhb-fan { height: 190px; margin-top: 0; align-self: end; }
  .yhb-fan span { top: 26px; width: 136px; margin-left: -68px; }
}
@media (prefers-reduced-motion: reduce) {
  .yhb-fan span, .yhb-digits span.has-art { transition: none; }
}
`;

/** Shown at the turn of the year: the way into the reader's yearly recap. */
export function YearBand({ covers }: { covers: string[] }) {
  return (
    <section className="motion-ink-up mb-14" aria-label={`Миний ${RECAP_YEAR}`}>
      <style>{BAND_STYLES}</style>
      <Link href={RECAP_PATH} prefetch={false} className="yhb yhb-year">
        <div>
          <h2 className="yhb-title" style={{ color: "inherit" }}>
            Таны {RECAP_YEAR} оны уншлага
          </h2>
          <p className="yhb-text">
            Хэдэн бүлэг уншсан, аль цувралд хамгийн удаан саатсан, хэдэн цагт уншдаг
            байснаа хараад Instagram story-доо тавиарай.
          </p>
          <span className="yhb-go">Миний {RECAP_YEAR}-г үзэх</span>
        </div>
        <div className="yhb-digits" aria-hidden="true">
          {String(RECAP_YEAR)
            .split("")
            .map((digit, index) => (
              <span
                key={index}
                className={covers[index] ? "has-art" : undefined}
                style={
                  covers[index]
                    ? { backgroundImage: `url("${thumb(covers[index], 384)}")` }
                    : undefined
                }
              >
                {digit}
              </span>
            ))}
        </div>
      </Link>
    </section>
  );
}

/** The way into the card draw, for readers who don't know what to start. */
export function DeckBand() {
  return (
    <section className="motion-ink-up mb-14" aria-label="Хөзөр татах">
      <style>{BAND_STYLES}</style>
      <Link href="/pick" prefetch={false} className="yhb yhb-deck">
        <div>
          <h2 className="yhb-title" style={{ color: "inherit" }}>
            Юу уншихаа мэдэхгүй байна уу?
          </h2>
          <p className="yhb-text">
            Гурван хөзрөөс нэгийг нь сонго. Дараагийн цуврал чинь ард нь нуугдаж байгаа.
          </p>
          <span className="yhb-go">Хөзөр татах</span>
        </div>
        <div className="yhb-fan" aria-hidden="true">
          <span>
            <CardBack />
          </span>
          <span>
            <CardBack />
          </span>
          <span>
            <CardBack />
          </span>
        </div>
      </Link>
    </section>
  );
}
