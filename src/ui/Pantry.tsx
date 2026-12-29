import { Fragment, useEffect, useRef, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { findRecipe, fruits, nextMystery, recipes, type Recipe } from '../game/game';
import { back, napkin, smiling } from '../stand/art';
import { Toast } from '../toast/Toast';
import { Fruit, ink, Jar, paper, Sprite } from './Art';
import { Arrival, Glint, Shadow, Toy } from './Motion';
import { fittedName } from './layout';
import type { ScreenProps } from './Rack';
import { check, littlePlus, shelfBack, trail, valance } from './pantryArt';
import { littleCrown } from './props';

export function Formula({ recipe, size, chosen = [], plus = false }: {
  recipe: Recipe; size: number; chosen?: number[]; plus?: boolean;
}) {
  return (
    <View pointerEvents="none" style={s.formula}>
      {recipe.ids.map((id, i) => (
        <Fragment key={id}>
          {!!i && plus && <Sprite xml={littlePlus} width={size * 0.31} />}
          <View>
            <Fruit id={id} size={size} happy={chosen.includes(id)} />
            {chosen.includes(id) && (
              <View style={s.check}><Sprite xml={check} width={size * 0.47} /></View>
            )}
          </View>
        </Fragment>
      ))}
    </View>
  );
}

function Tile({ game: { save }, dispatch, feedback, recipe, width }: ScreenProps & {
  recipe: Recipe; width: number;
}) {
  const count = save.jars[recipe.key];
  const label = save.labels?.[recipe.key];
  const title = label?.name || recipe.name;
  const size = width * 0.86;
  const texture = save.textures[recipe.key];
  return (
    <Toy accessibilityLabel={`Taste ${label?.name ? label.name + ', ' : ''}${recipe.name}, ${texture}, ${count} ${count === 1 ? 'jar' : 'jars'}`}
      style={{ width, height: width * 1.12 }} contentStyle={{ alignItems: 'center' }}
      onPress={() => {
        feedback('pick', recipe.ids[0]);
        dispatch({ type: 'taste', key: recipe.key });
      }}>
      <View>
        <Shadow width={size * 0.87} />
        <Jar size={size} recipe={recipe} texture={texture} label={label} />
        {count > 1 && (
          <View style={[s.count, { borderRadius: size * 0.17, height: size * 0.29, minWidth: size * 0.29 }]}>
            <Text style={[s.label, { fontSize: size * 0.155 }]} numberOfLines={1} maxFontSizeMultiplier={1.15}>
              {count > 99 ? '99+' : '×' + count}
            </Text>
          </View>
        )}
      </View>
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} maxFontSizeMultiplier={1.08}
        style={[s.name, { width: width * 0.99, fontSize: fittedName(title, width * 0.98, width * 0.123), marginTop: width * 0.028 }]}>
        {title}
      </Text>
    </Toy>
  );
}

function Discovery({ clue, width, show }: { clue: Recipe; width: number; show: () => void }) {
  const reduced = useReducedMotion();
  const effort = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    effort.value = withRepeat(withSequence(
      withDelay(830, withTiming(-1, { duration: 170 })), withTiming(1, { duration: 240 }),
      withTiming(-0.5, { duration: 162 }), withTiming(0, { duration: 110 }),
    ), -1);
  }, [effort, reduced]);
  const jar = useAnimatedStyle(() => ({
    transform: [{ translateY: -Math.abs(effort.value) * width * 0.055 }, { rotate: effort.value * 7 + 'deg' }],
  }));
  const noteWidth = width * 1.73;
  const size = Math.min(width * 0.69, noteWidth * 0.89 / (clue.ids.length * 1.31 - 0.31));
  return (
    <Toy accessibilityLabel="Show a recipe clue" accessibilityHint={clue.ids.map(id => fruits[id].name).join(' and ')}
      style={{ width: width * 3 }} contentStyle={{ ...s.formula, height: width * 1.27 }} onPress={show}>
      <View>
        <Shadow width={width * 0.85} />
        <Animated.View style={jar}><Jar size={width} mystery /></Animated.View>
        <Glint size={width * 0.25} style={{ top: 0, right: -2 }} />
        <Glint size={width * 0.19} delay={380} style={{ bottom: 8, left: -2 }} color="#fff9d3" />
      </View>
      <View style={[s.note, { width: noteWidth, height: width * 0.86, marginLeft: width * 0.1 }]}>
        <View style={[s.tape, { width: width * 0.57 }]} />
        <Formula recipe={clue} size={size} plus />
        <View style={{ position: 'absolute', bottom: -width * 0.19, left: -width * 0.09 }}>
          <Sprite xml={trail} width={width * 0.33} />
        </View>
      </View>
    </Toy>
  );
}

// With only a few flavours, leave the lower counter open. The real ingredients
// peeking out of the bowl establish what tapping the paper recipe does.
function CounterClue({ size, show, clue, game, feedback }: ScreenProps & {
  clue: Recipe; size: number; show: () => void;
}) {
  const width = size * 1.4;
  return (
    <View style={[s.formula, { marginBottom: size * 0.07 }]}>
      <Toy accessibilityLabel="Try these fruits" onPress={show}
        style={{ width, height: size, marginRight: size * 0.095 }}>
        <View style={{ width, height: size, justifyContent: 'flex-end' }}>
          <View style={{ position: 'absolute', bottom: 0 }}>
            <Sprite xml={napkin} width={width} height={width * 0.26} />
          </View>
          <View style={{ position: 'absolute', bottom: size * 0.096, left: width * 0.075 }}>
            <Sprite xml={back} width={width * 0.85} height={width * 0.5} />
            <View style={[s.sample, { bottom: width * 0.279 }]}>
              <Formula recipe={clue} size={width * (clue.ids.length === 3 ? 0.231 : 0.298)} />
            </View>
            <View style={StyleSheet.absoluteFill}>
              <Sprite xml={smiling} width={width * 0.85} height={width * 0.5} />
            </View>
          </View>
          <Glint size={size * 0.165} style={{ left: -2, top: size * 0.13 }} />
        </View>
      </Toy>
      <Toast size={size} recipe={game.face} watchBowl onPress={() => feedback('boing', 2)} />
    </View>
  );
}

export function Pantry(props: ScreenProps & { height: number }) {
  const { game, layout: { w }, height, feedback, dispatch } = props;
  const { save } = game;
  const clue = nextMystery(save);
  const earned = save.recent.map(key => findRecipe(key)!);
  const rows = Math.ceil(earned.length / 3);
  const cabinet = w * 0.957;
  const edge = cabinet * 0.041;
  const inner = cabinet - 2 * edge - 5;
  const cell = inner / 3;
  const rowH = cell * 1.335;
  const heading = Math.min(w * 0.23, height * 0.15);
  const available = height - heading - w * 0.06;
  const rowCount = rows + (clue ? 1 : 0);
  const trim = inner * 0.08;
  const full = trim + rowCount * rowH + edge * 2 + 5;
  const heightOfShelves = Math.min(available, full);
  const room = available - heightOfShelves;
  const show = () => { feedback('lift'); dispatch({ type: 'hint' }); };
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    if (full <= available) return;
    const flash = setTimeout(() => scroll.current?.flashScrollIndicators?.(), 430);
    return () => clearTimeout(flash);
  }, [full, available]);
  return (
    <Arrival from={-32} scale={0.95} style={{ width: w, height, alignItems: 'center' }}>
      <View style={[s.titleBar, { height: heading }]}>
        <Text style={[s.title, { fontSize: Math.min(w * 0.108, heading * 0.66) }]} accessibilityRole="header"
          adjustsFontSizeToFit maxFontSizeMultiplier={1.1} numberOfLines={1}>My jams</Text>
        <View style={[s.total, { paddingHorizontal: w * 0.031, height: heading * 0.64 }]}>
          {!clue && <Sprite xml={littleCrown} width={heading * 0.47} />}
          <Text style={[s.label, { fontSize: heading * 0.314 }]} maxFontSizeMultiplier={1.1}>{earned.length} / {recipes.length}</Text>
        </View>
      </View>
      <View style={[s.cabinet, {
        width: cabinet, height: heightOfShelves, padding: edge - 4,
        borderRadius: edge * 1.9, borderWidth: 4,
      }]}>
        <View style={s.inside}>
          <View style={{ position: 'absolute', zIndex: 1 }} pointerEvents="none">
            <Sprite width={inner} height={trim} xml={valance} />
          </View>
          <ScrollView ref={scroll} testID="pantry-scroll" showsVerticalScrollIndicator overScrollMode="auto"
            bounces={full > available} scrollEnabled={full > available}
            contentContainerStyle={{ paddingTop: trim }}>
            {Array.from({ length: rowCount }, (_, r) => {
              const i = r - (clue ? 1 : 0);
              return (
                <View style={[s.row, { height: rowH }]} key={r}>
                  <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                    <Sprite xml={shelfBack} width={inner} height={rowH} />
                  </View>
                  <View style={s.slots}>
                    {clue && i < 0 ? <Discovery show={show} clue={clue} width={cell} /> :
                      earned.slice(3 * i, 3 * i + 3).map(recipe => (
                        <Tile key={recipe.key} width={cell} recipe={recipe} {...props} />
                      ))}
                  </View>
                  <View style={[s.plank, { height: cell * 0.125 }]}>
                    <View style={s.grain} />
                  </View>
                </View>
              );
            })}
          </ScrollView>
        </View>
        {[edge * 1.46, cabinet - edge * 2.55].map(left => (
          <View key={left} style={[s.nail, { left, top: edge * 0.22 }]} />
        ))}
      </View>
      {clue && room > w * 0.28 && (
        <View style={{ flex: 1, justifyContent: 'flex-end', paddingBottom: Math.min(room * 0.125, w * 0.092) }}>
          <CounterClue {...props} clue={clue} show={show} size={Math.min(w * 0.377, room * 0.77)} />
        </View>
      )}
    </Arrival>
  );
}

const s = StyleSheet.create({
  titleBar: { width: '93%', alignItems: 'center', justifyContent: 'space-between', flexDirection: 'row', paddingBottom: 6 },
  title: { fontFamily: 'Fredoka', color: ink, letterSpacing: -0.8, transform: [{ rotate: '-3deg' }], includeFontPadding: false },
  total: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: paper, borderRadius: 40, borderWidth: 3, borderColor: ink },
  label: { fontFamily: 'Fredoka', color: ink, textAlign: 'center', includeFontPadding: false },
  formula: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  sample: { position: 'absolute', width: '100%', alignItems: 'center' },
  check: { position: 'absolute', right: 0, bottom: 0 },
  cabinet: { backgroundColor: '#ffba64', borderColor: ink, boxShadow: 'inset 0 5px 0 #ffe39a, inset 0 -5px 0 #e48645, 0 4px 0 #361e24, 0 10px 0 #92442e40' },
  inside: { flex: 1, backgroundColor: '#ffe3a4', borderWidth: 2.5, borderColor: ink, borderRadius: 14, overflow: 'hidden' },
  row: { justifyContent: 'flex-end', boxShadow: 'inset 0 8px 0 #a1512440, inset 5px 0 0 #a151241f, inset -5px 0 0 #a151241f' },
  slots: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  plank: { backgroundColor: '#ffbd65', borderTopWidth: 2.5, borderBottomWidth: 2.5, borderColor: ink, boxShadow: 'inset 0 3px 0 #fff0a2' },
  grain: { backgroundColor: '#fff2b8', width: '24%', height: '36%', marginTop: 2, marginLeft: 10, borderRadius: 6 },
  nail: { width: 6, height: 6, position: 'absolute', backgroundColor: '#85442e', borderRadius: 8 },
  name: { fontFamily: 'Fredoka', textAlign: 'center', color: ink, letterSpacing: -0.36, includeFontPadding: false },
  count: { position: 'absolute', top: 1, right: -4, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffe457', borderWidth: 2, borderColor: ink, paddingHorizontal: 3 },
  note: { backgroundColor: '#fffad9', borderWidth: 2.5, borderColor: ink, borderRadius: 8, transform: [{ rotate: '4deg' }], alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 0 #bf733951' },
  tape: { position: 'absolute', top: -7, height: 14, backgroundColor: '#ff9388d9', transform: [{ rotate: '-7deg' }] },
});
