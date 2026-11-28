export function isDemo(): boolean {
  return process.env.TILTLY_DEMO !== 'false';
}
