# Kiparkan

« Qui part quand ? » : l'app qui dit à chaque membre d'un groupe d'amis à quelle heure partir pour arriver ensemble à l'heure.

- Spécification V1 : https://claude.ai/artifact/2T8ErMoHbsT54PX4wXZDKa
- Maquette de référence (maquette 2 « sombre dégradé », mascotte Kip) : https://claude.ai/artifact/Cmxpa8bCQzqM6xrPSx4CmR

## Stack

- Expo SDK 58, Expo Router, TypeScript (`src/app` = écrans)
- Supabase (projet « kiparkan », région Paris) : Postgres + PostGIS, Auth, Realtime, Edge Functions
- RevenueCat pour l'abonnement (lot 7)

## Lancer l'app

```bash
npm install
npx expo start
```

Les clés publiques Supabase sont dans `.env` (clé publishable, faite pour être embarquée dans l'app).
La clé secrète `service_role` ne doit jamais être mise dans ce dépôt.

La carte Android a besoin d'une clé Google Maps (variable `GOOGLE_MAPS_ANDROID_API_KEY`, dans `.env.local` ou dans les variables EAS).
Sur iPhone, la carte utilise Apple Plans, sans clé.

Les notifications et la carte demandent une development build :

```bash
npx eas-cli@latest build --profile development --platform android   # ou ios
```

## Vérifier avant de pousser

```bash
npm run typecheck
npm run lint
```

## Structure

```
src/
  app/                écrans (Expo Router)
    (tabs)/           Accueil, Historique, Alertes, Profil + barre du bas flottante
    rdv/nouveau.tsx   création de rendez-vous (modale)
  components/
    ui/               composants de base (Text, Button, Card, Badge, Avatar, Icon, Screen…)
    kip/              la mascotte Kip en SVG
    meetup/           cartes de rendez-vous
  constants/theme.ts  couleurs, police Outfit, espacements de la maquette
  lib/                client Supabase, types de la base, formats de date
supabase/migrations/  schéma de la base (appliqué sur le projet Supabase)
```

## Avancement

1. [x] Socle : thème, composants, Kip, navigation
2. [x] Comptes : connexion e-mail par code, prénom, onboarding
3. [x] Créer un rendez-vous : lieu (géocodage IGN), date et heure, mon départ, page du RDV, accueil et historique
4. [x] Inviter et répondre : code, lien kiparkan://r/CODE, je viens / je ne viens pas, quitter (page web et lien https quand on aura le domaine)
5. [x] Heure de départ : fonction compute-departure (Navitia, OpenRouteService), affichage sur la page du RDV et l'accueil
6. [x] Notifications : réponses, RDV modifié ou annulé, « Pars dans 10 min », « File ! » (pg_cron + Expo Push), onglet Alertes
7. [ ] Abonnement (RevenueCat)
8. [x] Finitions : profil réglable, supprimer le compte, modifier et refaire un RDV, nouveaux calculs 2 h et 20 min avant (supabase/manual/recompute_cron.sql), icône et écran de démarrage avec Kip, photo de profil (supabase/manual/avatars_bucket.sql), hors ligne
8 bis. [x] Écarts avec la maquette : carte (aperçu du lieu, épingle), création en 3 étapes, écran « Tu pars à », écran « Inviter » avec les amis déjà sur l'app, autorisation des notifications, plein écran « File ! », lien expiré, position refusée, calcul impossible, onglets à cadenas, mise à jour en direct, 12 poses de Kip
9. [ ] Bêta
