import { useEffect, useRef } from 'react';
import flower from '../src/data/flower.json';
import { DotFlowerEngine } from './dotFlowerEngine';

// Blooms when it first scrolls into view, and again on click.
function DotFlower() {
    const canvas = useRef<HTMLCanvasElement>(null);
    const engine = useRef<DotFlowerEngine>(null);

    useEffect(() => {
        const el = canvas.current;
        if (!el) return;
        const e = new DotFlowerEngine(el, flower);
        engine.current = e;

        const seen = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            e.bloom();
            seen.disconnect();
        }, { threshold: .3 });
        seen.observe(el);

        const move = (event: PointerEvent) => e.move(event.clientX, event.clientY);
        const leave = () => e.leave();
        window.addEventListener('pointermove', move, { passive: true });
        document.documentElement.addEventListener('pointerleave', leave);
        return () => {
            seen.disconnect();
            window.removeEventListener('pointermove', move);
            document.documentElement.removeEventListener('pointerleave', leave);
            e.stop();
        };
    }, []);

    return (
        <button type="button" className="flower" onClick={() => engine.current?.bloom()} aria-label="Make the flower bloom again">
            <canvas ref={canvas} aria-hidden="true" />
        </button>
    );
}

export default DotFlower;
