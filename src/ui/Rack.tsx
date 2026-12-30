import { Image } from 'expo-image';
import { useEffect, type Dispatch } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { earnsCrown, findRecipe, fruits, recipes, showingDiscovery, type Action, type Game } from '../game/game';
import type { Feedback } from '../game/useFeedback';
import type { StandDrag } from '../stand/motion';
import { canStartMash } from '../stand/tap';
import { Toast } from '../toast/Toast';
import { Back, Jar, Speaker, Sprite } from './Art';
import { Glint, Shadow, Toy } from './Motion';
import { Formula } from './Pantry';
import { mysteryJar } from './pantryArt';
import { Stand } from './Stand';
import { spoonArt, tinyShelf } from './props';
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
  const last = findRecipe(save.recent[0]);
  const count = save.recent.length;
  const shelfWidth = w * 0.205;
  const jar = Math.min(shelfWidth * 0.79, header * 0.76);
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
  const flying = showingDiscovery(game);
  const goBack = () => {
    feedback('return');
    dispatch({ type: earnsCrown(game) ? 'startCoronation' : game.screen === 'label' && !flying ? 'skipLabel' : 'back' });
  };
  const backLabel = flying ? 'Skip collection animation'
    : game.screen === 'shelf' && game.previous.screen === 'taste' ? 'Back to Toast'
    : game.screen === 'mash' && game.pouring ? 'Back to bowl'
    : game.screen === 'label' ? (game.fresh ? 'Skip label' : 'Cancel label changes') : 'Back to fruit stand';
  return (
    <View style={[s.header, { width: w, top, height: header }]}>
      <Toy accessibilityRole="switch" accessibilityLabel="Sound" accessibilityState={{ checked: save.sound }} aria-checked={save.sound}
        style={{ marginLeft: w * 0.018, minWidth: 44, minHeight: 44 }} onPress={() => {
          feedback(save.sound ? 'mute' : 'unmute');
          dispatch({ type: 'sound' });
        }}>
        <Speaker on={save.sound} size={icon} />
      </Toy>
      {!(game.screen === 'mash' && game.pouring) && (
        <Animated.View style={[s.logo, { width: logo, left: (w - logo) / 2 - w * 0.01 }, spring]}>
          <Toy accessibilityLabel={hasShelf && screen === 'taste' ? 'Back to fruit stand' : 'Baby Jam'}
            onPress={() => {
              if (screen !== 'pick') goBack();
              else {
                feedback('boing', 4);
                stretch.value = 1;
                stretch.value = withSpring(0, { damping: 8, stiffness: 245 });
              }
            }}>
            <Image source={require('../../prototype/art/baby.webp')} accessible={false} alt=""
              contentFit="contain" draggable={false} style={{ width: logo, height: logo / 3 }} />
          </Toy>
        </Animated.View>
      )}
      {hasShelf ? (
        <Toy accessibilityLabel={`My jams, ${count} of ${recipes.length}`} style={{ width: shelfWidth }}
          onPress={() => { feedback('lift'); dispatch({ type: 'shelf' }); }} contentStyle={{ alignItems: 'center' }}>
          {last ? <Jar size={jar} recipe={last} texture={save.textures[last.key]} label={save.labels?.[last.key]} />
            : <Sprite xml={mysteryJar} width={jar} />}
          <View style={{ marginTop: -jar * 0.052 }}>
            <Sprite xml={tinyShelf} width={shelfWidth} height={shelfWidth * 0.22} />
          </View>
          <Glint size={shelfWidth * 0.25} style={{ right: 0, top: 1 }} />
        </Toy>
      ) : (
        <Toy accessibilityLabel={backLabel}
          style={{ marginRight: w * 0.024, minWidth: 44, minHeight: 44 }} onPress={goBack}>
          <Back size={icon} />
        </Toy>
      )}
    </View>
  );
}

export function Rack({ game, dispatch, layout, feedback, drag, onStart }: ScreenProps & {
  drag: StandDrag;
  onStart: () => void;
}) {
  const { w, stand, y, jar, toast, benchY, foot } = layout;
  const { selected, save, face, hint } = game;
  const last = findRecipe(save.recent[0]);
  const spoonWidth = Math.min(w * 0.29, foot * 0.76);
  const gap = w * 0.96 - toast - jar;
  const spoonX = w * 0.034 + jar + gap * 0.46;
  const angle = useSharedValue(0);
  const reduced = useReducedMotion();
  const spoon = useAnimatedStyle(() => ({
    transform: [{ rotate: (-48 + angle.value * 14) + 'deg' }, { translateY: -11 * angle.value }],
  }));
  const offer = () => {
    if (!canStartMash(drag.value.id)) return;
    if (!reduced) {
      angle.value = withSequence(withTiming(1, { duration: 135 }), withSpring(0, { damping: 10, stiffness: 295 }));
    }
    if (selected.length) onStart();
    else if (last && !hint) {
      feedback('lift');
      dispatch({ type: 'taste', key: last.key });
    } else {
      feedback('lift');
      dispatch({ type: 'hint' });
    }
  };
  const end = benchY + foot;
  const missing = hint?.ids.filter(id => !selected.includes(id)).map(id => fruits[id].name.toLowerCase());
  const clue = !missing ? '' : missing.length === 0 ? 'All the fruits are in the bowl.'
    : 'Try ' + (missing.length < 3 ? missing.join(' and ') : missing[0] + ', ' + missing[1] + ' and ' + missing[2]) + '.';
  useEffect(() => {
    if (clue && Platform.OS !== 'web') {
      AccessibilityInfo.announceForAccessibilityWithOptions(clue, { priority: 'low' });
    }
  }, [clue]);
  const action = selected.length ? 'Mash these fruits' : last && !hint ? 'Taste ' + last.name : 'Show a recipe clue';
  const label = clue ? action + '. ' + clue : action;
  return (
    <>
      <View style={{ position: 'absolute', top: y, width: w, height: stand, zIndex: 1 }}>
        <Stand width={w} height={stand} drag={drag} selected={selected} hint={hint?.ids} onEffect={feedback}
          onFruit={id => {
            feedback(selected.includes(id) ? 'return' : 'pick', id);
            dispatch({ type: 'fruit', id });
          }} />
      </View>
      <Toy accessibilityLabel={label} aria-live={Platform.OS === 'web' ? 'polite' : undefined}
        style={{ position: 'absolute', left: w * 0.034, top: end - jar - foot * 0.07 }}
        contentStyle={{ alignItems: 'center' }} onPress={offer}>
        <Shadow width={jar * 0.9} />
        {!last && !hint ? <Sprite xml={mysteryJar} width={jar} /> :
          <Jar size={jar} recipe={hint ? undefined : last} texture={last && save.textures[last.key]}
            label={!hint && last ? save.labels?.[last.key] : undefined} />}
        {hint && (
          <View style={{ position: 'absolute', top: jar * 0.538 }}>
            <Formula recipe={hint} chosen={selected} size={jar * (hint.ids.length === 3 ? 0.205 : 0.242)} />
          </View>
        )}
        {!last && !hint && <Glint size={jar * 0.21} delay={350} style={{ right: 0, top: jar * 0.15 }} />}
      </Toy>
      <Toy accessibilityLabel="Use spoon" accessibilityHint={label} onPress={offer}
        style={{ position: 'absolute', left: spoonX - gap * 0.51, top: end - foot * 0.856, width: gap * 1.02 }}
        contentStyle={{ alignItems: 'center', justifyContent: 'center', height: foot * 0.77 }}>
        <Animated.View style={spoon}>
          <Sprite xml={spoonArt} width={spoonWidth} height={spoonWidth * 0.36} />
        </Animated.View>
      </Toy>
      <View style={{ position: 'absolute', right: w * 0.006, top: end - toast - foot * 0.025 }}>
        <Toast size={toast} recipe={face} crowned={save.recent.length === recipes.length} watchBowl
          onPress={() => feedback('boing', 1)} onShuffle={next => dispatch({ type: 'shuffle', key: next.key })} />
      </View>
    </>
  );
}
const s = StyleSheet.create({
  header: { position: 'absolute', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', zIndex: 12 },
  logo: { position: 'absolute' },
});
