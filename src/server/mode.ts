/** Demo data unless `REALREACH_DEMO=false`: every page from fixtures, no sign-in, no Cargo calls. */
export function isDemo(): boolean {
  return process.env.REALREACH_DEMO !== 'false';
}
