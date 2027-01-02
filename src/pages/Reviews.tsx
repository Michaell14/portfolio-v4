import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Poster from '../../components/Poster';
import ReviewsFooter from '../../components/ReviewsFooter';
import ReviewsHeader from '../../components/ReviewsHeader';
import Score from '../../components/Score';
import Shape from '../../components/Shape';
import { SHAPES } from '../../components/shapes';
import usePage from '../../components/usePage';
import { KINDS, useReviews } from '../reviews';
import type { Kind, Review } from '../reviewTypes';
import './Reviews.css'

type Column = 'title' | 'kind' | 'year' | 'rating';

const COLUMNS: { id: Column, label: string, className: string }[] = [
    { id: 'title', label: 'Title', className: 'col-title' },
    { id: 'kind', label: 'Type', className: 'col-kind' },
    { id: 'year', label: 'Year', className: 'col-year' },
    { id: 'rating', label: 'Rating', className: 'col-rating' },
];

const sortTitle = (r: Review) => r.title.replace(/^(The|A|An) /, '');

// Titles with no year or rating stay at the bottom whichever way it's sorted.
const byNumber = (a: number | null, b: number | null, dir: number) =>
    a === null || b === null ? Number(a === null) - Number(b === null) : (a - b) * dir;

function compare(a: Review, b: Review, column: Column, dir: number) {
    if (column === 'title') return sortTitle(a).localeCompare(sortTitle(b)) * dir;
    if (column === 'kind') return KINDS[a.kind].one.localeCompare(KINDS[b.kind].one) * dir;
    if (column === 'year') return byNumber(a.year, b.year, dir);
    return byNumber(a.rating, b.rating, dir) || Number(b.recommended) - Number(a.recommended);
}

const Star = () => (
    <svg className="star" width="12" height="12" viewBox="0 0 16 16" role="img" aria-label="Recommended">
        <path d="M8 .8l2.2 4.7 5.1.6-3.8 3.5 1 5.1L8 12.2l-4.5 2.5 1-5.1L.7 6.1l5.1-.6z" />
    </svg>
);

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function Reviews() {
    usePage('Reviews | Michael Li');
    const all = useReviews();
    const [kind, setKind] = useState<Kind | 'all'>('all');
    const [recommendedOnly, setRecommendedOnly] = useState(false);
    const [sort, setSort] = useState<{ column: Column, dir: 1 | -1 }>({ column: 'rating', dir: -1 });
    const [selected, setSelected] = useState('');

    const body = useRef<HTMLTableSectionElement>(null);
    const before = useRef<Map<string, number>>(null);
    const jumpTo = useRef('');
    const quietUntil = useRef(0);

    const recommended = useMemo(
        () => (all ?? []).filter((r) => r.recommended).sort((a, b) => byNumber(a.rating, b.rating, -1)),
        [all],
    );
    const rows = useMemo(
        () => (all ?? [])
            .filter((r) => (kind === 'all' || r.kind === kind) && (!recommendedOnly || r.recommended))
            .sort((a, b) => compare(a, b, sort.column, sort.dir)),
        [all, kind, recommendedOnly, sort],
    );
    const current = rows.find((r) => r.id === selected) ?? rows[0];

    const rowTops = useCallback(() => {
        const tops = new Map<string, number>();
        const start = body.current?.getBoundingClientRect().top ?? 0;
        body.current?.querySelectorAll<HTMLElement>('tr').forEach((el) => tops.set(el.dataset.id ?? '', el.getBoundingClientRect().top - start));
        return tops;
    }, []);

    // Call before anything that reorders the table, so rows can glide to their
    // new places. Hovers are ignored until they settle, or the rows passing
    // under a still pointer would keep changing the preview.
    const reorder = useCallback(() => {
        before.current = rowTops();
        quietUntil.current = performance.now() + 520;
    }, [rowTops]);

    useLayoutEffect(() => {
        const was = before.current;
        before.current = null;
        if (was && !reducedMotion()) {
            const now = rowTops(), timing = { duration: 460, easing: 'cubic-bezier(.2,.8,.2,1)' };
            body.current?.querySelectorAll<HTMLElement>('tr').forEach((el) => {
                const id = el.dataset.id ?? '', from = was.get(id), to = now.get(id) ?? 0;
                if (from === undefined) {
                    el.animate([{ opacity: 0 }, { opacity: 1 }], timing);
                } else if (Math.abs(from - to) > 1) {
                    const shift = Math.max(-900, Math.min(900, from - to));
                    el.animate([{ transform: `translateY(${shift}px)` }, { transform: 'none' }], timing);
                }
            });
        }
        if (jumpTo.current) {
            const row = body.current?.querySelector(`tr[data-id="${CSS.escape(jumpTo.current)}"]`);
            jumpTo.current = '';
            row?.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
        }
    });

    const pickKind = (next: Kind | 'all') => { reorder(); setKind(next); };
    const sortBy = (column: Column) => {
        reorder();
        setSort((s) => (s.column === column
            ? { column, dir: s.dir === 1 ? -1 : 1 }
            : { column, dir: column === 'rating' || column === 'year' ? -1 : 1 }));
    };
    const jump = (id: string) => {
        reorder();
        jumpTo.current = id;
        setKind('all');
        setRecommendedOnly(false);
        setSelected(id);
    };
    const hover = (id: string) => { if (performance.now() > quietUntil.current) setSelected(id); };

    const kinds = (Object.keys(KINDS) as Kind[]).map((id) => ({ id, count: all?.filter((r) => r.kind === id).length ?? 0 }));

    return (
        <div className="page reviews">
            <ReviewsHeader />
            <main>
                <div className="reviews-intro">
                    <h1>Reviews</h1>
                    <p>Movies, anime, manga, and books I've been through, rated out of 10.</p>
                </div>

                {all === null && <div className="reviews-loading" role="status"><span className="sr-only">Loading reviews</span></div>}

                {recommended.length > 0 && (
                    <section aria-labelledby="recommended">
                        <h2 id="recommended">Michael's recommended</h2>
                        <div className="fan">
                            {recommended.map((r) => (
                                <button key={r.id} type="button" onClick={() => jump(r.id)} aria-label={r.rating === null ? r.title : `${r.title}, ${r.rating} out of 10`}>
                                    <Poster review={r} className="fan-poster" />
                                    <span className="fan-caption"><span>{r.title}</span>{r.rating !== null && <span>{r.rating}</span>}</span>
                                </button>
                            ))}
                        </div>
                    </section>
                )}

                {all !== null && (
                    <>
                        <div className="filters">
                            <div role="group" aria-label="Filter by category">
                                <button type="button" aria-pressed={kind === 'all'} onClick={() => pickKind('all')}>
                                    <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true"><path d="M1 6h14v4H1z" fill="currentColor" /></svg>
                                    All<span>{all.length}</span>
                                </button>
                                {kinds.map(({ id, count }) => (
                                    <button key={id} type="button" aria-pressed={kind === id} onClick={() => pickKind(id)}>
                                        <Shape name={KINDS[id].shape} size={12} />
                                        {KINDS[id].many}<span>{count}</span>
                                    </button>
                                ))}
                            </div>
                            <label>
                                <input type="checkbox" checked={recommendedOnly} onChange={(e) => { reorder(); setRecommendedOnly(e.target.checked); }} />
                                <Star />Recommended only
                            </label>
                        </div>

                        <div className="shelf">
                            <div className="shelf-list">
                                <table>
                                    <thead>
                                        <tr>
                                            {COLUMNS.map(({ id, label, className }) => (
                                                <th
                                                    key={id}
                                                    scope="col"
                                                    className={className}
                                                    aria-sort={sort.column !== id ? 'none' : sort.dir === 1 ? 'ascending' : 'descending'}
                                                >
                                                    <button type="button" onClick={() => sortBy(id)}>
                                                        {label}
                                                        <svg width="9" height="9" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13L1.5 3h13z" fill="currentColor" /></svg>
                                                    </button>
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody ref={body}>
                                        {rows.map((r) => {
                                            const { one, shape } = KINDS[r.kind];
                                            return (
                                                <tr
                                                    key={r.id}
                                                    data-id={r.id}
                                                    data-on={r === current}
                                                    onPointerEnter={() => hover(r.id)}
                                                    onClick={() => setSelected(r.id)}
                                                    style={{ '--shape': SHAPES[shape].color } as React.CSSProperties}
                                                >
                                                    <th scope="row">
                                                        <div className="row-title">
                                                            <Poster review={r} className="row-poster" lazy />
                                                            <button type="button" aria-pressed={r === current} onFocus={(e) => { if (e.target.matches(':focus-visible')) setSelected(r.id); }}>
                                                                {r.title}{r.recommended && <Star />}
                                                            </button>
                                                        </div>
                                                    </th>
                                                    <td className="col-kind"><span className="row-kind"><Shape name={shape} size={10} />{one}</span></td>
                                                    <td className="col-year">{r.year ?? '–'}</td>
                                                    <td className="col-rating">
                                                        {r.rating === null
                                                            ? <span className="unrated" aria-label="Not rated yet">–</span>
                                                            : <span className="row-score"><Score rating={r.rating} shape={shape} />{r.rating}</span>}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                                {!rows.length && <p className="shelf-empty">Nothing here yet.</p>}
                            </div>

                            {current && <Preview review={current} />}
                        </div>
                    </>
                )}
            </main>
            <ReviewsFooter>
                {all?.some((r) => r.poster.startsWith('https://image.tmdb.org/')) && (
                    // TMDB asks for this wording wherever its data is used.
                    <span>This product uses the <a href="https://www.themoviedb.org/" target="_blank" rel="noopener noreferrer">TMDB</a> API but is not endorsed or certified by TMDB.</span>
                )}
            </ReviewsFooter>
        </div>
    );
}

function Preview({ review }: { review: Review }) {
    const { one, shape } = KINDS[review.kind];
    const meta = [one, review.year, review.by].filter(Boolean).join(', ');
    return (
        <aside className="preview" aria-label="Selected review" style={{ '--shape': SHAPES[shape].color } as React.CSSProperties}>
            {/* Keyed so the poster slides in again for each title. */}
            <Poster key={review.id} review={review} className="preview-poster" alt={`${review.title} ${review.kind === 'movie' || review.kind === 'anime' ? 'poster' : 'cover'}`} />
            <div>
                <h3>{review.title}</h3>
                <p className="preview-meta">{meta}</p>
                {review.rating === null
                    ? <p className="preview-unrated">Not rated yet</p>
                    : <p className="preview-score"><Score rating={review.rating} shape={shape} /><span>{review.rating}/10</span></p>}
                {review.review && <p className="preview-review">{review.review}</p>}
            </div>
        </aside>
    );
}

export default Reviews;
