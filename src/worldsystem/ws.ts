import { EventSystem } from "../event/events";

export class WorldSystem {
    public state: Record<string,any>;
    EventManager: EventSystem;
    constructor() {
        this.state = {};
        this.EventManager = new EventSystem();
    }

    createProperty(name: string) {
        if (typeof this.state[name] == "undefined") {
            this.state[name] = "";
        }
    }

    set(name: string, value: any) {
        this.state[name] = value;
    }

    read(name: string) {
        return this.state[name];
    }
}