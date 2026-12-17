import * as ImagePicker from 'expo-image-picker';

import { supabase } from './supabase';

const BUCKET = 'avatars';

/**
 * Choisit une photo dans la galerie, l'envoie dans le stockage Supabase (dossier de l'utilisateur)
 * et l'enregistre sur le profil. Renvoie `null` si l'utilisateur annule.
 */
export async function pickAndUploadAvatar(userId: string): Promise<string | null> {
  const picked = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.6,
  });
  if (picked.canceled || !picked.assets[0]) return null;
  const asset = picked.assets[0];

  const body = await (await fetch(asset.uri)).arrayBuffer();
  const contentType = asset.mimeType ?? 'image/jpeg';
  const extension = contentType === 'image/png' ? 'png' : 'jpg';
  // Nouveau nom à chaque photo : pas d'ancienne image gardée en cache chez les amis.
  const path = `${userId}/avatar-${Date.now()}.${extension}`;

  const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, body, { contentType, upsert: true });
  if (uploadError) throw uploadError;
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);

  const { error } = await supabase.from('profiles').update({ avatar_url: data.publicUrl }).eq('id', userId);
  if (error) throw error;
  await removeOldAvatars(userId, path);
  return data.publicUrl;
}

/** Supprime les anciennes photos de l'utilisateur (toutes, ou toutes sauf `keep`). */
export async function removeOldAvatars(userId: string, keep?: string) {
  const { data } = await supabase.storage.from(BUCKET).list(userId);
  const old = (data ?? []).map((f) => `${userId}/${f.name}`).filter((p) => p !== keep);
  if (old.length > 0) await supabase.storage.from(BUCKET).remove(old);
}
