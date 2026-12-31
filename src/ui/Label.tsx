import { useCallback, useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { cleanLabel, nameLimit, showingCoronation, showingDiscovery, stickers, type Game } from '../game/game';
import { pourLayout } from '../game/pour';
import { ink, Jar, paper, Sprite } from './Art';
import { Discovery } from './Discovery';
import { discoveryLayers, flightEnd, flightRest } from './flightMotion';
import { LidGleam, useJamCelebration } from './JamCelebration';
import { Arrival, Glint, Shadow, Toy } from './Motion';
import { StarBurst } from './StarBurst';
import type { ScreenProps } from './Rack';
import { fittedName, labelLayout } from './layout';
import { check } from './pantryArt';
import { jarLanding } from './rewardMotion';
import { nextArt, pencilArt, stickerArt } from './stickers';

type Props = Omit<ScreenProps, 'game'> & {
  game: Extract<Game, { screen: 'label' }>; height: number; reveal: SharedValue<number>;
};

export function Label({ game, layout: { w }, feedback, dispatch, height, reveal }: Props) {
  const { recipe, save, fresh } = game;
  const original = save.labels?.[recipe.key];
  const [name, setName] = useState(original?.name ?? '');
  const [sticker, setSticker] = useState(original?.sticker ?? 0);
  const [editing, setEditing] = useState(false);
  const label = cleanLabel({ name, sticker });
  const { jar, centerY } = labelLayout(w, height);
  const from = pourLayout(w, height);
  const travel = from.centerY - centerY;
  const grow = from.jar / jar;
  const reduced = useReducedMotion();
  const discover = useCallback(() => dispatch({ type: 'showDiscovery' }), [dispatch]);
  const { award, dismiss } = useJamCelebration(game, feedback, reveal, discover);
  const flight = useSharedValue(0);
  const flying = showingDiscovery(game);
  const crowning = showingCoronation(game);
  const serving = game.discovery === 'serve' || game.discovery === 'crownServe';
  const [shelved, setShelved] = useState(false);
  // Once the sunburst covers the cabinet, retire it and its Skia surface.
  // The outro reveals the jar at its labelling or serving position.
  useEffect(() => {
    if (!crowning) return;
    const covered = setTimeout(() => setShelved(true), 580);
    return () => clearTimeout(covered);
  }, [crowning]);
  const controls = useAnimatedStyle(() => {
    if (crowning && shelved) return { opacity: serving ? 0 : 1, transform: [{ translateY: 0 }] };
    if (!flying || reduced) return { opacity: flying ? 0 : 1, transform: [{ translateY: 0 }] };
    const t = flight.value;
    const times = [0, 99, flightRest + 182, flightEnd];
    return {
      opacity: serving && t > 99 ? 0 : discoveryLayers(t).controls,
      transform: [{ translateY: height * interpolate(t, times, [0, 0.03, 0.045, 0], 'clamp') }],
    };
  });
  const onCounter = useAnimatedStyle(() => ({
    opacity: !flying || shelved ? 1 : reduced ? 0 : discoveryLayers(flight.value).returnJar,
  }));
  const t = useSharedValue(fresh && !reduced ? 0 : 1);
  const rubber = useSharedValue(0);
  useEffect(() => {
    if (fresh && !reduced) t.value = withSpring(1, { damping: 20, stiffness: 165, mass: 0.9 });
  }, [fresh, reduced, t]);
  const motion = useAnimatedStyle(() => ({
    transform: [
      { translateY: travel * (1 - t.value) },
      { scale: grow + (1 - grow) * t.value },
      { rotate: (-5 * Math.sin(Math.PI * t.value) + 2.5 * rubber.value) + 'deg' },
      { scaleX: 1 + 0.07 * rubber.value }, { scaleY: 1 - 0.09 * rubber.value },
    ],
  }));
  const animateLanding = !!award && !reduced;
  const landing = useAnimatedStyle(() => {
    const pose = jarLanding(animateLanding ? reveal.value : 0);
    return {
      transform: [
        { translateY: pose.y * jar }, { rotate: pose.angle + 'deg' },
        { scaleX: pose.scaleX }, { scaleY: pose.scaleY },
      ],
    };
  });
  const stamp = (index: number) => {
    if (flying) return;
    dismiss();
    setSticker(index);
    feedback('pick', index);
    if (!reduced) {
      rubber.value = 1;
      rubber.value = withSpring(0, { damping: 9, stiffness: 350 });
    }
  };
  const edit = () => {
    if (flying) return;
    dismiss();
    feedback('lift');
    setEditing(true);
  };
  const done = () => { setName(label.name); setEditing(false); stamp(sticker); };
  const seal = () => {
    if (flying) return;
    dismiss();
    feedback('land', sticker);
    dispatch({ type: 'label', label });
  };
  const diameter = Math.min(w * 0.15, height * 0.103);
  const field = Math.min(w * 0.16, height * 0.094);
  const button = Math.min(w * 0.194, height * 0.12);
  const delay = fresh ? 225 : 0;
  return (
    <View style={{ width: w, height, alignItems: 'center' }}>
      <View pointerEvents={flying ? 'none' : 'auto'} aria-hidden={flying}
        importantForAccessibility={flying ? 'no-hide-descendants' : 'auto'}
        style={[StyleSheet.absoluteFill, s.center]}>
        {!flying && award && (
          <View pointerEvents="none" role="status" aria-live="polite" accessibilityLabel={award.message}
            style={StyleSheet.absoluteFill}>
            {!reduced && <StarBurst clock={reveal} width={w} height={height} centerY={centerY} tier={award.tier} />}
          </View>
        )}
        <Animated.View style={[{ position: 'absolute', top: centerY - jar / 2 }, motion, onCounter]}>
          <Shadow width={jar * 0.91} />
          <Toy disabled={flying} accessibilityLabel="Write on jar" onPress={edit}>
            <Animated.View style={landing}>
              <Jar size={jar} recipe={recipe} texture={save.textures[recipe.key]} label={label} showFlavor />
              {!flying && animateLanding && <>
                <LidGleam clock={reveal} jar={jar} />
                {award.tier > 0 && <LidGleam clock={reveal} jar={jar} trail />}
              </>}
              {!flying && <>
                <Glint size={jar * 0.143} style={{ top: jar * 0.09, left: -jar * 0.041 }} />
                <Glint color="#fffbd6" delay={220} size={jar * 0.092} style={{ top: jar * 0.23, left: -jar * 0.07 }} />
                <Glint delay={535} size={jar * 0.135} style={{ top: jar * 0.64, right: -jar * 0.04 }} />
              </>}
            </Animated.View>
          </Toy>
        </Animated.View>
        <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, s.center, controls]}>
          <Arrival delay={delay} style={{ position: 'absolute', top: height * 0.562 - field / 2 }}>
            <Toy disabled={flying} accessibilityLabel="Name your jam" accessibilityHint="Add an optional name to the jar" onPress={edit}
              style={{ minHeight: 44, justifyContent: 'center' }}
              contentStyle={{ ...s.paper, width: w * 0.82, height: field, gap: field * 0.2, borderRadius: field / 2 }}>
              <Sprite xml={pencilArt} width={field * 0.66} />
              <Text style={[s.text, { fontSize: fittedName(label.name, w * 0.58, field * 0.48), maxWidth: w * 0.58 }]}
                maxFontSizeMultiplier={1.1} numberOfLines={1} adjustsFontSizeToFit>{label.name || 'Name your jam'}</Text>
            </Toy>
          </Arrival>
          <View style={[s.row, { top: height * 0.727 - diameter / 2 }]}>
            {stickers.map((title, i) => (
              <Arrival key={title} from={22} delay={delay + 55 + i * 32}>
                <Toy disabled={flying} accessibilityLabel={title + ' sticker'} accessibilityState={{ selected: i === sticker }}
                  hitSlop={2} onPress={() => stamp(i)}
                  style={{ width: w * 0.162, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
                  contentStyle={{ ...s.sticker, width: diameter, height: diameter, borderRadius: diameter * 0.35,
                    backgroundColor: sticker === i ? '#ffda46' : '#fffced',
                    transform: [{ rotate: (i % 2 ? 5 : -5) + 'deg' }] }}>
                  <Sprite xml={stickerArt(i, recipe.ids[0])} width={diameter * 0.81} />
                  {i === sticker && <View style={s.tick}><Sprite xml={check} width={diameter * 0.409} /></View>}
                </Toy>
              </Arrival>
            ))}
          </View>
          <Arrival delay={delay + 160} style={{ position: 'absolute', top: height * 0.891 - button / 2 }}>
            <Toy disabled={flying} accessibilityLabel="Taste jam" accessibilityHint="Keep this label and feed Toast" onPress={seal}
              contentStyle={{ ...s.paper, ...s.next, gap: button * 0.09, height: button, borderRadius: button / 2,
                paddingLeft: button * 0.43, paddingRight: button * 0.24 }}>
              <View style={[s.shine, { left: button * 0.36, width: button * 0.55 }]} />
              <Text style={[s.text, { fontSize: button * 0.53 }]} maxFontSizeMultiplier={1.06}>Taste</Text>
              <Sprite xml={nextArt} width={button * 0.71} />
            </Toy>
          </Arrival>
        </Animated.View>
      </View>
      {flying && !shelved && (
        <Discovery game={game} width={w} height={height} clock={flight} feedback={feedback} dispatch={dispatch} />
      )}
      {editing && (
        <Modal transparent animationType={reduced ? 'none' : 'fade'} onRequestClose={done}>
          <KeyboardAvoidingView style={s.shade} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <Pressable style={StyleSheet.absoluteFill} onPress={done} accessible={false} />
            <View style={s.note} accessibilityViewIsModal>
              <View style={s.prompt}>
                <Sprite xml={stickerArt(sticker, recipe.ids[0])} width={36} />
                <Text style={[s.text, { fontSize: 25 }]} maxFontSizeMultiplier={1.25}>Name your jam</Text>
              </View>
              <View style={s.entry}>
                <TextInput accessibilityLabel="Jar name" autoFocus value={name} maxLength={nameLimit} returnKeyType="done"
                  autoCorrect={false} autoCapitalize="words" autoComplete="off" onChangeText={setName}
                  onSubmitEditing={done} placeholder={recipe.name} placeholderTextColor="#966651" selectionColor="#ee5680"
                  maxFontSizeMultiplier={1.12} style={[s.text, s.input, { fontSize: fittedName(name, w * 0.485, 21) }]} />
                <Toy accessibilityLabel="Done naming" onPress={done}><Sprite xml={check} width={52} /></Toy>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  center: { alignItems: 'center' },
  paper: { borderWidth: 3, borderColor: ink, backgroundColor: paper, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', boxShadow: '0 3px 0 #361e24, 0 7px 0 #9c452e44' },
  text: { fontFamily: 'Fredoka', color: ink, textAlign: 'center', includeFontPadding: false, letterSpacing: -0.45 },
  row: { position: 'absolute', flexDirection: 'row', alignItems: 'center' },
  sticker: { borderWidth: 2.5, borderColor: ink, alignItems: 'center', justifyContent: 'center',
    boxShadow: '0 2.5px 0 #361e24, 0 6px 0 #92442644' },
  tick: { position: 'absolute', right: '-12%', top: '-18%' },
  next: { borderWidth: 3.5, backgroundColor: '#ffda43',
    boxShadow: 'inset 0 -6px 0 #ffac39, 0 3px 0 #361e24, 0 8px 0 #9c452e44' },
  shine: { position: 'absolute', height: 5, backgroundColor: '#fff8ad', top: 4, borderRadius: 8 },
  shade: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#39172a72' },
  note: { width: '91%', maxWidth: 470, backgroundColor: paper, borderColor: ink, borderWidth: 4,
    alignItems: 'center', padding: 16, gap: 15, borderRadius: 34, boxShadow: '0 5px 0 #361e24' },
  prompt: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  entry: { flexDirection: 'row', alignItems: 'center', gap: 8, width: '100%' },
  input: { flex: 1, minWidth: 0, width: 0, height: 56, borderRadius: 19, borderWidth: 3, borderColor: ink,
    backgroundColor: '#fff', paddingHorizontal: 6, paddingVertical: 0 },
});
