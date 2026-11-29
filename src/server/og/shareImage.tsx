import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { lurkaEye, lurkaEyes, lurkaSpot } from '../../lib/brandMark';
import { buildCrowd } from '../../lib/crowd';
import { formatCompact, formatCount, formatShortDate } from '../../lib/format';
import type { PostSummary } from '../../types';
import { getPublicResult } from '../data/publicResults';
import { getAuthorPhoto } from './authorPhoto';

export const shareImageSize = { width: 1200, height: 630 };

/**
 * Satori draws with inline styles, not the kit's classes, so the card's colours are spelled
 * out here: the same values as the kit and the buyer tokens in globals.css.
 */
const colors = {
  stage: '#f6f5f1',
  ink: '#111113',
  secondary: '#52525b',
  dark: '#0b0b0c',
  darkMuted: '#a1a1aa',
  buyer: '#ff5ca8',
  buyerText: '#db2777',
  person: '#4b4b52',
  setAside: '#26262a',
  light: '#fafafa'
};

const fontFolder = join(process.cwd(), 'node_modules/@fontsource/inter/files');

async function loadFonts() {
  const [regular, semibold] = await Promise.all([
    readFile(join(fontFolder, 'inter-latin-400-normal.woff')),
    readFile(join(fontFolder, 'inter-latin-600-normal.woff'))
  ]);
  return [
    { name: 'Inter', data: regular, weight: 400 as const, style: 'normal' as const },
    { name: 'Inter', data: semibold, weight: 600 as const, style: 'normal' as const }
  ];
}

const Mark = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <rect width="24" height="24" rx="6" fill={colors.ink} />
    {lurkaEyes.map((eye) => (
      <g key={eye.cx}>
        <ellipse cx={eye.cx} cy={eye.cy} rx={lurkaEye.rx} ry={lurkaEye.ry} fill={colors.light} />
        <circle
          cx={eye.cx + lurkaEye.pupilOffsetX}
          cy={eye.cy + lurkaEye.pupilOffsetY}
          r={lurkaEye.pupilRadius}
          fill={colors.ink}
        />
      </g>
    ))}
    <circle
      cx={lurkaSpot.cx}
      cy={lurkaSpot.cy}
      r={lurkaSpot.r}
      fill={colors.buyer}
      stroke={colors.ink}
      strokeWidth={lurkaSpot.outline}
    />
  </svg>
);

const TypeSafe = ({ color }: { color: string }) => (
  <span style={{ display: 'flex', alignItems: 'center', gap: 6, color, fontWeight: 600 }}>
    <svg width="11" height="16" viewBox="0 0 15.532 22" aria-hidden="true">
      <path
        fill={color}
        fillRule="evenodd"
        d="M7.531.063a.47.47 0 0 1 .47 0l.008.005 3.64 2.1a.47.47 0 0 1 .236.407v3.942l3.412 1.97a.47.47 0 0 1 .234.407v8.425a.47.47 0 0 1-.235.406l-.002.002-7.296 4.21a.47.47 0 0 1-.47 0l-3.643-2.112-.061-.043a.47.47 0 0 1-.172-.333v-3.966L.233 13.507A.47.47 0 0 1 0 13.1V4.676a.47.47 0 0 1 .235-.407zM5.06 19.42l2.704 1.568 6.36-3.67-2.708-1.564zM8.236 9.165v3.941l-.001.031a.47.47 0 0 1-.292.404L4.59 15.483v3.123l6.356-3.665V7.6zm3.65 5.776 2.706 1.564v-7.34l-2.707-1.564zm-10.477-1.84 2.71 1.569 2.704-1.567-2.63-1.52-.073-.041zm-.47-8.154v7.341l2.712-1.56V6.782a.47.47 0 0 1 .235-.407l3.41-1.965V1.282zm3.651 5.782 2.707 1.56V9.164L4.59 7.6zm.47-3.946 2.706 1.569 2.706-1.567-2.706-1.561zM8.234 4.41l2.71 1.56V2.847l-2.71-1.565z"
      />
    </svg>
    TypeSafe
  </span>
);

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

const Footer = () => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
    <Mark size={46} />
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <span style={{ color: colors.ink, fontWeight: 600, fontSize: 26, lineHeight: 1.1 }}>
        Lurka
      </span>
      <span style={{ color: colors.secondary, fontSize: 19 }}>
        Find buyers lurking in your audience.
      </span>
    </div>
  </div>
);

/** The share card: the number who could buy as the hero, the crowd beside it, never a name. */
const ShareCard = ({ summary, photo }: { summary: PostSummary; photo: string }) => {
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

/** Lurka's own card: the five-word line, for the home page and a post not read yet. */
const BrandCard = () => (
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
      <span>lurking in your audience.</span>
    </div>
    <span style={{ fontSize: 30, color: colors.secondary }}>
      Paste a post on X. See how many of the people who engaged could buy.
    </span>
  </div>
);

/** The 1200 by 630 card a shared answer shows on X. */
export async function renderShareImage(postID: string): Promise<ImageResponse> {
  const [result, fonts] = await Promise.all([getPublicResult(postID), loadFonts()]);
  if (result.outcome !== 'done')
    return new ImageResponse(<BrandCard />, { ...shareImageSize, fonts });
  const photo = await getAuthorPhoto(result.summary.post.authorImageURL);
  return new ImageResponse(<ShareCard summary={result.summary} photo={photo} />, {
    ...shareImageSize,
    fonts
  });
}

/** The 1200 by 630 card the home page shows when shared. */
export async function renderBrandImage(): Promise<ImageResponse> {
  return new ImageResponse(<BrandCard />, { ...shareImageSize, fonts: await loadFonts() });
}
