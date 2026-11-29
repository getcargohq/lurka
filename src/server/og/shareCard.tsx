import 'server-only';
import { buildCrowd } from '../../lib/crowd';
import { formatCompact, formatCount, formatShortDate } from '../../lib/format';
import type { PostSummary } from '../../types';
import { colors, Footer, TypeSafe } from './cardParts';

const dotColors = {
  buyer: colors.buyer,
  person: colors.person,
  setAside: colors.setAside,
  unread: colors.setAside
};

/** Twelve dots of this size fill the legend's width under them, so the panel has no gap. */
const crowdDot = 30;
const crowdGap = 9;
const crowdWidth = 12 * crowdDot + 11 * crowdGap;

/** The crowd as twelve dots a row: Satori has no grid, so rows of flex. */
const CrowdDots = ({ summary }: { summary: PostSummary }) => {
  const dots = buildCrowd(summary.breakdown);
  const rows = Array.from({ length: Math.ceil(dots.length / 12) }, (_, row) =>
    dots.slice(row * 12, row * 12 + 12)
  );
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: crowdGap }}>
      {rows.map((row, rowIndex) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: rows of dots have no identity beyond their place
        <div key={rowIndex} style={{ display: 'flex', gap: crowdGap }}>
          {row.map((dot, index) => (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: a dot has no identity beyond its place
              key={index}
              style={{
                width: crowdDot,
                height: crowdDot,
                borderRadius: 999,
                background: dotColors[dot]
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
};

/** The share card: the number who could buy as the hero, the crowd beside it, never a name. */
export const ShareCard = ({ summary, photo }: { summary: PostSummary; photo: string }) => {
  const { post, breakdown, counts } = summary;
  const context =
    post.viewCount > 0
      ? `of ${formatCount(counts.engaged)} who engaged · ${formatCompact(post.viewCount)} views`
      : `of ${formatCount(counts.engaged)} who engaged`;
  const digits = formatCount(breakdown.couldBuy).length;
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        gap: 44,
        padding: '52px 56px',
        background: colors.stage,
        color: colors.ink,
        fontFamily: 'Inter'
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          flex: 1
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 24 }}>
          {photo !== '' ? (
            // biome-ignore lint/performance/noImgElement: the card renderer only draws plain img
            <img
              src={photo}
              alt=""
              width={48}
              height={48}
              style={{ borderRadius: 999, objectFit: 'cover' }}
            />
          ) : (
            <div
              style={{
                display: 'flex',
                width: 48,
                height: 48,
                borderRadius: 999,
                background: colors.ink,
                color: colors.light,
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 600
              }}
            >
              {post.authorHandle.charAt(0).toUpperCase()}
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontWeight: 600 }}>@{post.authorHandle}</span>
            <span style={{ color: colors.secondary, fontSize: 20 }}>
              Post on X, {formatShortDate(post.createdAt, Date.now())}
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span
            style={{
              fontSize: digits > 4 ? 170 : 230,
              fontWeight: 600,
              lineHeight: 0.86,
              letterSpacing: digits > 4 ? -8 : -12,
              color: colors.buyerText
            }}
          >
            {formatCount(breakdown.couldBuy)}
          </span>
          <span style={{ fontSize: 60, fontWeight: 600, letterSpacing: -2, marginTop: 14 }}>
            could buy
          </span>
          <span style={{ fontSize: 26, color: colors.secondary, marginTop: 8 }}>{context}</span>
        </div>
        <Footer />
      </div>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 22,
          padding: 30,
          borderRadius: 28,
          background: colors.dark,
          color: colors.light
        }}
      >
        <CrowdDots summary={summary} />
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 18,
            fontSize: 18,
            width: crowdWidth
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: colors.light }}>
            <div style={{ width: 12, height: 12, borderRadius: 999, background: colors.buyer }} />
            Could buy
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: colors.darkMuted }}>
            <div style={{ width: 12, height: 12, borderRadius: 999, background: colors.person }} />
            Everyone else
          </span>
          <span style={{ display: 'flex', marginLeft: 'auto', color: colors.darkMuted }}>
            Sorted by{' '}
            <span style={{ marginLeft: 6 }}>
              <TypeSafe color={colors.light} />
            </span>
          </span>
        </div>
      </div>
    </div>
  );
};
