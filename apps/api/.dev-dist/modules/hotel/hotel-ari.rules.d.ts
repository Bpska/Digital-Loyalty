export declare const DAY_MS = 86400000;
export declare function dateOnly(value: string): Date;
export declare function datesInRange(from: string, to: string, weekdays?: number[], maxDays?: number): Date[];
export declare function available(total: number, sold: number, held: number, blocked: number, outOfOrder: number): number;
