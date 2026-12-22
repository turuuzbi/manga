"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowRight, Gift, Newspaper } from "lucide-react";
import { useNewsState } from "@/app/_components/NewsNotifier";
import { markNewsSeen } from "@/lib/news-client";
import type { NewsItem } from "@/lib/news";

/**
 * The МЭДЭЭ feed. The page itself is cached and identical for everyone, so
 * everything personal is added here in the browser from the per-page status
 * call: "new" markers, and on the first page the reader's own notices (their
 * rewards) merged in by date.
 */
export function NewsFeedList({
  items,
  includeNotices,
}: {
  items: NewsItem[];
  /** First page only: merge in the reader's personal notices. */
  includeNotices: boolean;
}) {
  const news = useNewsState();
  const unread = new Set(news.unreadKeys);
  const entries =
    includeNotices && news.notices.length > 0
      ? [...news.notices, ...items].sort((left, right) =>
          right.date.localeCompare(left.date),
        )
      : items;

  if (entries.length === 0) {
    return (
      <div className="yn-empty">
        Одоогоор мэдээ алга. Шинэ мэдээ гарахад энд харагдана.
      </div>
    );
  }

  return (
    <div className="yn-list">
      {entries.map((item, index) => {
        const isUnread = news.loaded ? unread.has(item.key) : item.seen === false;
        const isNotice = item.kind === "notice";
        // The newest article opens the first page as a larger lead story.
        const isLead = includeNotices && index === 0 && !isNotice;

        return (
          <Link
            key={item.key}
            href={item.href}
            onClick={() => markNewsSeen([item.key])}
            className={`yn-item motion-ink-up${isUnread ? " is-unread" : ""}${isNotice ? " is-notice" : ""}${isLead ? " is-lead" : ""}`}
            style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
          >
            <div className={`yn-thumb${item.imageUrl ? "" : " yn-thumb-icon"}`}>
              {item.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.imageUrl} alt="" loading="lazy" />
              ) : isNotice ? (
                <Gift size={24} />
              ) : (
                <Newspaper size={24} />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="yn-meta">
                <span>{isNotice ? "Бэлэг" : "Мэдээ"}</span>
                <time dateTime={item.date}>{item.dateLabel}</time>
                {isUnread ? <span className="yn-new">Шинэ</span> : null}
              </p>
              <h2 className="yn-title">{item.title}</h2>
              {item.excerpt ? <p className="yn-excerpt">{item.excerpt}</p> : null}
              {isLead ? (
                <span className="yn-readmore">
                  Дэлгэрэнгүй <ArrowRight size={14} />
                </span>
              ) : null}
            </div>
          </Link>
        );
      })}
    </div>
  );
}

/**
 * Marks an article seen when its page is opened. The key is also kept
 * locally, and lib/news-client subtracts local keys from every status answer,
 * so even a status request already in flight cannot pop this article's own
 * popup over it.
 */
export function MarkArticleSeen({
  itemKey,
  articleId,
}: {
  itemKey: string;
  articleId: string;
}) {
  useEffect(() => {
    markNewsSeen([itemKey]);

    // Count the view (admin-only number). The server keeps it to one per
    // account or device, so a refresh adds nothing; this set just avoids a
    // second request from the same page load.
    if (!countedViews.has(articleId)) {
      countedViews.add(articleId);
      void fetch("/api/news/view", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articleId }),
        keepalive: true,
      }).catch(() => undefined);
    }
  }, [itemKey, articleId]);

  return null;
}

const countedViews = new Set<string>();
