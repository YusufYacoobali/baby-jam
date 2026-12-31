import { memo, useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { wrap } from '../../prototype/art.js';
import { Scenery } from '../stand/Scenery';
import { Sprite } from './Art';

// All translucent paths here use a stroke only. Applying the alpha to the
// paint avoids an AndroidSVG offscreen layer for every tile edge and seam.
function wall(width: number, height: number, tile: number) {
  const cols = Math.ceil(width / tile) + 1;
  const rows = Math.ceil(height / tile) + 1;
  const x0 = width / 2 - tile * (Math.floor(cols / 2) + 0.5);
  let tiles = '';
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const c = ['#95eddf', '#94ecde', '#96ecde', '#91e9da'][(j + 3 * i) % 4];
      const x = x0 + i * tile, y = j * tile - tile * 0.34;
      tiles += `<g transform="translate(${x} ${y}) scale(${tile / 100})">
        <rect width="98" height="98" rx="3.5" fill="${c}"/>
        <path d="M5 93V7Q5 5 8 5H91" fill="none" stroke="#cbfff4" stroke-opacity=".4" stroke-width="2.4"/>
        <path d="M96 10V90Q96 96 91 96H8" fill="none" stroke="#46c1b1" stroke-opacity=".28" stroke-width="3"/>
        ${(i * 11 + j * 7) % 13 === 0 ? '<path d="M13 36L35 14M29 36L41 24" fill="none" stroke="#edfff9" stroke-width="5.5"/>' : ''}
      </g>`;
    }
  }
  return wrap(tiles, `0 0 ${width} ${height}`);
}

function table(width: number, height: number, board: number) {
  let lines = '';
  for (let k = 0; k < height / board; k++) {
    lines += `<g transform="translate(0 ${k * board}) scale(${board / 100})">`;
    for (let i = 0; i < width / (board * 5.96); i++) {
      lines += `<g transform="translate(${i * 596} 0)">
        <path d="M-2 2Q157 7 310 2T598 2" fill="none" stroke="#ea8264" stroke-width="3.5" stroke-opacity=".7"/>
        <path d="M0 6Q156 11 310 6T598 6" fill="none" stroke="#ffd8ad" stroke-width="3" stroke-opacity=".8"/>
        <g transform="translate(${k % 2 ? 30 : -115} 0)" fill="none">
          <path d="M41 46Q128 53 155 47Q216 34 241 41M266 58Q318 54 398 61M430 24Q486 31 511 26" stroke="#f8936c" stroke-width="3" stroke-opacity=".66"/>
          <path d="M114 79Q141 82 178 77M445 65Q481 66 522 73M72 27L108 27M122 27H132" stroke="#ffd7ab" stroke-width="4" stroke-opacity=".78"/>
        </g>
      </g>`;
    }
    lines += '</g>';
  }
  return wrap(lines, `0 0 ${width} ${height}`);
}

type Props = { width: number; height: number; unit: number; counter: number };

export const Room = memo(function Room({ width, height, unit, counter }: Props) {
  const tiles = useMemo(() => wall(width, height, unit * 0.176), [width, height, unit]);
  const planks = useMemo(() => table(width, height, unit * 0.177), [width, height, unit]);
  const still = useReducedMotion();
  const line = useSharedValue(counter);
  useEffect(() => {
    line.value = withTiming(counter, { duration: still ? 0 : 380, easing: Easing.out(Easing.cubic) });
  }, [line, counter, still]);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: line.value }] }));
  return (
    <View style={styles.room} pointerEvents="none">
      <Sprite width={width} height={height} xml={tiles} />
      <Scenery width={width} height={height} unit={unit} counter={counter} />
      <Animated.View style={[styles.table, { width, height }, slide]}>
        <Sprite width={width} height={height} xml={planks} />
        <View style={[styles.edge, { height: Math.max(5, unit * 0.018) }]} />
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  room: { position: 'absolute', inset: 0, overflow: 'hidden', backgroundColor: '#5bcec0' },
  table: { position: 'absolute', top: 0, backgroundColor: '#ffb696' },
  edge: { position: 'absolute', width: '100%', backgroundColor: '#db7055', borderBottomWidth: 2, borderColor: '#ffd39c' },
});
