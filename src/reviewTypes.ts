// Shared by the reviews page and api/reviews.ts.
export type Kind = 'movie' | 'anime' | 'manga' | 'book';

export interface Review {
    id: string;
    title: string;
    kind: Kind;
    year: number | null;
    by: string;
    rating: number | null; // out of 10, null until it's rated
    review: string;
    recommended: boolean;
    poster: string;
}
