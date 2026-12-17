import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Code d'invitation saisi avant la connexion (porte « J'ai reçu une invitation »).
 * Il est gardé jusqu'à ce que l'invité soit connecté, puis utilisé pour rejoindre le RDV (lot 4).
 */
const KEY = 'kiparkan.pendingInvite';

/** Garde seulement les lettres et chiffres d'un code ou d'un lien collé (ex. kiparkan.app/r/K7P2QX). */
export function parseInviteCode(input: string) {
  const last = input.trim().split('/').filter(Boolean).pop() ?? '';
  const code = last.replace(/[^a-z0-9]/gi, '').toUpperCase();
  return code.length === 6 ? code : null;
}

export const pendingInvite = {
  save: (code: string) => AsyncStorage.setItem(KEY, code),
  get: () => AsyncStorage.getItem(KEY),
  clear: () => AsyncStorage.removeItem(KEY),
};
