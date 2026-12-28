import { NextRequest, NextResponse } from "next/server";

type MediaResult = { title: string; imageUrl: string; subtitle?: string; url?: string };

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim();
  const type = request.nextUrl.searchParams.get("type") || "Books";
  if (!q) return NextResponse.json({ results: [] });
  try {
    let results: MediaResult[] = [];
    if (type === "Books") {
      const response = await fetch(`https://openlibrary.org/search.json?title=${encodeURIComponent(q)}&limit=8`, { next: { revalidate: 3600 } });
      if (response.ok) {
        const data = await response.json();
        results = (data.docs || []).filter((item: any) => item.cover_i).slice(0, 8).map((item: any) => ({
          title: item.title || q,
          imageUrl: `https://covers.openlibrary.org/b/id/${item.cover_i}-M.jpg`,
          subtitle: [item.author_name?.[0], item.first_publish_year].filter(Boolean).join(" · "),
          url: item.key ? `https://openlibrary.org${item.key}` : undefined,
        }));
      }
    } else if (type === "Series") {
      const response = await fetch(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(q)}`, { next: { revalidate: 3600 } });
      if (response.ok) {
        const data = await response.json();
        results = (data || []).slice(0, 8).filter((item: any) => item.show?.image?.medium).map((item: any) => ({
          title: item.show.name || q,
          imageUrl: item.show.image.medium,
          subtitle: [item.show.premiered?.slice(0, 4), item.show.genres?.slice(0, 2).join(", ")].filter(Boolean).join(" · "),
          url: item.show.url,
        }));
      }
    } else {
      const response = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=movie&entity=movie&limit=8`, { next: { revalidate: 3600 } });
      if (response.ok) {
        const data = await response.json();
        results = (data.results || []).slice(0, 8).filter((item: any) => item.artworkUrl100).map((item: any) => ({
          title: item.trackName || q,
          imageUrl: String(item.artworkUrl100).replace("100x100", "300x300"),
          subtitle: [item.releaseDate?.slice(0, 4), item.primaryGenreName].filter(Boolean).join(" · "),
          url: item.trackViewUrl,
        }));
      }
    }
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ results: [], error: "Media search is temporarily unavailable." }, { status: 200 });
  }
}
