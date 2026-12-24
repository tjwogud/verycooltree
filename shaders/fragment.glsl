#version 300 es
precision highp float;
precision highp int;

in vec2 uv;
out vec4 outColor;

#define MAX_FRAMES 10
uniform highp sampler2DArray uColors;
uniform int uFrameCount;
uniform sampler2D uGlyphAtlas;
uniform int uGlyphCount;

uniform ivec2 uSize;
uniform ivec2 uGlyphSize;

// https://gist.github.com/983/e170a24ae8eba2cd174f
vec4 rgb2hsv(vec4 c) {
    vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
    vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
    vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));

    float d = q.x - min(q.w, q.y);
    float e = 1.0e-10;
    return vec4(abs(q.z + (q.w - q.y) / (6.0 * d + e)), d / (q.x + e), q.x, c.a);
}
vec4 hsv2rgb(vec4 c) {
    vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
    vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
    return vec4(c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y), c.a);
}

float getGlyph(vec2 local, int index) {
    vec2 uv = vec2(
        (float(index) + local.x) / float(uGlyphCount),
        local.y
    );

    return texture(uGlyphAtlas, uv).a;
}

void main() {
    ivec2 cell = ivec2(floor(uv * vec2(uGlyphSize)));
    cell.y *= 2;

    vec4 color = vec4(0, 0, 0, 0);

    for (int i = 0; i < MAX_FRAMES; ++i) {
        if (i >= uFrameCount) break;
        vec4 uColor = texelFetch(uColors, ivec3(cell, i), 0).bgra;
        vec4 lColor = texelFetch(uColors, ivec3(cell + ivec2(0, 1), i), 0).bgra;

        vec4 newColor = (uColor + lColor) / 2.0;

        color = color * (1.0 - newColor.a) + newColor * newColor.a;
    }

    vec2 local = fract(uv * vec2(uGlyphSize));

    vec4 hsv = rgb2hsv(color);

    int idx = int(floor(min(hsv.z, 0.9999) * float(uGlyphCount)));
    float mask = getGlyph(local, idx);
    hsv.z = 1.0;

    vec4 rgb = hsv2rgb(hsv);

    outColor = vec4(rgb * mask);
}