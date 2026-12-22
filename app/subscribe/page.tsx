import { getCurrentDbUser } from "@/lib/auth";
import {
  PLANS,
  PLAN_ORDER,
  isPremium,
  isValidPlan,
  premiumDaysRemaining,
  resolvePlanPrice,
} from "@/lib/plans";
import { MangaTopNav } from "@/app/_components/MangaTopNav";
import { SiteFooter } from "@/app/_components/SiteFooter";
import { ChristmasFrame } from "@/app/_components/ChristmasFrame";
import { SubscribeClient } from "@/app/subscribe/SubscribeClient";
import { formatDateDots } from "@/lib/relative-time";

export const dynamic = "force-dynamic";

const FONTS = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;0,700;1,600;1,700&family=Marcellus&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
.yume-subscribe { font-family: 'Plus Jakarta Sans', sans-serif; }
.yume-subscribe * { box-sizing: border-box; }
.ysub-best {
  position: absolute; top: -10px; left: 16px;
  padding: 3px 10px; border-radius: 999px;
  font-size: 10px; font-weight: 700; letter-spacing: 0.06em; color: #2a1d12;
  background: linear-gradient(135deg, #f3d58a 0%, #d6a94a 100%);
  box-shadow: 0 8px 18px -10px rgba(120, 80, 20, 0.7);
}
.ysub-compare {
  margin-top: 28px; border-radius: 22px; overflow: hidden;
  border: 1px solid var(--home-line-strong); background: var(--home-paper);
}
.ysub-compare-row {
  display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr) minmax(0, 1fr);
  align-items: center; gap: 8px; padding: 12px 18px;
  font-size: 13.5px; color: var(--home-plum);
  border-top: 1px solid var(--home-line);
}
.ysub-compare-row > span:not(:first-child) {
  display: inline-flex; align-items: center; justify-content: center; gap: 5px;
  text-align: center; color: var(--home-plum-soft);
}
.ysub-compare-row > span.is-premium { color: var(--home-rose-deep); font-weight: 700; }
.ysub-compare-head { border-top: 0; font-family: 'Marcellus', serif; font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; }
.ysub-compare-head > span.is-premium {
  color: var(--home-gold);
}
@media (max-width: 480px) {
  .ysub-compare-row { padding: 11px 12px; font-size: 12.5px; }
}
`;

export default async function SubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const { plan } = await searchParams;
  const user = await getCurrentDbUser();

  const initialPlan = plan && isValidPlan(plan) ? plan : "ONE_MONTH";

  // One `now` for the whole grid, so a request that straddles the expiry
  // instant cannot discount one card and not the next.
  const now = new Date();
  const plans = PLAN_ORDER.map((key) => {
    const { price, regularPrice, discounted } = resolvePlanPrice(key, user, now);

    return {
      plan: key,
      label: PLANS[key].label,
      price,
      regularPrice,
      discounted,
      days: PLANS[key].days,
      // Divides the effective price: a renewing reader should see the per-day
      // figure they will actually pay.
      perDay: Math.round(price / PLANS[key].days),
    };
  });

  return (
    <div className="yume-surface yume-subscribe relative min-h-screen">
      <style>{FONTS}</style>
      <ChristmasFrame />
      <MangaTopNav
        isAdmin={user?.role === "ADMIN"}
        premiumDaysLeft={premiumDaysRemaining(user, now)}
      />
      <SubscribeClient
        plans={plans}
        initialPlan={initialPlan}
        isPremium={isPremium(user, now)}
        premiumUntilLabel={
          user?.premiumUntil ? formatDateDots(user.premiumUntil) : null
        }
        // Shown so the reader sends the admin the exact address the grant form
        // searches for, whichever provider they signed up with.
        accountEmail={user?.email ?? null}
      />
      <SiteFooter />
    </div>
  );
}
