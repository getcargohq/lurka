import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { formatCount, formatDate } from '../../lib/format';
import { readRoleGroupLabel } from '../../lib/roles';
import type { PostSummary } from '../../types';
import { getPublicResult } from '../data/publicResults';

export const resultImageSize = { width: 1200, height: 630 };

const ink = '#111113';
const muted = '#5d5d66';
const hairline = '#ececf0';

const fontFolder = join(process.cwd(), 'node_modules/@fontsource/inter/files');

async function loadFonts() {
  const [regular, bold] = await Promise.all([
    readFile(join(fontFolder, 'inter-latin-400-normal.woff')),
    readFile(join(fontFolder, 'inter-latin-700-normal.woff'))
  ]);
  return [
    { name: 'Inter', data: regular, weight: 400 as const, style: 'normal' as const },
    { name: 'Inter', data: bold, weight: 700 as const, style: 'normal' as const }
  ];
}

function Figure({ label, value, isAnswer }: { label: string; value: string; isAnswer: boolean }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ fontSize: 26, color: isAnswer === true ? ink : muted }}>{label}</div>
      <div
        style={{
          fontSize: isAnswer === true ? 132 : 72,
          fontWeight: 700,
          letterSpacing: -3,
          lineHeight: 1
        }}
      >
        {value}
      </div>
    </div>
  );
}

function describeRoles(summary: PostSummary): string {
  return summary.roles
    .filter((entry) => entry.count > 0)
    .slice(0, 4)
    .map((entry) => `${formatCount(entry.count)} ${readRoleGroupLabel(entry.role).toLowerCase()}`)
    .join(' · ');
}

function ResultCard({ summary }: { summary: PostSummary }) {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        background: '#ffffff',
        color: ink,
        padding: '64px 72px',
        fontFamily: 'Inter'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 28, color: muted }}>
        <div style={{ display: 'flex' }}>@{summary.post.authorHandle}</div>
        <div style={{ display: 'flex' }}>{formatDate(summary.post.createdAt)}</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 72 }}>
        <Figure label="Views" value={formatCount(summary.post.viewCount)} isAnswer={false} />
        <Figure label="Engaged" value={formatCount(summary.counts.people)} isAnswer={false} />
        <Figure label="Could buy" value={formatCount(summary.buyerCount)} isAnswer={true} />
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          borderTop: `2px solid ${hairline}`,
          paddingTop: 28,
          fontSize: 24,
          color: muted
        }}
      >
        <div style={{ display: 'flex' }}>{describeRoles(summary)}</div>
        <div style={{ display: 'flex', fontWeight: 700, color: ink }}>realreach</div>
      </div>
    </div>
  );
}

function NotReadCard() {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        background: '#ffffff',
        color: ink,
        padding: '64px 72px',
        fontFamily: 'Inter',
        gap: 24
      }}
    >
      <div style={{ fontSize: 72, fontWeight: 700, letterSpacing: -2 }}>Who could buy?</div>
      <div style={{ fontSize: 32, color: muted }}>Find the buyers in any post on X.</div>
      <div style={{ fontSize: 28, fontWeight: 700 }}>realreach</div>
    </div>
  );
}

/** The 1200x630 card a shared result shows on X, in black and white. */
export async function renderResultImage(postID: string): Promise<ImageResponse> {
  const [result, fonts] = await Promise.all([getPublicResult(postID), loadFonts()]);
  return new ImageResponse(
    result.outcome === 'done' ? <ResultCard summary={result.summary} /> : <NotReadCard />,
    { ...resultImageSize, fonts }
  );
}
