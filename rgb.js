export function rgb(r, g, b, a = 255) {
    r = Math.round(r) & 0xFF;
    g = Math.round(g) & 0xFF;
    b = Math.round(b) & 0xFF;
    a = Math.round(a) & 0xFF;
    return (a << 24) | (r << 16) | (g << 8) | b;
}

export function r(rgb) {
    return (rgb >> 16) & 0xFF;
}

export function g(rgb) {
    return (rgb >> 8) & 0xFF;
}

export function b(rgb) {
    return rgb & 0xFF;
}

export function a(rgb) {
    return (rgb >> 24) & 0xFF;
}