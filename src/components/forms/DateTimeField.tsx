import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Button, Icon, SelectField, Text } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { formatTime } from '@/lib/format';

type Props = {
  value: Date;
  onChange: (date: Date) => void;
  minimumDate?: Date;
  maximumDate?: Date;
  error?: string | null;
};

type Mode = 'date' | 'time';

const dateLabel = (date: Date) => {
  const label = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(date);
  return label.charAt(0).toUpperCase() + label.slice(1);
};

/** Garde le jour de `day` et l'heure de `time`. */
function merge(day: Date, time: Date) {
  const next = new Date(day);
  next.setHours(time.getHours(), time.getMinutes(), 0, 0);
  return next;
}

/**
 * Date et heure d'arrivée : deux champs côte à côte.
 * Android : boîtes de dialogue natives. iOS : feuille du bas avec le sélecteur natif.
 * Web (aperçu seulement) : boutons + / −.
 */
export function DateTimeField({ value, onChange, minimumDate, maximumDate, error }: Props) {
  const [open, setOpen] = useState<Mode | null>(null);
  const [draft, setDraft] = useState(value);

  const show = (mode: Mode) => {
    setDraft(value);
    setOpen(mode);
  };

  const apply = (mode: Mode, picked: Date) => (mode === 'date' ? merge(picked, value) : merge(value, picked));

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <View style={styles.date}>
          <SelectField
            label="Jour"
            value={dateLabel(value)}
            placeholder="Choisir le jour"
            icon={<Icon name="calendar" size={18} color={Colors.orange} />}
            onPress={() => show('date')}
          />
        </View>
        <View style={styles.time}>
          <SelectField
            label="Arrivée"
            value={formatTime(value)}
            placeholder="Heure"
            icon={<Icon name="clock" size={18} color={Colors.orange} />}
            onPress={() => show('time')}
          />
        </View>
      </View>
      {error ? (
        <Text variant="caption" color={Colors.danger}>
          {error}
        </Text>
      ) : null}

      {Platform.OS === 'android' && open ? (
        <DateTimePicker
          value={value}
          mode={open}
          is24Hour
          minimumDate={open === 'date' ? minimumDate : undefined}
          maximumDate={open === 'date' ? maximumDate : undefined}
          accentColor={Colors.pink}
          themeVariant="dark"
          positiveButton={{ label: 'OK' }}
          negativeButton={{ label: 'Annuler' }}
          onChange={(event, picked) => {
            setOpen(null);
            if (event.type === 'set' && picked) onChange(apply(open, picked));
          }}
        />
      ) : null}

      {Platform.OS !== 'android' ? (
        <Modal visible={open !== null} transparent animationType="slide" onRequestClose={() => setOpen(null)}>
          <Pressable style={styles.backdrop} onPress={() => setOpen(null)} accessibilityLabel="Fermer" />
          <View style={styles.sheet}>
            <Text variant="heading">{open === 'date' ? 'Quel jour ?' : "Heure d'arrivée"}</Text>
            {Platform.OS === 'ios' && open ? (
              <DateTimePicker
                value={draft}
                mode={open}
                display={open === 'date' ? 'inline' : 'spinner'}
                minimumDate={open === 'date' ? minimumDate : undefined}
                maximumDate={open === 'date' ? maximumDate : undefined}
                accentColor={Colors.pink}
                themeVariant="dark"
                locale="fr-FR"
                onValueChange={(_, picked) => setDraft(picked)}
              />
            ) : null}
            {Platform.OS === 'web' && open ? (
              <WebStepper
                label={open === 'date' ? dateLabel(draft) : formatTime(draft)}
                onStep={(direction) => {
                  const next = new Date(draft);
                  if (open === 'date') next.setDate(next.getDate() + direction);
                  else next.setMinutes(next.getMinutes() + direction * 15);
                  setDraft(next);
                }}
              />
            ) : null}
            <Button
              label="Valider"
              onPress={() => {
                if (open) onChange(apply(open, draft));
                setOpen(null);
              }}
            />
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

function WebStepper({ label, onStep }: { label: string; onStep: (direction: 1 | -1) => void }) {
  return (
    <View style={styles.stepper}>
      <Pressable onPress={() => onStep(-1)} style={styles.stepButton} accessibilityLabel="Moins">
        <Icon name="back" />
      </Pressable>
      <Text variant="bodyStrong">{label}</Text>
      <Pressable onPress={() => onStep(1)} style={styles.stepButton} accessibilityLabel="Plus">
        <Icon name="chevron" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  row: { flexDirection: 'row', gap: Spacing.md },
  date: { flex: 3 },
  time: { flex: 2 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: Radius.card,
    borderTopRightRadius: Radius.card,
    padding: Spacing.xl,
    paddingBottom: Spacing.xxxl + Spacing.md,
    gap: Spacing.lg,
  },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.chip,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
