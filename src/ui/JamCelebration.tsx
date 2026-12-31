import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, Platform } from 'react-native';
import Animated, {
  cancelAnimation, Easing, useAnimatedReaction, useAnimatedStyle, useReducedMotion,
  withTiming, type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { wrap } from '../../prototype/art.js';
import { showingDiscovery } from '../game/game';
import type { Feedback } from '../game/useFeedback';
import { Sprite } from './Art';
import { jamAward, type Batch } from './jamAward';
import { rewardImpact as hit, rewardRebound as rebound, rewardDuration as end } from './rewardMotion';

type Clock = SharedValue<number>;

// Tap-through, timeout and screen changes all stop the same clock. A native
// frame can arrive late on the JS thread, so only the active reveal may sound.
export function useJamCelebration(game: Batch, feedback: Feedback, clock: Clock, onDiscover: () => void) {
  const [award, setAward] = useState(() => jamAward(game));
  const collecting = showingDiscovery(game);
  const reduced = useReducedMotion();
  const phase = useRef(0);
  const impactAt = useRef(0);
  const dismissed = useRef(false);
  const dismiss = useCallback(() => {
    dismissed.current = true;
    phase.current = -1;
    setAward(null);
  }, []);
  const cue = useCallback((step: number) => {
    if (!award || phase.current < 0 || step <= phase.current) return;
    phase.current = step;
    if (step === 2) {
      // A busy JS thread may deliver both callbacks on the same frame.
      if (performance.now() - impactAt.current >= 100) feedback('settle', award.tier);
      return;
    }
    impactAt.current = performance.now();
    feedback(reduced ? 'cheer' : 'celebrate', award.tier);
    if (Platform.OS !== 'web') {
      AccessibilityInfo.announceForAccessibilityWithOptions(award.message, { priority: 'low' });
    }
  }, [award, feedback, reduced]);
  useAnimatedReaction(() => clock.value, (t, previous) => {
    if (t >= hit && (previous ?? 0) < hit) scheduleOnRN(cue, 1);
    if (t >= rebound && (previous ?? 0) < rebound) scheduleOnRN(cue, 2);
  });
  useEffect(() => {
    if (!award || dismissed.current) return;
    if (collecting || (AppState.currentState && AppState.currentState !== 'active')) {
      dismiss();
      return;
    }
    phase.current = 0;
    // Never play a catch-up thump after a call, app switch or notification.
    const app = AppState.addEventListener('change', state => {
      if (state !== 'active') dismiss();
    });
    const shade = Platform.OS === 'android' && AppState.addEventListener('blur', dismiss);
    let quiet: ReturnType<typeof setTimeout> | undefined;
    if (reduced) quiet = setTimeout(() => cue(1), hit);
    else {
      feedback('windup', award.tier);
      clock.value = withTiming(end, { duration: end, easing: Easing.linear });
    }
    const clear = setTimeout(() => {
      if (dismissed.current) return;
      dismiss();
      if (award.tier) onDiscover();
    }, end);
    return () => {
      phase.current = -1;
      app.remove();
      if (shade) shade.remove();
      clearTimeout(quiet);
      clearTimeout(clear);
      cancelAnimation(clock);
      clock.value = 0;
      feedback('silenceReward');
    };
  }, [award, clock, reduced, feedback, cue, dismiss, onDiscover, collecting]);
  return { award, dismiss };
}

const shine = wrap(`
  <path d="M50 3Q53 46 91 50Q54 53 50 97Q45 54 9 50Q47 46 50 3Z" fill="#fff" stroke="#ffec96" stroke-width="3"/>
  <path d="M26 26L74 74M26 74L74 26" stroke="#fff" stroke-width="4"/>
`, '0 0 100 100');

// Sweep the highlight along the fold in the cloth, clear of the paper label.
export function LidGleam({ clock, jar, trail = false }: { clock: Clock; jar: number; trail?: boolean }) {
  const size = jar * (trail ? 0.081 : 0.167);
  const glint = useAnimatedStyle(() => {
    const t = Math.max(0, Math.min(1, (clock.value - (trail ? 1050 : 960)) / 670));
    const light = Math.min(1, Math.sin(Math.PI * t) * 5);
    return {
      opacity: light,
      transform: [
        { translateX: jar * (0.18 + 0.64 * t) },
        { translateY: jar * (0.125 - Math.sin(Math.PI * t) * 0.03 + (trail ? 0.044 : 0)) },
        { rotate: (98 * t - 43) + 'deg' },
        { scale: (0.35 + 0.76 * Math.cos(3 * Math.PI * t) ** 2) * light },
      ],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: -size / 2, left: -size / 2 }, glint]}>
      <Sprite xml={shine} width={size} />
    </Animated.View>
  );
}
