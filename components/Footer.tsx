import Link from "next/link";
import { Instagram, Facebook, Mail } from "lucide-react";
import { nav, profile, contact, siteMeta } from "@/content/site";
import FooterEmblems from "./FooterEmblems";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    /* Deep bottom padding on mobile so the last footer rows clear the
       floating chat launcher, which is anchored bottom-right. */
    /* Phone: tighter top padding and the two link columns side by side
       (grid-cols-2 from the smallest width), with the identity block
       spanning the full row above them. One long single column left the
       footer nearly two screens tall on a phone; paired, Stranica and
       Kontakt sit next to each other as they do on desktop and the footer
       is about half as tall. The bottom padding stays — that is the chat
       launcher's clearance. */
    <footer className="bg-surface-deep pb-28 pt-11 text-white md:pb-10 md:pt-16">
      <div className="shell">
        {/* Phone: both columns size to content and `justify-between` throws
            Kontakt to the far right, so it sits as far from the right edge
            as Stranica does from the left — symmetric, instead of huddled
            next to it. Each column stays left-aligned inside its own box. */}
        <div className="grid grid-cols-[auto_auto] justify-between gap-x-6 gap-y-9 border-b border-white/12 pb-[calc(2.25rem+1.75cm)] md:grid-cols-[1.4fr_1fr_1fr] md:justify-normal md:gap-12 md:pb-12">
          {/* Centred against the taller columns beside it. Top-aligned, its
              three short lines stopped well above the fold of the row and left
              a visible hole under the party line. */}
          <div className="col-span-2 md:col-span-1 md:self-center">
            <p className="font-display text-2xl leading-none">
              {profile.fullName}
            </p>
            <p className="mt-3 max-w-[34ch] text-[15px] leading-relaxed text-white/60">
              {profile.role}, Općina {profile.municipality}.
            </p>
            <p className="font-eyebrow mt-5 text-copper">{profile.party}</p>
          </div>

          <nav aria-label="Podnožje">
            <p className="font-eyebrow-strong mb-4">Stranica</p>
            <ul className="space-y-2 md:space-y-2.5">
              {nav.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="link-underline text-[15px] text-white/75"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* His own address leads. It is the one line here that reaches HIM
              rather than the municipal switchboard, so burying it under the
              office details had it read as an afterthought.

              Every link in this column is inline-flex or inline-block, never
              `block`. The hover rule paints a background-image sized to the
              ELEMENT, so a block-level link drew its underline across the
              whole empty column instead of under the words — this column now
              behaves like the Stranica list beside it. */}
          <div>
            <p className="font-eyebrow-strong mb-4">Kontakt</p>

            {/* 13px on phones: the e-mail is the widest line in this column,
                and the column is only as far right as its widest line lets
                it be. Two points smaller buys ~30px of separation from
                Stranica without wrapping the address. */}
            <a
              href={`mailto:${contact.email}`}
              className="link-underline inline-flex items-center gap-2 text-[13px] text-white/75 md:text-[15px]"
            >
              <Mail size={15} className="shrink-0 text-copper" />
              {contact.email}
            </a>

            {/* Address and switchboard are separate rows now, not one block
                split by a <br />: run together they read as a single wrapped
                paragraph and the number disappeared into the street name.

                The address is `inline`, not `inline-block`. It wraps onto two
                lines, and an inline element draws the hover underline under
                each line separately — under the words. As a block it would
                paint one bar the width of the whole column. */}
            <p className="mt-3 max-w-[24ch] text-[14px] leading-relaxed text-white/70 md:max-w-[32ch]">
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  contact.office
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="link-underline text-white/70 transition-colors hover:text-white"
              >
                {contact.office}
              </a>
            </p>

            <p className="mt-3">
              <a
                href={`tel:${contact.officePhone.replace(/\s/g, "")}`}
                className="link-underline inline-block text-[15px] text-white/75 transition-colors hover:text-white"
              >
                {contact.officePhone}
              </a>
            </p>

            {/* Handle, not a bare icon: an unlabelled glyph in a footer makes
                the reader guess, and the handle is the thing they would search
                for. Only networks with a url render, so an unset profile
                leaves nothing behind. */}
            {contact.social.some((s) => s.url) && (
              <ul className="mt-5 space-y-2.5">
                {contact.social
                  .filter((s) => s.url)
                  .map((s) => (
                    <li key={s.network}>
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${s.label}${s.handle ? ` — ${s.handle}` : ""}`}
                        className="link-underline inline-flex items-center gap-2 text-[15px] text-white/75 transition-colors hover:text-copper"
                      >
                        {s.network === "instagram" ? (
                          <Instagram size={15} className="shrink-0 text-copper" />
                        ) : (
                          <Facebook size={15} className="shrink-0 text-copper" />
                        )}
                        {s.handle || s.label}
                      </a>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </div>

        {/* Rest line for the floating chat launcher. It stops here instead of
            riding over the copyright row — see ChatWidget. Zero-height, so it
            adds nothing to the layout. */}
        <div id="chat-stop" data-chat-stop aria-hidden="true" className="h-0" />

        {/* Bottom row. Desktop: a 1fr/auto/1fr grid so the two crests sit on
            the exact centre of the shell between the copyright and the
            domain; the phone keeps the plain two-line row (its crests live in
            the menu). The row grows to the crests' height and both texts
            centre on it. */}
        <div className="flex flex-col gap-2 pt-5 text-[13px] text-white/40 sm:flex-row sm:items-center sm:justify-between md:grid md:grid-cols-[1fr_auto_1fr] md:gap-3 md:pt-7">
          <p>
            © {year} {profile.fullName}. Sva prava zadržana.
          </p>
          <FooterEmblems />
          <p className="font-eyebrow md:justify-self-end">{siteMeta.url.replace("https://", "")}</p>
        </div>
      </div>
    </footer>
  );
}
