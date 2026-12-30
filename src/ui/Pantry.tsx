import { useEffect, useRef, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { pantrySlots, type Recipe } from '../game/game';
import { Fruit, ink, Jar, paper, Sprite } from './Art';
import { Arrival, Glint, Shadow, Toy } from './Motion';
import { fittedName } from './layout';
import type { ScreenProps } from './Rack';
import { check, mysteryJar, shelfBack, valance } from './pantryArt';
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

function MysteryTile({ width, slot, total, suggested, onPress }: {
  width: number; slot: number; total: number; suggested: boolean; onPress: () => void;
}) {
  const size = width * 0.83;
  return (
    <Toy accessibilityLabel={`Mystery jar ${slot} of ${total}`} accessibilityHint="Show a fruit clue at the stand"
      onPress={onPress} hitSlop={0} style={{ width, height: width * 1.12 }}
      contentStyle={{ alignItems: 'center', paddingTop: width * 0.073 }}>
      <View>
        <Shadow width={size * 0.87} />
        <Sprite xml={mysteryJar} width={size} />
        {suggested && <>
          <Glint size={size * 0.28} style={{ top: 0, right: -size * 0.05 }} />
          <Glint size={size * 0.2} delay={380} style={{ bottom: size * 0.12, left: -size * 0.03 }} color="#fff9d3" />
        </>}
      </View>
    </Toy>
  );
}

export function Pantry(props: ScreenProps & { height: number }) {
  const { game, layout: { w }, height, feedback, dispatch } = props;
  const { save } = game;
  const slots = pantrySlots(save);
  const earned = save.recent.length;
  const rowCount = Math.ceil(slots.length / 3);
  const cabinet = w * 0.957;
  const edge = cabinet * 0.041;
  const inner = cabinet - 2 * edge - 5;
  const cell = inner / 3;
  const rowH = cell * 1.335;
  const heading = Math.min(w * 0.23, height * 0.15);
  const available = height - heading - w * 0.06;
  const trim = inner * 0.08;
  const show = (key?: string) => {
    feedback('lift');
    dispatch({ type: 'hint', key });
  };
  const tally = (
    <View style={[s.total, { paddingHorizontal: w * 0.031, height: heading * 0.64 }]}>
      <Sprite xml={earned === slots.length ? littleCrown : mysteryJar} width={heading * 0.47} />
      <Text style={[s.label, { fontSize: heading * 0.314 }]} maxFontSizeMultiplier={1.1}>{earned} / {slots.length}</Text>
    </View>
  );
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    const flash = setTimeout(() => scroll.current?.flashScrollIndicators?.(), 430);
    return () => clearTimeout(flash);
  }, [available]);
  return (
    <Arrival from={-32} scale={0.95} style={{ width: w, height, alignItems: 'center' }}>
      <View style={[s.titleBar, { height: heading }]}>
        <Text style={[s.title, { fontSize: Math.min(w * 0.108, heading * 0.66) }]} accessibilityRole="header"
          adjustsFontSizeToFit maxFontSizeMultiplier={1.1} numberOfLines={1}>My jams</Text>
        {earned < slots.length ? (
          <Toy accessibilityLabel="Show a recipe clue" accessibilityHint={`${earned} of ${slots.length} discovered. Try a new flavour at the fruit stand.`}
            onPress={() => show()}>
            {tally}
          </Toy>
        ) : tally}
      </View>
      <View style={[s.cabinet, {
        width: cabinet, height: available, padding: edge - 4,
        borderRadius: edge * 1.9, borderWidth: 4,
      }]}>
        <View style={s.inside}>
          <View style={{ position: 'absolute', zIndex: 1 }} pointerEvents="none">
            <Sprite width={inner} height={trim} xml={valance} />
          </View>
          <ScrollView ref={scroll} testID="pantry-scroll" showsVerticalScrollIndicator overScrollMode="auto"
            contentContainerStyle={{ paddingTop: trim }}>
            {Array.from({ length: rowCount }, (_, r) => {
              const start = r * 3;
              return (
                <View style={[s.row, { height: rowH }]} key={r}>
                  <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                    <Sprite xml={shelfBack} width={inner} height={rowH} />
                  </View>
                  <View style={s.slots}>
                    {slots.slice(start, start + 3).map((recipe, j) => {
                      const index = start + j;
                      return index < earned ? (
                        <Tile key={recipe.key} width={cell} recipe={recipe} {...props} />
                      ) : (
                        <MysteryTile key={recipe.key} width={cell} slot={index + 1} total={slots.length}
                          suggested={index === earned} onPress={() => show(recipe.key)} />
                      );
                    })}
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
    </Arrival>
  );
}

const s = StyleSheet.create({
  titleBar: { width: '93%', alignItems: 'center', justifyContent: 'space-between', flexDirection: 'row', paddingBottom: 6 },
  title: { fontFamily: 'Fredoka', color: ink, letterSpacing: -0.8, transform: [{ rotate: '-3deg' }], includeFontPadding: false },
  total: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: paper, borderRadius: 40, borderWidth: 3, borderColor: ink },
  label: { fontFamily: 'Fredoka', color: ink, textAlign: 'center', includeFontPadding: false },
  formula: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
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
});
