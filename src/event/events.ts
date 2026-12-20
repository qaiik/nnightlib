export type EventCallback<T = any> = (payload: T) => void;

interface QueuedEvent {
    name: string;
    payload: any;
}

export class EventSystem<TEvents extends Record<string, any> = Record<string, any>> {
    private listeners = new Map<string, Set<EventCallback>>();
    private queue: QueuedEvent[] = [];

    // 1. Subscribe to an event (returns an unsubscribe function)
    public on<K extends keyof TEvents & string>(
        event: K,
        callback: EventCallback<TEvents[K]>
    ): () => void {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, new Set());
        }
        this.listeners.get(event)!.add(callback);

        return () => this.off(event, callback);
    }

    // 2. Subscribe once (automatically removes itself after firing once)
    public once<K extends keyof TEvents & string>(
        event: K,
        callback: EventCallback<TEvents[K]>
    ): () => void {
        const wrapper: EventCallback<TEvents[K]> = (payload) => {
            this.off(event, wrapper);
            callback(payload);
        };
        return this.on(event, wrapper);
    }

    // 3. Unsubscribe from an event
    public off<K extends keyof TEvents & string>(
        event: K,
        callback: EventCallback<TEvents[K]>
    ): void {
        this.listeners.get(event)?.delete(callback);
    }

    // 4. Fire an event immediately
    public emit<K extends keyof TEvents & string>(
        event: K,
        ...args: TEvents[K] extends void ? [] : [payload: TEvents[K]]
    ): void {
        this.dispatch(event, args[0]);
    }

    // 5. Queue an event to fire safely at the end of the current frame/tick
    public enqueue<K extends keyof TEvents & string>(
        event: K,
        ...args: TEvents[K] extends void ? [] : [payload: TEvents[K]]
    ): void {
        this.queue.push({ name: event, payload: args[0] });
    }

    // 6. Deliver all queued events (call once per tick in your main game loop)
    public flush(): void {
        // Process only the current batch so newly enqueued events wait for next tick
        const batch = this.queue.splice(0, this.queue.length);
        for (const item of batch) {
            this.dispatch(item.name, item.payload);
        }
    }

    // 7. Reset everything when restarting a night
    public clear(): void {
        this.listeners.clear();
        this.queue = [];
    }

    // Internal untyped runner shared by `emit` and `flush`
    private dispatch(event: string, payload: any): void {
        const set = this.listeners.get(event);
        if (!set) return;

        // Snapshot the set so unsubscribing inside a listener doesn't skip others
        for (const fn of [...set]) {
            fn(payload);
        }
    }
}
