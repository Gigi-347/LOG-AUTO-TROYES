# Flotte Pilot — démarrage

Prototype initial React/Vite + Supabase pour la gestion de flotte.

## Fonctionnalités présentes dans cette première base
- Interface bleu foncé / blanc adaptée mobile.
- Écran chauffeur accessible via `?v=TOKEN_QR`.
- QR token validé côté serveur via Supabase Edge Function.
- Déclaration de plein avec date, litres, prix, kilométrage, station, ticket et commentaire.
- Connexion modérateur par lien e-mail.
- Tableau de bord initial avec compteurs, véhicules et validation/refus des pleins.
- Schéma SQL initial pour véhicules, modérateurs, pleins, anomalies, échéances et rapports mensuels.
- Déploiement GitHub Pages via GitHub Actions.

## Important : éléments à terminer avant utilisation réelle
Ce dépôt est un socle de développement, pas encore un système prêt pour exploitation. La gestion des modérateurs doit être initialisée en ajoutant les comptes autorisés dans `public.moderators`. Les QR codes doivent être générés avec des tokens aléatoires forts et leur hash SHA-256 enregistré dans `vehicles.qr_token_hash`. L'interface d'administration de création des véhicules/QR codes, l'ajout de photos via une fonction sécurisée, les anomalies, les alertes et les exports mensuels PDF/Excel sont les prochaines étapes.

Ne publiez jamais la clé `service_role` dans le code du navigateur. Les déclarations chauffeur passent par l'Edge Function.

## 1. Créer le projet Supabase
1. Créez un projet sur https://supabase.com.
2. Ouvrez SQL Editor et exécutez `supabase/schema.sql`.
3. Dans Authentication > URL Configuration, ajoutez l'URL GitHub Pages dans Site URL et Redirect URLs.
4. Créez les buckets privés `fuel-receipts` et `anomaly-photos`.
5. Déployez la fonction :
   `supabase functions deploy driver-submit --no-verify-jwt`
6. Configurez les secrets Supabase de la fonction (SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont généralement fournis automatiquement dans l'environnement Edge Functions).

## 2. Initialiser les modérateurs
Les utilisateurs doivent d'abord exister dans Supabase Auth, puis leur `user_id` et leur adresse e-mail doivent être ajoutés dans `public.moderators`. Pour une vraie mise en production, limiter l'inscription publique et créer les comptes via l'administration Supabase ou une fonction réservée à l'administrateur.

## 3. Installer localement
```bash
cp .env.example .env
npm install
npm run dev
```
Renseignez `.env` avec l'URL du projet Supabase et la clé `anon` publique.

## 4. Publier sur GitHub Pages
1. Créez un dépôt GitHub nommé `gestion-flotte`.
2. Envoyez tous les fichiers sur la branche `main`.
3. Dans Settings > Pages, choisissez GitHub Actions.
4. Dans Settings > Secrets and variables > Actions, ajoutez :
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Le workflow publiera automatiquement le site à chaque push.

## QR codes
L'URL chauffeur aura cette forme :
`https://VOTRE-PSEUDO.github.io/gestion-flotte/?v=TOKEN_ALEATOIRE_LONG`
Le token ne doit pas être un simple numéro de véhicule. Enregistrez uniquement son SHA-256 dans la colonne `qr_token_hash`. Ne réutilisez pas le même token sur plusieurs véhicules.

## Relevé mensuel
La requête de période devra utiliser une borne de début incluse et une borne de fin exclusive : `fuel_date >= premier_jour` et `fuel_date < premier_jour_du_mois_suivant`. Cela inclut ainsi toute la journée du dernier jour du mois, quelle que soit l'heure.
