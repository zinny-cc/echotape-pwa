"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, Cat, Disc3, Newspaper, PlusCircle } from "lucide-react";

interface BottomNavProps {
  onOpenImport?: () => void;
  onResetTopic?: () => void;
  savedCount?: number;
  petAlert?: boolean;
}

export function BottomNav({
  onOpenImport,
  onResetTopic,
  savedCount,
  petAlert,
}: BottomNavProps) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isNews = pathname.startsWith("/news");
  const isVocab = pathname.startsWith("/vocab");
  const isPets = pathname.startsWith("/pets");

  return (
    <nav
      aria-label="主導覽列"
      className="fixed bottom-0 left-1/2 z-40 w-full max-w-md -translate-x-1/2 border-t border-paper-border bg-paper-card/95 backdrop-blur-md pb-safe"
    >
      <div className="grid grid-cols-5 items-center px-1.5 pt-2 pb-1">
        {isHome && onResetTopic ? (
          <button
            type="button"
            onClick={onResetTopic}
            className="flex flex-col items-center gap-1 rounded-xl py-1.5 text-sage-dark transition-colors"
          >
            <span className="flex h-7 w-10 items-center justify-center rounded-full bg-sage-soft">
              <Disc3 className="h-[18px] w-[18px]" strokeWidth={2.3} />
            </span>
            <span className="whitespace-nowrap text-[10px] font-medium tracking-wide">
              探索磁帶
            </span>
          </button>
        ) : (
          <Link
            href="/"
            className={`flex flex-col items-center gap-1 rounded-xl py-1.5 transition-colors ${
              isHome ? "text-sage-dark" : "text-ink-muted hover:text-ink"
            }`}
          >
            <span
              className={`flex h-7 w-10 items-center justify-center rounded-full transition-colors ${
                isHome ? "bg-sage-soft" : ""
              }`}
            >
              <Disc3
                className="h-[18px] w-[18px]"
                strokeWidth={isHome ? 2.3 : 1.9}
              />
            </span>
            <span className="whitespace-nowrap text-[10px] font-medium tracking-wide">
              探索磁帶
            </span>
          </Link>
        )}

        <Link
          href="/news"
          className={`flex flex-col items-center gap-1 rounded-xl py-1.5 transition-colors ${
            isNews ? "text-sage-dark" : "text-ink-muted hover:text-ink"
          }`}
        >
          <span
            className={`flex h-7 w-10 items-center justify-center rounded-full transition-colors ${
              isNews ? "bg-sage-soft" : ""
            }`}
          >
            <Newspaper
              className="h-[18px] w-[18px]"
              strokeWidth={isNews ? 2.3 : 1.9}
            />
          </span>
          <span className="whitespace-nowrap text-[10px] font-medium tracking-wide">
            閱讀報紙
          </span>
        </Link>

        {onOpenImport ? (
          <button
            type="button"
            onClick={onOpenImport}
            className="flex flex-col items-center gap-1 rounded-xl py-1.5 text-ink-muted transition-colors hover:text-ink"
          >
            <span className="flex h-7 w-10 items-center justify-center rounded-full border border-paper-border bg-paper-soft">
              <PlusCircle
                className="h-[18px] w-[18px] text-terracotta"
                strokeWidth={2}
              />
            </span>
            <span className="whitespace-nowrap text-[10px] font-medium tracking-wide">
              匯入影音
            </span>
          </button>
        ) : (
          <Link
            href="/?import=1"
            className="flex flex-col items-center gap-1 rounded-xl py-1.5 text-ink-muted transition-colors hover:text-ink"
          >
            <span className="flex h-7 w-10 items-center justify-center rounded-full border border-paper-border bg-paper-soft">
              <PlusCircle
                className="h-[18px] w-[18px] text-terracotta"
                strokeWidth={2}
              />
            </span>
            <span className="whitespace-nowrap text-[10px] font-medium tracking-wide">
              匯入影音
            </span>
          </Link>
        )}

        <Link
          href="/vocab"
          className={`relative flex flex-col items-center gap-1 rounded-xl py-1.5 transition-colors ${
            isVocab ? "text-sage-dark" : "text-ink-muted hover:text-ink"
          }`}
        >
          <span
            className={`relative flex h-7 w-10 items-center justify-center rounded-full transition-colors ${
              isVocab ? "bg-sage-soft" : ""
            }`}
          >
            <Bookmark
              className="h-[18px] w-[18px]"
              strokeWidth={isVocab ? 2.3 : 1.9}
            />
            {typeof savedCount === "number" && savedCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-terracotta px-1 font-mono text-[9px] font-semibold text-paper-card">
                {savedCount > 99 ? "99+" : savedCount}
              </span>
            )}
          </span>
          <span className="whitespace-nowrap text-[10px] font-medium tracking-wide">
            單字本
          </span>
        </Link>

        <Link
          href="/pets"
          className={`relative flex flex-col items-center gap-1 rounded-xl py-1.5 transition-colors ${
            isPets ? "text-sage-dark" : "text-ink-muted hover:text-ink"
          }`}
        >
          <span
            className={`relative flex h-7 w-10 items-center justify-center rounded-full transition-colors ${
              isPets ? "bg-sage-soft" : ""
            }`}
          >
            <Cat
              className="h-[18px] w-[18px]"
              strokeWidth={isPets ? 2.3 : 1.9}
            />
            {petAlert && (
              <span
                className="absolute right-1 top-0.5 h-2.5 w-2.5 rounded-full border border-paper-card bg-terracotta"
                aria-label="貓咪肚子餓了"
              />
            )}
          </span>
          <span className="whitespace-nowrap text-[10px] font-medium tracking-wide">
            CC狗窩
          </span>
        </Link>
      </div>
    </nav>
  );
}
