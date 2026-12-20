export abstract class MovementOpportunityRegulator<TContext = unknown> {
    public readonly entityId: string;
    public interval: number;
    public elapsed = 0;
    public paused = false;

    constructor(entityId: string, interval: number) {
        this.entityId = entityId;
        this.interval = interval;
    }

    public abstract test(context: TContext): boolean;

    public tick(dt: number, context: TContext): boolean {
        if (this.paused || this.interval <= 0) return false;

        this.elapsed += dt;
        if (this.elapsed >= this.interval) {
            this.elapsed -= this.interval;
            return this.test(context);
        }

        return false;
    }

    public reset(): void {
        this.elapsed = 0;
    }
}
