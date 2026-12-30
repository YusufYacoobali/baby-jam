import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, type Dispatch } from 'react';
import { BackHandler, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { earnsCrown, showingCoronation, showingDiscovery, type Action, type Game } from '../game/game';
import { pourLayout } from '../game/pour';
import { useFeedback } from '../game/useFeedback';
import { StartPad, type MashEntry } from '../mash/StartPad';
import { PourScene } from '../pour/PourScene';
import { released } from '../stand/motion';
import { ink, paper } from './Art';
import { Coronation } from './Coronation';
import { coronationLayout } from './coronationMotion';
import { pantryHeading } from './pantryLayout';
import { Label } from './Label';
import { Pantry } from './Pantry';
import { MashStation } from './Pour';
import { Header, Rack } from './Rack';
import { Room } from './Room';
import { standLayout } from './Stand';
import { Taste, tastingLayout } from './Taste';
import { kitchenLayout, labelLayout } from './layout';
import { jamAward } from './jamAward';
import { rewardMotion } from './rewardMotion';

type Props = { game: Game; dispatch: Dispatch<Action>; offline: boolean };

export function Kitchen({ game, dispatch, offline }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const usable = height - insets.top - insets.bottom - (offline ? 24 : 0);
  const layout = kitchenLayout(width - insets.left - insets.right, usable);
  const feedback = useFeedback(game.save.sound);
  const { screen } = game;
  const { w, y } = layout;
  const room = usable - y;
  // One clock drives both depths. Zoom the room through the edges of the
  // screen, but only translate the toys so the name and buttons stay in view.
  const reveal = useSharedValue(0);
  const reduced = useReducedMotion();
  const tier = screen === 'label' && !reduced ? jamAward(game)?.tier : undefined;
  const camera = useAnimatedStyle(() => {
    if (tier === undefined) return { transform: [] };
    const { x, y, rotation, scale } = rewardMotion(reveal.value, tier, w);
    return { transform: [{ translateX: x }, { translateY: y }, { rotate: rotation + 'deg' }, { scale }] };
  });
  const recoil = useAnimatedStyle(() => {
    if (tier === undefined) return { transform: [] };
    const { x, y } = rewardMotion(reveal.value, tier, w);
    return { transform: [{ translateX: x * 0.82 }, { translateY: y * 0.82 }] };
  });
  const left = insets.left + (width - insets.left - insets.right - w) / 2;
  const pouring = screen === 'mash' && game.pouring;
  const rack = standLayout(w, layout.stand);
  const collecting = showingDiscovery(game);
  const crowning = showingCoronation(game);
  const finale = earnsCrown(game);
  const counter = screen === 'mash' ? (game.pouring ? y + pourLayout(w, room).counter : layout.header * 1.52)
    : screen === 'label' && (!collecting || crowning) ? y + labelLayout(w, room).counter
    : screen === 'taste' ? y + tastingLayout(w, room).table
    : y + rack.bowl.rimY + w * 0.023;
  const props = { game, dispatch, feedback, layout };
  const drag = useSharedValue(released);
  const [entry, setEntry] = useState<MashEntry>();
  const [mode, setMode] = useState<0 | 1 | 2>(0);
  const start = (id = game.selected[0], touch?: MashEntry) => {
    setEntry(touch);
    feedback('start');
    dispatch({ type: 'start', id });
  };

  useEffect(() => {
    if (screen === 'pick') return;
    const handler = BackHandler.addEventListener('hardwareBackPress', () => {
      dispatch({ type: finale ? 'startCoronation' : screen === 'label' && !collecting ? 'skipLabel' : 'back' });
      return true;
    });
    return () => handler.remove();
  }, [screen, dispatch, collecting, finale]);

  return (
    <View style={s.page}>
      <StatusBar style="dark" />
      <Animated.View style={[StyleSheet.absoluteFill, camera]} pointerEvents="none">
        <Room width={width} height={height} unit={w} counter={insets.top + counter} />
      </Animated.View>
      {/* Draw the bowl from the physical top edge. Only controls and the
          playable area need to stay below a camera cutout. */}
      {pouring && <View style={{ position: 'absolute', left, top: 0, width: w, height: usable + insets.top }}>
        <PourScene recipe={game.recipe} texture={game.texture} width={w} height={room} header={insets.top + y}
          sound={game.save.sound} feedback={feedback} onCollect={() => dispatch({ type: 'collect' })} />
      </View>}
      <Animated.View pointerEvents={crowning ? 'none' : 'box-none'} aria-hidden={crowning}
        importantForAccessibility={crowning ? 'no-hide-descendants' : 'auto'}
        style={[{ position: 'absolute', width: w, height: usable, top: insets.top, left }, recoil]}>
        <Header {...props} />
        {game.selected.length > 0 && (screen === 'pick' || (screen === 'mash' && !pouring && !!entry)) && (
          <StartPad bowl={rack.bowl} top={y} selected={game.selected} drag={drag} covered={screen !== 'pick'} onStart={start} />
        )}
        {game.screen === 'pick' ? <Rack {...props} drag={drag} onStart={start} /> : (
          <View collapsable={false} pointerEvents={pouring ? 'none' : 'auto'}
            style={{ position: 'absolute', zIndex: 3, top: y, width: w, height: room }}>
            {game.screen === 'mash' && <MashStation {...props} game={game} height={room} entry={entry} />}
            {game.screen === 'label' && <Label {...props} game={game} height={room} reveal={reveal} />}
            {game.screen === 'taste' && <Taste {...props} game={game} height={room} mode={mode} onMode={setMode} />}
            {game.screen === 'shelf' && <Pantry {...props} height={room} />}
          </View>
        )}
      </Animated.View>
      {crowning && game.screen === 'label' && (
        <Coronation game={game} dispatch={dispatch} feedback={feedback}
          path={coronationLayout(width, height, left, insets.top, usable, w, y, pantryHeading(w, room))} />
      )}
      {offline && <Text numberOfLines={1} style={[s.warning, { bottom: insets.bottom }]}
        accessibilityLiveRegion="polite">Can’t save on this device right now</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, overflow: 'hidden', backgroundColor: '#91eada' },
  warning: { position: 'absolute', width: '100%', textAlign: 'center', fontFamily: 'Nunito', color: ink, backgroundColor: paper, fontSize: 14, paddingVertical: 2 },
});
