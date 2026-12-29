export type WebClick = {
  pointerType?: string;
  sourceCapabilities?: { firesTouchEvents?: boolean } | null;
  detail?: number;
};

// A touchscreen tap is handled at touchend. Chrome can deliver its click
// much later, even after the next gesture has started. Older browsers omit
// pointer metadata, so also remember who handled the current pointer.
export function acceptsWebClick(event: WebClick, handled: boolean) {
  if (event.pointerType === 'touch' || event.sourceCapabilities?.firesTouchEvents) return false;
  // Keyboard and assistive activations need no preceding pointerdown.
  return event.detail === 0 || !handled;
}
