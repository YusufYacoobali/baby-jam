import { Image, View } from 'react-native';

// Match expo-splash-screen while CanvasKit, fonts and the saved shelf load.
export function LaunchScreen() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffde08' }}>
      <Image source={require('../../assets/berry.png')} style={{ width: 204, height: 204 }} />
    </View>
  );
}
