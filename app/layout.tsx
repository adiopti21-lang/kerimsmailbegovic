import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ChatWidget from "@/components/ChatWidget";
import SmoothScroll from "@/components/SmoothScroll";
import IntroGate, { introInitScript } from "@/components/intro/IntroGate";
import { themeInitScript } from "@/components/ThemeToggle";
import { siteMeta, profile, emblems } from "@/content/site";

/* Archivo carries both roles. Loading the width axis lets headlines run
   expanded (campaign-poster presence) while body text stays normal — one
   superfamily, two voices, no second font download.
   Latin-ext subset is required for č ć ž š đ. */
const archivoLatin = localFont({
  src: [
    { path: "../public/fonts/archivo-latin-normal.woff2", weight: "100 900", style: "normal" },
    { path: "../public/fonts/archivo-latin-italic.woff2", weight: "100 900", style: "italic" },
  ],
  display: "swap",
  variable: "--font-archivo-latin",
  declarations: [
    { prop: "font-stretch", value: "62% 125%" },
    {
      prop: "unicode-range",
      value: "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
    },
  ],
});

const archivoLatinExt = localFont({
  src: [
    { path: "../public/fonts/archivo-latin-ext-normal.woff2", weight: "100 900", style: "normal" },
    { path: "../public/fonts/archivo-latin-ext-italic.woff2", weight: "100 900", style: "italic" },
  ],
  display: "swap",
  variable: "--font-archivo-ext",
  declarations: [
    { prop: "font-stretch", value: "62% 125%" },
    {
      prop: "unicode-range",
      value: "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF",
    },
  ],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteMeta.url),
  title: {
    default: siteMeta.title,
    template: `%s — ${profile.fullName}`,
  },
  description: siteMeta.description,
  applicationName: profile.fullName,
  authors: [{ name: profile.fullName }],
  creator: profile.fullName,
  publisher: profile.fullName,
  keywords: [
    "Kerim Smailbegović",
    "Stari Grad Sarajevo",
    "Općinsko vijeće",
    "Narod i Pravda",
    "vijećnička inicijativa",
    "Sarajevo",
    "Baščaršija",
  ],
  alternates: { canonical: "/" },
  category: "government",
  formatDetection: { telephone: true, address: true, email: true },

  /* A link to a councillor's site is pasted into WhatsApp and Facebook far
     more often than it is typed, so the share card is frequently the first
     thing a resident sees. It is generated from the same photograph and
     palette as the site — see scripts/build-og-image.mjs. */
  openGraph: {
    title: siteMeta.title,
    description: siteMeta.description,
    url: siteMeta.url,
    siteName: profile.fullName,
    locale: siteMeta.locale,
    type: "profile",
    images: [
      {
        url: "/images/og-image.jpg",
        width: 1200,
        height: 630,
        alt: `${profile.fullName} — ${profile.role}, ${profile.municipality}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteMeta.title,
    description: siteMeta.description,
    images: ["/images/og-image.jpg"],
  },
  icons: {
    icon: "/images/grb-stari-grad.png",
    apple: "/images/grb-stari-grad.png",
  },
  robots: {
    // Prototype: keep it out of search until the content is signed off.
    // Flip both to true once Kerim has approved the copy.
    index: false,
    follow: false,
  },
};

/* Structured data. Search engines and messaging apps use this to show who the
   page is about; without it a civic site reads as a generic web page.
   Every field here is already verified in content/site.ts. */
const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.fullName,
  jobTitle: `${profile.role}, Općina ${profile.municipality}`,
  url: siteMeta.url,
  image: `${siteMeta.url}/images/og-image.jpg`,
  nationality: "BA",
  memberOf: {
    "@type": "Organization",
    name: emblems.party.label,
  },
  worksFor: {
    "@type": "GovernmentOrganization",
    name: `Općina ${profile.municipality}`,
    url: "https://starigrad.ba/",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Zelenih beretki 4",
      addressLocality: "Sarajevo",
      postalCode: "71000",
      addressCountry: "BA",
    },
  },
};

export const viewport: Viewport = {
  themeColor: "#0b1b33",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="bs"
      className={`${archivoLatin.variable} ${archivoLatinExt.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Applies the stored/system theme before first paint so the page
            never flashes the wrong one. */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
      </head>
      <body>
        {/* Paints the intro cover before first paint, so the site never
            flashes behind the sequence while React boots. */}
        <script dangerouslySetInnerHTML={{ __html: introInitScript }} />
        <IntroGate />
        <SmoothScroll />
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <ChatWidget />
      </body>
    </html>
  );
}
