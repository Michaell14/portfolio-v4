import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { usePeek, type PeekId } from './peek';

interface WordProps {
    children: string;
    peek?: PeekId;
    // Small picture shown right before the first word.
    thumb?: string;
    thumbShape?: 'photo' | 'poster' | 'logo';
    // A path on this site, or a full URL that opens in a new tab.
    to?: string;
}

// An underlined phrase in the home page text. Pointing at it, focusing it, or
// tapping it shows its photo; with `to` it's also a link.
function Word({ children, peek, thumb, thumbShape = 'photo', to }: WordProps) {
    const { open, show, hide } = usePeek();
    const touch = useRef(false);

    const cut = children.indexOf(' ');
    const first = cut < 0 ? children : children.slice(0, cut), rest = cut < 0 ? '' : children.slice(cut);
    const content = (
        <>
            {/* Kept on one line so the picture never ends up alone at a line's end. */}
            <span className="whitespace-nowrap">
                {thumb && <img className={`thumb thumb-${thumbShape}`} src={thumb} alt="" />}
                {first}
            </span>
            {rest}
        </>
    );

    const handlers = peek ? {
        onPointerEnter: (e: React.PointerEvent<HTMLElement>) => { if (e.pointerType !== 'touch') show(peek, e.currentTarget, e.clientX, e.clientY); },
        onPointerLeave: (e: React.PointerEvent<HTMLElement>) => { if (e.pointerType !== 'touch') hide(); },
        onPointerDown: (e: React.PointerEvent<HTMLElement>) => { touch.current = e.pointerType === 'touch'; },
        onFocus: (e: React.FocusEvent<HTMLElement>) => { if (e.currentTarget.matches(':focus-visible')) show(peek, e.currentTarget); },
        onBlur: hide,
    } : {};

    if (to?.startsWith('/')) return <Link className="word" to={to} {...handlers}>{content}</Link>;
    if (to) return <a className="word" href={to} target="_blank" rel="noopener noreferrer" {...handlers}>{content}</a>;
    if (!peek) return <span className="word">{content}</span>;

    const toggle = (el: HTMLElement) => (open === peek ? hide() : show(peek, el));
    return (
        // A real <button> can't wrap across lines, and these phrases need to.
        <span
            className="word"
            role="button"
            tabIndex={0}
            aria-expanded={open === peek}
            {...handlers}
            onClick={(e) => { if (touch.current) toggle(e.currentTarget); }}
            onKeyDown={(e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                e.preventDefault();
                toggle(e.currentTarget);
            }}
        >
            {content}
        </span>
    );
}

export default Word;
