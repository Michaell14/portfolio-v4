import { SHAPES, type ShapeName } from './shapes';

const row = (shape: ShapeName, from: number, to: number) =>
    Array.from({ length: to - from }, (_, i) => SHAPES[shape].at((from + i) * 20)).join('');

// Ten small shapes, filled up to the rating.
function Score({ rating, shape, className = '' }: { rating: number, shape: ShapeName, className?: string }) {
    const filled = Math.max(0, Math.min(10, Math.round(rating)));
    return (
        <svg className={`score ${className}`} viewBox="0 0 196 16" aria-hidden="true">
            <path className="score-off" d={row(shape, filled, 10)} />
            <path className="score-on" d={row(shape, 0, filled)} />
        </svg>
    );
}

export default Score;
