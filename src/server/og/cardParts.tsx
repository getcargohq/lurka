import 'server-only';
import { lurkaEye, lurkaEyes, lurkaSpot } from '../../lib/brandMark';

/**
 * Satori draws with inline styles, not the kit's classes, so the card's colours are spelled
 * out here: the same values as the kit and the buyer tokens in globals.css.
 */
export const colors = {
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

export const Mark = ({ size }: { size: number }) => (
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

export const TypeSafe = ({ color }: { color: string }) => (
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

export const Footer = () => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
    <Mark size={46} />
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <span style={{ color: colors.ink, fontWeight: 600, fontSize: 26, lineHeight: 1.1 }}>
        Lurka
      </span>
      <span style={{ color: colors.secondary, fontSize: 19 }}>
        Find buyers engaged with your X posts.
      </span>
    </div>
  </div>
);
