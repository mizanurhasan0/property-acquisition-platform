export const iso = (d: Date | string | undefined | null): string =>
  d ? new Date(d).toISOString() : new Date(0).toISOString();
export const isoOpt = (d: Date | string | undefined | null): string | undefined =>
  d ? new Date(d).toISOString() : undefined;
