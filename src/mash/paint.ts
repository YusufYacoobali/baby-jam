import {
  PaintStyle, Skia, StrokeCap, StrokeJoin,
  type SkCanvas, type SkPaint, type SkPathBuilder, type SkPicture, type SkPictureRecorder,
} from '@shopify/react-native-skia';

// One set of paint/path handles per recording. Paths used for liquid ribbons
// change every frame, so it's important to release their WASM handles too.
export type Drawing = {
  canvas: SkCanvas;
  recorder: SkPictureRecorder;
  paint: SkPaint;
  path: SkPathBuilder;
};

export function begin(size = 240, origin = -120): Drawing {
  'worklet';
  const recorder = Skia.PictureRecorder();
  const canvas = recorder.beginRecording({ x: origin, y: origin, width: size, height: size });
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setStrokeCap(StrokeCap.Round);
  paint.setStrokeJoin(StrokeJoin.Round);
  return { canvas, recorder, paint, path: Skia.PathBuilder.Make() };
}

export function finish(d: Drawing): SkPicture {
  'worklet';
  const picture = d.recorder.finishRecordingAsPicture();
  d.path.dispose();
  d.paint.dispose();
  d.recorder.dispose();
  return picture;
}

export function brush(d: Drawing, color: string, stroke = 0, alpha = 1) {
  'worklet';
  d.paint.setColor(Skia.Color(color));
  d.paint.setStyle(stroke ? PaintStyle.Stroke : PaintStyle.Fill);
  if (stroke) d.paint.setStrokeWidth(stroke);
  if (alpha !== 1) d.paint.setAlphaf(alpha);
  return d.paint;
}

export function trace(d: Drawing, color: string, stroke = 0, alpha = 1) {
  'worklet';
  const path = d.path.detach();
  d.canvas.drawPath(path, brush(d, color, stroke, alpha));
  path.dispose();
}

export function oval(d: Drawing, x: number, y: number, rx: number, ry: number,
  color: string, stroke = 0, alpha = 1) {
  'worklet';
  d.canvas.drawOval({ x: x - rx, y: y - ry, width: rx * 2, height: ry * 2 },
    brush(d, color, stroke, alpha));
}

export function dot(d: Drawing, x: number, y: number, r: number,
  color: string, stroke = 0, alpha = 1) {
  'worklet';
  d.canvas.drawCircle(x, y, r, brush(d, color, stroke, alpha));
}

export function arc(d: Drawing, x: number, y: number, r: number, start: number,
  sweep: number, color: string, stroke: number, alpha = 1) {
  'worklet';
  d.canvas.drawArc({ x: x - r, y: y - r, width: r * 2, height: r * 2 },
    start, sweep, false, brush(d, color, stroke, alpha));
}

// Every small pre-recorded sprite is centred at (0, 0) with a radius of 100.
export function stamp(d: Drawing, art: SkPicture, x: number, y: number, rx: number, ry = rx, angle = 0) {
  'worklet';
  if (rx < 0.1 || ry < 0.1) return;
  const c = d.canvas;
  c.save();
  c.translate(x, y);
  if (angle) c.rotate(angle, 0, 0);
  c.scale(rx * 0.01, ry * 0.01);
  c.drawPicture(art);
  c.restore();
}
