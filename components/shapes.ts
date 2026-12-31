// The four shapes that run through the site. Each path is drawn in a 16x16 box
// and can be shifted right by x, so a row of them fits in a single path.
export const SHAPES = {
    circle: { color: '#E5322D', at: (x = 0) => `M${x + 8} 1a7 7 0 1 0 0 14a7 7 0 1 0 0-14z` },
    square: { color: '#2354E6', at: (x = 0) => `M${x + 2} 2h12v12H${x + 2}z` },
    triangle: { color: '#17924A', at: (x = 0) => `M${x + 8} 1.5L${x + 15.5} 14.5H${x + .5}z` },
    diamond: { color: '#E59A00', at: (x = 0) => `M${x + 8} .5L${x + 15.5} 8L${x + 8} 15.5L${x + .5} 8z` },
};

export type ShapeName = keyof typeof SHAPES;
