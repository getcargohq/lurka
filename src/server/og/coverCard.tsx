import 'server-only';
import type { ReactNode } from 'react';
import { getBuyerSeed } from '../../lib/buyerFaces';
import { formatCount, summarizePostText } from '../../lib/format';
import { getStringSeed, paintFace, paintSky } from '../../lib/pixelArt';
import { formatAuthor, formatPostHost } from '../../lib/platform';
import type { Cover, PostCard } from '../../types';
import { COLORS, Mark, TypeSafe } from './cardParts';
import { encodePixelPNG } from './png';

const COVER_FACES_SHOWN = 8;

/**
 * The 1200 by 630 cover a link shows on X and elsewhere: a window on the post's sky with the
 * answer, or the question when there is none yet. Only the post's author is ever named.
 */
export const CoverCard = ({ cover, photo }: { cover: Cover; photo: string }) => {
  const seedText = cover.kind === 'site' || cover.post === null ? 'lurka.ai' : cover.post.postID;
  const label =
    cover.kind === 'site' || cover.post === null
      ? 'lurka.ai'
      : formatPostHost(cover.post.postID, cover.post.authorHandle);
  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        display: 'flex',
        padding: '44px 60px 56px 48px',
        background: COLORS.stage,
        color: COLORS.ink,
        fontFamily: 'Inter'
      }}
    >
      {/* biome-ignore lint/performance/noImgElement: the card renderer only draws plain img */}
      <img
        src={getSkyImage(seedText)}
        alt=""
        width={1200}
        height={630}
        style={{ position: 'absolute', top: 0, left: 0 }}
      />
      <CoverWindow label={label}>
        {cover.kind === 'site' ? (
          <span style={{ fontSize: 28, color: COLORS.secondary }}>
            For anyone who posts on X or LinkedIn
          </span>
        ) : cover.post !== null ? (
          <Author post={cover.post} photo={photo} />
        ) : (
          <span style={{ fontSize: 28, color: COLORS.secondary }}>A post on X</span>
        )}
        <CoverStatement cover={cover} />
        <Footer
          faces={
            cover.kind === 'answer' ? (
              <Faces postID={cover.post.postID} count={cover.couldBuy} />
            ) : null
          }
        />
      </CoverWindow>
    </div>
  );
};

/** The post's own sky, the same seed as its page, painted at a third and scaled up sharp. */
function getSkyImage(seedText: string): string {
  const width = 400;
  const height = 210;
  const sky = paintSky(width, height, 11 + (getStringSeed(seedText) % 40), {
    pixelSize: 3,
    fadeFrom: 2,
    fadeTo: 3,
    isFlipped: false,
    edgeClouds: 0.9,
    paper: [246, 245, 241]
  });
  return encodePixelPNG(sky, width, height, 3);
}

function getFaceImage(seed: number): string {
  return encodePixelPNG(paintFace(seed, 'color'), 8, 8, 7);
}

/** A window in the TypeSafe look, drawn with the inline styles the card renderer reads. */
const CoverWindow = ({ label, children }: { label: string; children: ReactNode }) => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      flex: 1,
      border: `3px solid ${COLORS.ink}`,
      background: COLORS.windowSurface,
      boxShadow: `12px 12px 0 ${COLORS.ink}`
    }}
  >
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        height: 40,
        padding: '0 16px',
        background: COLORS.ink,
        color: COLORS.light,
        fontFamily: 'Source Code Pro',
        fontSize: 22
      }}
    >
      <span>{label}</span>
      <span style={{ display: 'flex', gap: 8, marginLeft: 'auto' }}>
        <span style={{ width: 14, height: 14, border: `2px solid ${COLORS.light}` }} />
        <span style={{ width: 14, height: 14, border: `2px solid ${COLORS.light}` }} />
      </span>
    </div>
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        flex: 1,
        padding: '30px 40px 32px'
      }}
    >
      {children}
    </div>
  </div>
);

const Author = ({ post, photo }: { post: PostCard; photo: string }) => {
  const author = formatAuthor(post.postID, post.authorHandle, post.authorName);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      {photo !== '' ? (
        // biome-ignore lint/performance/noImgElement: the card renderer only draws plain img
        <img
          src={photo}
          alt=""
          width={56}
          height={56}
          style={{ borderRadius: 999, objectFit: 'cover' }}
        />
      ) : (
        <div
          style={{
            display: 'flex',
            width: 56,
            height: 56,
            borderRadius: 999,
            background: COLORS.ink,
            color: COLORS.light,
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 26,
            fontWeight: 600
          }}
        >
          {author.replace(/^@/, '').charAt(0).toUpperCase()}
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 900 }}>
        <span style={{ fontSize: 28, fontWeight: 600 }}>{author}</span>
        <span style={{ fontSize: 24, color: COLORS.secondary }}>
          {summarizePostText(post.text, 64)}
        </span>
      </div>
    </div>
  );
};

const Footer = ({ faces }: { faces: ReactNode }) => (
  <div style={{ display: 'flex', alignItems: 'center' }}>
    {faces}
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginLeft: 'auto' }}>
      <Mark size={44} />
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <span style={{ fontSize: 28, fontWeight: 600, lineHeight: 1.1 }}>lurka.ai</span>
        <span
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 19,
            color: COLORS.secondary
          }}
        >
          Sorted by <span style={{ color: COLORS.ink, fontWeight: 600 }}>Jev</span> from{' '}
          <TypeSafe color={COLORS.ink} />
        </span>
      </div>
    </div>
  </div>
);

const Faces = ({ postID, count }: { postID: string; count: number }) => {
  const shown = Math.min(COVER_FACES_SHOWN, count);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      {Array.from({ length: shown }, (_, index) => getBuyerSeed(postID, index)).map((seed) => (
        // biome-ignore lint/performance/noImgElement: the card renderer only draws plain img
        <img
          key={seed}
          src={getFaceImage(seed)}
          alt=""
          width={52}
          height={52}
          style={{ borderRadius: 999, border: `4px solid ${COLORS.buyer}` }}
        />
      ))}
      {count > shown ? (
        <span style={{ fontFamily: 'Source Code Pro', fontSize: 24, color: COLORS.secondary }}>
          +{formatCount(count - shown)}
        </span>
      ) : null}
    </div>
  );
};

const CoverStatement = ({ cover }: { cover: Cover }) => {
  if (cover.kind === 'answer') {
    const digits = formatCount(cover.couldBuy).length;
    return (
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 28 }}>
        <span
          style={{
            fontSize: digits > 4 ? 170 : 210,
            fontWeight: 600,
            lineHeight: 0.8,
            letterSpacing: digits > 4 ? -8 : -10,
            color: COLORS.buyerText
          }}
        >
          {formatCount(cover.couldBuy)}
        </span>
        <div style={{ display: 'flex', flexDirection: 'column', paddingBottom: 4 }}>
          <span style={{ fontSize: 62, fontWeight: 600, letterSpacing: -2, lineHeight: 1 }}>
            could buy,
          </span>
          <span
            style={{ fontSize: 38, fontWeight: 600, letterSpacing: -1, color: COLORS.secondary }}
          >
            of {formatCount(cover.engaged)} who engaged.
          </span>
        </div>
      </div>
    );
  }
  const lines =
    cover.kind === 'none'
      ? {
          title: 'None could buy, yet.',
          text: `${formatCount(cover.engaged)} engaged. Launch posts are where buyers show up.`
        }
      : cover.kind === 'pending'
        ? {
            title: 'Who could buy from this post?',
            text: 'Lurka reads everyone who engaged with it.'
          }
        : {
            title: 'Find buyers engaged with your posts',
            text: 'Paste a post on X or LinkedIn. See how many of the people who engaged could buy.'
          };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <span
        style={{ fontSize: 76, fontWeight: 600, letterSpacing: -3, lineHeight: 1, maxWidth: 980 }}
      >
        {lines.title}
      </span>
      <span style={{ fontSize: 30, color: COLORS.secondary }}>{lines.text}</span>
    </div>
  );
};
