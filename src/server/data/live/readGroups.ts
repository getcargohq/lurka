/**
 * Splits reads into groups whose rows fit one query's LIMIT, so no read comes back cut short.
 * A read bigger than the limit alone gets a query of its own.
 */
export function groupReadsForQueries<Read extends { peopleCount: number }>(
  reads: Read[],
  rowLimit: number
): Read[][] {
  return reads.reduce<{ groups: Read[][]; rows: number }>(
    (state, read) => {
      const last = state.groups[state.groups.length - 1];
      if (last !== undefined && state.rows + read.peopleCount <= rowLimit) {
        last.push(read);
        return { groups: state.groups, rows: state.rows + read.peopleCount };
      }
      return { groups: [...state.groups, [read]], rows: read.peopleCount };
    },
    { groups: [], rows: 0 }
  ).groups;
}
