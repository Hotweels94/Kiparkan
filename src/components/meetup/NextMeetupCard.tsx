import { StyleSheet, View } from 'react-native';

import { AvatarStack, Badge, Card, Icon, Text } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import { formatCountdown, formatDayLabel, formatTime } from '@/lib/format';

type Props = {
  title: string;
  placeName: string;
  arriveAt: Date;
  departAt: Date | null;
  tripLabel: string | null;
  people: { id: string; name: string }[];
  going: number;
  pending: number;
  /** Texte quand l'heure de départ n'est pas affichée. */
  hint?: string;
  onPress?: () => void;
};

/** Carte « Ton prochain rendez-vous » de l'accueil (V2-E15), heure de départ en grand. */
export function NextMeetupCard({
  title,
  placeName,
  arriveAt,
  departAt,
  tripLabel,
  people,
  going,
  pending,
  hint = 'Heure de départ en calcul',
  onPress,
}: Props) {
  return (
    <Card onPress={onPress} accessibilityLabel={`Ouvrir ${title}`}>
      <Badge
        icon={<Icon name="clock" size={14} strokeWidth={2.2} />}
        label={`${formatDayLabel(arriveAt)} · arrivée ${formatTime(arriveAt)}`}
      />
      <Text variant="heading">{title}</Text>
      <View style={styles.row}>
        <Icon name="pin" size={16} strokeWidth={2.2} />
        <Text variant="caption">{placeName}</Text>
      </View>
      <View style={styles.divider} />
      {departAt ? (
        <>
          <Text variant="caption">Tu pars à</Text>
          <View style={styles.departRow}>
            <Text variant="hero">{formatTime(departAt)}</Text>
            <View style={styles.countdown}>
              <Badge tone="pink" label={formatCountdown(departAt)} />
            </View>
          </View>
          {tripLabel ? <Text variant="caption">{tripLabel}</Text> : null}
        </>
      ) : (
        <Text variant="caption" secondary>
          {hint}
        </Text>
      )}
      {people.length > 0 ? (
        <View style={[styles.row, styles.people]}>
          <AvatarStack people={people} />
          <Text variant="caption">
            {going} viennent{pending > 0 ? ` · ${pending} en attente` : ''}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  divider: { height: 1, backgroundColor: Colors.cardBorder, marginTop: 6, marginBottom: 2 },
  departRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  countdown: { marginBottom: 6 },
  people: { gap: Spacing.md, marginTop: Spacing.xs },
});
