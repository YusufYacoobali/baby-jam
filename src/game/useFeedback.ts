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
  crunch: require('../../assets/audio/crunch.wav'),
  slurp: require('../../assets/audio/slurp.wav'),
};

type Clip = keyof typeof clips;
type Cue = Clip | 'squeeze' | 'swirl' | 'heartbeat' | 'bubble' | 'shuffle' | 'snap'
  | 'return' | 'bonk' | 'empty' | 'full' | 'land' | 'start' | 'mute' | 'unmute' | 'cancel';
export type Feedback = (kind: Cue, id?: number) => void;

type Voice = { player: AudioPlayer; version: number };
type Bank = Map<Clip, Voice>;

// The room is a single, crossfaded 39-second recording, mixed quietly in
// the asset itself. iOS browsers may leave media element volume at 100%.
function createRoomTone() {
  let player: AudioPlayer | undefined;
  let playing = false;
  return {
    start() {
      if (playing) return;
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

function prepare(bank: Bank, name: Clip) {
  const existing = bank.get(name);
  if (existing) return existing;
  const player = createAudioPlayer(clips[name], {
    updateInterval: 1000, keepAudioSessionActive: true, allowsExternalPlayback: false,
  });
  player.shouldCorrectPitch = false;
  const voice = { player, version: 0 };
  bank.set(name, voice);
  return voice;
}

function hush(bank: Bank, name?: Clip) {
  for (const [key, voice] of bank) {
    if (name && key !== name) continue;
    voice.version++;
    voice.player.pause();
  }
}

function pulse(kind: Cue) {
  if (Platform.OS === 'web') return;
  if (kind === 'lid' || kind === 'burst') {
    const effect = Platform.OS === 'android'
      ? Haptics.performAndroidHapticsAsync(kind === 'lid' ? Haptics.AndroidHaptics.Confirm : Haptics.AndroidHaptics.Gesture_End)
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

  useEffect(() => {
    const voices = bank.current;
    const ambience = createRoomTone();
    room.current = ambience;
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
    // Preparing a player creates a native playback session. Spread that work
    // across frames, keeping the first taps available immediately.
    const order: Clip[] = ['pick', 'lift', 'pop2', 'boing', 'pop', 'squish',
      'burst', 'splat', 'crunch', 'pour', 'lid', 'jar', 'slurp'];
    let frame: number;
    function warm() {
      for (let i = 0; i < 2 && order.length; i++) prepare(voices, order.shift()!);
      if (order.length) frame = requestAnimationFrame(warm);
    }
    warm();
    const subscription = AppState.addEventListener('change', state => {
      active.current = state === 'active';
      if (!active.current) {
        ambience.pause();
        hush(voices);
      } else if (sound.current && Platform.OS !== 'web') ambience.start();
    });
    return () => {
      active.current = false;
      subscription.remove();
      cancelAnimationFrame(frame);
      room.current = null;
      ambience.dispose();
      hush(voices);
      for (const { player } of voices.values()) player.release();
      voices.clear();
    };
  }, []);

  useEffect(() => {
    sound.current = enabled;
    if (!enabled) {
      room.current?.pause();
      hush(bank.current);
    }
  }, [enabled]);

  return useCallback((kind: Cue, id = 0) => {
    if (kind === 'cancel') {
      hush(bank.current, 'pour');
      return;
    }
    if (!active.current) return;
    pulse(kind);
    if (kind === 'mute') {
      sound.current = false;
      room.current?.pause();
      hush(bank.current);
      return;
    }
    if (kind === 'unmute') sound.current = true;
    if (!sound.current) return;
    room.current?.start();
    const play = (name: Clip, pitch = 1, volume = 0.62) => {
      // On Android isLoaded is false once a clip ends. A seek is still valid.
      const voice = prepare(bank.current, name);
      const { player } = voice;
      const ticket = ++voice.version;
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
        return play('pop', 0.86, 0.45);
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
      case 'pour': return play('pour', id ? 1.17 : 1, 0.74);
      case 'crunch': return play('crunch', 1.12, 0.69);
      case 'slurp': return play('slurp', 1.17, 0.76);
      default: return play(kind);
    }
  }, []);
}
