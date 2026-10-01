import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';
import Svg, { Defs, Path, RadialGradient, Stop } from 'react-native-svg';

// Rayons dorés qui tournent lentement derrière le sachet, comme un projecteur sur scène.
export function Rayons({ taille }: { taille: number }) {
  const [tour] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const boucle = Animated.loop(
      Animated.timing(tour, { toValue: 1, duration: 40000, easing: Easing.linear, useNativeDriver: false }),
    );
    boucle.start();
    return () => boucle.stop();
  }, [tour]);

  const c = taille / 2;
  const nombre = 14;
  const rayons = Array.from({ length: nombre }, (_, i) => {
    const a = (i / nombre) * Math.PI * 2;
    const b = a + Math.PI / nombre / 1.6;
    return `M${c} ${c} L${c + c * Math.cos(a)} ${c + c * Math.sin(a)} L${c + c * Math.cos(b)} ${c + c * Math.sin(b)} Z`;
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: taille,
        height: taille,
        transform: [{ rotate: tour.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }],
      }}
    >
      <Svg width={taille} height={taille}>
        <Defs>
          <RadialGradient id="rayon" cx="50%" cy="50%" r="50%">
            <Stop offset="0.15" stopColor="#F5D98A" stopOpacity="0.2" />
            <Stop offset="1" stopColor="#F5D98A" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        {rayons.map((d) => (
          <Path key={d} d={d} fill="url(#rayon)" />
        ))}
      </Svg>
    </Animated.View>
  );
}
