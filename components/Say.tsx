import { Children, Fragment, isValidElement, useMemo, useRef } from 'react';
import { useInView } from 'motion/react';
import type { ShapeName } from './shapes';

interface SayProps {
    children: React.ReactNode;
    className?: string;
    as?: 'p' | 'h1';
    // The shape that trails the pointer over this paragraph.
    shape: Exclude<ShapeName, 'diamond'>;
}

// A paragraph whose words fade in from grey, slightly out of order, when it
// scrolls into view. Text is split into words; elements animate as one piece.
function Say({ children, className = '', as: Tag = 'p', shape }: SayProps) {
    const ref = useRef<HTMLParagraphElement & HTMLHeadingElement>(null);
    const seen = useInView(ref, { once: true, amount: .35 });

    const pieces = useMemo(() => {
        const out: React.ReactNode[] = [];
        Children.forEach(children, (child) => {
            if (typeof child === 'string') out.push(...child.split(/(?<=\s)/));
            else if (isValidElement(child)) out.push(child);
        });
        return out;
    }, [children]);

    return (
        <Tag ref={ref} className={`say ${className}`} data-shape={shape} data-seen={seen}>
            {pieces.map((piece, i) => (
                <Fragment key={i}>
                    <span className="ink" style={{ '--d': `${(i * 7 % 9) * 70 + i * 14}ms` } as React.CSSProperties}>{piece}</span>
                </Fragment>
            ))}
        </Tag>
    );
}

export default Say;
