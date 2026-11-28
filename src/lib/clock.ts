/** Injectable clock and id source, so evaluation stays testable and deterministic. */
export interface Clock {
  now(): Date;
}

export const systemClock: Clock = { now: () => new Date() };

export type IdSource = () => string;

export const randomEvaluationId: IdSource = () => crypto.randomUUID();
