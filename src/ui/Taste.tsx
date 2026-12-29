import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming, type SharedValue,
} from 'react-native-reanimated';
import { star } from '../../prototype/art.js';
import { fruits, recipes, type Game } from '../game/game';
import { Tasting } from '../toast/Tasting';
import { Fruit, ink, Plank, Sprite } from './Art';
import { Arrival, Glint, Toy } from './Motion';
import type { ScreenProps } from './Rack';
import { fittedName, labelLayout } from './layout';
import { repeatArt } from './props';
import { activities, pencilArt } from './stickers';

export function tastingLayout(width: number, height: number) {
  const rack = Math.min(width * 0.283, height * 0.172);
  const name = Math.min(width * 0.205, height * 0.142);
  const tools = Math.max(52, Math.min(width * 0.202, height * 0.116));
  const space = height - rack - name - tools;
  const stage = Math.min(width * 1.27, space);
  const spare = space - stage;
  const top = tools + spare * 0.46;
  const table = top + stage * 0.56;
  return { stage, top, name, rack, table, tools };
}

function Confetti({ i, time, w }: { i: number; time: SharedValue<number>; w: number }) {
  const diameter = w * (i % 4 ? 0.054 : 0.076);
  const dx = (i % 2 ? 1 : -1) * w * (0.22 + (i * 0.27) % 0.38);
  const dy = -(0.52 + (i * 0.17) % 0.58) * w;
  const fly = useAnimatedStyle(() => {
    const t = Math.min(1, Math.max(0, (time.value - i % 3 * 0.05) * 1.2));
    return {
      opacity: Math.sin(t * Math.PI),
      transform: [
        { translateX: dx * (0.45 + t * (1.03 - t * 0.57)) },
        { translateY: dy * t * 2 + w * t * t * 1.86 },
        { rotate: (t * (i % 2 ? 220 : -330)) + 'deg' },
        { scale: Math.min(1, t * 5) },
      ],
    };
  });
  return (
    <Animated.View style={[s.particle, fly]}>
      <Sprite width={diameter} xml={star(['#ffe349', '#fffbd2', '#fc7baa', '#9fe8ff'][i % 4])} />
    </Animated.View>
  );
}

function Celebrate({ width, y, discovery }: { width: number; y: number; discovery: boolean }) {
  const clock = useSharedValue(0);
  useEffect(() => {
    clock.value = withDelay(210, withTiming(1, { duration: 1280, easing: Easing.linear }));
  }, [clock]);
  return (
    <View style={{ position: 'absolute', top: y, left: width * 0.48 }} pointerEvents="none">
      {Array.from({ length: discovery ? 18 : 8 }, (_, i) => <Confetti key={i} i={i} time={clock} w={width} />)}
    </View>
  );
}

export function Taste({ game, layout, feedback, dispatch, height, mode, onMode }: Omit<ScreenProps, 'game'> & {
  game: Extract<Game, { screen: 'taste' }>; height: number;
  mode: 0 | 1 | 2; onMode: (mode: 0 | 1 | 2) => void;
}) {
  const { w } = layout;
  const { top, stage, name, rack, tools } = tastingLayout(w, height);
  const { jar, centerY } = labelLayout(w, height);
  const { recipe, save, fresh, face } = game;
  const label = save.labels?.[recipe.key];
  const title = label?.name || recipe.name;
  const [modePress, setModePress] = useState(0);
  const tool = Math.max(44, tools * 0.758);
  const edit = Math.max(44, name * 0.75);
  const crowned = save.recent.length === recipes.length;
  const reduced = useReducedMotion();
  const plank = w * 0.98;
  const size = Math.min(w * 0.157, rack - plank * 0.1);
  const arrow = name * 0.425;
  useEffect(() => {
    if (!fresh) return;
    const cue = setTimeout(() => feedback('jar'), 180);
    return () => clearTimeout(cue);
  }, [feedback, fresh]);
  return (
    <View style={{ width: w, height, alignItems: 'center' }}>
      <View style={{ position: 'absolute', top }}>
        <Tasting width={w} height={stage} recipe={recipe} texture={save.textures[recipe.key]}
          jarStart={fresh ? { x: w / 2, y: centerY - top, size: jar } : undefined}
          label={label} mode={mode} modePress={modePress}
          initialFace={face} traitsActive={game.traitsActive} crowned={crowned}
          newCrown={crowned && fresh && save.jars[recipe.key] === 1} onEffect={feedback}
          onShuffle={next => dispatch({ type: 'shuffle', key: next.key })}
          onBite={() => dispatch({ type: 'bite' })} />
      </View>
      <Arrival from={-12} delay={fresh ? 380 : 75}
        style={{ ...s.hanging, top: (top - tools) * 0.5, height: tools, gap: w * 0.038 }}>
        {activities.map(({ id, name: title, hint, xml }) => (
          <Toy key={id} accessibilityLabel={title} accessibilityHint={hint}
            accessibilityState={{ selected: mode === id }} aria-pressed={mode === id}
            onPress={() => { feedback('pick', id); setModePress(n => n + 1); onMode(id); }}
            contentStyle={{ ...s.tag, width: tool, height: tool, borderRadius: tool / 2,
              backgroundColor: mode === id ? '#ffda40' : '#fffbe3' }}>
            <Sprite xml={xml} width={tool * 0.737} />
            {mode === id && <Glint size={tool * 0.42} style={{ top: -tool * 0.128, right: -tool * 0.132 }} />}
          </Toy>
        ))}
      </Arrival>
      <Arrival from={-10} delay={fresh ? 335 : 80} style={{ ...s.hanging, top: top + stage + 0.04 * name, height: name }}>
        <Toy accessibilityLabel={'Mix ' + recipe.name + ' again'} accessibilityLiveRegion="polite"
          accessibilityHint="Put these fruits back in the bowl to make another batch"
          onPress={() => { feedback('lift', 2); dispatch({ type: 'remix' }); }}
          style={{ minHeight: 44, justifyContent: 'center', maxWidth: w * 0.905 - edit }}
          contentStyle={{ ...s.tag, paddingHorizontal: w * 0.049, gap: w * 0.025, height: name * 0.75, borderRadius: name * 0.38 }}>
          <Sprite xml={repeatArt} width={arrow} />
          <Text style={[s.name, { fontSize: fittedName(title, w * 0.774 - edit - arrow - 6, Math.min(w * 0.074, name * 0.48)) }]}
            adjustsFontSizeToFit numberOfLines={1} maxFontSizeMultiplier={1.15}>{title}</Text>
          <Glint size={name * 0.37} style={{ top: -name * 0.1, left: -0.15 * name }} />
          <Glint size={name * 0.27} color="#fffdbb" delay={500} style={{ bottom: -name * 0.08, right: -0.13 * name }} />
        </Toy>
        <Toy accessibilityLabel="Edit jar label" style={{ marginLeft: w * 0.037 }}
          onPress={() => { feedback('lift'); dispatch({ type: 'edit' }); }}
          contentStyle={{ ...s.tag, width: edit, height: edit, borderRadius: edit / 2, backgroundColor: '#ffe47b' }}>
          <Sprite xml={pencilArt} width={edit * 0.667} />
        </Toy>
      </Arrival>
      <Arrival delay={fresh ? 205 : 0} from={rack * 0.54} scale={0.97}
        style={{ ...s.shelf, bottom: 0, width: w, height: rack }}>
        <View style={s.picks}>
          {fruits.map((fruit, id) => (
            <Toy key={id} accessibilityLabel={'Pick ' + fruit.name} hitSlop={{ top: 8, bottom: 4 }}
              style={{ width: w * 0.16, minHeight: 44, justifyContent: 'flex-end', alignItems: 'center' }}
              onPress={() => {
                feedback('pick', id);
                dispatch({ type: 'fruit', id });
              }}>
              <Fruit id={id} happy={recipe.ids.includes(id)} size={size} />
            </Toy>
          ))}
        </View>
        <View pointerEvents="none" style={{ height: plank * 0.105 }}>
          <Plank width={plank} />
        </View>
      </Arrival>
      {fresh && !reduced && <Celebrate width={w} y={top + stage * 0.62} discovery={save.jars[recipe.key] === 1} />}
    </View>
  );
}
const s = StyleSheet.create({
  hanging: { position: 'absolute', width: '100%' as const, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  tag: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fffae1', borderColor: ink, borderWidth: 3, justifyContent: 'center', boxShadow: '0 3px 0 #361e24,0 6px 0 #a4593b3b' },
  name: { flexShrink: 1, fontFamily: 'Fredoka', textAlign: 'center', includeFontPadding: false, color: ink, letterSpacing: -0.55 },
  shelf: { position: 'absolute', alignItems: 'center', justifyContent: 'flex-end' },
  picks: { flexDirection: 'row', alignItems: 'flex-end', zIndex: 1, marginBottom: -3 },
  particle: { position: 'absolute' },
});
