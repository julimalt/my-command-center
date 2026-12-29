import { NextRequest, NextResponse } from "next/server";

type MediaResult = { title: string; imageUrl: string; subtitle?: string; url?: string };

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim();
  const rawType = (request.nextUrl.searchParams.get("type") || "Books").toLowerCase();
  if (!q) return NextResponse.json({ results: [], error: "Enter a title to search." }, { status: 400 });
  const type = rawType.includes("book") ? "books" : rawType.includes("series") || rawType.includes("tv") ? "series" : "movies";
  try {
    let results: MediaResult[] = [];
    if (type === "books") {
      const response = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=12`, { cache: "no-store", signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error("Open Library is not responding right now.");
      const data = await response.json();
      results = (data.docs || []).filter((item: any) => item.cover_i).slice(0, 10).map((item: any) => ({
        title: item.title || q,
        imageUrl: `https://covers.openlibrary.org/b/id/${item.cover_i}-M.jpg`,
        subtitle: [item.author_name?.[0], item.first_publish_year].filter(Boolean).join(" · "),
        url: item.key ? `https://openlibrary.org${item.key}` : undefined,
      }));
    } else if (type === "series") {
      const response = await fetch(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(q)}`, { cache: "no-store", signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error("The TV catalog is not responding right now.");
      const data = await response.json();
      results = (data || []).filter((item: any) => item.show?.image?.original || item.show?.image?.medium).slice(0, 10).map((item: any) => ({
        title: item.show.name || q,
        imageUrl: item.show.image.original || item.show.image.medium,
        subtitle: [item.show.premiered?.slice(0, 4), item.show.genres?.slice(0, 2).join(", ")].filter(Boolean).join(" · "),
        url: item.show.url,
      }));
    } else {
      const response = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=movie&limit=10`, { cache: "no-store", signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error("The movie catalog is not responding right now.");
      const data = await response.json();
      results = (data.results || []).filter((item: any) => item.artworkUrl100).slice(0, 10).map((item: any) => ({
        title: item.trackName || q,
        imageUrl: String(item.artworkUrl100).replace(/\d+x\d+bb\./, "600x900bb."),
        subtitle: [item.releaseDate?.slice(0, 4), item.primaryGenreName].filter(Boolean).join(" · "),
        url: item.trackViewUrl,
      }));
    }
    return NextResponse.json({ results, provider: type });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Media search is temporarily unavailable.";
    return NextResponse.json({ results: [], error: message }, { status: 502 });
  }
}
