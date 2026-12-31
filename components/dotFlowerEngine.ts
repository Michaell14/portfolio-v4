import { SHAPES } from './shapes';

interface FlowerData {
    c: number;   // columns
    r: number;   // rows
    f: string[]; // frames, run-length coded: a letter a-f is a dot size, the number after it a repeat count
}

const COLORS = [SHAPES.circle.color, SHAPES.square.color, SHAPES.triangle.color];
const REACH = 84; // how far from the pointer dots react, in px

// The dot flower. It draws itself open, then dots near the pointer lean away
// and turn into the site's shapes. It only runs frames while something moves.
export class DotFlowerEngine {
    private frames: number[][];
    private still = window.matchMedia('(prefers-reduced-motion: reduce)');
    private progress = 0;
    private last = 0;
    private raf = 0;
    private width = 0;
    private cell = 0;
    private scale = 1;
    private pointer = { x: 0, y: 0, tx: 0, ty: 0, pull: 0, target: 0 };
    private resize: ResizeObserver;
    private canvas: HTMLCanvasElement;
    private data: FlowerData;

    constructor(canvas: HTMLCanvasElement, data: FlowerData) {
        this.canvas = canvas;
        this.data = data;
        this.frames = data.f.map((frame) => {
            const dots: number[] = [];
            for (const m of frame.matchAll(/([a-f])(\d*)/g)) {
                for (let i = 0, n = Number(m[2]) || 1; i < n; i++) dots.push(m[1].charCodeAt(0) - 97);
            }
            return dots;
        });
        this.resize = new ResizeObserver(() => this.fit());
        this.resize.observe(canvas);
        this.fit();
    }

    bloom() {
        this.progress = this.still.matches ? 1 : 0;
        this.wake();
    }

    move(clientX: number, clientY: number) {
        const box = this.canvas.getBoundingClientRect(), p = this.pointer;
        const x = clientX - box.left, y = clientY - box.top;
        const near = x > -60 && y > -60 && x < box.width + 60 && y < box.height + 60;
        if (!near && !p.target) return;
        p.tx = x;
        p.ty = y;
        if (near && p.pull < .02) { p.x = x; p.y = y; }
        p.target = near ? 1 : 0;
        this.wake();
    }

    leave() {
        this.pointer.target = 0;
        this.wake();
    }

    stop() {
        cancelAnimationFrame(this.raf);
        this.resize.disconnect();
    }

    private fit() {
        this.width = this.canvas.clientWidth || 600;
        this.cell = this.width / this.data.c;
        this.scale = Math.min(3, (window.devicePixelRatio || 1) * 1.5);
        this.canvas.width = this.width * this.scale;
        this.canvas.height = this.cell * this.data.r * this.scale;
        this.wake();
    }

    private wake() {
        if (this.raf) return;
        this.last = performance.now();
        this.raf = requestAnimationFrame(this.tick);
    }

    private tick = (now: number) => {
        const dt = Math.max(0, Math.min(50, now - this.last)), p = this.pointer;
        this.last = now;
        if (this.progress < 1) this.progress = this.still.matches ? 1 : Math.min(1, this.progress + dt / 2600);
        const ease = 1 - Math.pow(.9, dt / 16);
        p.x += (p.tx - p.x) * ease * 1.6;
        p.y += (p.ty - p.y) * ease * 1.6;
        p.pull += (p.target - p.pull) * ease;
        this.draw();
        const busy = this.progress < 1
            || Math.abs(p.target - p.pull) > .01
            || (p.pull > .02 && Math.hypot(p.tx - p.x, p.ty - p.y) > .3);
        this.raf = busy ? requestAnimationFrame(this.tick) : 0;
    };

    private draw() {
        const g = this.canvas.getContext('2d');
        if (!g) return;
        const { c, r } = this.data, s = this.cell, p = this.pointer;
        g.setTransform(this.scale, 0, 0, this.scale, 0, 0);
        g.clearRect(0, 0, this.width, s * r);

        // Blend between the two frames either side of where the bloom has got to.
        const at = (1 - Math.pow(1 - this.progress, 2.2)) * (this.frames.length - 1);
        const i0 = Math.floor(at), mix = at - i0;
        const from = this.frames[i0], to = this.frames[Math.min(i0 + 1, this.frames.length - 1)];

        for (let i = 0; i < c * r; i++) {
            const level = from[i] + (to[i] - from[i]) * mix;
            if (level < .15) continue;
            let x = (i % c + .5) * s, y = (Math.floor(i / c) + .5) * s, near = 0;
            if (p.pull > .02) {
                const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy);
                if (d < REACH) {
                    near = (1 - d / REACH) * p.pull;
                    const push = near * near * 16 / (d || 1);
                    x += dx * push;
                    y += dy * push;
                }
            }
            this.dot(g, x, y, (.09 + level * .075) * s, near, i);
        }
    }

    private dot(g: CanvasRenderingContext2D, x: number, y: number, radius: number, near: number, i: number) {
        const kind = near < .12 ? 0 : (i * 7 + (i >> 3)) % 3;
        const q = near < .12 ? radius : radius + near * this.cell * .5;
        g.fillStyle = near < .12 ? '#18181B' : COLORS[kind];
        g.beginPath();
        if (kind === 0) {
            g.arc(x, y, q, 0, Math.PI * 2);
        } else if (kind === 1) {
            g.rect(x - q * .9, y - q * .9, q * 1.8, q * 1.8);
        } else {
            g.moveTo(x, y - q * 1.1);
            g.lineTo(x + q * 1.15, y + q * .9);
            g.lineTo(x - q * 1.15, y + q * .9);
        }
        g.fill();
    }
}
