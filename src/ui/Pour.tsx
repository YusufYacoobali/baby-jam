import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat,
  withSequence, withSpring, withTiming, type SharedValue,
} from 'react-native-reanimated';
import { wrap } from '../../prototype/art.js';
import { canPour, recipes, type Game } from '../game/game';
import type { MashEntry } from '../mash/StartPad';
import { PourScene } from '../pour/PourScene';
import { Toast } from '../toast/Toast';
import { ink, Jar, Sprite } from './Art';
import { gleam, openGlass } from './jarArt';
import { MashBowl } from './MashBowl';
import { Glint, Shadow, Toy } from './Motion';
import type { ScreenProps } from './Rack';
import { standLayout } from './Stand';
import { labelLayout, mashLayout } from './layout';

type MashGame = Extract<Game, { screen: 'mash' }>;

const drop = (color: string) => wrap(
  '<path d="M50 6C44 20 16 42 16 62A34 32 0 1 0 84 62C84 42 57 20 50 6Z" fill="' + color +
    '" stroke="' + ink + '" stroke-width="7"/>' +
  '<path d="M31 60Q31 53 40 43" fill="none" stroke="#fffce5" stroke-width="8"/>' +
  '<circle cx="32" cy="72" r="4" fill="#fffce5"/>', '0 0 100 100');
const outline = drop('#ffe5b1');
const filled = drop('#ffbc1f');
const arrow = wrap(
  '<path d="M50 14V80M18 49L50 81L82 49" stroke="' + ink + '" fill="none" stroke-width="26"/>' +
  '<path d="M50 14V80M18 49L50 81L82 49" stroke="#ffdb42" fill="none" stroke-width="13"/>',
  '0 0 100 100');

function JarCue({ size, progress, ready, onPress }: {
  size: number; progress: SharedValue<number>; ready: boolean; onPress: () => void;
}) {
  const reduced = useReducedMotion();
  const bounce = useSharedValue(0);
  const pulse = useSharedValue(0);
  useEffect(() => {
    if (!ready || reduced) return;
    bounce.value = 1;
    bounce.value = withSpring(0, { mass: 0.63, stiffness: 218, damping: 8 });
    pulse.value = withRepeat(withSequence(
      withTiming(1, { duration: 340 }), withTiming(0, { duration: 320 }),
      withDelay(800, withTiming(0, { duration: 1 })),
    ), -1);
  }, [ready, reduced, bounce, pulse]);
  const shake = useAnimatedStyle(() => ({
    transform: [
      { translateY: -size * (0.12 * bounce.value + 0.025 * pulse.value) },
      { rotate: (8 * bounce.value - 2 * pulse.value) + 'deg' },
    ],
  }));
  // Slide a clipping window upward while keeping the golden drop registered
  // to the empty one. This does not resize or re-rasterize the artwork.
  const clip = useAnimatedStyle(() => ({
    transform: [{ translateY: size * 0.47 * (1 - progress.value) }],
  }));
  const level = useAnimatedStyle(() => ({
    transform: [{ translateY: -size * 0.47 * (1 - progress.value) }],
  }));
  const point = useAnimatedStyle(() => ({
    transform: [{ translateY: -size * pulse.value * 0.078 }],
  }));
  return (
    <Toy style={{ width: size, height: size }} accessibilityLabel={ready ? 'Pour jam' : 'Empty jar'}
      accessibilityHint={ready ? 'Open the jar and pour the jam' : 'Keep squishing to fill the golden drop'}
      disabled={!ready} accessibilityState={{ disabled: !ready }} aria-disabled={!ready}
      focusable={ready} onPress={onPress}>
      <Shadow width={size * 0.94} />
      <Animated.View style={shake}>
        <Sprite xml={openGlass} width={size} />
        <View style={{ position: 'absolute', left: size * 0.265, top: size * 0.36 }}>
          <Sprite xml={outline} width={size * 0.47} />
          <Animated.View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }, clip]}>
            <Animated.View style={level}>
              <Sprite xml={filled} width={size * 0.47} />
            </Animated.View>
          </Animated.View>
        </View>
        <View style={StyleSheet.absoluteFill}><Sprite xml={gleam} width={size} /></View>
        {ready && <>
          <Glint size={size * 0.225} style={{ top: size * 0.19, left: -size * 0.11 }} />
          <Glint size={size * 0.165} delay={440} style={{ top: size * 0.09, right: -size * 0.01 }} />
          <Animated.View style={[{ position: 'absolute', top: -size * 0.19, left: size * 0.34 }, point]}>
            <Sprite width={size * 0.32} xml={arrow} />
          </Animated.View>
        </>}
      </Animated.View>
    </Toy>
  );
}

export function MashStation({ game, layout, height, dispatch, feedback, entry }: Omit<ScreenProps, 'game'> & {
  game: MashGame; height: number; entry?: MashEntry;
}) {
  const { w } = layout;
  const { recipe, texture, initialId, pouring } = game;
  const { size, top, jar, jarTop } = mashLayout(w, height);
  const ready = canPour(game);
  const progress = useSharedValue(0);
  const reduced = useReducedMotion();
  // Match the side-view bowl on the first frame, then look down into it.
  const { bowl } = standLayout(w, layout.stand);
  const fromY = bowl.rimY - top - size * 0.5;
  const fromScale = bowl.width / size;
  const zoom = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    zoom.value = withSpring(1, { mass: 0.77, stiffness: 225, damping: 19 });
  }, [zoom]);
  const camera = useAnimatedStyle(() => ({
    transform: [
      { translateY: fromY * (1 - zoom.value) },
      { scaleX: fromScale + (1 - fromScale) * zoom.value },
      { scaleY: fromScale * 0.48 + (1 - fromScale * 0.48) * zoom.value },
    ],
  }));
  return (
    <View style={{ width: w, height, alignItems: 'center' }}>
      <Animated.View style={[{ position: 'absolute', top, opacity: pouring ? 0 : 1 }, camera]}
        pointerEvents={pouring ? 'none' : 'auto'} accessibilityElementsHidden={pouring}
        importantForAccessibility={pouring ? 'no-hide-descendants' : 'auto'} aria-hidden={pouring}>
        <MashBowl size={size} recipe={recipe} initialId={initialId} entry={entry} order={game.selected}
          progress={progress} disabled={pouring} onReady={() => dispatch({ type: 'ready' })}
          onFeedback={feedback} onBurst={id => dispatch({ type: 'burst', id })}
          onSilky={() => dispatch({ type: 'silky' })} />
      </Animated.View>
      {pouring ? (
        <>
          {/* Decode the exact next jar while the glass fills, so the handoff
              never has to wait for the first sticker to rasterize. */}
          <View pointerEvents="none" aria-hidden style={{ position: 'absolute', opacity: 0 }}>
            <Jar size={labelLayout(w, height).jar} recipe={recipe} texture={texture}
              label={game.save.labels?.[recipe.key] ?? { name: '', sticker: 0 }} />
          </View>
          <PourScene recipe={recipe} texture={texture} width={w} height={height} header={layout.y}
            sound={game.save.sound} feedback={feedback} onCollect={() => dispatch({ type: 'collect' })} />
        </>
      ) : (
        <>
          <View style={{ position: 'absolute', top: jarTop, right: -jar * 0.04 }}>
            <Toast watchBowl size={Math.min(w * 0.318, jar)} recipe={game.face}
              crowned={game.save.recent.length === recipes.length} onPress={() => feedback('boing', 0)}
              onShuffle={next => dispatch({ type: 'shuffle', key: next.key })} />
          </View>
          <View style={{ position: 'absolute', top: jarTop }}>
            <JarCue size={jar} ready={ready} progress={progress} onPress={() => dispatch({ type: 'pour' })} />
          </View>
        </>
      )}
    </View>
  );
}
