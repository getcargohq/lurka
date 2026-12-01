import type {
  ExplainerBox,
  ExplainerElements,
  ExplainerGeometry,
  ExplainerPerson,
  FaceFrame
} from '@/types';

/**
 * Where the explainer's pieces sit and how faces move between them: the measured boxes, the
 * dotted lanes, the easing and where each face lands. Kept apart from the component so the
 * component reads as the animation and this as its geometry.
 */

/** Milliseconds: between two faces, docking, reading, leaving, and the pause before a new round. */
export const TIMING = { gap: 1150, dock: 380, read: 780, exit: 650, hold: 2900 };
export const FACE_SIZE = 40;
const SLOT_SIZE = 56;
const BUYER_CELL = 36;
const OTHER_CELL = 28;

export function getTarget(geometry: ExplainerGeometry, person: ExplainerPerson, order: number) {
  if (person.isBuyer === true) {
    return {
      x: geometry.buyers.x + BUYER_CELL / 2 + order * (BUYER_CELL + 8),
      y: geometry.buyers.y + geometry.buyers.height / 2,
      size: BUYER_CELL
    };
  }
  const perRow = Math.max(1, Math.floor(geometry.others.width / (OTHER_CELL * 0.84)));
  const row = Math.floor(order / perRow);
  const column = order % perRow;
  return {
    x: geometry.others.x + OTHER_CELL / 2 + column * OTHER_CELL * 0.84 + ((order * 37) % 5) - 2,
    y: geometry.others.y + geometry.others.height - OTHER_CELL / 2 - row * OTHER_CELL * 0.68,
    size: OTHER_CELL
  };
}

/** Measures the stage: each window's box, whether it is stacked, and how long a face travels. */
export function getGeometry(stage: HTMLElement, elements: ExplainerElements): ExplainerGeometry {
  const post = getBox(stage, elements.post);
  const jev = getBox(stage, elements.jev);
  const isVertical = jev.y > post.y + post.height;
  const start =
    isVertical === true
      ? { x: post.x + post.width / 2, y: post.y + post.height + 8 }
      : { x: post.x + post.width + 8, y: post.y + post.height / 2 };
  const end =
    isVertical === true
      ? { x: jev.x + jev.width / 2, y: jev.y - 30 }
      : { x: jev.x - 30, y: jev.y + jev.height / 2 };
  const distance = Math.hypot(end.x - start.x, end.y - start.y);
  return {
    post,
    jev,
    slot: getBox(stage, elements.slot),
    buyers: getBox(stage, elements.buyers),
    others: getBox(stage, elements.others),
    isVertical,
    travel: TIMING.gap * Math.max(1.4, Math.min(3, distance / 56))
  };
}

/** The three dotted lanes as SVG paths: into Jev, out to the buyers, out to everyone else. */
export function getLanePaths(geometry: ExplainerGeometry): [string, string, string] {
  const { post, jev, buyers, others, isVertical } = geometry;
  if (isVertical === false) {
    const start = { x: post.x + post.width + 8, y: post.y + post.height / 2 };
    const fromX = jev.x + jev.width / 2 + 70;
    return [
      `M${start.x} ${start.y}H${jev.x}`,
      `M${fromX} ${jev.y}C${fromX} ${jev.y - 46} ${buyers.x - 60} ${buyers.y} ${buyers.x - 12} ${buyers.y}`,
      `M${fromX} ${jev.y + jev.height}C${fromX} ${jev.y + jev.height + 46} ${others.x - 60} ${others.y} ${others.x - 12} ${others.y}`
    ];
  }
  const start = { x: post.x + post.width / 2, y: post.y + post.height + 8 };
  const bottom = jev.y + jev.height;
  const left = jev.x + jev.width / 2 - 60;
  const right = jev.x + jev.width / 2 + 60;
  const buyersX = buyers.x + buyers.width / 2;
  const othersX = others.x + others.width / 2;
  return [
    `M${start.x} ${start.y}V${jev.y}`,
    `M${left} ${bottom}C${left} ${bottom + 50} ${buyersX} ${buyers.y - 80} ${buyersX} ${buyers.y - 30}`,
    `M${right} ${bottom}C${right} ${bottom + 50} ${othersX} ${others.y - 80} ${othersX} ${others.y - 30}`
  ];
}

/** Everyone who could not buy lands dimmed, so the buyers stand out. */
export function getLandedOpacity(person: ExplainerPerson): number {
  return person.isBuyer === true ? 1 : 0.6;
}

/**
 * Where one face is `t` milliseconds after its turn began: waiting at the post, travelling the
 * lane, docking into Jev, being read (judged part way through), leaving along a curve, landed.
 */
export function getFaceFrame(
  geometry: ExplainerGeometry,
  person: ExplainerPerson,
  order: number,
  t: number
): FaceFrame {
  const { post, jev } = geometry;
  const slot = { x: geometry.slot.x + SLOT_SIZE / 2, y: geometry.slot.y + SLOT_SIZE / 2 };
  const start =
    geometry.isVertical === true
      ? { x: post.x + post.width / 2, y: post.y + post.height + 8 }
      : { x: post.x + post.width + 8, y: post.y + post.height / 2 };
  const entry =
    geometry.isVertical === true
      ? { x: jev.x + jev.width / 2, y: jev.y - 30 }
      : { x: jev.x - 30, y: jev.y + jev.height / 2 };
  const docked = geometry.travel;
  const judgeFrom = docked + TIMING.dock;
  const leaveFrom = judgeFrom + TIMING.read;
  const landAt = leaveFrom + TIMING.exit;
  const isJudged = t - judgeFrom > TIMING.read * 0.42;
  if (t < 0) return { phase: 'waiting', ...start, size: FACE_SIZE, opacity: 0, isJudged: false };
  if (t < docked) {
    const u = t / docked;
    return {
      phase: 'travelling',
      x: start.x + (entry.x - start.x) * u,
      y: start.y + (entry.y - start.y) * u,
      size: FACE_SIZE,
      opacity: Math.min(1, t / 300),
      isJudged: false
    };
  }
  if (t < judgeFrom) {
    const u = getEased((t - docked) / TIMING.dock);
    return {
      phase: 'docking',
      x: entry.x + (slot.x - entry.x) * u,
      y: entry.y + (slot.y - entry.y) * u,
      size: FACE_SIZE + (SLOT_SIZE - FACE_SIZE) * u,
      opacity: 1,
      isJudged: false
    };
  }
  if (t < leaveFrom) return { phase: 'reading', ...slot, size: SLOT_SIZE, opacity: 1, isJudged };
  const target = getTarget(geometry, person, order);
  if (t < landAt) {
    const u = getEasedInOut((t - leaveFrom) / TIMING.exit);
    const bend =
      geometry.isVertical === true
        ? { x: (slot.x + target.x) / 2, y: jev.y + jev.height + 60 }
        : person.isBuyer === true
          ? { x: jev.x + jev.width / 2 + 40, y: jev.y - 70 }
          : { x: jev.x - 10, y: jev.y + jev.height + 70 };
    return {
      phase: 'leaving',
      x: (1 - u) * (1 - u) * slot.x + 2 * (1 - u) * u * bend.x + u * u * target.x,
      y: (1 - u) * (1 - u) * slot.y + 2 * (1 - u) * u * bend.y + u * u * target.y,
      size: SLOT_SIZE + (target.size - SLOT_SIZE) * u,
      opacity: 1,
      isJudged: true
    };
  }
  return {
    phase: 'landed',
    x: target.x,
    y: target.y,
    size: target.size,
    opacity: getLandedOpacity(person),
    isJudged: true
  };
}

function getBox(stage: HTMLElement, element: HTMLElement): ExplainerBox {
  const outer = stage.getBoundingClientRect();
  const inner = element.getBoundingClientRect();
  return {
    x: inner.left - outer.left - stage.clientLeft,
    y: inner.top - outer.top - stage.clientTop,
    width: inner.width,
    height: inner.height
  };
}

function getEased(t: number): number {
  return 1 - (1 - t) ** 3;
}

function getEasedInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}
