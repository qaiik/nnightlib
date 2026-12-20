// String -> four 32-bit seeds for sfc32
function xmur3(str: string): () => number {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) {
        h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
        h = (h << 13) | (h >>> 19);
    }
    return () => {
        h = Math.imul(h ^ (h >>> 16), 2246822507);
        h = Math.imul(h ^ (h >>> 13), 3266489909);
        return (h ^= h >>> 16) >>> 0;
    };
}

// sfc32 PRNG returning a float in [0, 1)
function createSfc32(a: number, b: number, c: number, d: number): () => number {
    return () => {
        a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
        let t = (a + b) | 0;
        a = b ^ (b >>> 9);
        b = (c + (c << 3)) | 0;
        c = (c << 21) | (c >>> 11);
        d = (d + 1) | 0;
        t = (t + d) | 0;
        c = (c + t) | 0;
        return (t >>> 0) / 4294967296;
    };
}

export interface RngTraceEntry {
    step: number;
    tag: string;
    value: number;
}

export class GameRng {
    public seed: string;
    public callCount = 0;
    public tracing = false;
    public traceLog: RngTraceEntry[] = [];
    private rawNext: () => number;

    constructor(seed: string = "default-night-seed") {
        this.seed = seed;
        this.rawNext = this.initGenerator(seed);
    }

    private initGenerator(seed: string): () => number {
        const seedGen = xmur3(seed);
        const fn = createSfc32(seedGen(), seedGen(), seedGen(), seedGen());
        // Warm up sfc32 (15 rounds) to mix weak seeds
        for (let i = 0; i < 15; i++) fn();
        return fn;
    }

    public reseed(seed: string): void {
        this.seed = seed;
        this.callCount = 0;
        this.traceLog = [];
        this.rawNext = this.initGenerator(seed);
    }
    public next(tag: string = "unlabeled"): number {
        const value = this.rawNext();
        this.callCount++;

        if (this.tracing) {
            this.traceLog.push({ step: this.callCount, tag, value });
        }
        return value;
    }

    public nextInt(max: number, tag: string = "unlabeled"): number {
        return Math.floor(this.next(tag) * max) + 1;
    }
}

// Global singleton instance
export const globalRng = new GameRng();
