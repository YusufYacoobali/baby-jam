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
  charge: require('../../assets/audio/charge.wav'),
  crown: require('../../assets/audio/crown.wav'),
  crunch: require('../../assets/audio/crunch.wav'),
  slurp: require('../../assets/audio/slurp.wav'),
};

type Clip = keyof typeof clips;
type Cue = Clip | 'squeeze' | 'swirl' | 'heartbeat' | 'bubble' | 'shuffle' | 'snap'
  | 'windup' | 'celebrate' | 'cheer' | 'settle' | 'silenceReward'
  | 'shelfLift' | 'shelfHit' | 'shelfTick' | 'shelfCalm' | 'shelfCancel'
  | 'crownLift' | 'crownCharge' | 'crownDive' | 'crownHit' | 'crownShine' | 'crownCalm' | 'crownCancel'
  | 'grab' | 'return' | 'bonk' | 'empty' | 'full' | 'land' | 'start' | 'mute' | 'unmute' | 'cancel';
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
  const kitchen: Clip[] = ['pick', 'lift', 'pop2', 'boing', 'squish', 'pop', 'burst', 'splat', 'crunch',
    'pour', 'lid', 'jar', 'slurp', 'reward', 'shelf'];
  const finale: Clip[] = ['charge', 'crown'];
  const order = [...kitchen, ...finale];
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
      if (kind === 'start') end = kitchen.length;
      if (kind === 'crownLift') end = order.length;
      if (frame === undefined && next < end && allowed()) frame = requestAnimationFrame(warm);
    },
    // Only a first completion needs these two players, for a few seconds.
    finishCrown() {
      end = Math.min(end, kitchen.length);
      next = Math.min(next, end);
      for (const name of finale) {
        voices.get(name)?.player.release();
        voices.delete(name);
      }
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

function impact(style: Haptics.ImpactFeedbackStyle, android: Haptics.AndroidHaptics) {
  return Platform.OS === 'android'
    ? Haptics.performAndroidHapticsAsync(android)
    : Haptics.impactAsync(style);
}

// Each beat comes directly from its animation clock. No timers can buzz
// after a skip. Android uses the system's view haptics and user settings.
function pulse(kind: Cue, id: number) {
  if (Platform.OS === 'web') return;
  const { Confirm, Gesture_Start, Gesture_End, Context_Click, Clock_Tick, Long_Press } = Haptics.AndroidHaptics;
  const { Soft, Light, Medium, Heavy, Rigid } = Haptics.ImpactFeedbackStyle;
  // Confirm and both gesture signals require Android 11.
  const gestures = Number(Platform.Version) >= 30;
  const confirm = gestures ? Confirm : Context_Click;
  const release = gestures ? Gesture_End : Clock_Tick;
  switch (kind) {
    case 'crownLift': return impact(Medium, gestures ? Gesture_Start : Context_Click);
    case 'crownCharge': return impact(Light, Clock_Tick);
    case 'crownDive': return impact(Soft, release);
    case 'crownHit': return impact(Heavy, Long_Press);
    case 'grab':
    case 'shelfLift': return impact(Soft, gestures ? Gesture_Start : Clock_Tick);
    case 'shelfHit': return impact(id === 2 ? Heavy : Rigid, Long_Press);
    case 'celebrate': return impact(id ? Heavy : Medium, Long_Press);
    case 'cheer': return impact(Light, confirm);
    case 'crownShine':
    case 'settle':
      if (kind === 'settle' && !id) return;
      if (kind === 'settle' && id !== 2) return impact(Light, confirm);
      return Platform.OS === 'android'
        ? Haptics.performAndroidHapticsAsync(confirm)
        : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    case 'lid': return impact(Rigid, confirm);
    case 'burst': return impact(Soft, release);
    case 'windup':
    case 'shelfTick':
    case 'shelfCalm':
    case 'crownCalm':
    case 'pick':
    case 'return':
    case 'shuffle':
      return Platform.OS === 'android'
        ? Haptics.performAndroidHapticsAsync(Clock_Tick)
        : Haptics.selectionAsync();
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
    if (kind === 'crownCancel') {
      hush(bank.current, 'crown');
      warmer.current?.finishCrown();
      return;
    }
    if (kind === 'silenceReward' || kind === 'shelfCancel') {
      hush(bank.current, kind === 'silenceReward' ? 'reward' : 'shelf');
      return;
    }
    if (kind === 'cancel') {
      hush(bank.current, 'pour');
      return;
    }
    if (!active.current) return;
    void pulse(kind, id)?.catch(() => {});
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
    if (kind === 'pick' || kind === 'start' || kind === 'crownLift') warmer.current?.start(kind);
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
      case 'grab':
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
      case 'crownLift':
        play('pop', 0.87, 0.57, 'crown');
        return play('boing', 1.16, 0.31, 'crown');
      case 'crownCharge': return play('charge', 1, 0.58, 'crown');
      case 'crownDive': return play('lift', 1.32, 0.33, 'crown');
      case 'crownHit':
        // Cut a late sweep short if a dropped frame compressed the dive.
        hush(bank.current, 'crown');
        return play('crown', 1, 0.82);
      case 'crownShine': return play('jar', 1.17, 0.86, 'crown');
      case 'crownCalm': return play('jar', 1.21, 0.7, 'crown');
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
