/* COL.READ — one column, read on its own page.

   Why a page and not a modal: a column is shared as a link (WhatsApp,
   Facebook), so it needs its own URL and its own share card; a long text
   reads best at a full-page measure; and "Nazad" is a real link to
   /#kolumne. Statically generated for every column in content/site.ts.

   Top band is deep navy for the same reason as /hvala: the header's
   wordmark and nav are white. The body follows the light/dark theme. */

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { columns, profile, siteMeta } from "@/content/site";
import {
  columnDescription,
  columnNeighbours,
  formatColumnDate,
  getColumn,
  sortedColumns,
} from "@/lib/columns";
import FlagStage from "@/components/flag/FlagStage";

type Params = { slug: string };

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return sortedColumns().map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = getColumn(slug);
  if (!item) return {};

  const description = columnDescription(item);
  const url = `/kolumne/${item.slug}`;
  const image = {
    url: "/images/og-image.jpg",
    width: 1200,
    height: 630,
    alt: `${profile.fullName} — ${profile.role}, ${profile.municipality}`,
  };

  return {
    title: item.title,
    description,
    authors: [{ name: profile.fullName }],
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title: item.title,
      description,
      url,
      siteName: profile.fullName,
      locale: siteMeta.locale,
      publishedTime: item.date,
      authors: [profile.fullName],
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: item.title,
      description,
      images: [image.url],
    },
  };
}

export default async function ColumnPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const item = getColumn(slug);
  if (!item) notFound();

  const { older, newer } = columnNeighbours(item.slug);

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "OpinionNewsArticle",
    headline: item.title,
    datePublished: item.date,
    inLanguage: "bs",
    url: `${siteMeta.url}/kolumne/${item.slug}`,
    description: columnDescription(item),
    author: { "@type": "Person", name: profile.fullName, url: siteMeta.url },
  };

  return (
    <article>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />

      {/* ---- Title band */}
      <header className="relative overflow-x-clip bg-surface-deep pb-14 pt-32 text-white md:pb-20 md:pt-40">
        <div className="shell grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Link
              href="/#kolumne"
              className="press inline-flex items-center gap-2 text-[14px] font-semibold text-white/70 transition-colors duration-200 hover:text-copper-lift"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              {columns.back}
            </Link>

            <p className="font-eyebrow mt-10 flex items-center gap-3 text-signal-soft">
              <span aria-hidden="true" className="block h-px w-8 bg-copper" />
              {columns.articleEyebrow}
            </p>

            <h1 className="font-display t-display mt-5 text-[length:var(--text-headline)] leading-[1.08] text-white md:text-[clamp(2rem,3.6vw,3.25rem)]">
              {item.title}
            </h1>

            {/* Byline, and under lg the small flag in its right corner (on
                lg+ the big one in the right column takes over). Phone: the
                flag drops under the byline, right-aligned. The hidden copy
                has no size, so FlagStage never loads three.js for it. */}
            <div className="mt-7 flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-white/65">
                <span className="font-semibold text-white">{profile.fullName}</span>
                <span aria-hidden="true">·</span>
                <time dateTime={item.date}>{formatColumnDate(item.date)}</time>
              </p>
              <div className="w-[min(56vw,220px)] shrink-0 self-end sm:-mt-2 sm:self-auto lg:hidden">
                <FlagStage sizes="220px" />
              </div>
            </div>
          </div>

          <div className="hidden lg:col-span-5 lg:block">
            <FlagStage sizes="40vw" />
          </div>
        </div>
      </header>

      {/* ---- Body */}
      <div className="bg-surface py-16 md:py-24">
        <div className="shell">
          <div className="mx-auto max-w-[65ch]">
            {item.body.map((para, i) => (
              <p
                key={i}
                className={
                  i === 0
                    ? "text-[20px] leading-[1.7] text-body md:text-[22px]"
                    : "mt-7 text-[18px] leading-[1.8] text-body/85 md:text-[19px]"
                }
              >
                {para}
              </p>
            ))}

            <footer className="mt-14 flex items-center gap-4">
              <span aria-hidden="true" className="block h-px w-10 bg-copper" />
              <p className="font-display text-[22px] italic text-body">
                {profile.fullName}
              </p>
            </footer>
          </div>
        </div>
      </div>

      {/* ---- Older / newer, and the way back */}
      <nav
        aria-label={columns.navLabel}
        className="border-t border-line bg-surface-alt py-12 md:py-16"
      >
        <div className="shell">
          {(older || newer) && (
          <div className="mx-auto mb-10 grid max-w-[65ch] gap-8 sm:grid-cols-2">
            <div>
              {older && (
                <Link href={`/kolumne/${older.slug}`} className="group block">
                  <span className="font-eyebrow flex items-center gap-2 text-muted">
                    <ArrowLeft size={14} aria-hidden="true" />
                    {columns.prev}
                  </span>
                  <span className="font-display mt-3 block text-[20px] leading-snug text-body transition-colors duration-200 group-hover:text-signal-ink">
                    {older.title}
                  </span>
                </Link>
              )}
            </div>
            <div className="sm:text-right">
              {newer && (
                <Link href={`/kolumne/${newer.slug}`} className="group block">
                  <span className="font-eyebrow flex items-center gap-2 text-muted sm:justify-end">
                    {columns.next}
                    <ArrowRight size={14} aria-hidden="true" />
                  </span>
                  <span className="font-display mt-3 block text-[20px] leading-snug text-body transition-colors duration-200 group-hover:text-signal-ink">
                    {newer.title}
                  </span>
                </Link>
              )}
            </div>
          </div>
          )}

          <div className="mx-auto max-w-[65ch]">
            <Link
              href="/#kolumne"
              className="press inline-flex items-center justify-center gap-2 bg-signal px-7 py-3.5 text-[15px] font-semibold text-white transition-colors duration-200 hover:bg-navy"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              {columns.back}
            </Link>
          </div>
        </div>
      </nav>
    </article>
  );
}
