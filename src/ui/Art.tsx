import { fromByteArray } from 'base64-js';
import { Image } from 'expo-image';
import { memo, useMemo } from 'react';
import { Text, View } from 'react-native';
import { fruitSVG, ink, plank, wrap } from '../../prototype/art.js';
import type { JarLabel, Recipe, Texture } from '../game/game';
import { jarArt } from './jarArt';
import { fittedName } from './layout';
import { stickerArt } from './stickers';

export { ink };
export const paper = '#fff9de';
const encoder = new TextEncoder();

// Static layered sprites use a decoded image cache instead of allocating a GPU
// surface for each set of eyes, leaf and jar. Android Glide expects base64.
export const Sprite = memo(function Sprite({ xml, width, height = width }: {
  xml: string; width: number; height?: number;
}) {
  const source = useMemo(() => {
    const portable = xml.replace(/(fill|stroke)="#([a-fA-F\d]{6})([a-fA-F\d]{2})"/g,
      (_, part, color, alpha) => `${part}="#${color}" ${part}-opacity="${parseInt(alpha, 16) / 255}"`);
    return { uri: 'data:image/svg+xml;base64,' + fromByteArray(encoder.encode(portable)) };
  }, [xml]);
  return (
    <Image source={source} contentFit="fill" style={{ width, height }} cachePolicy="memory"
      accessible={false} alt="" aria-hidden pointerEvents="none" draggable={false} loading="eager" />
  );
});

export const Fruit = memo(function Fruit({ id, size, happy = false }: { id: number; size: number; happy?: boolean }) {
  return <Sprite xml={fruitSVG(id, happy ? 'happy' : 'rest')} width={size} />;
});

export function Plank({ width }: { width: number }) {
  return <Sprite xml={plank} width={width} height={width * 62 / 600} />;
}

export const Jar = memo(function Jar({ recipe, size, texture = 'chunky', label, showFlavor }: {
  recipe?: Recipe; size: number; texture?: Texture; label?: JarLabel; showFlavor?: boolean;
}) {
  const style = label?.sticker || label?.name ? 'custom' : showFlavor ? 'flavor' : 'fruit';
  const art = useMemo(() => jarArt(recipe, texture, style), [recipe, texture, style]);
  if (recipe && style === 'flavor') {
    return (
      <View pointerEvents="none" style={{ width: size, height: size }}>
        <Sprite xml={art} width={size} />
        <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1}
          style={{ position: 'absolute', left: size * 0.19, width: size * 0.62, top: size * 0.655,
            lineHeight: size * 0.132, textAlign: 'center', fontFamily: 'Fredoka', color: ink,
            fontSize: fittedName(recipe.name, size * 0.615, size * 0.105), includeFontPadding: false }}>
          {recipe.name}
        </Text>
      </View>
    );
  }
  if (!recipe || style !== 'custom' || !label) return <Sprite xml={art} width={size} />;
  const title = size >= 145 ? label.name : '';
  const picture = stickerArt(label.sticker, recipe.ids[0]);
  // Never interpolate a player's text into SVG. Use the system font fallback
  // for scripts our display face doesn't cover and for emoji.
  return (
    <View pointerEvents="none" style={{ width: size, height: size }}>
      <Sprite xml={art} width={size} />
      <View style={{ position: 'absolute', left: size * 0.2, top: size * 0.54, width: size * 0.6, height: size * 0.235,
        flexDirection: 'row', gap: size * 0.012, alignItems: 'center', justifyContent: 'center' }}>
        <Sprite xml={picture} width={size * (title ? 0.165 : 0.239)} />
        {!!title && <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} maxFontSizeMultiplier={1}
          style={{ flexShrink: 1, fontFamily: 'Fredoka', color: ink, textAlign: 'center', includeFontPadding: false,
            fontSize: fittedName(title, size * 0.415, size * 0.122) }}>{title}</Text>}
      </View>
    </View>
  );
});

function roundIcon(mark: string) {
  return wrap(
    '<circle cx="36" cy="38" r="31" fill="#713628" fill-opacity=".24"/>' +
    '<circle cx="36" cy="35" r="31" fill="#ffc383" stroke="' + ink + '" stroke-width="4"/>' +
    '<circle cx="36" cy="33" r="28" fill="#fffbe0"/>' +
    '<path d="M15 24Q18 16 26 14M33 12L34 12" stroke="#fff" stroke-width="4" fill="none"/>' + mark, '0 0 72 72'
  );
}

const speaker = '<path d="M15 30Q15 28 18 28H24L34 19Q37 17 37 21V48Q37 51 34 49L24 40H17Q15 40 15 38Z" fill="' + ink + '"/>';
const waves = '<path d="M44 27Q50 34 44 41M50 20Q62 34 50 48" fill="none" stroke="' + ink + '" stroke-width="4.6"/>';
const cross = '<path d="M45 28L56 40M56 28L45 40" stroke="#e93955" stroke-width="5.2"/>';
const back = roundIcon('<path d="M36 18L20 34L36 50M24 34H52" fill="none" stroke="' + ink + '" stroke-width="7.5"/>');
const soundOn = roundIcon(speaker + waves);
const soundOff = roundIcon(speaker + cross);
export function Speaker({ on, size = 48 }: { on: boolean; size?: number }) {
  return <Sprite xml={on ? soundOn : soundOff} width={size} />;
}

export function Back({ size }: { size: number }) {
  return <Sprite xml={back} width={size} />;
}
