import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { useAuth } from '@/lib/auth';
import { parseInviteCode, pendingInvite } from '@/lib/pending-invite';

/**
 * Lien d'invitation kiparkan://r/K7P2QX (et plus tard https://<domaine>/r/K7P2QX).
 * Connecté : ouvre l'invitation. Sinon : garde le code et passe par la connexion.
 */
export default function InviteLink() {
  const { code: raw } = useLocalSearchParams<{ code: string }>();
  const { session, profile } = useAuth();
  const code = parseInviteCode(raw ?? '');
  const ready = !!session && !!profile?.first_name;

  useEffect(() => {
    if (code && !ready) pendingInvite.save(code);
  }, [code, ready]);

  if (!code) return <Redirect href="/" />;
  if (ready) return <Redirect href={{ pathname: '/rejoindre', params: { code } }} />;
  if (session) return <Redirect href="/prenom" />;
  return <Redirect href="/connexion" />;
}
