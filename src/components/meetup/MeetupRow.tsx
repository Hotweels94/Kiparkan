import { StyleSheet, View } from 'react-native';

import { Card, Text } from '@/components/ui';
import { Colors, Fonts } from '@/constants/theme';
import { formatShortDate, formatTime } from '@/lib/format';

type Props = { title: string; placeName: string; arriveAt: Date; cancelled?: boolean; onPress?: () => void };

/** Ligne de la liste « Plus tard » et de l'historique : pastille date bleue + titre + lieu. */
export function MeetupRow({ title, placeName, arriveAt, cancelled, onPress }: Props) {
  const { day, month } = formatShortDate(arriveAt);
  return (
    <Card compact onPress={onPress} accessibilityLabel={`Ouvrir ${title}`}>
      <View style={styles.row}>
        <View style={[styles.date, cancelled && styles.dateCancelled]}>
          <Text style={styles.day}>{day}</Text>
          <Text style={styles.month}>{month}</Text>
        </View>
        <View style={styles.texts}>
          <Text variant="bodyStrong">{title}</Text>
          <Text variant="caption" secondary numberOfLines={1}>
            {cancelled ? 'Annulé · ' : ''}
            {placeName} · {formatTime(arriveAt)}
          </Text>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  date: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: Colors.blue,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateCancelled: { backgroundColor: Colors.card },
  day: { fontFamily: Fonts.black, fontSize: 16, lineHeight: 17 },
  month: { fontFamily: Fonts.black, fontSize: 11, lineHeight: 12 },
  texts: { flex: 1, gap: 4 },
});
