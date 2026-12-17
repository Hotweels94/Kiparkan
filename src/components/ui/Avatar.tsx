import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { Colors, Fonts } from '@/constants/theme';
import { Text } from './Text';

const palette = [Colors.pink, Colors.blue, '#FFFFFF', Colors.card, Colors.orange];

/** Couleur stable à partir d'un identifiant, pour que chaque ami garde la sienne. */
function colorFor(seed: string) {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return palette[Math.abs(hash) % palette.length];
}

type Props = { name?: string | null; id?: string; uri?: string | null; size?: number };

export function Avatar({ name, id, uri, size = 34 }: Props) {
  const background = colorFor(id ?? name ?? '?');
  const initial = (name?.trim()[0] ?? '?').toUpperCase();
  const round = { width: size, height: size, borderRadius: size / 2 };
  if (uri) return <Image source={{ uri }} style={[styles.base, round]} contentFit="cover" />;
  return (
    <View style={[styles.base, round, { backgroundColor: background }]}>
      <Text
        style={{ fontFamily: Fonts.extrabold, fontSize: size * 0.37 }}
        color={background === '#FFFFFF' ? Colors.background : Colors.text}>
        {initial}
      </Text>
    </View>
  );
}

type StackProps = { people: { id: string; name?: string | null; uri?: string | null }[]; max?: number };

export function AvatarStack({ people, max = 4 }: StackProps) {
  return (
    <View style={styles.stack}>
      {people.slice(0, max).map((person, index) => (
        <View key={person.id} style={{ marginLeft: index === 0 ? 0 : -10 }}>
          <Avatar id={person.id} name={person.name} uri={person.uri} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    overflow: 'hidden',
  },
  stack: { flexDirection: 'row' },
});
