import { SHAPES, type ShapeName } from './shapes';

function Shape({ name, size, className }: { name: ShapeName, size: number, className?: string }) {
    return (
        <svg className={className} width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
            <path d={SHAPES[name].at()} fill={SHAPES[name].color} />
        </svg>
    );
}

export default Shape;
