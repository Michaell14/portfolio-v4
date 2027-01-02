import { createContext, useContext } from 'react';

// What a highlighted word shows when you point at it.
export type PeekId = 'me' | 'climbing' | 'travel' | 'movies' | 'learn' | 'robinhood' | 'kensho' | 'saigon';

export interface PeekControls {
    open: PeekId | null;
    // clientX/Y pick the line the pointer is on when a phrase wraps onto two.
    show: (id: PeekId, word: HTMLElement, clientX?: number, clientY?: number) => void;
    hide: () => void;
}

export const PeekContext = createContext<PeekControls>({ open: null, show: () => {}, hide: () => {} });
export const usePeek = () => useContext(PeekContext);
