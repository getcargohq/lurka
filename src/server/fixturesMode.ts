/**
 * Test fixtures, for the end-to-end suite only: on when `LURKA_TEST_FIXTURES=true`, off otherwise.
 * Public reads then play back the fixture posts through the real store instead of calling
 * Cargo, and a cookie stands in for signing in.
 */
export function isTestFixtures(): boolean {
  return process.env.LURKA_TEST_FIXTURES === 'true';
}
