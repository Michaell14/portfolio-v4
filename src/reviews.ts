import { useEffect, useState } from 'react';
import type { ShapeName } from '../components/shapes';
import type { Kind, Review } from './reviewTypes';
import starter from './data/reviews.json';

export const KINDS: Record<Kind, { one: string, many: string, shape: ShapeName }> = {
    movie: { one: 'Movie', many: 'Movies', shape: 'circle' },
    anime: { one: 'Anime', many: 'Anime', shape: 'triangle' },
    manga: { one: 'Manga', many: 'Manga', shape: 'diamond' },
    book: { one: 'Book', many: 'Books', shape: 'square' },
};

// The list lives in Notion and comes through /api/reviews. When that isn't
// connected or can't be reached (`npm run dev` has no API), the starter list
// in src/data/reviews.json is shown instead. Null while loading.
export function useReviews(): Review[] | null {
    const [reviews, setReviews] = useState<Review[] | null>(null);

    useEffect(() => {
        const abort = new AbortController();
        const giveUp = window.setTimeout(() => abort.abort(), 5000);
        let gone = false;
        fetch('/api/reviews', { signal: abort.signal })
            .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
            .then((data: { reviews?: Review[] }) => (data.reviews?.length ? data.reviews : (starter as Review[])))
            .catch(() => starter as Review[])
            .then((list) => {
                window.clearTimeout(giveUp);
                if (!gone) setReviews(list);
            });
        return () => {
            gone = true;
            window.clearTimeout(giveUp);
            abort.abort();
        };
    }, []);

    return reviews;
}
