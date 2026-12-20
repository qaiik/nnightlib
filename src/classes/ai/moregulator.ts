import { GameRng, globalRng } from "../../rng/rng";

export abstract class MovementOpportunityRegulator {
    public readonly entityId: string;
    public paused = false;

    constructor(entityId: string) {
        this.entityId = entityId;
    }

    public abstract tick(dt: number): boolean;
    public reset(): void { }
}


export class AIRollRegulator extends MovementOpportunityRegulator {
    public interval: number;
    public aiLevel: number;
    public maxLevel: number;
    public elapsed = 0;
    private readonly rng: GameRng;

    constructor(
        entityId: string,
        interval: number = 5.0,
        aiLevel: number = 0,
        maxLevel: number = 20,
        rng: GameRng = globalRng
    ) {
        super(entityId);
        this.interval = interval;
        this.aiLevel = aiLevel;
        this.maxLevel = maxLevel;
        this.rng = rng;
    }

    public override tick(dtSeconds: number): boolean {
        if (this.paused || this.interval <= 0) return false;

        this.elapsed += dtSeconds;
        if (this.elapsed < this.interval) {
            return false;
        }

        this.elapsed %= this.interval;
        return this.roll();
    }

    private roll(): boolean {
        if (this.aiLevel <= 0) return false;
        if (this.aiLevel >= this.maxLevel) return true;

        // Passes entityId tag so every roll is traceable in globalRng.traceLog
        const value = this.rng.nextInt(this.maxLevel, `${this.entityId}:ai-roll`);
        return value <= this.aiLevel;
    }

    public override reset(): void {
        this.elapsed = 0;
    }
}
