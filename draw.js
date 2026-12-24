import { W, H } from "./consts.js";

const max = Math.max;
const min = Math.min;
const floor = Math.floor;
const ceil = Math.ceil;

export function clear(target, sx, sy, tx, ty, color = 0) {
    drawRect(target, sx, sy, tx, ty, color);
}

export function drawRect(target, sx, sy, tx, ty, color) {
    for (let y = max(sy, 0); y <= min(ty, H - 1); y++) {
        for (let x = max(sx, 0); x <= min(tx, W - 1); x++) {
            target[y * W + x] = color;
        }
    }
}

export function drawCircle(target, cx, cy, r, color) {
    drawEllipse(target, cx, cy, r, r, color);
}

export function drawEllipse(target, cx, cy, a, b, color) {
    for (let y = max(floor(cy - b), 0); y <= min(ceil(cy + b), H - 1); y++) {
        for (let x = max(floor(cx - a), 0); x <= min(ceil(cx + a), W - 1); x++) {
            if ((x - cx) * (x - cx) / (a * a) + (y - cy) * (y - cy) / (b * b) <= 1) {
                target[y * W + x] = color;
            }
        }
    }
}

export function drawMoon(target, cx, cy, r, color) {
    for (let y = max(floor(cy - r), 0); y <= min(ceil(cy + r), H - 1); y++) {
        for (let x = max(floor(cx - r), 0); x <= min(ceil(cx + r), W - 1); x++) {
            if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r
                && (x - cx - 0.4 * r) * (x - cx - 0.4 * r) + (y - cy - 0.4 * r) * (y - cy - 0.4 * r) >= (0.8 * r) * (0.8 * r)) {
                target[y * W + x] = color;
            }
        }
    }
}