// Foundry VTT ambient globals — minimal surface needed by veilrunner-ritus.

declare const Hooks: {
  once(event: string, fn: (...args: unknown[]) => void): number;
  on(event: string, fn: (...args: unknown[]) => void): number;
  off(event: string, id: number): void;
  callAll(event: string, ...args: unknown[]): boolean;
};

declare const game: {
  modules: {
    get<T extends Record<string, unknown> = Record<string, unknown>>(id: string): T | undefined;
  };
};
