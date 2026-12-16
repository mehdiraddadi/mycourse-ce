# Premier Envol (CE1)

Réviser le CE1 avec Piou : leçons de la semaine, entraînements courts et évaluation blanche avant l'évaluation de classe.
Le parent crée son compte, puis les comptes de ses enfants (identifiant créé automatiquement + mot de passe).
Chaque semaine, il prend en photo les fiches de la classe : Claude (IA) prépare les leçons, les exercices et
l'évaluation blanche ; le parent relit et retire ce qui ne va pas.
L'enfant se connecte sur sa tablette ; sa progression est enregistrée et le parent la suit depuis son espace.

## Démarrer

- **En local (à la maison)** : voir [README-LOCAL.md](README-LOCAL.md). En bref : `npm install` puis `npm run dev`.
- **En ligne sur IONOS** : voir [README-IONOS.md](README-IONOS.md). En bref : remplir `server/config.ionos.php` et `deploy.sh`, puis `./deploy.sh`.
- **Avec Docker (en local et sur le serveur IONOS 212.227.213.85)** : voir [README-DOCKER.md](README-DOCKER.md). En bref : `npm run docker` en local (http://localhost:8080) ; `./deploy-docker.sh` pour le serveur.

## Le programme de CE1 (comme L'Envol en CM1)

L'enfant arrive sur « Mes matières » : Français, Maths, Questionner le monde, Anglais, EMC, Arabe.
Chaque matière est découpée en rubriques et en modules (`server/api/programme.php`). Chaque module a :
- **un cours**, rédigé par Claude la première fois qu'on l'ouvre, puis gardé pour tous les enfants (table `pe_courses`) ;
- **des examens** de 10 questions (QCM, réponses courtes ou dictée), toujours nouveaux, dont la difficulté s'adapte
  aux notes précédentes (table `pe_exams`). La correction est faite par le serveur, avec explications et lien vers la partie du cours.
Étoiles, moyenne, modules maîtrisés et niveau (XP) suivent les notes. Le parent ouvre les mêmes pages depuis son espace
(« Le programme de CE1 ») pour lire les cours et voir les examens de chaque enfant.
La semaine de classe (fiches en photo) reste accessible depuis l'accueil de l'enfant.

## Organisation

- `src/` : l'appli (React + Vite).
  - `data/semaine.js` : la semaine (leçons, compétences, séances), écrite à partir des fiches de `images/`.
  - `exercises/` : les 7 types d'exercices.
  - `screens/` : connexion, accueil enfant, leçons, séance, résultats, espace parent.
  - `ChildApp.jsx` : appli de l'enfant, avec envoi de la progression au serveur (et copie sur la tablette en cas de coupure).
- `server/api/` : l'API en PHP + MySQL (comptes, connexion, semaines, progression). Tables préfixées `pe_`, créées automatiquement.
  - `generate.php` : envoi des photos à Claude (SDK PHP officiel, schéma JSON imposé) et vérification de chaque question.
- `src/catalogue/` : pages du programme (matière, module, cours, examen, résultats) ; `server/api/catalogue.php` : génération, correction, statistiques.
- `src/lib/weekFromData.js` : transforme une semaine créée par l'IA en semaine jouable (5 étapes).
- `src/lib/generators.js` : questions de calcul toujours nouvelles (l'IA choisit le générateur adapté aux fiches).
- `src/data/semaine.js` : semaine d'exemple, affichée tant qu'aucune semaine n'a été créée.

## Clé API Claude

La création des semaines utilise l'API Claude (modèle `claude-opus-5-5`, quelques dizaines de centimes par semaine).
Crée une clé sur https://console.anthropic.com (API keys) et mets-la dans `server/api/config.php`
(et `server/config.ionos.php` pour IONOS), champ `anthropic_api_key`.

## Mise en ligne sur IONOS

1. Dans IONOS, crée une base MySQL (Hébergement > Bases de données).
2. Copie `server/api/config.example.php` en `server/config.ionos.php` et remplis-le.
3. Remplis `IONOS_HOST`, `IONOS_USER`, `IONOS_DIR` en haut de `deploy.sh`, puis lance `./deploy.sh`.
4. Crée ton compte parent sur le site, puis mets `signup_open` à `false` dans `server/config.ionos.php` et relance `./deploy.sh`.

## Utilisation à la maison (sur cet ordinateur)

```bash
npm install          # la première fois
npm run dev          # base de données (Docker) + API PHP + site
```

Le script affiche l'adresse à ouvrir sur la tablette (même Wi-Fi), par exemple `http://192.168.1.25:5173`.
L'ordinateur doit rester allumé pendant que l'enfant révise. Les comptes et la progression sont gardés
dans le volume Docker `premier-envol-db`, même après un redémarrage.
