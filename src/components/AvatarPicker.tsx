import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';

import { Avatar, Icon, Text } from '@/components/ui';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { pickAndUploadAvatar } from '@/lib/avatar';

type Props = { size?: number; showLabel?: boolean };

/** Photo de profil (V2-E06, E28) : on touche l'avatar pour choisir une photo. */
export function AvatarPicker({ size = 64, showLabel }: Props) {
  const { profile, refreshProfile } = useAuth();
  const [uploading, setUploading] = useState(false);

  const pick = async () => {
    if (!profile) return;
    setUploading(true);
    try {
      const url = await pickAndUploadAvatar(profile.id);
      if (url) await refreshProfile();
    } catch (e) {
      console.warn(e);
      Alert.alert('Oups', "La photo n'a pas pu être envoyée. Vérifie ta connexion et réessaie.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <Pressable
      onPress={pick}
      disabled={uploading}
      accessibilityRole="button"
      accessibilityLabel={profile?.avatar_url ? 'Changer ma photo' : 'Ajouter une photo'}
      style={styles.root}>
      <View>
        <Avatar id={profile?.id} name={profile?.first_name ?? '?'} uri={profile?.avatar_url} size={size} />
        <View style={styles.badge}>
          {uploading ? <ActivityIndicator size="small" color={Colors.text} /> : <Icon name="camera" size={14} />}
        </View>
      </View>
      {showLabel ? (
        <Text variant="caption" color={Colors.pink}>
          {profile?.avatar_url ? 'Changer la photo' : 'Ajouter une photo (facultatif)'}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', gap: 8 },
  badge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.pink,
    borderWidth: 2,
    borderColor: Colors.background,
  },
});
