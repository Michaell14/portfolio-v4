import { useState } from 'react';
import { KINDS } from '../src/reviews';
import type { Review } from '../src/reviewTypes';
import Shape from './Shape';

// A poster, or a plain card with the title when there's no picture yet or it
// doesn't load.
function Poster({ review, className, alt = '', lazy }: { review: Review, className: string, alt?: string, lazy?: boolean }) {
    const [broken, setBroken] = useState('');

    if (review.poster && broken !== review.poster) {
        return <img className={`poster ${className}`} src={review.poster} alt={alt} loading={lazy ? 'lazy' : undefined} onError={() => setBroken(review.poster)} />;
    }
    return (
        <span className={`poster poster-blank ${className}`} role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={!alt}>
            <Shape name={KINDS[review.kind].shape} size={16} />
            <span>{review.title}</span>
        </span>
    );
}

export default Poster;
