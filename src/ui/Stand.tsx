import { Pressable, StyleSheet, Text, View } from 'react-native';
import { fruits } from '../game/game';
import { Bowl, Fruit, ink, paper, Plank } from './Art';

type StandProps = {
  width: number;
  selected: number[];
  onFruit: (id: number) => void;
  onStart: () => void;
};

export function Stand({ width, selected, onFruit, onStart }: StandProps) {
  const size = width * 0.29;
  return (
    <>
      <Text style={styles.prompt} maxFontSizeMultiplier={1.25}>
        {selected.length === 3 ? 'Bowl full!' : 'Pick up to 3 fruits!'}
      </Text>
      {[0, 3].map(start => (
        <View key={start} style={{ width }}>
          <View style={styles.rack}>
            {[start, start + 1, start + 2].map(id => {
              const picked = selected.includes(id);
              return (
                <Pressable key={id} accessibilityRole="button" accessibilityLabel={fruits[id].name}
                  accessibilityState={{ selected: picked }} onPress={() => onFruit(id)}
                  disabled={!picked && selected.length === 3}
                  style={({ pressed }) => ({
                    transform: [{ rotate: id % 2 ? '3deg' : '-3deg' }, { scale: pressed ? 0.8 : picked ? 0.9 : 1 }],
                    opacity: selected.length === 3 && !picked ? 0.5 : 1,
                  })}>
                  <Fruit id={id} happy={picked} size={size} />
                  {picked && <View style={styles.tick}><Text style={styles.mark}>✓</Text></View>}
                </Pressable>
              );
            })}
          </View>
          <Plank width={width} />
        </View>
      ))}
      <Pressable disabled={!selected.length} onPress={onStart} accessibilityRole="button"
        accessibilityLabel="Start mashing" style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.92 : 1 }] })}>
        <View style={styles.mat} />
        <Bowl ids={selected} width={width * 0.72} />
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  prompt: { fontFamily: 'Nunito', fontSize: 22, color: ink, textAlign: 'center' },
  rack: { flexDirection: 'row', justifyContent: 'space-evenly', marginBottom: -3, zIndex: 1 },
  tick: {
    position: 'absolute', bottom: 2, right: 0, width: 30, height: 30, borderRadius: 16,
    backgroundColor: '#86ed68', borderWidth: 3, borderColor: ink, alignItems: 'center', justifyContent: 'center',
  },
  mark: { fontSize: 18, lineHeight: 22, fontWeight: '900', color: ink },
  mat: {
    position: 'absolute', bottom: '-2%', left: '-12%', width: '124%', height: '47%', backgroundColor: paper,
    borderRadius: 24, borderColor: ink, borderWidth: 3, transform: [{ rotate: '-3deg' }],
  },
});
