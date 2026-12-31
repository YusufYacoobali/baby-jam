import { Picture } from '@shopify/react-native-skia';
import { useEffect, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, {
  interpolate, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, type SharedValue,
} from 'react-native-reanimated';
import { wrap } from '../../prototype/art.js';
import type { Recipe, Save } from '../game/game';
import { Jar, Sprite } from './Art';
import { GameCanvas } from './GameCanvas';
import { Shadow } from './Motion';
import { drawFlight, flightArt } from './flightArt';
import { flightCanvasHeight, flightImpact as hit, flightPose, flightRest, progress, revealFill, type FlightPath } from './flightMotion';
import { labelLayout } from './layout';
import { mysteryJar } from './pantryArt';
import { shelfLock, type PantryLayout } from './pantryLayout';

type Props = {
  width: number; height: number; layout: PantryLayout; recipe: Recipe; save: Save; clock: SharedValue<number>;
};
const web = Platform.OS === 'web';
const glint = wrap(`
  <path d="M50 3Q55 42 97 50Q55 55 50 97Q42 56 3 50Q43 42 50 3Z" fill="#fffef0" stroke="#ffb913" stroke-width="4"/>
  <path d="M26 26L74 74M26 74L74 26" stroke="#fffef0" stroke-width="4"/>
`, '0 0 100 100');
const sweep = wrap(`
  <path d="M8 14H192" stroke="#ffb31b" stroke-width="18"/>
  <path d="M7 13H193" stroke="#fffed2" stroke-width="10"/>
  <path d="M29 1L34 8L47 13L34 18L29 26L24 18L11 13L24 8Z" fill="white"/>
  <path d="M161 0L167 8L183 13L167 18L161 27L155 18L139 13L155 8Z" fill="white"/>
`, '0 0 200 28');

function FlightLights({ path, clock, recipe }: Pick<Props, 'clock' | 'recipe'> & { path: FlightPath }) {
  const art = flightArt();
  const color = recipe.color;
  const frame = useSharedValue(() => drawFlight(art, path, 0, color));
  useAnimatedReaction(
    () => Math.min(flightRest, clock.value),
    (time, previous) => {
      if (time === previous) return;
      const old = web ? frame.value : undefined;
      frame.value = drawFlight(art, path, time, color);
      old?.dispose();
    },
    [art, clock, color, frame, path],
  );
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (web) queueMicrotask(() => {
        if (!mounted.current) frame.value.dispose();
      });
    };
  }, [frame]);
  return (
    <GameCanvas width={path.width} height={flightCanvasHeight(path)}>
      <Picture picture={frame} />
    </GameCanvas>
  );
}

export function JarFlight({ width, height, layout, recipe, save, clock }: Props) {
  const { centerY, jar } = labelLayout(width, height);
  const { targetX, targetY, jarSize, mysterySize, mysteryY } = layout;
  const path = { width, height, centerY, jar, targetX, targetY, jarSize };
  const reduced = useReducedMotion();
  const jarProps = { recipe, label: save.labels?.[recipe.key], texture: save.textures[recipe.key] };
  const takeoff = useAnimatedStyle(() => {
    const p = flightPose(clock.value, path);
    return {
      opacity: p.opacity,
      transform: [
        { translateX: p.x - width / 2 }, { translateY: p.y - centerY }, { rotate: p.angle + 'deg' },
        { scaleX: p.scaleX }, { scaleY: p.scaleY },
      ],
    };
  });
  const contact = useAnimatedStyle(() => {
    const t = clock.value;
    const p = flightPose(t, path);
    const flash = progress(t, hit - 67, hit) * (1 - progress(t, hit, hit + 99));
    return {
      opacity: Math.min(1, flash * 2),
      transform: [
        { translateX: p.x }, { translateY: p.y }, { rotate: (42 * flash - 30) + 'deg' }, { scale: flash },
      ],
    };
  });
  const shadow = useAnimatedStyle(() => ({
    opacity: 1 - progress(clock.value, 162, 357),
    transform: [{ scale: 1 - progress(clock.value, 162, 357) * 0.6 }],
  }));
  const target = useAnimatedStyle(() => {
    const t = reduced ? flightRest : clock.value;
    // Pantry hands over its scrolling silhouette at shelfLock. Start with
    // the same dimensions and shadow, then spring forward to meet the jar.
    const align = progress(t, hit - 112, hit);
    const beats = [shelfLock, shelfLock + 116, hit - 314, hit - 212, hit - 100, hit,
      hit + 67, hit + 190, hit + 312, hit + 420, hit + 552, hit + 690];
    const size = 1 - (1 - mysterySize / jarSize) * (1 - align);
    const sy = interpolate(t, beats, [1, 1.1, 1, 1.08, 0.93, 1, 0.68, 1.26, 0.91, 1.08, 0.978, 1], 'clamp');
    const sx = interpolate(t, beats, [1, 1.09, 1, 1.08, 0.97, 1, 1.18, 1.02, 1.08, 0.98, 1.017, 1], 'clamp');
    return {
      opacity: t >= shelfLock ? 1 : 0,
      transform: [
        { translateY: (mysteryY - targetY) * (1 - align) + (1 - sy) * jarSize * 0.47
          - jarSize * interpolate(t, beats, [0, 0, 0, 0, 0, 0, 0, 0.09, 0, 0.025, 0, 0], 'clamp') },
        { rotate: interpolate(t, beats, [0, 5, -2, 3, -4, 0, 3, -8, 4, -2, 1, 0], 'clamp') + 'deg' },
        { scaleX: sx * size }, { scaleY: sy * size },
      ],
    };
  });

  // Counter-translate the artwork inside a sliding clip to wipe the colour
  // upwards without ever stretching the player's sticker or custom label.
  const silhouette = useAnimatedStyle(() => ({
    opacity: 1 - progress(revealFill(clock.value), 0.9, 1),
  }));
  const mask = useAnimatedStyle(() => ({
    transform: [{ translateY: reduced ? 0 : jarSize * (1 - revealFill(clock.value)) }],
  }));
  const content = useAnimatedStyle(() => ({
    transform: [{ translateY: reduced ? 0 : -jarSize * (1 - revealFill(clock.value)) }],
  }));
  const seam = useAnimatedStyle(() => {
    const fill = revealFill(clock.value);
    return {
      opacity: Math.min(1, fill * 9, (1 - fill) * 9),
      transform: [{ translateY: jarSize * (1 - fill) }],
    };
  });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden>
      {!reduced && <FlightLights clock={clock} path={path} recipe={recipe} />}
      <Animated.View testID="discovery-target" style={[{
        position: 'absolute', left: targetX - jarSize / 2, top: targetY - jarSize / 2, width: jarSize, height: jarSize,
      }, target]}>
        <Shadow width={jarSize * 0.87} />
        {!reduced && (
          <Animated.View style={silhouette}><Sprite xml={mysteryJar} width={jarSize} /></Animated.View>
        )}
        <Animated.View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }, mask]}>
          <Animated.View style={content}>
            <Jar {...jarProps} size={jarSize} />
          </Animated.View>
        </Animated.View>
        {!reduced && (
          <Animated.View style={[{ position: 'absolute', top: -jarSize * 0.07 }, seam]}>
            <Sprite xml={sweep} width={jarSize} height={jarSize * 0.14} />
          </Animated.View>
        )}
      </Animated.View>
      {!reduced && (
        <View style={{ position: 'absolute', top: centerY - jar / 2, left: (width - jar) / 2, width: jar, height: jar }}>
          <Animated.View style={[StyleSheet.absoluteFill, shadow]}><Shadow width={jar * 0.91} /></Animated.View>
          <Animated.View style={takeoff}><Jar {...jarProps} size={jar} showFlavor /></Animated.View>
        </View>
      )}
      {!reduced && (
        <Animated.View style={[{ position: 'absolute', top: -jarSize * 0.345, left: -jarSize * 0.345 }, contact]}>
          <Sprite width={jarSize * 0.69} xml={glint} />
        </Animated.View>
      )}
    </View>
  );
}
