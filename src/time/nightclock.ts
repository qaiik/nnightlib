import type { EventSystem } from "../event/events"; 

export interface NightClockOptions {
  /** Real seconds per in-game hour (default: 60) */
  hourLength?: number;
  /** Hours in a shift where 0 = 12 AM and 6 = 6 AM (default: 6) */
  totalHours?: number;
  /** Starting hour index where 0 = 12 AM (default: 0) */
  startHour?: number;
}

export interface HourPassedPayload {
  hour: number;
  previousHour: number;
  label: string;
  elapsedSeconds: number;
}

export interface NightCompletePayload {
  totalHours: number;
  elapsedSeconds: number;
}

export class NightClock {
  private readonly events: EventSystem;

  public hourLength: number;
  public totalHours: number;
  public startHour: number;

  public elapsedSeconds: number = 0;
  public currentHour: number;
  public paused: boolean = false;
  public finished: boolean = false;

  constructor(
    eventSystem: EventSystem,
    { hourLength = 60, totalHours = 6, startHour = 0 }: NightClockOptions = {}
  ) {
    if (hourLength <= 0) {
      throw new Error("hourLength must be greater than 0");
    }

    this.events = eventSystem;
    this.hourLength = hourLength;
    this.totalHours = totalHours;
    this.startHour = startHour;
    this.currentHour = startHour;
  }

  /**
   * Advance the clock by delta time (in seconds).
   */
  public tick(dt: number): void {
    if (this.paused || this.finished || dt <= 0) return;

    this.elapsedSeconds += dt;

    // Loop handles large dt spikes so intermediate hour events are never skipped
    while (
      !this.finished &&
      this.elapsedSeconds >= (this.currentHour - this.startHour + 1) * this.hourLength
    ) {
      const previousHour = this.currentHour;
      this.currentHour++;

      const hourPayload: HourPassedPayload = {
        hour: this.currentHour,
        previousHour,
        label: this.formatHour(this.currentHour),
        elapsedSeconds: this.elapsedSeconds,
      };
      this.events.enqueue("HOUR_PASSED", hourPayload);

      if (this.currentHour >= this.totalHours) {
        this.finished = true;

        const completePayload: NightCompletePayload = {
          totalHours: this.totalHours,
          elapsedSeconds: this.elapsedSeconds,
        };
        this.events.enqueue("NIGHT_COMPLETE", completePayload);
      }
    }
  }

  /**
   * Dynamically change the length of each hour (in seconds).
   * Preserves progress percentage within the current hour.
   */
  public setHourLength(newHourLength: number): void {
    if (newHourLength <= 0) {
      throw new Error("hourLength must be greater than 0");
    }

    const completedHours = this.currentHour - this.startHour;
    const currentHourProgress =
      (this.elapsedSeconds - completedHours * this.hourLength) / this.hourLength;

    this.hourLength = newHourLength;
    this.elapsedSeconds =
      (completedHours + Math.max(0, currentHourProgress)) * this.hourLength;
  }

  /**
   * Reset the clock for a new night or retry.
   */
  public reset({ hourLength, totalHours, startHour }: NightClockOptions = {}): void {
    if (hourLength !== undefined) {
      if (hourLength <= 0) {
        throw new Error("hourLength must be greater than 0");
      }
      this.hourLength = hourLength;
    }
    if (totalHours !== undefined) this.totalHours = totalHours;
    if (startHour !== undefined) this.startHour = startHour;

    this.elapsedSeconds = 0;
    this.currentHour = this.startHour;
    this.paused = false;
    this.finished = false;
  }

  /**
   * Returns 0.0 -> 1.0 progress through the entire night.
   */
  public getNightProgress(): number {
    const totalDuration = (this.totalHours - this.startHour) * this.hourLength;
    return totalDuration <= 0 ? 1 : Math.min(1, this.elapsedSeconds / totalDuration);
  }

  /**
   * Returns 0.0 -> 1.0 progress through the current hour.
   */
  public getHourProgress(): number {
    if (this.finished) return 1;
    const completedSeconds = (this.currentHour - this.startHour) * this.hourLength;
    return Math.min(
      1,
      Math.max(0, (this.elapsedSeconds - completedSeconds) / this.hourLength)
    );
  }

  /**
   * Helper to format numeric hour (0 -> "12 AM", 1 -> "1 AM", etc.)
   */
  public formatHour(hour: number = this.currentHour): string {
    const normalized = ((hour % 24) + 24) % 24;
    if (normalized === 0) return "12 AM";
    if (normalized < 12) return `${normalized} AM`;
    if (normalized === 12) return "12 PM";
    return `${normalized - 12} PM`;
  }
}
