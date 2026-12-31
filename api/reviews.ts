import type { Kind, Review } from '../src/reviewTypes.js';

// GET /api/reviews
//
// Reads the reviews table in Notion. A row only needs a title, a type and
// whatever Michael wants to say: when the poster, year or creator is empty,
// this looks it up and saves it back to the row, so it can be corrected there.
//
// Settings (Vercel > Settings > Environment Variables):
//   NOTION_TOKEN       API token of a Notion connection that can open the table
//   NOTION_REVIEWS_DB  id of the table (the 32 characters in its link)
//   TMDB_TOKEN         optional, TMDB "API Read Access Token", for film posters

declare const process: { env: Record<string, string | undefined> };

const NOTION = 'https://api.notion.com/v1';
const FILL_PER_VISIT = 8; // how many incomplete rows to look up in one go

interface Found { poster?: string, year?: number, by?: string }

interface NotionText { plain_text: string }
interface NotionProperty {
    type: string;
    title?: NotionText[];
    rich_text?: NotionText[];
    select?: { name: string } | null;
    number?: number | null;
    checkbox?: boolean;
    url?: string | null;
}
interface NotionPage { id: string, properties: Record<string, NotionProperty> }

const text = (parts?: NotionText[]) => (parts ?? []).map((t) => t.plain_text).join('').trim();

async function json<T>(url: string, init: RequestInit = {}): Promise<T> {
    const res = await fetch(url, { ...init, signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status}`);
    return res.json() as Promise<T>;
}

function notion<T>(path: string, method = 'GET', body?: object) {
    return json<T>(NOTION + path, {
        method,
        headers: {
            Authorization: `Bearer ${process.env.NOTION_TOKEN}`,
            'Notion-Version': '2025-09-03',
            'Content-Type': 'application/json',
        },
        body: body && JSON.stringify(body),
    });
}

async function readTable(databaseId: string) {
    const { data_sources } = await notion<{ data_sources: { id: string }[] }>(`/databases/${databaseId}`);
    const pages: NotionPage[] = [];
    let cursor: string | null = null;
    do {
        const batch: { results: NotionPage[], next_cursor: string | null } = await notion(
            `/data_sources/${data_sources[0].id}/query`, 'POST', { page_size: 100, ...(cursor && { start_cursor: cursor }) },
        );
        pages.push(...batch.results);
        cursor = batch.next_cursor;
    } while (cursor);
    return pages;
}

// Pictures from public/posters are linked by their full address in Notion. Load
// them from whichever copy of the site is open, so previews show them too.
function posterLink(url: string) {
    const own = url.match(/^https:\/\/(?:www\.)?itsmichael\.dev(\/posters\/.+)$/);
    return own ? own[1] : url.startsWith('https://') ? url : '';
}

function toReview({ id, properties: p }: NotionPage): Review {
    const kind = (p.Type?.select?.name ?? '').toLowerCase().replace(/s$/, '');
    const rating = p.Rating?.number ?? null;
    return {
        id,
        title: text(Object.values(p).find((x) => x.type === 'title')?.title),
        kind: (['movie', 'anime', 'manga', 'book'].includes(kind) ? kind : 'movie') as Kind,
        year: p.Year?.number ?? null,
        by: text(p.By?.rich_text),
        rating: rating === null ? null : Math.max(0, Math.min(10, rating)),
        review: text(p.Review?.rich_text),
        recommended: p.Recommended?.checkbox ?? false,
        poster: posterLink(p.Poster?.url ?? ''),
    };
}

async function findFilm(title: string, year: number | null): Promise<Found> {
    const init = { headers: { Authorization: `Bearer ${process.env.TMDB_TOKEN}` } };
    const query = new URLSearchParams({ query: title, ...(year && { primary_release_year: String(year) }) });
    const { results: [film] } = await json<{ results: { id: number }[] }>(`https://api.themoviedb.org/3/search/movie?${query}`, init);
    if (!film) return {};
    const full = await json<{ poster_path: string | null, release_date?: string, credits?: { crew?: { job: string, name: string }[] } }>(
        `https://api.themoviedb.org/3/movie/${film.id}?append_to_response=credits`, init,
    );
    return {
        poster: full.poster_path ? `https://image.tmdb.org/t/p/w500${full.poster_path}` : undefined,
        year: Number(full.release_date?.slice(0, 4)) || undefined,
        by: full.credits?.crew?.filter((c) => c.job === 'Director').map((c) => c.name).join(', '),
    };
}

async function findAnimeOrManga(title: string, kind: 'anime' | 'manga', year: number | null): Promise<Found> {
    const query = `query ($search: String, $type: MediaType) {
        Page(perPage: 10) { media(search: $search, type: $type, sort: SEARCH_MATCH) {
            startDate { year } coverImage { extraLarge }
            studios(isMain: true) { nodes { name } }
            staff(perPage: 5, sort: RELEVANCE) { edges { role node { name { full } } } }
        } }
    }`;
    interface Media {
        startDate: { year: number | null };
        coverImage: { extraLarge: string | null };
        studios: { nodes: { name: string }[] };
        staff: { edges: { role: string, node: { name: { full: string } } }[] };
    }
    const { data } = await json<{ data: { Page: { media: Media[] } } }>('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, variables: { search: title, type: kind.toUpperCase() } }),
    });
    const list = data.Page.media, hit = (year && list.find((m) => m.startDate.year === year)) || list[0];
    if (!hit) return {};
    const author = hit.staff.edges.find((e) => /story|original creator/i.test(e.role)) ?? hit.staff.edges[0];
    return {
        poster: hit.coverImage.extraLarge ?? undefined,
        year: hit.startDate.year ?? undefined,
        by: kind === 'anime' ? hit.studios.nodes[0]?.name : author?.node.name.full,
    };
}

async function findBook(title: string): Promise<Found> {
    const query = new URLSearchParams({ title, limit: '5', fields: 'author_name,first_publish_year,cover_i' });
    const { docs } = await json<{ docs: { author_name?: string[], first_publish_year?: number, cover_i?: number }[] }>(`https://openlibrary.org/search.json?${query}`);
    const book = docs.find((d) => d.cover_i) ?? docs[0];
    return {
        poster: book?.cover_i ? `https://covers.openlibrary.org/b/id/${book.cover_i}-L.jpg` : undefined,
        year: book?.first_publish_year,
        by: book?.author_name?.[0],
    };
}

// Fills the empty fields of one row, here and in Notion. Never overwrites
// anything Michael has typed.
async function complete(row: Review, page: NotionPage) {
    const found = row.kind === 'movie' ? await findFilm(row.title, row.year)
        : row.kind === 'book' ? await findBook(row.title)
            : await findAnimeOrManga(row.title, row.kind, row.year);
    const properties: Record<string, object> = {};
    if (!row.poster && found.poster) {
        row.poster = found.poster;
        // A link that's there but isn't https is left alone in Notion.
        if (page.properties.Poster?.type === 'url' && !page.properties.Poster.url) properties.Poster = { url: found.poster };
    }
    if (row.year === null && found.year) {
        row.year = found.year;
        if (page.properties.Year?.type === 'number') properties.Year = { number: found.year };
    }
    if (!row.by && found.by) {
        row.by = found.by;
        if (page.properties.By?.type === 'rich_text') properties.By = { rich_text: [{ text: { content: found.by } }] };
    }
    if (Object.keys(properties).length) await notion(`/pages/${page.id}`, 'PATCH', { properties });
}

const reply = (body: object, status: number, cache: string) =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': cache } });

export async function GET() {
    const { NOTION_TOKEN, NOTION_REVIEWS_DB, TMDB_TOKEN } = process.env;
    if (!NOTION_TOKEN || !NOTION_REVIEWS_DB) return reply({ error: 'Notion is not connected' }, 503, 'no-store');

    try {
        const pages = await readTable(NOTION_REVIEWS_DB);
        const rows = pages.map((page) => ({ page, row: toReview(page) })).filter(({ row }) => row.title);

        const incomplete = rows.filter(({ row }) => (!row.poster || row.year === null || !row.by) && (row.kind !== 'movie' || TMDB_TOKEN));
        // Start somewhere new each minute, so titles that can't be found don't
        // keep the rest from being looked up.
        const start = incomplete.length > FILL_PER_VISIT ? Math.floor(Date.now() / 60000) * FILL_PER_VISIT % incomplete.length : 0;
        const batch = [...incomplete.slice(start), ...incomplete.slice(0, start)].slice(0, FILL_PER_VISIT);
        await Promise.allSettled(batch.map(({ row, page }) => complete(row, page)));

        // Edits in Notion show up about a minute later, on the next visit.
        return reply({ reviews: rows.map(({ row }) => row) }, 200, 'public, s-maxage=60, stale-while-revalidate=86400');
    } catch (error) {
        console.error(error);
        return reply({ error: 'Could not read the reviews from Notion' }, 502, 'no-store');
    }
}
