import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { lurkaEye, lurkaEyes, lurkaSpot } from '../../lib/brandMark';
import { buildCrowd } from '../../lib/crowd';
import { formatCount, formatShortDate } from '../../lib/format';
import type { PostSummary } from '../../types';
import { getPublicResult } from '../data/publicResults';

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

const TypeSafe = () => (
  <span
    style={{ display: 'flex', alignItems: 'center', gap: 6, color: colors.ink, fontWeight: 600 }}
  >
    <svg width="11" height="16" viewBox="0 0 15.532 22" aria-hidden="true">
      <path
        fill={colors.ink}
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

/** The crowd as twelve dots a row: Satori has no grid, so rows of flex. */
const CrowdDots = ({ summary }: { summary: PostSummary }) => {
  const dots = buildCrowd(summary.breakdown);
  const rows = Array.from({ length: Math.ceil(dots.length / 12) }, (_, row) =>
    dots.slice(row * 12, row * 12 + 12)
  );
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {rows.map((row, rowIndex) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: rows of dots have no identity beyond their place
        <div key={rowIndex} style={{ display: 'flex', gap: 8 }}>
          {row.map((dot, index) => (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: a dot has no identity beyond its place
              key={index}
              style={{ width: 26, height: 26, borderRadius: 999, background: dotColors[dot] }}
            />
          ))}
        </div>
      ))}
    </div>
  );
};

/** The share card: the counts and the crowd, never a name. */
const ShareCard = ({ summary }: { summary: PostSummary }) => (
  <div
    style={{
      width: '100%',
      height: '100%',
      display: 'flex',
      alignItems: 'center',
      gap: 48,
      padding: '56px 60px',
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
        height: '100%',
        flex: 1.05
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          fontSize: 20,
          color: colors.secondary
        }}
      >
        <div
          style={{
            display: 'flex',
            width: 44,
            height: 44,
            borderRadius: 999,
            background: colors.ink,
            color: colors.light,
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 600
          }}
        >
          {summary.post.authorHandle.charAt(0).toUpperCase()}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ color: colors.ink, fontWeight: 600 }}>@{summary.post.authorHandle}</span>
          <span>post on X, {formatShortDate(summary.post.createdAt, Date.now())}</span>
        </div>
      </div>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          fontSize: 84,
          fontWeight: 600,
          lineHeight: 0.98,
          letterSpacing: -4
        }}
      >
        <span>{formatCount(summary.post.viewCount)}</span>
        <span>views.</span>
        <span style={{ color: colors.buyerText }}>
          {formatCount(summary.breakdown.couldBuy)} could buy.
        </span>
      </div>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          fontSize: 20,
          color: colors.secondary
        }}
      >
        <Mark size={26} />
        <span style={{ color: colors.ink, fontWeight: 600 }}>Lurka</span>
        <span>by Cargo ×</span>
        <TypeSafe />
      </div>
    </div>
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 22,
        padding: 30,
        borderRadius: 24,
        background: colors.dark,
        color: colors.light
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span style={{ fontSize: 17, color: colors.darkMuted }}>Engaged</span>
          <span style={{ fontSize: 48, fontWeight: 600, lineHeight: 1 }}>
            {formatCount(summary.counts.engaged)}
          </span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
          <span style={{ fontSize: 17, color: colors.darkMuted }}>Could buy</span>
          <span style={{ fontSize: 48, fontWeight: 600, lineHeight: 1, color: colors.buyer }}>
            {formatCount(summary.breakdown.couldBuy)}
          </span>
        </div>
      </div>
      <CrowdDots summary={summary} />
    </div>
  </div>
);

const NotReadCard = () => (
  <div
    style={{
      width: '100%',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      gap: 24,
      padding: '64px 72px',
      background: colors.stage,
      color: colors.ink,
      fontFamily: 'Inter'
    }}
  >
    <span style={{ fontSize: 76, fontWeight: 600, letterSpacing: -3 }}>Who could buy?</span>
    <span style={{ fontSize: 32, color: colors.secondary }}>Paste any post on X and find out.</span>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 22 }}>
      <Mark size={28} />
      <span style={{ fontWeight: 600 }}>Lurka</span>
    </div>
  </div>
);

/** The 1200 by 630 card a shared answer shows on X. */
export async function renderShareImage(postID: string): Promise<ImageResponse> {
  const [result, fonts] = await Promise.all([getPublicResult(postID, null), loadFonts()]);
  return new ImageResponse(
    result.outcome === 'done' ? <ShareCard summary={result.summary} /> : <NotReadCard />,
    { ...shareImageSize, fonts }
  );
}
