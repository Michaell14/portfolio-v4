import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PeekContext, type PeekId } from './peek';
import Shape from './Shape';

const PHOTOS: { id: PeekId, src: string, alt: string, position?: string }[] = [
    { id: 'me', src: '/assets/me.webp', alt: 'Michael next to a bronze ram statue', position: '100% 50%' },
    { id: 'climbing', src: '/assets/climbing.webp', alt: 'Michael on a bouldering wall' },
    { id: 'travel', src: '/assets/travel.webp', alt: 'Michael and two friends in a forest' },
    { id: 'robinhood', src: '/assets/robinhood.webp', alt: 'A Robinhood team gathering outdoors' },
    { id: 'kensho', src: '/assets/kensho.webp', alt: 'The Kensho team' },
    { id: 'saigon', src: '/assets/saigon.webp', alt: 'The office team in Ho Chi Minh City' },
];
const FAN = ['oldboy', 'fantastic-mr-fox', 'interstellar', '12-angry-men'];
const SHAPE_ORDER = ['circle', 'square', 'triangle'] as const;

// Wraps the home page. Draws the big photo that pops up over a highlighted
// word, and the small shape that trails the pointer over the text.
function PeekStage({ children }: { children: React.ReactNode }) {
    const [open, setOpen] = useState<PeekId | null>(null);
    const [warm, setWarm] = useState(false);
    const stage = useRef<HTMLDivElement>(null);
    const float = useRef<HTMLDivElement>(null);
    const trail = useRef<HTMLDivElement>(null);
    const motion = useRef({
        raf: 0,
        shown: false,
        photo: { x: 0, y: 0, tx: 0, ty: 0, tilt: 0 },
        anchor: null as { x: number, pointer: number } | null,
        trail: { x: 0, y: 0, tx: 0, ty: 0, on: false },
    });

    const place = useCallback(() => {
        const { photo, trail: t } = motion.current;
        const tilt = Math.max(-6, Math.min(6, photo.tilt * .4));
        if (float.current) float.current.style.transform = `translate(${photo.x}px,${photo.y}px) rotate(${tilt}deg)`;
        if (trail.current) trail.current.style.transform = `translate(${t.x}px,${t.y}px)`;
    }, []);

    const run = useCallback(() => {
        const m = motion.current;
        if (m.raf) return;
        const step = () => {
            const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            const { photo: p, trail: t } = m, ease = still ? 1 : .18, dx = (p.tx - p.x) * ease;
            p.x += dx;
            p.y += (p.ty - p.y) * ease;
            p.tilt += ((still ? 0 : dx) - p.tilt) * .2;
            t.x += (t.tx - t.x) * .14;
            t.y += (t.ty - t.y) * .14;
            place();
            const left = Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) + Math.abs(p.tilt)
                + (t.on ? Math.abs(t.tx - t.x) + Math.abs(t.ty - t.y) : 0);
            m.raf = left > .2 ? requestAnimationFrame(step) : 0;
        };
        m.raf = requestAnimationFrame(step);
    }, [place]);

    const hide = useCallback(() => {
        motion.current.shown = false;
        motion.current.anchor = null;
        setOpen(null);
    }, []);

    // The photo sits just above the word. If there's no room up there it goes
    // beside the paragraph, or below the word when there's no room there either.
    const show = useCallback((id: PeekId, word: HTMLElement, clientX?: number, clientY?: number) => {
        if (!stage.current || !float.current) return;
        const m = motion.current, box = stage.current.getBoundingClientRect(), full = stage.current.offsetWidth;
        const lines = [...word.getClientRects()];
        const line = lines.find((r) => clientY !== undefined && clientY >= r.top && clientY <= r.bottom) ?? lines[0];
        if (!line) return;
        const width = Math.min(380, full - 24), height = width * 2 / 3;
        float.current.style.width = `${width}px`;
        float.current.style.height = `${height}px`;

        const middle = (line.left + line.right) / 2 - box.left;
        let x = middle - width / 2, y = line.top - box.top - height - 14;
        if (line.top < height + 24) {
            const edge = (word.closest('.say')?.getBoundingClientRect().right ?? line.right) - box.left;
            if (full - edge > width) {
                x = edge + 8;
                y = line.top - box.top - 30;
            } else {
                y = line.bottom - box.top + 14;
            }
        }
        x = Math.max(12, Math.min(full - width - 12, x));
        m.anchor = { x, pointer: clientX === undefined ? middle : clientX - box.left };
        m.photo.tx = x;
        m.photo.ty = y;
        if (!m.shown) {
            Object.assign(m.photo, { x, y, tilt: 0 });
            place();
        }
        m.shown = true;
        setWarm(true);
        setOpen(id);
        run();
    }, [place, run]);

    // The big photos aren't needed to paint the page, so they're fetched once
    // the browser is idle rather than up front.
    useEffect(() => {
        // Safari only picked up requestIdleCallback in 16.4, so keep a fallback.
        if (typeof window.requestIdleCallback === 'function') {
            const handle = window.requestIdleCallback(() => setWarm(true), { timeout: 3000 });
            return () => window.cancelIdleCallback(handle);
        }
        const handle = window.setTimeout(() => setWarm(true), 1500);
        return () => window.clearTimeout(handle);
    }, []);

    // A tap anywhere else, or Escape, closes the photo.
    useEffect(() => {
        if (!open) return;
        const tap = (e: PointerEvent) => { if (!(e.target as Element).closest?.('.word')) hide(); };
        const key = (e: KeyboardEvent) => { if (e.key === 'Escape') hide(); };
        document.addEventListener('pointerdown', tap);
        document.addEventListener('keydown', key);
        return () => {
            document.removeEventListener('pointerdown', tap);
            document.removeEventListener('keydown', key);
        };
    }, [open, hide]);

    useEffect(() => {
        const m = motion.current;
        return () => { cancelAnimationFrame(m.raf); m.raf = 0; };
    }, []);

    const onPointerMove = (e: React.PointerEvent) => {
        if (e.pointerType === 'touch' || !stage.current) return;
        const m = motion.current, t = m.trail, box = stage.current.getBoundingClientRect();
        const target = e.target as Element, say = target.closest<HTMLElement>('.say');
        t.tx = e.clientX - box.left + 16;
        t.ty = e.clientY - box.top + 18;
        if (!t.on) { t.x = t.tx; t.y = t.ty; }
        t.on = !!say;
        if (trail.current) trail.current.dataset.shape = say && !target.closest('.word') ? say.dataset.shape : '';
        if (m.anchor) m.photo.tx = m.anchor.x + (e.clientX - box.left - m.anchor.pointer) * .12;
        run();
    };

    const onPointerLeave = () => {
        if (trail.current) trail.current.dataset.shape = '';
        motion.current.trail.on = false;
    };

    const controls = useMemo(() => ({ open, show, hide }), [open, show, hide]);

    return (
        <PeekContext.Provider value={controls}>
            <div ref={stage} className="stage" onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
                {children}

                <div ref={trail} className="trail" aria-hidden="true">
                    {SHAPE_ORDER.map((name) => <Shape key={name} name={name} size={22} className={name} />)}
                </div>

                <div ref={float} className="peek">
                    {warm && PHOTOS.map(({ id, src, alt, position }) => (
                        <img key={id} src={src} alt={alt} className="peek-photo" data-on={open === id} aria-hidden={open !== id} style={{ objectPosition: position }} />
                    ))}
                    {warm && FAN.map((name, i) => (
                        <img
                            key={name}
                            src={`/posters/${name}.webp`}
                            alt=""
                            className="peek-poster"
                            style={open === 'movies'
                                ? { opacity: 1, transform: `translateX(${i * 68}px) rotate(${(i - 1.5) * 6}deg)` }
                                : { opacity: 0, transform: 'translateX(100px) scale(.8)' }}
                        />
                    ))}
                    <p className="peek-note" data-on={open === 'learn'} aria-hidden={open !== 'learn'}>I want to learn more about: everything!</p>
                </div>
            </div>
        </PeekContext.Provider>
    );
}

export default PeekStage;
