import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { findRecipe, nextMystery, recipes, type Recipe } from '../game/game';
import { Fruit, ink, Jar, paper, Sprite } from './Art';
import { Arrival, Glint, Shadow, Toy } from './Motion';
import type { ScreenProps } from './Rack';
import { littleCrown } from './props';

export function Formula({ recipe, size, chosen = [] }: { recipe: Recipe; size: number; chosen?: number[] }) {
  return (
    <View pointerEvents="none" style={{ flexDirection: 'row', alignItems: 'center' }}>
      {recipe.ids.map(id => (
        <View key={id}>
          <Fruit id={id} size={size} happy={chosen.includes(id)} />
          {chosen.includes(id) && (
            <View style={[s.checked, { width: size * 0.32, height: size * 0.32, borderRadius: size * 0.16 }]} />
          )}
        </View>
      ))}
    </View>
  );
}

function Tile({ game: { save }, dispatch, feedback, recipe, width }: ScreenProps & {
  recipe?: Recipe; width: number;
}) {
  const count = recipe ? save.jars[recipe.key] : 0;
  const size = width * 0.82;
  const texture = recipe && save.textures[recipe.key];
  return (
    <Toy accessibilityLabel={recipe ? `Taste ${recipe.name}, ${texture}, ${count} ${count === 1 ? 'jar' : 'jars'}` : 'Show a recipe clue'}
      style={{ width, height: width * 1.12 }} contentStyle={{ alignItems: 'center' }}
      onPress={() => {
        feedback(recipe ? 'pick' : 'lift');
        if (recipe) dispatch({ type: 'taste', key: recipe.key });
        else dispatch({ type: 'hint' });
      }}>
      <View>
        <Shadow width={size * 0.87} />
        <Jar size={size} recipe={recipe} texture={texture} mystery={!recipe} />
        {!recipe && <>
          <Glint size={size * 0.22} style={{ top: 2, right: -3 }} />
          <Glint size={size * 0.17} delay={380} style={{ bottom: 6, left: -4 }} color="#fff9d3" />
        </>}
        {count > 1 && (
          <View style={[s.count, { borderRadius: size * 0.17, height: size * 0.29, minWidth: size * 0.29 }]}>
            <Text style={[s.label, { fontSize: size * 0.155 }]} numberOfLines={1}>
              {count > 99 ? '99+' : '×' + count}
            </Text>
          </View>
        )}
      </View>
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} maxFontSizeMultiplier={1.08}
        style={[s.name, { width: width * 0.99, fontSize: width * 0.123, marginTop: width * 0.028 }]}>
        {recipe?.name ?? '?'}
      </Text>
    </Toy>
  );
}

export function Pantry(props: ScreenProps & { height: number }) {
  const { game, layout: { w }, height } = props;
  const { save } = game;
  const clue = nextMystery(save);
  const earned = save.recent.map(key => findRecipe(key)!);
  const tiles: (Recipe | undefined)[] = clue ? [undefined, ...earned] : earned;
  const rowCount = Math.ceil(tiles.length / 3);
  const cabinet = w * 0.957;
  const edge = cabinet * 0.041;
  const inner = cabinet - 2 * edge;
  const cell = (inner - 5) / 3;
  const rowH = cell * 1.35;
  const heading = Math.min(w * 0.23, height * 0.15);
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
        width: cabinet, height: height - heading - w * 0.06, padding: edge - 4,
        borderRadius: edge * 1.9, borderWidth: 4,
      }]}>
        <View style={s.inside}>
          <ScrollView testID="pantry-scroll" showsVerticalScrollIndicator bounces overScrollMode="always"
            contentContainerStyle={{ minHeight: '100%' }}>
            {Array.from({ length: Math.max(rowCount, 4) }, (_, r) => (
              <View style={[s.row, { height: rowH }]} key={r}>
                <View style={s.slots}>
                  {tiles.slice(3 * r, 3 * r + 3).map(recipe => (
                    <Tile key={recipe?.key ?? 'mystery'} width={cell} recipe={recipe} {...props} />
                  ))}
                  {r === 0 && !earned.length && clue && (
                    <View style={[s.note, { width: cell * 1.53, height: cell * 0.93, marginLeft: cell * 0.18 }]}>
                      <View style={[s.tape, { width: cell * 0.57 }]} />
                      <Formula recipe={clue} size={cell * 0.58} />
                    </View>
                  )}
                </View>
                <View style={[s.plank, { height: cell * 0.133 }]} />
              </View>
            ))}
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
  total: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: paper, borderRadius: 40, borderWidth: 3, borderColor: ink },
  label: { fontFamily: 'Fredoka', color: ink, textAlign: 'center', includeFontPadding: false },
  checked: { position: 'absolute', right: 1, bottom: 0, borderWidth: 2, borderColor: ink, backgroundColor: '#94e547' },
  cabinet: { backgroundColor: '#ffba64', borderColor: ink, boxShadow: 'inset 0 5px 0 #ffe39a, inset 0 -5px 0 #e48645, 0 4px 0 #361e24, 0 10px 0 #92442e40' },
  inside: { flex: 1, backgroundColor: '#ffe3a4', borderWidth: 2.5, borderColor: ink, borderRadius: 14, overflow: 'hidden' },
  row: { justifyContent: 'flex-end', boxShadow: 'inset 0 8px 0 #a1512440, inset 5px 0 0 #a151241f, inset -5px 0 0 #a151241f' },
  slots: { flexDirection: 'row', alignItems: 'center' },
  plank: { backgroundColor: '#ffbd65', borderTopWidth: 2.5, borderBottomWidth: 2.5, borderColor: ink, boxShadow: 'inset 0 3px 0 #fff0a2' },
  nail: { width: 6, height: 6, position: 'absolute', backgroundColor: '#85442e', borderRadius: 8 },
  name: { fontFamily: 'Fredoka', textAlign: 'center', color: ink, letterSpacing: -0.36, includeFontPadding: false },
  count: { position: 'absolute', top: 1, right: -4, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffe457', borderWidth: 2, borderColor: ink, paddingHorizontal: 3 },
  note: { backgroundColor: '#fffad9', borderWidth: 2.5, borderColor: ink, borderRadius: 8, transform: [{ rotate: '5deg' }], alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 0 #bf733951' },
  tape: { position: 'absolute', top: -7, height: 14, backgroundColor: '#ff9388d9', transform: [{ rotate: '-7deg' }] },
});
