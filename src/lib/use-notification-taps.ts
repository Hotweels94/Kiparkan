import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';

/** Notifications déjà ouvertes, pour ne pas rouvrir le RDV à chaque retour sur les onglets. */
const handledResponses = new Set<string>();

/** Toucher une notification ouvre le rendez-vous concerné (y compris au lancement de l'app). */
export function useNotificationTaps() {
  const lastResponse = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!lastResponse || lastResponse.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const { identifier, content } = lastResponse.notification.request;
    if (handledResponses.has(identifier)) return;
    handledResponses.add(identifier);
    const meetupId = content.data?.meetup_id;
    if (typeof meetupId === 'string') router.push({ pathname: '/rdv/[id]', params: { id: meetupId } });
  }, [lastResponse]);
}
