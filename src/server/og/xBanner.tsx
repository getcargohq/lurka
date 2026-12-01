import 'server-only';
import { getBuyerSeed } from '../../lib/buyerFaces';
import { paintFace, paintSky } from '../../lib/pixelArt';
import { colors, Mark, TypeSafe } from './cardParts';
import { encodePixelPNG } from './png';

export const xBannerSize = { width: 1500, height: 500 };

const { width, height } = xBannerSize;
const facesShown = 7;
const skyScale = 3;

function getSkyImage(): string {
  const sky = paintSky(width / skyScale, height / skyScale, 23, {
    pixelSize: 3,
    fadeFrom: 2,
    fadeTo: 3,
    isFlipped: false,
    edgeClouds: 0.9,
    paper: [246, 245, 241]
  });
  return encodePixelPNG(sky, width / skyScale, height / skyScale, skyScale);
}

const BannerFaces = () => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
    {Array.from({ length: facesShown }, (_, index) => getBuyerSeed('lurka.ai', index)).map(
      (seed, index) => (
        // biome-ignore lint/performance/noImgElement: the card renderer only draws plain img
        <img
          key={seed}
          src={encodePixelPNG(paintFace(seed, index % 3 === 0 ? 'color' : 'grey'), 8, 8, 6)}
          alt=""
          width={44}
          height={44}
          style={{
            borderRadius: 999,
            border: `4px solid ${index % 3 === 0 ? colors.buyer : colors.windowSurface}`
          }}
        />
      )
    )}
  </div>
);

/**
 * The bot account's header on X in the share cards' look. X lays the profile photo over the
 * bottom left, so everything that reads sits in the right two thirds.
 */
export const XBanner = () => (
  <div
    style={{
      position: 'relative',
      width: '100%',
      height: '100%',
      display: 'flex',
      justifyContent: 'flex-end',
      alignItems: 'center',
      padding: '0 80px 0 0',
      background: colors.stage,
      color: colors.ink,
      fontFamily: 'Inter'
    }}
  >
    {/* biome-ignore lint/performance/noImgElement: the card renderer only draws plain img */}
    <img
      src={getSkyImage()}
      alt=""
      width={width}
      height={height}
      style={{ position: 'absolute', top: 0, left: 0 }}
    />
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: 860,
        border: `3px solid ${colors.ink}`,
        background: colors.windowSurface,
        boxShadow: `12px 12px 0 ${colors.ink}`
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          height: 36,
          padding: '0 14px',
          background: colors.ink,
          color: colors.light,
          fontFamily: 'Source Code Pro',
          fontSize: 19
        }}
      >
        <span>lurka.ai</span>
        <span style={{ display: 'flex', gap: 8, marginLeft: 'auto' }}>
          <span style={{ width: 12, height: 12, border: `2px solid ${colors.light}` }} />
          <span style={{ width: 12, height: 12, border: `2px solid ${colors.light}` }} />
        </span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 26, padding: '28px 34px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              fontSize: 60,
              fontWeight: 600,
              letterSpacing: -2.5,
              lineHeight: 1.04
            }}
          >
            <span style={{ display: 'flex' }}>
              Who could
              <span style={{ color: colors.buyerText, marginLeft: 16 }}>buy</span>
            </span>
            <span>from your last post?</span>
          </div>
          <span style={{ display: 'flex', fontSize: 26, color: colors.secondary }}>
            Reply
            <span style={{ color: colors.ink, fontWeight: 600, margin: '0 8px' }}>
              @lurka_ai who could buy?
            </span>
            under any post on X.
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <BannerFaces />
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginLeft: 'auto' }}>
            <Mark size={38} />
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: 24, fontWeight: 600, lineHeight: 1.1 }}>lurka.ai</span>
              <span
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 16,
                  color: colors.secondary
                }}
              >
                Sorted by <span style={{ color: colors.ink, fontWeight: 600 }}>Jev</span> from{' '}
                <TypeSafe color={colors.ink} />
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);
