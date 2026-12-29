import { useAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';

export function useFeedback(sound: boolean) {
  const pick = useAudioPlayer(require('../../assets/audio/pick.wav'));
  const squish = useAudioPlayer(require('../../assets/audio/squish.wav'));
  const splat = useAudioPlayer(require('../../assets/audio/splat.wav'));
  const jar = useAudioPlayer(require('../../assets/audio/jar.wav'));

  return (kind: 'pick' | 'mash' | 'jar', hit = 0) => {
    const effect = kind === 'jar'
      ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      : kind === 'mash'
        ? Haptics.impactAsync(hit % 3 ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium)
        : Haptics.selectionAsync();
    void effect.catch(() => {});
    if (!sound) return;
    const player = kind === 'jar' ? jar : kind === 'pick' ? pick : hit % 2 ? squish : splat;
    if (!player.isLoaded) return;
    player.volume = 0.72;
    player.playbackRate = kind === 'mash' ? 0.95 + (hit % 5) * 0.09 : 1;
    void player.seekTo(0).then(() => player.play()).catch(() => {});
  };
}
