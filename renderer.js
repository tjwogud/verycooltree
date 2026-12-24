import { W, H, WW, WH, CHARS } from "./consts.js";

export default class Renderer {
    constructor(canvas, frames, frameCount) {
        this.canvas = canvas;
        this.gl = canvas.getContext("webgl2");

        if (!this.gl) {
            document.getElementById("warn").hidden = false;
            throw new Error("WebGL 2 is not supported!");
        }

        this.textureData = new Uint8Array(frames.buffer);

        this.frameCount = frameCount;
    }

    async init() {
        const gl = this.gl;

        async function loadShader(path) {
            const res = await fetch(path);
            if (!res.ok)
                throw new Error(`Failed to load shader! (path: ${path})`);
            return res.text();
        }

        const vertex = await loadShader("./shaders/vertex.glsl");
        const fragment = await loadShader("./shaders/fragment.glsl");

        function compileShader(type, source) {
            const shader = gl.createShader(type);
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
                const log = gl.getShaderInfoLog(shader);
                gl.deleteShader(shader);
                throw new Error(`Can't compile shader:\n${log}`);
            }
            return shader;
        }

        const program = gl.createProgram();

        gl.attachShader(program, compileShader(gl.VERTEX_SHADER, vertex));
        gl.attachShader(program, compileShader(gl.FRAGMENT_SHADER, fragment));

        gl.linkProgram(program);

        this.program = program;

        this.vao = gl.createVertexArray();
        gl.bindVertexArray(this.vao);

        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);

        gl.bufferData(
            gl.ARRAY_BUFFER,
            new Float32Array([
                -1, -1,
                 1, -1,
                -1,  1,
                 1,  1
            ]),
            gl.STATIC_DRAW
        );

        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

        function initTexture(type) {
            gl.texParameteri(type, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
            gl.texParameteri(type, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
            gl.texParameteri(type, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(type, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        }

        this.texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texture);
        initTexture(gl.TEXTURE_2D_ARRAY);
        gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, W, H, this.frameCount);

        this.glyphAtlas = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, this.glyphAtlas);
        initTexture(gl.TEXTURE_2D);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        
        this.glyphCanvas = document.createElement("canvas");

        gl.useProgram(program);

        gl.uniform1i(gl.getUniformLocation(program, "uColors"), 0);
        gl.uniform1i(gl.getUniformLocation(program, "uFrameCount"), this.frameCount);
        gl.uniform1i(gl.getUniformLocation(program, "uGlyphAtlas"), 1);
        gl.uniform1i(gl.getUniformLocation(program, "uGlyphCount"), CHARS.length);

        gl.uniform2i(gl.getUniformLocation(program, "uSize"), W, H);
        gl.uniform2i(gl.getUniformLocation(program, "uGlyphSize"), WW, WH);
    }

    renderGlyphAtlas(width, height) {
        const gl = this.gl;

        const maxSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
        const multiplier = Math.floor(maxSize / (width * CHARS.length));
        
        gl.useProgram(this.program);
        gl.uniform1i(gl.getUniformLocation(this.program, "uGlyphCount"), CHARS.length * multiplier);

        console.log(`multiplier is ${multiplier}`);

        this.glyphCanvas.width = width * CHARS.length * multiplier;
        this.glyphCanvas.height = height;
        
        const ctx = this.glyphCanvas.getContext("2d", { willReadFrequently: true });

        ctx.clearRect(0, 0, width * CHARS.length, height);
        ctx.fillStyle = "white";
        ctx.font = `${height}px monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        for (let i = 0; i < CHARS.length; i++) {
            ctx.fillText(CHARS[i], width / 2 + width * i, height / 2);
        }

        const idxarr = new Uint32Array(CHARS.length);
        const data = ctx.getImageData(0, 0, width * CHARS.length, height).data;
        const density = new Float32Array(CHARS.length);
        for (let i = 0; i < CHARS.length; i++) {
            for (let y = 0; y < height; y++) {
                for (let x = i * width; x < (i + 1) * width; x++) {
                    if (data[(y * width * CHARS.length + x) * 4] > 0) {
                        density[i] += 1;
                    }
                }
            }
            idxarr[i] = i;
        }

        idxarr.sort((i, j) => density[i] - density[j]);

        ctx.clearRect(0, 0, width * CHARS.length * multiplier, height);
        
        const maxDensity = density[idxarr[CHARS.length - 1]];

        for (let i = 0, j = 0; i < CHARS.length * multiplier; i++) {
            const target = i / (CHARS.length * multiplier - 1) * maxDensity;

            while (j + 1 < CHARS.length && density[idxarr[j + 1]] <= target) {
                j++;
            }

            ctx.fillText(CHARS[idxarr[j]], width / 2 + width * i, height / 2);
        }

        gl.bindTexture(gl.TEXTURE_2D, this.glyphAtlas);

        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

        gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA, gl.RGBA,
            gl.UNSIGNED_BYTE,
            this.glyphCanvas
        );

        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    }

    render() {
        const gl = this.gl;

        gl.viewport(0, 0, this.canvas.width, this.canvas.height);
        
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texture);
        
        gl.texSubImage3D(
            gl.TEXTURE_2D_ARRAY,
            0,
            0, 0, 0,
            W, H, this.frameCount,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            this.textureData
        );

        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, this.glyphAtlas);
        
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);

        gl.bindVertexArray(this.vao);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
}