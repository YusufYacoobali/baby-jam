import { Image } from 'expo-image';
import { useEffect, type Dispatch } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { findRecipe, recipes, type Action, type Game } from '../game/game';
import type { Feedback } from '../game/useFeedback';
import { Toast } from '../toast/Toast';
import { Back, Jar, Plank, Speaker, Sprite } from './Art';
import { Glint, Shadow, Toy } from './Motion';
import { Formula } from './Pantry';
import { Stand } from './Stand';
import { spoonArt } from './props';
import type { KitchenLayout } from './layout';

export type ScreenProps = {
  game: Game;
  dispatch: Dispatch<Action>;
  feedback: Feedback;
  layout: KitchenLayout;
};

export function Header({ game, dispatch, feedback, layout }: ScreenProps) {
  const { w, header, icon, top } = layout;
  const { screen, save } = game;
  const hasShelf = screen === 'pick' || screen === 'taste';
  const last = findRecipe(save.recent[0]) ?? recipes[0];
  const count = save.recent.length;
  const shelfWidth = w * 0.205;
  const jar = shelfWidth * 0.79;
  const logo = Math.min(w * 0.57, header * 2.76);
  const reduced = useReducedMotion();
  const stretch = useSharedValue(0);
  const spring = useAnimatedStyle(() => ({
    transform: [
      { rotate: (-3 + 2.5 * stretch.value) + 'deg' },
      { scaleX: 1 - stretch.value * 0.08 },
      { scaleY: 1 + stretch.value * 0.13 },
    ],
  }));
  useEffect(() => {
    if (!reduced && game.screen === 'taste' && game.fresh) {
      stretch.value = 1;
      stretch.value = withSpring(0, { damping: 9, stiffness: 225 });
    }
  }, [stretch, reduced, game.screen]);
  const goBack = () => { feedback('return'); dispatch({ type: 'back' }); };
  return (
    <View style={[s.header, { width: w, top, height: header }]}>
      <Toy accessibilityRole="switch" accessibilityLabel="Sound" accessibilityState={{ checked: save.sound }}
        style={{ marginLeft: w * 0.018, minWidth: 44, minHeight: 44 }} onPress={() => {
          feedback(save.sound ? 'mute' : 'unmute');
          dispatch({ type: 'sound' });
        }}>
        <Speaker on={save.sound} size={icon} />
      </Toy>
      <Animated.View style={[s.logo, { width: logo, left: (w - logo) / 2 - w * 0.01 }, spring]}>
        <Image source={require('../../prototype/art/baby.webp')} accessibilityLabel="Baby Jam"
          contentFit="contain" draggable={false} style={{ width: logo, height: logo / 3 }} />
      </Animated.View>
      {hasShelf ? (
        <Toy accessibilityLabel={`My jams, ${count} of ${recipes.length}`} style={{ width: shelfWidth }}
          onPress={() => { feedback('lift'); dispatch({ type: 'shelf' }); }} contentStyle={{ alignItems: 'center' }}>
          <Jar size={jar} recipe={last} texture={save.textures[last.key]} />
          <View style={{ marginTop: -jar * 0.04 }}>
            <Plank width={shelfWidth} />
          </View>
          <Glint size={shelfWidth * 0.25} style={{ right: 0, top: 1 }} />
        </Toy>
      ) : (
        <Toy accessibilityLabel="Back to fruit stand" style={{ marginRight: w * 0.024, minWidth: 44, minHeight: 44 }} onPress={goBack}>
          <Back size={icon} />
        </Toy>
      )}
    </View>
  );
}

export function Rack({ game, dispatch, layout, feedback }: ScreenProps) {
  const { w, stand, y, jar, toast, benchY, foot } = layout;
  const { selected, save, face, hint } = game;
  const last = findRecipe(save.recent[0]);
  const spoonWidth = Math.min(w * 0.355, foot * 0.93);
  const angle = useSharedValue(0);
  const reduced = useReducedMotion();
  const spoon = useAnimatedStyle(() => ({
    transform: [{ rotate: (-22 + angle.value * 26) + 'deg' }, { translateY: -11 * angle.value }],
  }));
  const start = (id?: number) => {
    feedback('start');
    dispatch({ type: 'start', id: id ?? selected[0] });
  };
  const offer = () => {
    if (!reduced) {
      angle.value = withSequence(withTiming(1, { duration: 135 }), withSpring(0, { damping: 10, stiffness: 295 }));
    }
    if (selected.length) start();
    else if (last) {
      feedback('lift');
      dispatch({ type: 'taste', key: last.key });
    } else {
      feedback('lift');
      dispatch({ type: 'hint' });
    }
  };
  const end = benchY + foot;
  const label = selected.length ? 'Mash these fruits' : last ? 'Taste ' + last.name : 'Show a recipe clue';
  return (
    <>
      <View style={{ position: 'absolute', top: y, width: w, height: stand, zIndex: 1 }}>
        <Stand width={w} height={stand} selected={selected} hint={hint?.ids} onStart={start} onEffect={feedback}
          onFruit={id => {
            feedback(selected.includes(id) ? 'return' : 'pick', id);
            dispatch({ type: 'fruit', id });
          }} />
      </View>
      <Toy accessibilityLabel={label} style={{ position: 'absolute', left: w * 0.034, top: end - jar - foot * 0.07 }}
        contentStyle={{ alignItems: 'center' }} onPress={offer}>
        <Shadow width={jar * 0.9} />
        <Jar size={jar} recipe={hint ? undefined : last} texture={last && save.textures[last.key]} mystery={!last && !hint} />
        {hint && (
          <View style={{ position: 'absolute', top: jar * 0.538 }}>
            <Formula recipe={hint} chosen={selected} size={jar * (hint.ids.length === 3 ? 0.205 : 0.242)} />
          </View>
        )}
        {!last && !hint && <Glint size={jar * 0.21} delay={350} style={{ right: 0, top: jar * 0.15 }} />}
      </Toy>
      <Toy accessibilityLabel="Use spoon" accessibilityHint={label} onPress={offer}
        style={{ position: 'absolute', left: w * 0.484 - spoonWidth / 2, top: end - foot * 0.54 }}
        contentStyle={{ justifyContent: 'center', height: Math.max(48, spoonWidth * 0.36) }}>
        <Animated.View style={spoon}>
          <Sprite xml={spoonArt} width={spoonWidth} height={spoonWidth * 0.36} />
        </Animated.View>
      </Toy>
      <View style={{ position: 'absolute', right: w * 0.006, top: end - toast - foot * 0.025 }}>
        <Toast size={toast} recipe={face} crowned={save.recent.length === recipes.length} watchBowl
          onPress={() => feedback('boing', 1)} />
      </View>
    </>
  );
}
const s = StyleSheet.create({
  header: { position: 'absolute', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', zIndex: 12 },
  logo: { position: 'absolute' },
});
