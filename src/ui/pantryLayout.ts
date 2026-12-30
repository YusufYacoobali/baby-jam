// Use one set of coordinates for the scrollable pantry, the moving shelves
// and the loose jar above them. Positions are relative to the stage under
// the kitchen header, and recipe indices always start at zero.
export const shelfLock = 690;
const columns = 3;

export function pantryHeading(w: number, height: number) {
  return Math.min(w * 0.23, height * 0.15);
}

export function pantryLayout(w: number, height: number, index: number, total: number, previousIndex = 0) {
  const cabinet = w * 0.957;
  const edge = cabinet * 0.041;
  const border = 2.5;
  const inner = cabinet - 2 * (edge + border);
  const cell = inner / columns;
  const plankH = cell * 0.17;
  const rowH = cell * 1.21 + plankH;
  const tileH = cell * 1.12;
  const heading = pantryHeading(w, height);
  const available = height - heading - w * 0.06;
  const trim = inner * 0.08;
  const jarSize = cell * 0.86;
  const mysterySize = cell * 0.83;
  const mysteryOffset = cell * 0.073;

  const viewport = available - 2 * (edge + border);
  const rowCount = Math.ceil(total / columns);
  const row = Math.floor(index / columns);
  const col = index % columns;
  const maxOffset = Math.max(0, trim + rowCount * rowH - viewport);
  // Line the upper plank up with the scalloped trim. Keep whole rows above
  // and below the new jar where possible, clamping at both ends of the list.
  const rowsAbove = Math.floor((viewport - trim) / (2 * rowH));
  const focus = (r: number) => Math.max(0, Math.min(maxOffset, (r - rowsAbove) * rowH));
  const offset = focus(row);
  const previous = focus(Math.floor(previousIndex / columns));

  // Approach from the previous batch's direction. For distant jumps, show
  // just the last few shelves passing instead of racing through all 14 rows.
  const travel = Math.min(2.5 * rowH, viewport * 0.85);
  const startOffset = Math.max(offset - travel, Math.min(offset + travel, previous));
  const firstRow = Math.max(0, Math.floor((Math.min(startOffset, offset) - trim) / rowH));
  const endRow = Math.min(rowCount, Math.ceil((Math.max(startOffset, offset) + viewport - trim) / rowH));

  const top = heading + edge + border + trim + (row + 1) * rowH - offset - plankH - tileH;
  const targetX = w / 2 + (col - 1) * cell;
  const targetY = top + jarSize / 2;
  const mysteryY = top + mysteryOffset + mysterySize / 2;
  return {
    cabinet, edge, border, inner, cell, rowH, plankH, tileH, heading, available, trim, jarSize,
    mysterySize, mysteryOffset, targetX, targetY, mysteryY, row, col, rowCount,
    viewport, offset, startOffset, maxOffset, firstRow, endRow,
  };
}

export type PantryLayout = ReturnType<typeof pantryLayout>;

export function scrollOffset(t: number, layout: PantryLayout) {
  'worklet';
  const { startOffset, offset } = layout;
  if (t >= shelfLock || offset === startOffset) return offset;
  const p = Math.max(0, (t - 180) / (shelfLock - 180));
  return startOffset + (offset - startOffset) * p * p * (3 - 2 * p);
}
