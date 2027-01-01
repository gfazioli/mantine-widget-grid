import { clamp } from '@mantine/hooks';

/** Spring constants, for a mass of 1. */
export interface SpringConfig {
  stiffness: number;
  damping: number;
}

/** Neighbours making room. */
export const FLOW: SpringConfig = { stiffness: 260, damping: 25 };
/** A tile that was let go. */
export const DROP: SpringConfig = { stiffness: 420, damping: 34 };
/** The size of a tile after a resize. */
export const SIZE: SpringConfig = { stiffness: 300, damping: 28 };

const STEP = 1 / 240;
const MAX_RELEASE_SPEED = 1200;

/** A distance that a spring brings back to 0. */
export class Spring {
  value = 0;
  velocity = 0;
  config: SpringConfig;

  constructor(config: SpringConfig) {
    this.config = config;
  }

  get still() {
    return Math.abs(this.value) < 0.1 && Math.abs(this.velocity) < 2;
  }

  /** In short steps of its own, so that a slow frame cannot make it explode. */
  step(seconds: number) {
    const { stiffness, damping } = this.config;
    for (let left = seconds; left > 1e-6; left -= STEP) {
      const dt = Math.min(left, STEP);
      this.velocity += (-stiffness * this.value - damping * this.velocity) * dt;
      this.value += this.velocity * dt;
    }
    if (this.still) this.stop();
  }

  stop() {
    this.value = 0;
    this.velocity = 0;
  }

  release(velocity: number, config: SpringConfig) {
    this.velocity = clamp(velocity, -MAX_RELEASE_SPEED, MAX_RELEASE_SPEED);
    this.config = config;
  }
}

/** Speed of the pointer over its last tenth of a second, in px a second. */
export class Speed {
  private samples: { x: number; y: number; time: number }[] = [];

  add(x: number, y: number, time: number) {
    this.samples = this.samples.filter((sample) => time - sample.time < 100);
    this.samples.push({ x, y, time });
  }

  at(time: number) {
    const last = this.samples[this.samples.length - 1];
    const first = this.samples.find((sample) => time - sample.time < 100);
    const seconds = first && last ? (last.time - first.time) / 1000 : 0;
    if (!first || seconds < 0.01) return { x: 0, y: 0 };
    return { x: (last.x - first.x) / seconds, y: (last.y - first.y) / seconds };
  }
}
