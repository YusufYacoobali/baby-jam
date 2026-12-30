// All coordinates are measured from the top of the stage under the header.
// The pantry orders jars by recency, so each new batch takes the first slot.
export function pantryLayout(w: number, height: number) {
  const cabinet = w * 0.957;
  const edge = cabinet * 0.041;
  const border = 2.5;
  const inner = cabinet - 2 * (edge + border);
  const cell = inner / 3;
  const rowH = cell * 1.335;
  const tileH = cell * 1.12;
  const plankH = cell * 0.125;
  const heading = Math.min(w * 0.23, height * 0.15);
  const available = height - heading - w * 0.06;
  const trim = inner * 0.08;
  const jarSize = cell * 0.86;
  const mysterySize = cell * 0.83;
  const mysteryOffset = cell * 0.073;
  const firstTop = heading + edge + border + trim + rowH - plankH - tileH;
  const targetX = w / 2 - cell;
  const targetY = firstTop + jarSize / 2;
  const mysteryY = firstTop + mysteryOffset + mysterySize / 2;
  const visibleRows = Math.ceil((available - 2 * (edge + border) - trim) / rowH);
  return {
    cabinet, edge, border, inner, cell, rowH, tileH, plankH, heading, available, trim, jarSize,
    mysterySize, mysteryOffset, targetX, targetY, mysteryY, visibleRows,
  };
}

export type PantryLayout = ReturnType<typeof pantryLayout>;
