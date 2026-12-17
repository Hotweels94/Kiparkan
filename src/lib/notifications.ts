import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { supabase } from './supabase';

// Notification reçue app ouverte : on l'affiche quand même en bannière (pas de push sur le web).
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function ensureAndroidChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('default', {
    name: 'Rendez-vous et rappels',
    importance: AndroidImportance.HIGH,
    lightColor: '#EE4E7A',
  });
}

export type PushPermission = 'granted' | 'denied' | 'undetermined' | 'unavailable';

export async function getPushPermission(): Promise<PushPermission> {
  if (Platform.OS === 'web' || !Device.isDevice) return 'unavailable';
  const { status } = await Notifications.getPermissionsAsync();
  return status;
}

/**
 * Enregistre le téléphone pour les notifications.
 * `ask` : demande l'autorisation si elle n'a pas encore été demandée (à la création du 1er RDV
 * ou à la 1re réponse, comme prévu dans la spec). Sinon on rafraîchit seulement le jeton.
 */
export async function registerForPush({ ask }: { ask: boolean }): Promise<PushPermission> {
  try {
    let permission = await getPushPermission();
    if (permission === 'unavailable') return permission;
    await ensureAndroidChannel();
    if (permission === 'undetermined' && ask) {
      permission = (await Notifications.requestPermissionsAsync()).status;
    }
    if (permission !== 'granted') return permission;

    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) {
      console.warn('Notifications : pas de projectId EAS (lancer `eas init`).');
      return permission;
    }
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    const { error } = await supabase.rpc('register_push_token', { p_token: token });
    if (error) console.warn(error);
    return permission;
  } catch (e) {
    // Expo Go sur Android ne reçoit plus les notifications distantes : il faut un development build.
    console.warn('Notifications indisponibles', e);
    return 'unavailable';
  }
}

/** À la déconnexion : ce téléphone ne doit plus recevoir les notifications de ce compte. */
export async function unregisterPush(userId: string) {
  const { error } = await supabase.from('profiles').update({ push_token: null }).eq('id', userId);
  if (error) console.warn(error);
}

export type AppNotification = {
  id: string;
  meetupId: string | null;
  kind: string;
  title: string;
  body: string | null;
  sentAt: Date;
  readAt: Date | null;
};

export async function fetchMyNotifications(): Promise<AppNotification[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select('id, meetup_id, kind, title, body, sent_at, read_at')
    .order('sent_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []).map((n) => ({
    id: n.id,
    meetupId: n.meetup_id,
    kind: n.kind,
    title: n.title,
    body: n.body,
    sentAt: new Date(n.sent_at),
    readAt: n.read_at ? new Date(n.read_at) : null,
  }));
}

export async function markNotificationsRead(ids: string[]) {
  if (ids.length === 0) return;
  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .in('id', ids);
  if (error) console.warn(error);
}
