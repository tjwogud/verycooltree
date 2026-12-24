export class Animation {
    constructor(duration, update, easeFunc = null) {
        this.duration = duration;
        this.update = update;
        this.easeFunc = easeFunc ? easeFunc : (x => x);
        this.startTime = 0;
    }

    play() { return new Promise((resolve) => {
        this.startTime = 0;

        const frame = (timestamp) => {
            if (!this.startTime) this.startTime = timestamp;

            const t = Math.min((timestamp - this.startTime) / this.duration, 1);

            this.update(this.easeFunc(t));

            if (t < 1)
                requestAnimationFrame(frame);
            else
                resolve();
        };

        requestAnimationFrame(frame);
    });}
}

export function delay(ms) {
    return new Promise(res => setTimeout(res, ms))
};