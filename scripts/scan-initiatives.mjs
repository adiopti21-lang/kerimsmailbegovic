/* Binary check against the Općina Stari Grad public register of councillor
   initiatives: does a given surname appear anywhere in it?

   No title parsing — just fetch every page of the register, strip markup, and
   test the raw text. Immune to the markup-shape guesswork that made earlier
   regex attempts unreliable.

   Run: node scripts/scan-initiatives.mjs [surname] */

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const SURNAME = (process.argv[2] ?? "Smailbegovi").toLowerCase();
const PAGES = 41;

function strip(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");
}

let pagesOk = 0;
let totalChars = 0;
let initiativeMentions = 0;
const hitPages = [];

for (let p = 1; p <= PAGES; p++) {
  const url =
    p === 1
      ? "https://starigrad.ba/?s=Inicijativa+za"
      : `https://starigrad.ba/page/${p}/?s=Inicijativa+za`;
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (!res.ok) {
      console.error(`page ${p}: HTTP ${res.status}`);
      continue;
    }
    const text = strip(await res.text());
    pagesOk++;
    totalChars += text.length;

    // Count how many times the register word appears, as a sanity signal that
    // we are actually reading register content and not an error page.
    initiativeMentions += (text.match(/Inicijativa/gi) || []).length;

    if (text.toLowerCase().includes(SURNAME)) {
      hitPages.push(p);
      // Print surrounding context so a hit can be judged, not just counted.
      const i = text.toLowerCase().indexOf(SURNAME);
      console.log(
        `\nHIT on page ${p}: …${text.slice(Math.max(0, i - 160), i + 200)}…`
      );
    }
  } catch (err) {
    console.error(`page ${p}: ${err.message}`);
  }
}

console.log(`\n--- summary ---`);
console.log(`pages fetched OK      : ${pagesOk}/${PAGES}`);
console.log(`total text scanned    : ${totalChars.toLocaleString()} chars`);
console.log(`"Inicijativa" matches : ${initiativeMentions}`);
console.log(`pages containing "${SURNAME}" : ${hitPages.length ? hitPages.join(", ") : "NONE"}`);
