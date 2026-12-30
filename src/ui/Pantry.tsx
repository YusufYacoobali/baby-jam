import { useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useReducedMotion, type SharedValue } from 'react-native-reanimated';
import { pantrySlots, type Recipe, type Save } from '../game/game';
import { Fruit, ink, Jar, paper, Sprite } from './Art';
import { Arrival, Glint, Shadow, Toy } from './Motion';
import { flightImpact } from './flightMotion';
import { fittedName } from './layout';
import type { ScreenProps } from './Rack';
import { check, mysteryJar, shelfBack, valance } from './pantryArt';
import { pantryLayout, type PantryLayout } from './pantryLayout';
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

// The flying jar is a separate layer. Reserve its place in the cabinet so that
// it never has to compete with a copy of itself underneath.
function NewName({ save, recipe, layout: { cell, jarSize, tileH }, clock }: TileProps & { clock?: Clock }) {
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
      <Animated.View style={stamp}>
        <Name title={save.labels?.[recipe.key]?.name || recipe.name} cell={cell} />
      </Animated.View>
    </View>
  );
}

// The jolt travels along the first board, catching the next jar a little
// before the one at the far end. Other rows stay still.
function Jolt({ clock, cell, index, children }: {
  clock: Clock; cell: number; index: number; children: ReactNode;
}) {
  const jolt = useAnimatedStyle(() => {
    const t = clock.value - flightImpact - index * 42;
    const beat = [0, 62, 145, 232, 355];
    const strength = index === 2 ? 0.62 : 1;
    const dy = index ? [0, -0.068, 0.012, -0.022, 0] : [0, 0.025, -0.014, 0.005, 0];
    return {
      transform: [
        { translateY: strength * cell * interpolate(t, beat, dy, 'clamp') },
        { rotate: strength * interpolate(t, beat, index ? [0, 5, -2, 1, 0] : [0, -0.7, 0.37, -0.15, 0], 'clamp') + 'deg' },
      ],
    };
  });
  return <Animated.View style={jolt}>{children}</Animated.View>;
}

type TallyProps = { width: number; heading: number; earned: number; total: number };
function Tally({ width, heading, earned, total }: TallyProps) {
  return (
    <View style={[s.total, { paddingHorizontal: width * 0.031, height: heading * 0.64 }]}>
      <Sprite xml={earned === total ? littleCrown : mysteryJar} width={heading * 0.47} />
      <Text style={[s.label, { fontSize: heading * 0.314 }]} maxFontSizeMultiplier={1.1}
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

type CabinetProps = {
  save: Save; width: number; height: number;
} & ({ actions: Actions; clock?: never } | { actions?: never; clock?: Clock });

function Cabinet({ save, width, height, actions, clock }: CabinetProps) {
  const layout = pantryLayout(width, height);
  const { cabinet, edge, border, inner, cell, rowH, plankH, heading, available, trim, visibleRows } = layout;
  const slots = pantrySlots(save);
  const earned = save.recent.length;
  const total = slots.length;
  const rowCount = Math.min(Math.ceil(total / 3), actions ? Infinity : visibleRows);
  const show = (key?: string) => {
    actions?.feedback('lift');
    actions?.dispatch({ type: 'hint', key });
  };
  const count = { width, heading, earned, total };
  const tally = clock ? <DiscoveryCount clock={clock} {...count} /> : <Tally {...count} />;
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const interactive = !!actions;
  useEffect(() => {
    if (!interactive) return;
    const flash = setTimeout(() => scroll.current?.flashScrollIndicators?.(), 430);
    return () => clearTimeout(flash);
  }, [interactive, available]);

  const tile = (recipe: Recipe, index: number) => {
    const props = { layout, save, recipe };
    if (!actions && index === 0) return <NewName key={recipe.key} clock={clock} {...props} />;
    const item = index < earned ? (
      <Tile key={recipe.key} actions={actions} {...props} />
    ) : (
      <MysteryTile key={recipe.key} layout={layout} slot={index + 1} total={total} suggested={index === earned}
        onPress={actions ? () => show(recipe.key) : undefined} />
    );
    return clock && index < 3 ? (
      <Jolt key={recipe.key} index={index} cell={cell} clock={clock}>{item}</Jolt>
    ) : item;
  };
  const board = <View style={[s.plank, { height: plankH }]}><View style={s.grain} /></View>;
  const rows = Array.from({ length: rowCount }, (_, r) => (
    <View style={[s.row, { height: rowH }]} key={r}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Sprite xml={shelfBack} width={inner} height={rowH} />
      </View>
      <View style={s.slots}>
        {slots.slice(r * 3, r * 3 + 3).map((recipe, i) => tile(recipe, r * 3 + i))}
      </View>
      {clock && !r ? <Jolt clock={clock} cell={cell} index={0}>{board}</Jolt> : board}
    </View>
  ));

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
          <View style={{ position: 'absolute', zIndex: 1 }} pointerEvents="none">
            <Sprite width={inner} height={trim} xml={valance} />
          </View>
          {actions ? (
            <ScrollView ref={scroll} testID="pantry-scroll" showsVerticalScrollIndicator overScrollMode="auto"
              contentContainerStyle={{ paddingTop: trim }}>
              {rows}
            </ScrollView>
          ) : (
            <View style={{ paddingTop: trim }}>{rows}</View>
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
  return (
    <Arrival from={-32} scale={0.95} style={{ width: w, height, alignItems: 'center' }}>
      <Cabinet save={game.save} width={w} height={height} actions={props} />
    </Arrival>
  );
}

export function DiscoveryShelf({ save, width, height, clock }: {
  save: Save; width: number; height: number; clock: Clock;
}) {
  const reduced = useReducedMotion();
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      aria-hidden style={[s.center, { width, height }]}>
      <Cabinet save={save} width={width} height={height} clock={reduced ? undefined : clock} />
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
  row: { justifyContent: 'flex-end', boxShadow: 'inset 0 8px 0 #a1512440, inset 5px 0 0 #a151241f, inset -5px 0 0 #a151241f' },
  slots: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  plank: { backgroundColor: '#ffbd65', borderTopWidth: 2.5, borderBottomWidth: 2.5, borderColor: ink, boxShadow: 'inset 0 3px 0 #fff0a2' },
  grain: { backgroundColor: '#fff2b8', width: '24%', height: '36%', marginTop: 2, marginLeft: 10, borderRadius: 6 },
  nail: { width: 6, height: 6, position: 'absolute', backgroundColor: '#85442e', borderRadius: 8 },
  name: { fontFamily: 'Fredoka', textAlign: 'center', color: ink, letterSpacing: -0.36, includeFontPadding: false },
  count: { position: 'absolute', top: 1, right: -4, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffe457', borderWidth: 2, borderColor: ink, paddingHorizontal: 3 },
});
