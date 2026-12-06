import { NextResponse } from "next/server";

export const revalidate = 3600;

const SOURCE_URL = "https://opgp.olawa.pl/rozklady-jazdy-i-cenniki/";

// Miejskie linie OPGP w Oławie. Nazwy i numery identyfikacyjne pochodzą
// z oficjalnej strony przewoźnika; adresy PDF pobieramy dynamicznie z jej HTML.
const LOCAL_LINES = [
  { id: "165376", line: "0", label: "0 — dni robocze" },
  { id: "165377", line: "1", label: "1 — dni robocze" },
  { id: "165378", line: "1", label: "1 — soboty" },
  { id: "165379", line: "3", label: "3 — dni robocze" },
  { id: "165380", line: "3", label: "3 — soboty" },
  { id: "165381", line: "4", label: "4 — dni robocze" },
  { id: "165382", line: "10", label: "10 — dni robocze" },
  { id: "165383", line: "13", label: "13 — dni robocze" },
  { id: "165384", line: "13", label: "13 — soboty" }
];

function cleanText(value: string) {
  return value.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&#8211;|&ndash;/g, "–")
    .replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
}

export async function GET() {
  try {
    const response = await fetch(SOURCE_URL, {
      headers: { "User-Agent": "MruczusTransport/0.1 (public timetable links)" },
      next: { revalidate: 3600 }
    });

    if (!response.ok) throw new Error(`Źródło OPGP zwróciło HTTP ${response.status}`);
    const html = await response.text();
    const anchors = [...html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)];

    const routes = LOCAL_LINES.map((line) => {
      const match = anchors.find((anchor) => cleanText(anchor[2]).includes(line.id));
      return {
        ...line,
        url: match ? new URL(match[1], SOURCE_URL).toString() : SOURCE_URL,
        directPdf: Boolean(match)
      };
    });

    return NextResponse.json(
      { routes, source: SOURCE_URL, updatedAt: new Date().toISOString(), sourceStatus: "ok" },
      { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } }
    );
  } catch (error) {
    const routes = LOCAL_LINES.map((line) => ({ ...line, url: SOURCE_URL, directPdf: false }));
    return NextResponse.json(
      {
        routes,
        source: SOURCE_URL,
        updatedAt: new Date().toISOString(),
        sourceStatus: "fallback",
        message: "Nie udało się pobrać listy PDF. Otwórz oficjalną stronę rozkładów."
      },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } }
    );
  }
}
