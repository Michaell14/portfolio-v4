import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import Shape from './Shape';

const EMAIL = 'limichael319@gmail.com';

// Copies the address on click. If the browser won't allow that, it shows the
// address instead so it can still be read or selected.
function EmailButton() {
    const [label, setLabel] = useState('Email');
    const timer = useRef<number>(undefined);
    useEffect(() => () => window.clearTimeout(timer.current), []);

    const copy = async () => {
        let next = EMAIL;
        try {
            await navigator.clipboard.writeText(EMAIL);
            next = 'Copied';
        } catch {
            // Falls through to showing the address.
        }
        setLabel(next);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setLabel('Email'), next === EMAIL ? 8000 : 2400);
    };

    return <button type="button" onClick={copy} aria-live="polite" title={EMAIL}>{label}</button>;
}

function ReviewsHeader() {
    return (
        <header className="site-header">
            <Link to="/" className="logo" aria-label="Michael Li, home">
                <Shape name="circle" size={14} />
                <Shape name="square" size={14} />
                <Shape name="triangle" size={14} />
                <span>Michael Li</span>
            </Link>
            <nav>
                <NavLink to="/" end>Home</NavLink>
                <NavLink to="/reviews">Reviews</NavLink>
                <a href="https://www.linkedin.com/in/itsmichaelli/" target="_blank" rel="noopener noreferrer">LinkedIn</a>
                <a href="https://github.com/Michaell14" target="_blank" rel="noopener noreferrer">GitHub</a>
                <EmailButton />
            </nav>
        </header>
    );
}

export default ReviewsHeader;
