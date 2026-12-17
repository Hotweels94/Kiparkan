import { StyleSheet, View } from 'react-native';

import { Icon, Text, type IconName } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import { formatTime } from '@/lib/format';
import type { MemberTrip, TripRoute } from '@/lib/meetups';
import { transportIcon, transportLabel } from '@/lib/transport';

type Section = NonNullable<TripRoute['sections']>[number];

const STREET: Record<string, { icon: IconName; label: string }> = {
  walking: { icon: 'walk', label: 'À pied' },
  bike: { icon: 'bike', label: 'Vélo' },
  bss: { icon: 'bike', label: 'Vélo en libre-service' },
  car: { icon: 'car', label: 'Voiture' },
};

function minutes(seconds: number) {
  return Math.max(1, Math.round(seconds / 60));
}

function sectionTexts(section: Section, isLast: boolean) {
  if (section.kind === 'transit') {
    const name = [section.vehicle, section.line].filter(Boolean).join(' ');
    return {
      icon: 'transit' as IconName,
      title: `${name || 'Transports'} · ${minutes(section.duration_s)} min`,
      detail: section.to ? `Descendre à ${section.to}` : section.direction ? `Direction ${section.direction}` : null,
      color: section.color,
    };
  }
  const street = STREET[section.kind] ?? STREET.walking;
  return {
    icon: street.icon,
    title: `${street.label} · ${minutes(section.duration_s)} min`,
    detail: section.to && !isLast ? `Jusqu'à ${section.to}` : null,
    color: null,
  };
}

type Props = {
  trip: MemberTrip;
  /** Nom du lieu d'arrivée, pour la dernière étape. */
  destination: string;
  arriveAt: Date;
};

/** Itinéraire étape par étape (V2-E12) : marche, lignes, arrivée. */
export function ItinerarySteps({ trip, destination, arriveAt }: Props) {
  const sections = (trip.route?.sections ?? []).filter((s) => s.duration_s > 0);
  const steps =
    sections.length > 0
      ? sections.map((s, i) => sectionTexts(s, i === sections.length - 1))
      : [
          {
            icon: transportIcon(trip.route?.mode ?? trip.transport),
            title: `${transportLabel(trip.route?.mode ?? trip.transport)} · ${trip.tripMinutes ?? '?'} min`,
            detail: null,
            color: null,
          },
        ];
  const arrival = trip.departAt && trip.tripMinutes != null ? new Date(trip.departAt.getTime() + trip.tripMinutes * 60000) : null;

  return (
    <View style={styles.root}>
      {steps.map((step, i) => (
        <View key={i} style={styles.step}>
          <View style={styles.rail}>
            <View style={[styles.bullet, step.color ? { backgroundColor: step.color } : null]}>
              <Icon name={step.icon} size={16} />
            </View>
            <View style={styles.line} />
          </View>
          <View style={styles.texts}>
            <Text variant="bodyStrong">{step.title}</Text>
            {step.detail ? (
              <Text variant="caption" secondary>
                {step.detail}
              </Text>
            ) : null}
          </View>
        </View>
      ))}
      <View style={styles.step}>
        <View style={styles.rail}>
          <View style={[styles.bullet, styles.end]}>
            <Icon name="pin" size={16} />
          </View>
        </View>
        <View style={styles.texts}>
          <Text variant="bodyStrong">{destination}</Text>
          <Text variant="caption" secondary>
            {arrival && arrival <= arriveAt ? `Arrivée prévue ${formatTime(arrival)}` : `Arrivée ${formatTime(arriveAt)}`}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 0 },
  step: { flexDirection: 'row', gap: Spacing.md },
  rail: { alignItems: 'center', width: 32 },
  bullet: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.chip,
  },
  end: { backgroundColor: Colors.pink },
  line: { flex: 1, width: 2, minHeight: 14, backgroundColor: Colors.cardBorder, marginVertical: 2 },
  texts: { flex: 1, gap: 2, paddingTop: 5, paddingBottom: Spacing.md },
});
