/** The Cargo state this workspace deploys into, and the version last deployed. */
export type StateRecord = {
  stateUuid: string;
  version: string;
};
