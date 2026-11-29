import 'server-only';
import { colors, Mark } from './cardParts';

/** Lurka's own card: the five-word line, for the home page and a post not read yet. */
export const BrandCard = () => (
  <div
    style={{
      width: '100%',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      padding: '64px 72px',
      background: colors.stage,
      color: colors.ink,
      fontFamily: 'Inter'
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      <Mark size={64} />
      <span style={{ fontSize: 44, fontWeight: 600, letterSpacing: -1 }}>Lurka</span>
    </div>
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        fontSize: 104,
        fontWeight: 600,
        lineHeight: 0.98,
        letterSpacing: -5,
        maxWidth: 1000
      }}
    >
      <span>Find </span>
      <span style={{ color: colors.buyerText }}>buyers </span>
      <span>engaged with your X posts.</span>
    </div>
    <span style={{ fontSize: 30, color: colors.secondary }}>
      Paste a post on X. See how many of the people who engaged could buy.
    </span>
  </div>
);
