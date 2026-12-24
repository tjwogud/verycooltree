import * as RGB from "./rgb.js";
import Renderer from "./renderer.js";
import { Animation, delay } from "./animation.js";
import Easings from "./easings.js";
import * as Draw from "./draw.js";

import { W, H, WW, WH } from "./consts.js";
    
(async () => {
    const canvas = document.getElementById("txt");

    const frameCount = 5;
    const frames = new Uint32Array(H * W * frameCount);

    const base = new Uint32Array(frames.buffer, 0, W * H);
    const leaf = new Uint32Array(frames.buffer, W * H * 4 * 1, W * H);
    const deco = new Uint32Array(frames.buffer, W * H * 4 * 2, W * H);
    const line = new Uint32Array(frames.buffer, W * H * 4 * 3, W * H);
    const snow = new Uint32Array(frames.buffer, W * H * 4 * 4, W * H);

    const renderer = new Renderer(canvas, frames, frameCount);

    await renderer.init();

    setInterval(() => renderer.render(), 1000 / 30);

    const resize = () => {
        const dpr = window.devicePixelRatio || 1;

        const cellHeight = Math.floor(window.innerHeight * dpr / WH / 2) * 2;
        const cellWidth = cellHeight / 2;

        canvas.width = cellWidth * WW;
        canvas.height = cellHeight * WH;

        renderer.renderGlyphAtlas(cellWidth, cellHeight);
    };

    window.addEventListener("resize", resize);
    resize();



    function rand(min, max) {
        return Math.random() * (max - min) + min;
    }

    class SnowData {
        constructor() {
            this.randomize();
        }
        
        randomize() {
            this.opacity = rand(0.2, 1);
            this.size = rand(0.5, 1.5);
            this.a = rand(1, 5);
            this.b = rand(5, 10) * Math.PI;
            this.c = rand(0, W);
            this.speed = rand(0.7, 2) / 100;
        }

        calcX(now = Date.now()) {
            return this.a * Math.sin(this.calcY(now) / this.b) + this.c;
        }

        calcY(now = Date.now()) {
            const dt = now - this.time;
            return H - dt * this.speed;
        }
    };

    const MAX_SNOW = 1000;
    const snowDatas = Array.from({ length: MAX_SNOW }, () => new SnowData());
    const snowUsings = Array.from({ length: MAX_SNOW }, () => 0);
    let lastSnowTime = Date.now() - 200 * 100;
    const snowAnim = () => {
        Draw.clear(snow, 0, 0, W-1, H-1);

        const elapsed = Date.now() - lastSnowTime;
        lastSnowTime = Date.now();

        const delayed = Math.min(Math.round(elapsed / 100) - 1, 200);

        for (let d = delayed; d >= 0; d--) {
            let cnt = Math.round(rand(0, 5));
            const curTime = Date.now() - d * 100;
            for (let i = 0; i < MAX_SNOW; i++) {
                if (snowUsings[i] == 0 && cnt > 0) {
                    snowUsings[i] = 1;
                    snowDatas[i].randomize();
                    snowDatas[i].time = curTime;
                    cnt -= 1;
                }

                if (snowUsings[i] == 1) {
                    let x = Math.round(snowDatas[i].calcX(curTime));
                    let y = Math.round(snowDatas[i].calcY(curTime));
                    if (y < 0) {
                        snowUsings[i] = 0;
                        continue;
                    }
                    if (d == 0) Draw.drawCircle(snow, x, y, snowDatas[i].size, RGB.rgb(255, 255, 255, snowDatas[i].opacity * 255));
                }
            }

            if (cnt > 0) {
                console.log(`not enough snow! ${cnt} left`);
            }
        }
    };
    setInterval(snowAnim, 100);
    snowAnim();



    Draw.drawMoon(base, W / 2, H / 2, 30, RGB.rgb(255, 255, 120));

    await delay(1000);

    const introAnim = new Animation(2000, t => {
        Draw.clear(base, 0, 0, W-1, H-1);

        Draw.drawMoon(base, W / 2, H / 2 + (H / 2 + 15) * t, 30 * (1 - t * 0.5), RGB.rgb(255, 255, 120));
        if (t >= 0.5) Draw.drawRect(base, 0, 0, W-1, H * 0.5 * Math.max(0, t - 0.5), RGB.rgb(255, 255, 255));
    }, Easings.easeOutQuad);

    await introAnim.play();

    await delay(500);



    const logAnim = new Animation(3000, t => {
        Draw.drawEllipse(base, W / 2, 0.1 * H + t * H / 2, 6, 2, RGB.rgb(128, 64, 0));
    });

    logAnim.play();

    await delay(1000);

    const LEAF_COUNT = 6;
    const LEAF_ANGLE = 20 * Math.PI / 180;
    const LEAF_HEIGHT = H * 0.6;
    const LEAF_INTRO = 0.2;
    for (let i = LEAF_COUNT - 1; i >= 0; i--) {
        const d = LEAF_HEIGHT * i / (LEAF_COUNT - 1);

        const leafAnim1 = new Animation(3000 / LEAF_COUNT * LEAF_INTRO, t => {
            const theta = -Math.PI / 2 + LEAF_ANGLE * (i % 2 == 0 ? -1 : 1);
            Draw.drawCircle(leaf, W / 2 + d * Math.cos(theta), H * 0.8 + d * Math.sin(theta), 10 * t, RGB.rgb(0, 96, 36))
        }, Easings.easeInQuad);
        
        await leafAnim1.play();

        const leafAnim2 = new Animation(3000 / LEAF_COUNT * (1 - LEAF_INTRO), t => {
            const theta = -Math.PI / 2 + LEAF_ANGLE * (2 * t - 1) * (i % 2 == 0 ? 1 : -1);
            Draw.drawCircle(leaf, W / 2 + d * Math.cos(theta), H * 0.8 + d * Math.sin(theta), 10, RGB.rgb(0, 96, 36));
        }, Easings.easeOutQuad);

        await leafAnim2.play();
    }



    const DECO_COUNT = 15;
    const DECO_MIN_DIST = 16;
    const DECO_MAX_DIST = 24;
    const decos = [];
    const deco_colors = [];
    for (let i = 0; i < DECO_COUNT; i++) {
        deco_colors[i] = Math.floor(i / (DECO_COUNT / 3));
    }
    deco_colors.sort(() => rand(-1, 1));
    for (let i = 0; i < DECO_COUNT; i++) {
        for (let attempt = 0; attempt < 10000; attempt++) {
            const theta = -Math.PI / 2 + LEAF_ANGLE * (Math.random() * 2 - 1);
            const d = (LEAF_HEIGHT + 16) * Math.sqrt(Math.random());
            const size = rand(3, 4);

            const x = W / 2 + d * Math.cos(theta);
            const y = H * 0.8 + 8 + d * Math.sin(theta);

            if (decos.some(p => (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y) < DECO_MIN_DIST * DECO_MIN_DIST))
                continue;

            if (decos.length > 8 && decos.every(p => (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y) > DECO_MAX_DIST * DECO_MAX_DIST))
                continue;

            const color = [0xFF0000, 0xFFFF00, 0x0000FF][deco_colors[i]];
            const decoAnim = new Animation(500, t => {
                const r = 255 * (1 - t) + RGB.r(color) * t;
                const g = 255 * (1 - t) + RGB.g(color) * t;
                const b = 255 * (1 - t) + RGB.b(color) * t;
                Draw.drawCircle(deco, x, y, size, RGB.rgb(r, g, b));
            }, Easings.easeInQuad);
            decoAnim.play();
            await delay(200);

            decos.push({x: x, y: y});
            break;
        }
    }



    const STAR_POSITIONS = [{x: 0, y: 8}, {x: -4, y: -5}, {x: 7, y: 2}, {x: -7, y: 2}, {x: 4, y: -5}];
    for (let i = 0; i < STAR_POSITIONS.length; i++) {
        const cur = STAR_POSITIONS[i];
        const nxt = STAR_POSITIONS[(i + 1) % STAR_POSITIONS.length];
        const starAnim = new Animation(500, t => {
            const x = W / 2 + cur.x * (1 - t) + nxt.x * t;
            const y = 0.88 * H + cur.y * (1 - t) + nxt.y * t;
            Draw.drawCircle(deco, x, y, 0.5, RGB.rgb(255, 255, 64));
        }, Easings.easeOutQuad);
        await starAnim.play();
    }



    const img = new Image();
    const imgCanvas = document.createElement("canvas");
    imgCanvas.width = 80, imgCanvas.height = 50;
    img.onload = () => {
        const ctx = imgCanvas.getContext("2d");
        ctx.drawImage(img, 0, 0, imgCanvas.width, imgCanvas.height);
        const data = ctx.getImageData(0, 0, imgCanvas.width, imgCanvas.height).data;
        const lineAnim = new Animation(1000, t => {
            for (let i = 0; i < imgCanvas.height; i++) {
                for (let j = 0; j < imgCanvas.width * t; j++) {
                    const color = data[(i * imgCanvas.width + j) * 4];
                    const alpha = data[(i * imgCanvas.width + j) * 4 + 3];
                    const x = Math.round(W / 2 + j - imgCanvas.width / 2);
                    const y = Math.round(H * 0.5 - i + imgCanvas.height / 2);
                    line[y * W + x] = RGB.rgb(color, color, color, alpha);
                }
            }
        }, Easings.easeOutQuad);
        lineAnim.play();
    };
    img.src = "./handwriting.png";
})();