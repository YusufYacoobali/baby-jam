import { useEffect, useLayoutEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useReducedMotion, type SharedValue } from 'react-native-reanimated';
import { findRecipe, nextMystery, recipes, type Recipe, type Save } from '../game/game';
import { Fruit, ink, Jar, paper, Sprite } from './Art';
import { Arrival, Glint, Shadow, Toy } from './Motion';
import { flightImpact } from './flightMotion';
import { crownCounter } from './coronationMotion';
import { fittedName } from './layout';
import type { ScreenProps } from './Rack';
import { check, mysteryJar, shelfBack, valance } from './pantryArt';
import { pantryLayout, scrollOffset, shelfLock, type PantryLayout } from './pantryLayout';
import { littleCrown } from './props';

export function Formula({ recipe, size, chosen = [] }: {
  recipe: Recipe; size: number; chosen?: number[];
}) {
  return (
    <View pointerEvents="none" style={s.formula}>
      {recipe.ids.map(id => (
        <View key={id}>
          <Fruit id={id} size={size} happy={chosen.includes(id)} />
          {chosen.includes(id) && (
            <View style={s.check}><Sprite xml={check} width={size * 0.47} /></View>
          )}
        </View>
      ))}
    </View>
  );
}

type Clock = SharedValue<number>;
type TileProps = { save: Save; recipe: Recipe; layout: PantryLayout };
type Actions = Pick<ScreenProps, 'feedback' | 'dispatch'>;

function Name({ title, cell }: { title: string; cell: number }) {
  return (
    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} maxFontSizeMultiplier={1.08}
      style={[s.name, { width: cell * 0.99, fontSize: fittedName(title, cell * 0.98, cell * 0.123), marginTop: cell * 0.028 }]}>
      {title}
    </Text>
  );
}

function Tile({ save, recipe, layout, actions }: TileProps & { actions?: Actions }) {
  const { cell, tileH, jarSize: size } = layout;
  const count = save.jars[recipe.key];
  const label = save.labels?.[recipe.key];
  const texture = save.textures[recipe.key];
  const frame = { width: cell, height: tileH };
  const content = (
    <>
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
      <Name title={label?.name || recipe.name} cell={cell} />
    </>
  );
  if (!actions) return <View style={[frame, s.center]}>{content}</View>;
  return (
    <Toy accessibilityLabel={`Taste ${label?.name ? label.name + ', ' : ''}${recipe.name}, ${texture}, ${count} ${count === 1 ? 'jar' : 'jars'}`}
      accessibilityHint={`Spot ${recipe.index + 1} of ${recipes.length}. Feed this jam to Toast.`}
      style={frame} contentStyle={s.center} onPress={() => {
        actions.feedback('pick', recipe.ids[0]);
        actions.dispatch({ type: 'taste', key: recipe.key });
      }}>
      {content}
    </Toy>
  );
}

function MysteryTile({ layout, slot, total, suggested, onPress }: {
  layout: PantryLayout; slot: number; total: number; suggested: boolean; onPress?: () => void;
}) {
  const { cell, tileH, mysterySize: size, mysteryOffset } = layout;
  const frame = { width: cell, height: tileH };
  const inside = { ...s.center, paddingTop: mysteryOffset };
  const content = (
    <View>
      <Shadow width={size * 0.87} />
      <Sprite xml={mysteryJar} width={size} />
      {suggested && onPress && <>
        <Glint size={size * 0.28} style={{ top: 0, right: -size * 0.05 }} />
        <Glint size={size * 0.2} delay={380} style={{ bottom: size * 0.12, left: -size * 0.03 }} color="#fff9d3" />
      </>}
    </View>
  );
  if (!onPress) return <View style={[frame, inside]}>{content}</View>;
  return (
    <Toy accessibilityLabel={`Mystery jar ${slot} of ${total}`} accessibilityHint="Show a fruit clue at the stand"
      onPress={onPress} hitSlop={0} style={frame} contentStyle={inside}>
      {content}
    </Toy>
  );
}

const increment = flightImpact + 150;

// Keep the silhouette on its board while scrolling. At rest the matching
// silhouette in JarFlight takes over, in the same frame and at the same size.
function LandingSlot({ save, recipe, layout, clock }: TileProps & { clock?: Clock }) {
  const { cell, jarSize, tileH } = layout;
  const beforeLock = useAnimatedStyle(() => ({ opacity: clock && clock.value < shelfLock ? 1 : 0 }));
  const stamp = useAnimatedStyle(() => {
    const t = clock ? clock.value - flightImpact : 500;
    const beat = [0, 80, 195, 280, 420];
    return {
      opacity: interpolate(t, [65, 155], [0, 1], 'clamp'),
      transform: [
        { translateY: cell * interpolate(t, beat, [-0.06, -0.06, 0.016, -0.012, 0], 'clamp') },
        { scale: interpolate(t, beat, [0.35, 0.35, 1.11, 0.95, 1], 'clamp') },
      ],
    };
  });
  return (
    <View style={[s.center, { width: cell, height: tileH, paddingTop: jarSize }]}>
      {clock && (
        <Animated.View style={[StyleSheet.absoluteFill, beforeLock]}>
          <MysteryTile layout={layout} slot={recipe.index + 1} total={recipes.length} suggested={false} />
        </Animated.View>
      )}
      <Animated.View style={stamp}>
        <Name title={save.labels?.[recipe.key]?.name || recipe.name} cell={cell} />
      </Animated.View>
    </View>
  );
}

// A jar tips away from the impact. The board itself dips on the hit side.
function Jolt({ clock, cell, col, distance = 0, children }: {
  clock: Clock; cell: number; col: number; distance?: number; children: ReactNode;
}) {
  const jolt = useAnimatedStyle(() => {
    const t = clock.value - flightImpact - Math.abs(distance) * 42;
    const beat = [0, 62, 145, 232, 355];
    const strength = Math.abs(distance) === 2 ? 0.62 : 1;
    const dy = distance ? [0, -0.068, 0.012, -0.022, 0] : [0, 0.025, -0.014, 0.005, 0];
    const tilt = distance ? Math.sign(distance) * strength : (col - 1) * 0.14;
    return {
      transform: [
        { translateY: strength * cell * interpolate(t, beat, dy, 'clamp') },
        { rotate: tilt * interpolate(t, beat, [0, 5, -2, 1, 0], 'clamp') + 'deg' },
      ],
    };
  });
  return <Animated.View style={jolt}>{children}</Animated.View>;
}

type TallyProps = { width: number; heading: number; earned: number; total: number; lifted?: boolean };
function Tally({ width, heading, earned, total, lifted }: TallyProps) {
  const crown = earned === total;
  const counter = crownCounter(width, heading);
  return (
    <View style={[s.total, { paddingHorizontal: width * 0.031, height: heading * 0.64 }, crown && { width: counter.width }]}>
      <View testID={crown ? 'tally-crown' : undefined} style={{ opacity: crown && lifted ? 0 : 1 }}>
        <Sprite xml={crown ? littleCrown : mysteryJar} width={counter.size} />
      </View>
      <Text style={[s.label, { fontSize: heading * 0.314 }, crown && { flex: 1 }]} maxFontSizeMultiplier={1.1}
        numberOfLines={1} adjustsFontSizeToFit>{earned} / {total}</Text>
    </View>
  );
}

function DiscoveryCount({ clock, ...props }: TallyProps & { clock: Clock }) {
  const before = useAnimatedStyle(() => ({ opacity: clock.value < increment ? 1 : 0 }));
  const after = useAnimatedStyle(() => ({ opacity: clock.value < increment ? 0 : 1 }));
  const spring = useAnimatedStyle(() => {
    const t = clock.value - increment;
    const beat = [-120, -6, 98, 189, 278, 382];
    return {
      transform: [
        { scale: interpolate(t, beat, [1, 0.81, 1.15, 0.95, 1.035, 1], 'clamp') },
        { rotate: interpolate(t, beat, [0, -5, 6, -2, 1, 0], 'clamp') + 'deg' },
      ],
    };
  });
  return (
    <Animated.View style={spring}>
      <Animated.View style={[{ position: 'absolute', right: 0, width: props.width * 0.5, alignItems: 'flex-end' }, before]}>
        <Tally {...props} earned={props.earned - 1} />
      </Animated.View>
      <Animated.View style={after}><Tally {...props} /></Animated.View>
    </Animated.View>
  );
}

function Plank({ slots, layout, target }: {
  slots: Recipe[]; layout: PantryLayout; target?: Recipe;
}) {
  const { cell, plankH } = layout;
  const rule = Math.min(2.5, plankH * 0.13);
  return (
    <View pointerEvents="none" aria-hidden style={[s.plank, { height: plankH }]}>
      <View style={[StyleSheet.absoluteFill, s.wood, { borderTopWidth: rule, borderBottomWidth: rule }]} />
      {slots.map(recipe => (
        <View key={recipe.key} style={[s.digit, { width: cell }]}>
          <View style={s.grain} />
          {target?.index === recipe.index && <View style={[s.gold, { width: plankH * 1.75 }]} />}
          <Text allowFontScaling={false} style={[s.number, { fontSize: plankH * 0.74, lineHeight: plankH }]}>
            {recipe.index + 1}
          </Text>
        </View>
      ))}
    </View>
  );
}

// Only mount the rows swept through on the way to this jar. Clipping their
// translated parent keeps both directions of travel on the UI thread.
function DiscoveryStrip({ clock, layout, children }: { clock?: Clock; layout: PantryLayout; children: ReactNode }) {
  const { trim, firstRow, rowH, viewport, startOffset, offset, maxOffset } = layout;
  const slide = useAnimatedStyle(() => ({
    transform: [{ translateY: trim + firstRow * rowH - (clock ? scrollOffset(clock.value, layout) : offset) }],
  }));
  const track = viewport - trim - 12;
  const thumbH = Math.max(18, track * viewport / (viewport + maxOffset));
  const thumb = useAnimatedStyle(() => ({
    opacity: clock ? interpolate(clock.value, [180, 260, shelfLock, flightImpact - 100], [0, 0.72, 0.72, 0], 'clamp') : 0,
    transform: [{ translateY: clock && maxOffset ? (track - thumbH) * scrollOffset(clock.value, layout) / maxOffset : 0 }],
  }));
  return (
    <>
      <Animated.View testID="discovery-strip" style={[s.strip, slide]}>{children}</Animated.View>
      {clock && startOffset !== offset && (
        <Animated.View style={[s.thumb, { top: trim + 6, height: thumbH }, thumb]} />
      )}
    </>
  );
}

type CabinetProps = {
  save: Save; width: number; layout: PantryLayout;
  lifted?: boolean;
} & ({ actions: Actions; target?: never; clock?: never } | { actions?: never; target: Recipe; clock?: Clock });

function Cabinet({ save, width, layout, actions, target, clock, lifted }: CabinetProps) {
  const { cabinet, edge, border, inner, cell, rowH, heading, available, trim, offset, col } = layout;
  const earned = save.recent.length;
  const total = recipes.length;
  const suggested = actions && nextMystery(save);
  const show = (key?: string) => {
    actions?.feedback('lift');
    actions?.dispatch({ type: 'hint', key });
  };
  const count = { width, heading, earned, total, lifted };
  const tally = clock ? <DiscoveryCount clock={clock} {...count} /> : <Tally {...count} />;
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const interactive = !!actions;
  useLayoutEffect(() => {
    // Web ignores contentOffset. Reposition only on open and size changes so
    // the user can scroll freely even when other settings change.
    scroll.current?.scrollTo({ x: 0, y: offset, animated: false });
  }, [offset, available]);
  useEffect(() => {
    if (!interactive) return;
    const flash = setTimeout(() => scroll.current?.flashScrollIndicators?.(), 430);
    return () => clearTimeout(flash);
  }, [interactive, available]);

  const tile = (recipe: Recipe, hitRow: boolean) => {
    const props = { layout, save, recipe };
    if (recipe.index === target?.index) return <LandingSlot clock={clock} {...props} />;
    const item = save.jars[recipe.key] ? (
      <Tile actions={actions} {...props} />
    ) : (
      <MysteryTile layout={layout} slot={recipe.index + 1} total={total} suggested={recipe.index === suggested?.index}
        onPress={actions ? () => show(recipe.key) : undefined} />
    );
    return clock && hitRow ? (
      <Jolt col={col} distance={recipe.index % 3 - col} cell={cell} clock={clock}>{item}</Jolt>
    ) : item;
  };
  const first = actions ? 0 : layout.firstRow;
  const end = actions ? layout.rowCount : layout.endRow;
  const rows = Array.from({ length: end - first }, (_, i) => {
    const row = i + first;
    const slots = recipes.slice(row * 3, row * 3 + 3);
    const hitRow = row === layout.row;
    const board = <Plank slots={slots} layout={layout} target={target} />;
    return (
      <View style={[s.row, { height: rowH }]} key={row}>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Sprite xml={shelfBack} width={inner} height={rowH} />
        </View>
        <View style={s.slots}>
          {slots.map(recipe => (
            <View key={recipe.key} testID={`pantry-slot-${recipe.index}`} style={{ width: cell, height: layout.tileH }}>
              {tile(recipe, hitRow)}
            </View>
          ))}
        </View>
        {clock && hitRow ? <Jolt clock={clock} cell={cell} col={col}>{board}</Jolt> : board}
      </View>
    );
  });

  return (
    <>
      <View style={[s.titleBar, { height: heading }]}>
        <Text style={[s.title, { fontSize: Math.min(width * 0.108, heading * 0.66) }]} accessibilityRole="header"
          adjustsFontSizeToFit maxFontSizeMultiplier={1.1} numberOfLines={1}>My jams</Text>
        {actions && earned < total ? (
          <Toy accessibilityLabel="Show a recipe clue" accessibilityHint={`${earned} of ${total} discovered. Try a new flavour at the fruit stand.`}
            onPress={() => show()}>
            {tally}
          </Toy>
        ) : tally}
      </View>
      <View style={[s.cabinet, {
        width: cabinet, height: available, padding: edge - 4,
        borderRadius: edge * 1.9, borderWidth: 4,
      }]}>
        <View style={[s.inside, { borderWidth: border }]}>
          <View style={s.valance} pointerEvents="none">
            <Sprite width={inner} height={trim} xml={valance} />
          </View>
          {actions ? (
            <ScrollView ref={scroll} testID="pantry-scroll" showsVerticalScrollIndicator overScrollMode="auto"
              contentOffset={{ x: 0, y: offset }} contentContainerStyle={{ paddingTop: trim }}>
              {rows}
            </ScrollView>
          ) : (
            <DiscoveryStrip layout={layout} clock={clock}>{rows}</DiscoveryStrip>
          )}
        </View>
        {[edge * 1.46, cabinet - edge * 2.55].map(left => (
          <View key={left} style={[s.nail, { left, top: edge * 0.22 }]} />
        ))}
      </View>
    </>
  );
}

export function Pantry(props: ScreenProps & { height: number }) {
  const { game, layout: { w }, height } = props;
  const focus = game.screen === 'shelf' && game.previous.screen === 'taste'
    ? game.previous.recipe : findRecipe(game.save.recent[0]);
  const layout = pantryLayout(w, height, focus?.index ?? 0, recipes.length);
  return (
    <Arrival from={-32} scale={0.95} style={{ width: w, height, alignItems: 'center' }}>
      <Cabinet save={game.save} width={w} layout={layout} actions={props} />
    </Arrival>
  );
}

export function DiscoveryShelf({ save, width, height, clock, recipe, layout, lifted }: {
  save: Save; width: number; height: number; clock: Clock; recipe: Recipe; layout: PantryLayout; lifted: boolean;
}) {
  const reduced = useReducedMotion();
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      aria-hidden style={[s.center, { width, height }]}>
      <Cabinet save={save} width={width} layout={layout} target={recipe} clock={reduced ? undefined : clock} lifted={lifted} />
    </View>
  );
}

const s = StyleSheet.create({
  center: { alignItems: 'center' },
  titleBar: { width: '93%', alignItems: 'center', justifyContent: 'space-between', flexDirection: 'row', paddingBottom: 6 },
  title: { fontFamily: 'Fredoka', color: ink, letterSpacing: -0.8, transform: [{ rotate: '-3deg' }], includeFontPadding: false },
  total: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: paper, borderRadius: 40, borderWidth: 3, borderColor: ink },
  label: { fontFamily: 'Fredoka', color: ink, textAlign: 'center', includeFontPadding: false },
  formula: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  check: { position: 'absolute', right: 0, bottom: 0 },
  cabinet: { backgroundColor: '#ffba64', borderColor: ink, boxShadow: 'inset 0 5px 0 #ffe39a, inset 0 -5px 0 #e48645, 0 4px 0 #361e24, 0 10px 0 #92442e40' },
  inside: { flex: 1, backgroundColor: '#ffe3a4', borderColor: ink, borderRadius: 14, overflow: 'hidden' },
  valance: { position: 'absolute', zIndex: 1, backgroundColor: '#ffe3a4' },
  strip: { position: 'absolute', left: 0, right: 0, top: 0, flexShrink: 0 },
  thumb: { position: 'absolute', right: 2, width: 4, borderRadius: 3, backgroundColor: '#784021' },
  row: { flexShrink: 0, justifyContent: 'flex-end', boxShadow: 'inset 0 8px 0 #a1512440, inset 5px 0 0 #a151241f, inset -5px 0 0 #a151241f' },
  slots: { flexDirection: 'row', alignItems: 'center', flexShrink: 0 },
  plank: { flexDirection: 'row', backgroundColor: '#ffbd65' },
  wood: { borderColor: ink, boxShadow: 'inset 0 2px 0 #fff0a2' },
  digit: { alignItems: 'center', justifyContent: 'center' },
  number: { fontFamily: 'Fredoka', color: '#773b20', includeFontPadding: false },
  gold: { position: 'absolute', height: '74%', borderRadius: 16, backgroundColor: '#ffed73' },
  grain: { position: 'absolute', left: '8%', backgroundColor: '#fff2b8', width: '19%', height: '19%', borderRadius: 6 },
  nail: { width: 6, height: 6, position: 'absolute', backgroundColor: '#85442e', borderRadius: 8 },
  name: { fontFamily: 'Fredoka', textAlign: 'center', color: ink, letterSpacing: -0.36, includeFontPadding: false },
  count: { position: 'absolute', top: 1, right: -4, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffe457', borderWidth: 2, borderColor: ink, paddingHorizontal: 3 },
});
