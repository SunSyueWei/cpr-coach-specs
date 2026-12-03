// CprCoachState — owns CPR session state (phase, compression timestamps, rate, count, elapsed, cycles); no scene access.

export type CprPhase = "IDLE" | "PLACED" | "CPR" | "SCORE";

export interface CompressResult {
  cycleCompleted: boolean;
  sessionEnded: boolean;
}

export class CprCoachState {
  private phase: CprPhase = "IDLE";
  private stamps: number[] = [];
  private count = 0;
  private startTime = -1;
  private endTime = -1;
  private readonly cycleLength: number;
  private readonly maxCycles: number;
  private readonly rateWindow: number;

  constructor(cycleLength: number, maxCycles: number, rateWindow: number) {
    this.cycleLength = Math.max(1, Math.round(cycleLength));
    this.maxCycles = Math.max(0, Math.round(maxCycles));
    this.rateWindow = Math.max(1, Math.round(rateWindow));
  }

  getPhase(): CprPhase {
    return this.phase;
  }

  setPhase(p: CprPhase): void {
    this.phase = p;
  }

  beginSession(nowSec: number): void {
    this.stamps = [];
    this.count = 0;
    this.startTime = nowSec;
    this.endTime = -1;
  }

  // Back to "no session yet": count, rate and time read 0 (used by Practice again).
  reset(): void {
    this.stamps = [];
    this.count = 0;
    this.startTime = -1;
    this.endTime = -1;
  }

  endSession(nowSec: number): void {
    if (this.startTime >= 0 && this.endTime < 0) this.endTime = nowSec;
  }

  recordCompression(nowSec: number): CompressResult {
    this.stamps.push(nowSec);
    this.count++;
    return {
      cycleCompleted: this.cycleLength > 0 && this.count % this.cycleLength === 0,
      sessionEnded: this.maxCycles > 0 && this.count >= this.maxCycles * this.cycleLength,
    };
  }

  getCount(): number {
    return this.count;
  }

  getRateBpm(): number {
    const n = this.stamps.length;
    return this.rateOver(n - Math.min(n, this.rateWindow + 1), n - 1);
  }

  getAverageRateBpm(): number {
    return this.rateOver(0, this.stamps.length - 1);
  }

  // Longest gap between two compressions (s); 0 if fewer than 2 compressions.
  getLongestPauseSec(): number {
    let longest = 0;
    for (let i = 1; i < this.stamps.length; i++) longest = Math.max(longest, this.stamps[i] - this.stamps[i - 1]);
    return longest;
  }

  getElapsedSec(nowSec: number): number {
    if (this.startTime < 0) return 0;
    return (this.endTime >= 0 ? this.endTime : nowSec) - this.startTime;
  }

  getStartTime(): number {
    return this.startTime;
  }

  // Compressions per minute across stamps[first..last], skipping pauses (gaps > PAUSE_GAP_SEC)
  // so a hands-off pause is not reported as "too slow". If every gap is a pause, the user is
  // just very slow: fall back to the plain average so they see a low rate, not "--".
  private rateOver(first: number, last: number): number {
    if (first < 0 || last - first < 1) return 0;
    let n = 0;
    let span = 0;
    for (let i = first + 1; i <= last; i++) {
      const gap = this.stamps[i] - this.stamps[i - 1];
      if (gap > PAUSE_GAP_SEC) continue;
      n++;
      span += gap;
    }
    if (n === 0) {
      n = last - first;
      span = this.stamps[last] - this.stamps[first];
    }
    return span > 0 ? (n * 60) / span : 0;
  }
}

// A gap this long is a pause, not a slow compression (100/min = 0.6 s per compression).
export const PAUSE_GAP_SEC = 2;
// Pauses for rescue breaths should stay under 10 s (devpost/cpr-content-sources.md).
export const LONG_PAUSE_SEC = 10;

// Coached target band (AHA 100–120 compressions/min). 0 = no rate yet.
export type RateBand = "none" | "slow" | "good" | "fast";
export function rateBand(bpm: number): RateBand {
  if (!(bpm > 0)) return "none";
  return bpm < 100 ? "slow" : bpm > 120 ? "fast" : "good";
}
