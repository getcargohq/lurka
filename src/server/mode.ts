/** Demo data unless `LURKA_DEMO=false`: every page from fixtures, no sign-in, no Cargo calls. */
export function isDemo(): boolean {
  return process.env.LURKA_DEMO !== 'false';
}
