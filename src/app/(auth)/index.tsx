import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Kip, type KipPose } from '@/components/kip/Kip';
import { Button, Screen, Text } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';

/** Onboarding (V2-E01 à E04) : 3 slides de valeur, puis les deux portes. */
const slides: { title: string; text: string; pose: KipPose }[] = [
  {
    title: "Fini d'attendre le pote en retard",
    text: "Tu fixes le lieu et l'heure d'arrivée, Kiparkan s'occupe du reste.",
    pose: 'hello',
  },
  {
    title: 'Chacun sait quand partir',
    text: 'Chaque ami reçoit son itinéraire et son heure de départ, puis un rappel au bon moment.',
    pose: 'departure',
  },
  {
    title: 'Vois qui arrive',
    text: 'Tu sais qui vient et où en est le groupe, sans relancer tout le monde par SMS.',
    pose: 'onTheWay',
  },
];

export default function WelcomeScreen() {
  const { width } = useWindowDimensions();
  const list = useRef<FlatList>(null);
  const [index, setIndex] = useState(0);
  const last = index === slides.length - 1;

  const pageWidth = width - Spacing.xl * 2;
  const goTo = (i: number) => {
    list.current?.scrollToIndex({ index: i });
    setIndex(i);
  };

  return (
    <Screen scroll={false}>
      <FlatList
        ref={list}
        data={slides}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.title}
        onMomentumScrollEnd={(event) => setIndex(Math.round(event.nativeEvent.contentOffset.x / pageWidth))}
        getItemLayout={(_, i) => ({ length: pageWidth, offset: pageWidth * i, index: i })}
        style={styles.list}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width: pageWidth }]}>
            <Kip pose={item.pose} size={220} />
            <Text variant="title" style={styles.center}>
              {item.title}
            </Text>
            <Text secondary style={styles.center}>
              {item.text}
            </Text>
          </View>
        )}
      />
      <View style={styles.dots}>
        {slides.map((slide, i) => (
          <View key={slide.title} style={[styles.dot, i === index && styles.dotActive]} />
        ))}
      </View>
      <View style={styles.actions}>
        {last ? (
          <>
            <Button label="Organiser un rendez-vous" onPress={() => router.push('/connexion')} />
            <Button label="J'ai reçu une invitation" variant="secondary" onPress={() => router.push('/invitation')} />
          </>
        ) : (
          <>
            <Button label="Suivant" onPress={() => goTo(index + 1)} />
            <Button label="Passer" variant="ghost" onPress={() => goTo(slides.length - 1)} />
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { flexGrow: 1 },
  slide: { alignItems: 'center', justifyContent: 'center', gap: Spacing.lg, paddingHorizontal: Spacing.sm },
  center: { textAlign: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.25)' },
  dotActive: { width: 22, backgroundColor: Colors.pink },
  actions: { gap: Spacing.md, paddingBottom: Spacing.xxl },
});
