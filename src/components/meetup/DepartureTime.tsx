import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Badge, Icon, Text } from '@/components/ui';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { formatCountdown, formatTime } from '@/lib/format';
import { tripLabel, type MemberTrip } from '@/lib/meetups';

type Props = {
  trip: MemberTrip | undefined;
  hasDeparture: boolean;
  computing: boolean;
  failed: boolean;
  onRetry: () => void;
  isOrganizer: boolean;
  /** Prénom de l'organisateur, pour « Disponible si Sam passe à Kiparkan+ ». */
  organizerName?: string;
};

/** Bas de la carte « Mon départ » : heure de départ, durée, lignes empruntées (ou pourquoi on ne l'a pas). */
export function DepartureTime({ trip, hasDeparture, computing, failed, onRetry, isOrganizer, organizerName }: Props) {
  if (!trip?.unlocked) {
    return (
      <View style={styles.locked}>
        <Text variant="caption" secondary>
          Ton heure de départ
        </Text>
        <View style={styles.maskedRow}>
          <Text style={styles.masked}>•• h ••</Text>
          <Icon name="lock" size={18} color={Colors.textSecondary} />
        </View>
        <Text variant="caption" secondary>
          {isOrganizer
            ? "Avec Kiparkan+, Kip calcule l'itinéraire et l'heure de départ de tout le groupe."
            : `Disponible si ${organizerName ?? "l'organisateur"} passe à Kiparkan+.`}
        </Text>
      </View>
    );
  }
  if (!hasDeparture) {
    return (
      <Text variant="caption" secondary>
        Indique d&apos;où tu pars : Kip calcule ton heure de départ.
      </Text>
    );
  }
  if (computing) {
    return (
      <View style={styles.row}>
        <ActivityIndicator color={Colors.pink} />
        <Text variant="caption" secondary>
          Kip calcule ton trajet…
        </Text>
      </View>
    );
  }
  if (!trip.departAt) {
    return (
      <View style={styles.row}>
        <Text variant="caption" secondary style={styles.flex}>
          {failed ? "Kip n'a pas pu calculer ton trajet pour l'instant." : 'Heure de départ en calcul.'}
        </Text>
        <Pressable onPress={onRetry} accessibilityRole="button" hitSlop={8}>
          <Text variant="caption" color={Colors.pink}>
            Réessayer
          </Text>
        </Pressable>
      </View>
    );
  }

  const label = tripLabel(trip);
  const lines = (trip.route?.sections ?? []).filter((s) => s.kind === 'transit' && s.line);
  return (
    <View style={styles.root}>
      <Text variant="caption">Tu pars à</Text>
      <View style={styles.departRow}>
        <Text variant="hero">{formatTime(trip.departAt)}</Text>
        <View style={styles.countdown}>
          <Badge tone="pink" label={formatCountdown(trip.departAt)} />
        </View>
      </View>
      {label ? <Text variant="caption">{label}, marge comprise</Text> : null}
      {lines.length > 0 ? (
        <View style={styles.lines}>
          {lines.map((s, i) => (
            <View key={`${s.line}-${i}`} style={[styles.line, { backgroundColor: s.color ?? Colors.blue }]}>
              <Text style={styles.lineText}>
                {s.vehicle ? `${s.vehicle} ` : ''}
                {s.line}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  flex: { flex: 1 },
  departRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  countdown: { marginBottom: 6 },
  locked: { gap: 4, padding: 12, borderRadius: Radius.md, backgroundColor: Colors.chip },
  maskedRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  masked: { fontFamily: Fonts.black, fontSize: 34, color: Colors.textSecondary, letterSpacing: 2 },
  lines: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  line: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  lineText: { fontFamily: Fonts.extrabold, fontSize: 12 },
});
