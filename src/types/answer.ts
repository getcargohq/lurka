/** One line under Jev's progress bar: who was sorted (or what), and the verdict or count. */
export type JevRow = { key: string; text: string; value: string; isBuyer: boolean };

/** A group of people who could not buy. A count of `null` is not known yet, while reading. */
export type NotBuyerGroup = { label: string; count: number | null };
