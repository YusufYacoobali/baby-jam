import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';

const clips = {
  pick: require('../../assets/audio/pick.wav'),
  squish: require('../../assets/audio/squish.wav'),
  splat: require('../../assets/audio/splat.wav'),
  jar: require('../../assets/audio/jar.wav'),
  lift: require('../../assets/audio/lift.wav'),
  burst: require('../../assets/audio/burst.wav'),
  boing: require('../../assets/audio/boing.wav'),
  pop: require('../../assets/audio/pop.wav'),
  pop2: require('../../assets/audio/pop.wav'),
  lid: require('../../assets/audio/lid.wav'),
  pour: require('../../assets/audio/pour.wav'),
  reward: require('../../assets/audio/reward.wav'),
  shelf: require('../../assets/audio/shelf.wav'),
  crunch: require('../../assets/audio/crunch.wav'),
  slurp: require('../../assets/audio/slurp.wav'),
};

type Clip = keyof typeof clips;
type Cue = Clip | 'squeeze' | 'swirl' | 'heartbeat' | 'bubble' | 'shuffle' | 'snap'
  | 'windup' | 'celebrate' | 'cheer' | 'settle' | 'silenceReward'
  | 'shelfLift' | 'shelfHit' | 'shelfTick' | 'shelfCalm' | 'shelfCancel'
  | 'return' | 'bonk' | 'empty' | 'full' | 'land' | 'start' | 'mute' | 'unmute' | 'cancel';
export type Feedback = (kind: Cue, id?: number) => void;

type Voice = { player: AudioPlayer; version: number; owner?: Clip };
type Bank = Map<Clip, Voice>;

// The room is a single, crossfaded 39-second recording, mixed quietly in
// the asset itself. iOS browsers may leave media element volume at 100%.
function createRoomTone() {
  let player: AudioPlayer | undefined;
  let playing = false;
  return {
    start() {
      // Some browsers deny autoplay until the first touch is lifted. A
      // pending or denied request must never strand a silent player.
      if (playing && (Platform.OS !== 'web' || !player?.paused)) return;
      if (!player) {
        player = createAudioPlayer(require('../../assets/audio/kitchen.wav'), {
          updateInterval: 2500, keepAudioSessionActive: true, allowsExternalPlayback: false,
        });
        player.loop = true;
        player.volume = 0.88;
      }
      player.play();
      playing = true;
    },
    pause() {
      if (playing) player?.pause();
      playing = false;
    },
    dispose() {
      player?.release();
      player = undefined;
      playing = false;
    },
  };
}

function prepare(bank: Bank, name: Clip): Voice {
  const existing = bank.get(name);
  if (existing) return existing;
  const player = createAudioPlayer(clips[name], {
    updateInterval: 5000, keepAudioSessionActive: true, allowsExternalPlayback: false,
  });
  player.shouldCorrectPitch = false;
  if (name === 'pour') player.loop = true;
  const voice = { player, version: 0 };
  bank.set(name, voice);
  return voice;
}

// Each Android player owns an ExoPlayer and a MediaSession. Warm at most one
// per frame and only for the part of the kitchen the player is approaching.
function createWarmer(voices: Bank, allowed: () => boolean) {
  const order: Clip[] = ['pick', 'lift', 'pop2', 'boing', 'squish', 'pop', 'burst', 'splat', 'crunch',
    'pour', 'lid', 'jar', 'slurp', 'reward', 'shelf'];
  let next = 0;
  let end = 4;
  let frame: number | undefined;
  function warm() {
    frame = undefined;
    if (!allowed()) return;
    while (next < end && voices.has(order[next])) next++;
    if (next < end) prepare(voices, order[next++]);
    if (next < end) frame = requestAnimationFrame(warm);
  }
  return {
    start(kind?: Cue) {
      if (kind === 'pick') end = Math.max(end, 9);
      if (kind === 'start') end = order.length;
      if (frame === undefined && next < end && allowed()) frame = requestAnimationFrame(warm);
    },
    stop() {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = undefined;
    },
  };
}

// A reused player belongs to its latest cue. Closing the shelf must cancel
// pending seeks, but leave a fresh pencil tap on the same player alone.
function hush(bank: Bank, owner?: Clip) {
  for (const voice of bank.values()) {
    if (owner && voice.owner !== owner) continue;
    voice.owner = undefined;
    voice.version++;
    voice.player.pause();
  }
}

function androidPulse(kind: 'lid' | 'burst') {
  // Confirm and Gesture_End require Android 11. Use platform clicks on
  // older phones so the interaction still follows system haptic settings.
  const { Confirm, Gesture_End, Context_Click, Clock_Tick } = Haptics.AndroidHaptics;
  return Number(Platform.Version) >= 30
    ? (kind === 'lid' ? Confirm : Gesture_End)
    : (kind === 'lid' ? Context_Click : Clock_Tick);
}

function pulse(kind: Cue, id: number) {
  if (Platform.OS === 'web') return;
  if (kind === 'shelfLift') {
    const { Gesture_Start, Clock_Tick } = Haptics.AndroidHaptics;
    const effect = Platform.OS === 'android'
      ? Haptics.performAndroidHapticsAsync(Number(Platform.Version) >= 30 ? Gesture_Start : Clock_Tick)
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
    void effect.catch(() => {});
  } else if (kind === 'shelfHit') {
    const effect = Platform.OS === 'android'
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Long_Press)
      : Haptics.impactAsync(id === 2 ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Rigid);
    void effect.catch(() => {});
  } else if (kind === 'windup' || kind === 'shelfTick' || kind === 'shelfCalm') {
    const effect = Platform.OS === 'android'
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Clock_Tick)
      : Haptics.selectionAsync();
    void effect.catch(() => {});
  } else if (kind === 'celebrate') {
    const effect = Platform.OS === 'android'
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Long_Press)
      : Haptics.impactAsync(id ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Medium);
    void effect.catch(() => {});
  } else if (kind === 'cheer' || (kind === 'settle' && id)) {
    const effect = Platform.OS === 'android'
      ? Haptics.performAndroidHapticsAsync(androidPulse('lid'))
      : kind === 'settle' && id === 2 ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    void effect.catch(() => {});
  } else if (kind === 'lid' || kind === 'burst') {
    const effect = Platform.OS === 'android'
      ? Haptics.performAndroidHapticsAsync(androidPulse(kind))
      : Haptics.impactAsync(kind === 'lid' ? Haptics.ImpactFeedbackStyle.Rigid : Haptics.ImpactFeedbackStyle.Soft);
    void effect.catch(() => {});
  } else if (kind === 'pick' || kind === 'return' || kind === 'shuffle') {
    const effect = Platform.OS === 'android'
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Clock_Tick)
      : Haptics.selectionAsync();
    void effect.catch(() => {});
  }
}

// Two voices let a grape zip or a swirl produce overlapping little pops.
// Each restart invalidates an earlier seek, including those pending at mute.
export function useFeedback(enabled: boolean): Feedback {
  const bank = useRef<Bank>(new Map());
  const count = useRef(0);
  const lastPop = useRef(0);
  const sound = useRef(enabled);
  const active = useRef(true);
  const room = useRef<ReturnType<typeof createRoomTone> | null>(null);
  const warmer = useRef<ReturnType<typeof createWarmer> | null>(null);

  useEffect(() => {
    const voices = bank.current;
    const ambience = createRoomTone();
    room.current = ambience;
    const prep = createWarmer(voices, () => sound.current && active.current);
    warmer.current = prep;
    active.current = !AppState.currentState || AppState.currentState === 'active';
    void setAudioModeAsync({
      playsInSilentMode: false,
      interruptionMode: 'mixWithOthers',
      shouldPlayInBackground: false,
    }).then(() => {
      // The web player waits for the first interaction to unlock audio.
      if (Platform.OS !== 'web' && active.current && sound.current && room.current === ambience) {
        ambience.start();
      }
    }).catch(() => {});
    const subscription = AppState.addEventListener('change', state => {
      active.current = state === 'active';
      if (!active.current) {
        prep.stop();
        ambience.pause();
        hush(voices);
      } else if (sound.current) {
        prep.start();
        if (Platform.OS !== 'web') ambience.start();
      }
    });
    return () => {
      active.current = false;
      subscription.remove();
      prep.stop();
      warmer.current = null;
      room.current = null;
      ambience.dispose();
      hush(voices);
      for (const { player } of voices.values()) player.release();
      voices.clear();
    };
  }, []);

  useEffect(() => {
    sound.current = enabled;
    if (enabled) {
      warmer.current?.start();
    } else {
      warmer.current?.stop();
      room.current?.pause();
      hush(bank.current);
    }
  }, [enabled]);

  return useCallback((kind: Cue, id = 0) => {
    if (kind === 'silenceReward' || kind === 'shelfCancel') {
      hush(bank.current, kind === 'silenceReward' ? 'reward' : 'shelf');
      return;
    }
    if (kind === 'cancel') {
      hush(bank.current, 'pour');
      return;
    }
    if (!active.current) return;
    pulse(kind, id);
    if (kind === 'mute') {
      sound.current = false;
      warmer.current?.stop();
      room.current?.pause();
      hush(bank.current);
      return;
    }
    if (kind === 'unmute') sound.current = true;
    if (!sound.current) return;
    if (Platform.OS === 'web' && navigator.userActivation?.hasBeenActive === false) return;
    room.current?.start();
    if (kind === 'pick' || kind === 'start') warmer.current?.start(kind);
    const play = (name: Clip, pitch = 1, volume = 0.62, owner = name) => {
      // On Android isLoaded is false once a clip ends. A seek is still valid.
      const voice = prepare(bank.current, name);
      const { player } = voice;
      const ticket = ++voice.version;
      voice.owner = owner;
      player.volume = volume;
      player.setPlaybackRate(pitch);
      if (player.currentTime === 0) {
        player.play();
        return;
      }
      void player.seekTo(0).then(() => {
        if (ticket === voice.version && sound.current && active.current) player.play();
      }).catch(() => {});
    };
    const now = Date.now();
    const note = [1, 1.17, 0.86, 1.28, 1.42, 0.95][id] ?? 1;
    switch (kind) {
      case 'pick': return play('pick', note, 0.48);
      case 'unmute': return play('pick', 1.18, 0.50);
      case 'return': return play('pick', 0.75, 0.44);
      case 'lift': return play('lift', note, 0.52);
      case 'start': return play('lift', 1.12);
      case 'land': return play('pop2', 1.14 * note, 0.48);
      case 'bonk': return play('boing', note * 1.3, 0.27);
      case 'full':
      case 'empty': return play('boing', 0.82, 0.35);
      case 'squeeze': return play(id === 4 ? 'lift' : 'squish', note, 0.31);
      case 'burst': return play(id === 5 ? 'crunch' : id === 0 || id === 3 ? 'burst' : 'splat', note, 0.73);
      case 'swirl': return play('squish', 0.79 + note * 0.12, 0.18);
      case 'snap':
        hush(bank.current, 'pour');
        return play('pick', 0.79, 0.25);
      case 'windup': return play('lift', 0.87, 0.39, 'reward');
      case 'cheer': return play('jar', 1.06, 0.8, 'reward');
      case 'celebrate': return play('reward', id === 2 ? 0.95 : id === 1 ? 1 : 1.1, id ? 0.79 : 0.63);
      case 'settle':
        if (id === 2) play('jar', 1.27, 0.93, 'reward');
        return;
      case 'shelfLift':
        play('boing', 1.05, 0.16, 'shelf');
        return play('lift', 0.67, 0.56, 'shelf');
      case 'shelfHit': return play('shelf', id === 2 ? 0.92 : 1, id === 2 ? 0.78 : 0.7);
      case 'shelfTick': return play('pick', id === 2 ? 1.65 : 1.44, 0.44, 'shelf');
      case 'shelfCalm': return play('pick', 1.18, 0.32, 'shelf');
      case 'lid':
        hush(bank.current, 'pour');
        return play('lid', 1, 0.86);
      case 'jar':
      case 'shuffle': return play('jar', 1.12, 0.94);
      case 'heartbeat': return play('pick', 0.7, 0.53);
      case 'bubble': return play('lift', 0.85, 0.7);
      case 'boing': return play('boing', note, 0.36);
      case 'pop':
        if (now - lastPop.current < 48) return;
        lastPop.current = now;
        count.current = (count.current + 1) % 6;
        return play(count.current % 2 ? 'pop' : 'pop2', 0.9 + count.current * 0.13, 0.36);
      case 'pour': return play('pour', id ? 1.04 : 1, 0.6);
      case 'crunch': return play('crunch', 1.12, 0.69);
      case 'slurp': return play('slurp', 1.17, 0.76);
      default: return play(kind);
    }
  }, []);
}
