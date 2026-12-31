export type FruitClick = {
  pointerType?: string;
  sourceCapabilities?: { firesTouchEvents?: boolean } | null;
  detail?: number;
};

// Touch, pen and mouse are owned by the detector. Accept keyboard and
// assistive clicks without a preceding pointer release, even after a drag.
export function acceptsClick(event: FruitClick, web: boolean) {
  if (!web) return !('pointerType' in event);
  return event.detail === 0 && !event.pointerType && !event.sourceCapabilities?.firesTouchEvents;
}

// Pointer counts are local to each detector. A second finger on the bowl
// can report just one pointer while the first is still carrying a fruit.
export function canStartMash(activeDragId: number, pointers = 1) {
  'worklet';
  return activeDragId === -1 && pointers <= 1;
}
