# Tester la génération multiphoto de Révis’Facile

Ce kit crée deux questionnaires fictifs et les dossiers de test dans le Drive du compte qui l’installe. Il héberge la page de test dans le même projet Apps Script. Aucun dossier existant n’est nécessaire. La connexion et les deux questionnaires fictifs sont testables sans Gemini. Pour tester la génération, utilise une clé Gemini réservée à cet essai.

## Après accord pour le déploiement de test

1. Ouvrir [script.google.com](https://script.google.com/) et cliquer sur **Nouveau projet**. Le nommer **Révis’Facile — Test multiphoto**.
2. Remplacer le contenu du fichier `Code.gs` par celui du [Code.gs de ce dossier](Code.gs). Cliquer sur **+ → HTML**, nommer le fichier **Index**, puis remplacer son contenu par celui d’[Index.html](Index.html). Enregistrer les deux fichiers.
3. Ouvrir **Paramètres du projet → Propriétés du script**. Ajouter `CODE_ACCES` avec un code réservé au test, puis `SESSION_SECRET` avec 64 caractères hexadécimaux aléatoires en minuscules. Sur Mac, `openssl rand -hex 32 | pbcopy` place directement la valeur dans le presse-papiers. Sur Windows, PowerShell peut faire de même avec la commande ci-dessous. Coller la valeur uniquement dans les propriétés du script et vider ensuite le presse-papiers.
4. Dans l’éditeur, sélectionner **installerTest**, cliquer sur **Exécuter** et autoriser ce nouveau projet à accéder à Drive si Google le demande. Le script crée automatiquement les dossiers et les deux questionnaires fictifs.
5. Pour le test de génération, ajouter la propriété `GEMINI_API_KEY` dans ce projet de test. Coller la clé uniquement dans les propriétés du script.
6. Dans ce même projet, choisir **Déployer → Nouveau déploiement → Application Web**. Sélectionner **Exécuter en tant que moi** et **Toute personne** pour l’accès, si ton compte propose cette option. Ouvrir l’URL qui se termine par `/exec`. Cette URL est celle du test et s’ouvre directement sur ordinateur et téléphone. Si le compte ne propose pas l’accès sans connexion Google, le test du parcours sans compte Google reste bloqué sur ce compte.

```powershell
$octetsSession = New-Object byte[] 32
$aleatoireSession = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$aleatoireSession.GetBytes($octetsSession)
$aleatoireSession.Dispose()
([BitConverter]::ToString($octetsSession).Replace('-', '').ToLowerInvariant()) | Set-Clipboard
```

## Parcours à essayer

1. Saisir le code de test. Ouvrir le questionnaire **Fractions**, le terminer, puis ouvrir **Géographie**.
2. Fermer Firefox Android en mode normal, puis rouvrir l’URL avec les réglages Family Link habituels. Les questionnaires doivent s’afficher sans ressaisie si Firefox conserve le stockage du site.
3. Appuyer sur **Se déconnecter**, puis rouvrir la page. Le code doit être demandé.
4. Facultatif, pour tester la révocation globale. Se reconnecter dans deux navigateurs. Dans les propriétés du projet, ajouter `NOUVEAU_CODE_ACCES` avec un autre code de test. Depuis l’éditeur, exécuter **changerCodeTest** avec le compte propriétaire. Recharger les deux pages. Elles doivent demander le nouveau code.

## Tester plusieurs photos

1. Télécharger les images fictives [fractions-1.jpg](photos-fictives/fractions-1.jpg), [fractions-2.jpg](photos-fictives/fractions-2.jpg) et [volcans-1.jpg](photos-fictives/volcans-1.jpg).
2. Sur le téléphone, sélectionner les deux pages de fractions, puis appuyer sur **Générer le questionnaire**. Vérifier le compteur d’envoi, puis le titre proposé. Modifier le titre ou le conserver, puis appuyer sur **Enregistrer le questionnaire**. Vérifier que le questionnaire apparaît alors dans **Mes questionnaires**. Rechercher une question sur la simplification et une sur l’addition pour vérifier que les deux pages ont été prises en compte.
3. Dans Drive, ouvrir le dossier **Révis’Facile — Test multiphoto**. Sous **Archives**, vérifier que le dossier portant le titre du nouveau cours contient les deux images et que le dossier **Questionnaires fictifs** contient un seul nouveau fichier JSON.
4. Pour vérifier l’isolation, lancer un autre lot avec la page sur les volcans depuis un second navigateur ou appareil. Vérifier que ses questions et son dossier d’archives concernent uniquement les volcans.
5. Pour tester la reprise, couper le réseau pendant un envoi. Vérifier qu’un message s’affiche, que les photos restent sélectionnées et que le bouton **Réessayer** est disponible. Rétablir le réseau, puis appuyer sur **Réessayer**. Refaire l’essai pendant la génération pour vérifier qu’un retour tardif du serveur ne crée pas de doublon. Si la page a été fermée et que certaines photos manquent, resélectionner les mêmes fichiers dans le même ordre. Vérifier qu’un seul questionnaire est ajouté après enregistrement. Refaire l’essai en coupant le réseau pendant l’enregistrement du titre. La nouvelle tentative doit conserver le titre saisi et reprendre le même lot.

6. Dans **Mes questionnaires**, appuyer sur **Renommer**, puis enregistrer un autre titre. Vérifier que le titre affiché et celui du dossier d’archives changent, que les questions et les photos sont toujours présentes et qu’aucun fichier JSON supplémentaire n’apparaît.

## Tester la mise à la corbeille

1. Dans **Mes questionnaires**, appuyer sur **Supprimer** à côté de **Renommer**. Vérifier que la confirmation affiche le bon titre. Appuyer sur **Annuler** et vérifier que le questionnaire est toujours visible.
2. Répéter et confirmer. Le questionnaire doit disparaître de la liste. Dans la corbeille Drive du compte qui a installé le kit, vérifier que le JSON et le dossier d’archives sont présents.
3. Restaurer **les deux éléments** depuis la corbeille Drive. Actualiser **Mes questionnaires**, ouvrir le questionnaire restauré et vérifier que les photos sont toujours présentes dans le dossier d’archives.
4. Refaire l’essai avec le questionnaire fictif **Géographie**, créé sans dossier d’archives. Seul son JSON doit aller dans la corbeille.
5. Pour vérifier la reprise, couper le réseau pendant la confirmation sur un questionnaire fictif. Réactiver le réseau, confirmer de nouveau si le formulaire est toujours visible, puis vérifier la liste et la corbeille.

La page d’essai est hébergée par Apps Script. Elle permet de tester la sélection, la compression, les sessions, Gemini et Drive sur Firefox Android et sur ordinateur. La communication depuis le domaine GitHub Pages reste à valider séparément. Si une exécution est interrompue brutalement, son lot peut rester réservé jusqu’à dix minutes avant de pouvoir être repris.

Les contrôles locaux utilisent seulement les images fictives et des simulations de Drive, Gemini et du navigateur. Depuis la racine du dépôt, exécuter `node kit-test/tests-lots.cjs`.


## Étape 2 bis — Vérifier l’analyse pédagogique enrichie

1. Dans le projet **Révis’Facile – TEST** du compte secondaire, remplacer uniquement `Code.gs` et `Index.html` par les fichiers de ce dossier. Ne pas relancer `installerTest`. Conserver toutes les propriétés existantes.
2. Enregistrer, puis dans **Déployer → Gérer les déploiements**, modifier le déploiement TEST utilisé par la préproduction (crayon, **Nouvelle version**, Déployer). Conserver la même URL `/exec`.
3. Sur ordinateur, ouvrir directement l’URL `/exec` TEST (pas le site GitHub Pages). Se connecter avec le code familial de test. Déplier **Test — Analyse pédagogique des cours**, puis cliquer sur **Afficher les cours archivés**.
4. Choisir le cours des volcans déjà archivé ; cliquer sur **Actualiser l’analyse**. Un succès indique le nombre de connaissances et d'essentielles. Réessayer si le serveur est encore en cours ; ne pas créer un nouveau quiz pour cet essai. Procéder ensuite de même avec le cours sur l’Islam. Un cours dont le quiz a été supprimé reste réanalysable tant que ses sources archivées sont présentes.
5. Pour chaque cours, dans Drive, vérifier le dossier `Archives/Cours Révis'Facile/Cours_<id>`. Télécharger le fichier `Analyse_<id>.json` actualisé (schéma 3). Les précédentes versions restent conservées sous `Analyse_<id>_schema1.bak.json`, `Analyse_<id>_schema2.bak.json` ou `Analyse_<id>_schema3.bak.json` selon leur version. Le manifeste pointe vers l’analyse de schéma 3 avec le même identifiant Drive. Les photos et quiz existants restent en place.
6. Comparer les analyses avec les sources : connaissances distinctes, références aux photos, couverture de toutes les parties, exactitude, importance et incertitudes. Le test doit porter sur la lecture réelle de Gemini ; les tests automatisés ne garantissent pas la qualité de son interprétation.

Le panneau est accessible dans la page intégrée au serveur TEST et temporairement sur le lien de diagnostic de préproduction (`application.html?analyse=1`) ; il n’apparaît pas dans l’écran habituel de l’application Android. L’interface de révision, le nombre de questions actuel et le mode de correction ne sont pas refondus lors de cette étape. La préproduction existante peut continuer à utiliser son URL et sa session. Le dépôt de préproduction n’a pas à être republié pour cet essai.

Tests locaux : `node kit-test/tests-lots.cjs` (serveur de production simulé), `TEST_SERVEUR_KIT=1 node kit-test/tests-lots.cjs` (serveur TEST simulé), `node preproduction/tests-configuration.cjs`.


### Étape 2 bis — inventaire (schéma 3)

L'analyse v3 inventorie les blocs de chaque photo avant tout regroupement. Le serveur construit les notions à partir de toutes les entrées, regroupe uniquement les énoncés identiques (espaces, casse et point final ignorés), conserve les références de chaque occurrence, et compte les connaissances. Les cibles de questions sont des repères de granularité et ne constituent pas encore la banque de questions.

Tester en premier le cours dense déjà archivé. Un cours actuellement en schéma 2 doit proposer « Actualiser l’analyse » et passer en schéma 3 sans rescanner. Vérifier le nombre de connaissances, mais surtout les omissions relevées lors du premier test : distinctions entre faits, listes d'éléments à connaître, légendes exploitables, fonctions des lieux et dernière partie du chapitre. Tester également une leçon courte, pour vérifier qu'aucun volume artificiel n'est imposé. L'analyse v1/v2 reste lisible et une mise à jour réussie préserve le fichier précédent. Aucun changement de quiz existant.

La simulation d'un inventaire de 25 unités prouve l'absence de limite de regroupement et de rappel Gemini pour une analyse déjà créée. Elle ne prouve pas l'exhaustivité de l'OCR ni la qualité pédagogique du résultat réel. Une requête Gemini est effectuée par photo (hors retries sur erreur transitoire). Chaque photo validée est sauvegardée dans un fichier de reprise lié à sa position et à son empreinte ; après une coupure, seules les photos manquantes sont analysées. Les fichiers de reprise sont placés à la corbeille après l'enregistrement de l'analyse finale. Vérifier `methode: photo-par-photo-v1` dans le JSON final. Une analyse v3 historique sans cette méthode peut être actualisée par le bouton « Vérifier l'enregistrement ». Le service applique ses quotas existants ; si le délai est atteint, réessayer sans rescanner. L'interface et l'APK restent inchangés.

## Étape 3 — Banque initiale de questions

1. Dans **Révis’Facile – TEST**, remplacer le fichier `Code.gs` du kit et enregistrer. Pour tester la page intégrée à Apps Script (facultatif), remplacer également `Index.html` du kit. Ne pas exécuter `installerTest`. Mettre à jour le déploiement TEST existant (nouvelle version, même URL).
2. Sur la préproduction, ouvrir `application.html?analyse=1`, actualiser la page, déplier **Test — Analyse pédagogique des cours**, puis **Afficher les cours archivés**. Utiliser **Créer / compléter la banque** sur le cours des volcans. Il doit avoir une analyse v3 photo-par-photo validée.
3. Trois connaissances essentielles textuelles donnent six questions (trois guidées, trois autonomes). Vérifier que la banque est enregistrée, puis cliquer sur **Vérifier la banque** : aucun nouvel appel Gemini ne doit être nécessaire. Les anciennes questions et leurs quiz restent inchangés.
4. Tester ensuite la séquence dense sur l’Islam. Si les 30 connaissances (25 essentielles) sont toutes interrogeables sans document, la banque vise 55 questions réutilisables, pas une séance de 55 questions. Le panneau précise les exclusions visuelles et l’avancement. Si un lot échoue ou une coupure intervient, utiliser **Compléter la banque**. Pas de nouveau scan.
5. Télécharger `Banque_<coursId>_<empreinte>.json` depuis le dossier d’archives du cours. Contrôler les connaissances couvertes, l’exactitude des réponses, les variantes acceptées, les explications, les distracteurs et la diversité des opérations et difficultés. Les tests de structure ne remplacent pas cette vérification pédagogique.

La banque est distincte des quiz. Les modes de révision ne l’utilisent pas encore. Les quotas Gemini gratuits peuvent nécessiter une reprise. La mise à jour de la préproduction se construit avec `python preproduction/preparer.py` ; le panneau est masqué sans le paramètre explicite `analyse=1`.

## Étape 3 bis — Banque améliorée v2

1. Dans **Révis’Facile – TEST**, remplacer uniquement `Code.gs` du kit et mettre à jour le déploiement TEST existant sans modifier son URL. Ne pas exécuter `installerTest`. La préproduction est mise à jour séparément ; si on utilise directement la page intégrée Apps Script, mettre aussi à jour son `Index.html`.
2. Ouvrir le lien de diagnostic préproduction `application.html?analyse=1`, actualiser et ouvrir **Test — Analyse pédagogique des cours**. Sélectionner **Afficher les cours archivés**. Cliquer sur **Créer / compléter la banque améliorée** pour le cours des volcans. La v2 doit conserver les six objectifs initiaux (si trois connaissances textuelles essentielles), sans imposer de synthèse artificielle.
3. Refaire le test sur la séquence dense. La banque v2 doit toujours avoir 55 questions si les 30 connaissances précédentes restent toutes interrogeables sans document. Le panneau affiche les niveaux, les restitutions structurées, la compréhension/application et les mises en relation. En cas d'interruption, **Compléter la banque** reprend les objectifs non enregistrés. La validation structurelle peut rejeter un lot ; en TEST, un diagnostic privé est enregistré dans `Diagnostic_Banque_Questions_v2.json`.
4. Dans Drive, vérifier que les deux banques existent : l'ancienne sans suffixe, et la nouvelle avec suffixe `_v2.json`. L'ancienne reste intacte ; le lien du manifeste bascule vers la v2 seulement lorsqu'elle est complète si une ancienne banque complète était déjà active. Les quiz et photos restent inchangés.
5. Télécharger la banque v2 pour vérifier la qualité réelle des consignes, des listes et réponses complètes, des relations entre faits, de la difficulté et des distracteurs. Le nombre de questions seul ne suffit pas.

Les tests locaux utilisent des données fictives. Ils vérifient le maintien de la v1, les reprises, la couverture et les rejets structurels, pas une validation réelle de la pédagogie de Gemini. Les tests de préproduction se lancent après génération de l'archive (`python preproduction/preparer.py`) et extraction de `application.html` dans un emplacement temporaire : `TEST_PREPRODUCTION_HTML=/chemin/application.html node kit-test/tests-lots.cjs` (et `TEST_SERVEUR_KIT=1` pour la variante serveur TEST).

### Robustesse du format Gemini

Après les essais sur les volcans, le format de réponse accepte l'objet `{"questions":[...]}`, un tableau de questions ou une question unique. Les virgules finales hors des chaînes et les blocs JSON entourés de marques de code sont normalisés sans inventer ni compléter de contenu. Si le JSON demeure illisible, une seule relance de format est tentée dans la limite de trois appels HTTP par lot. Toutes les questions restent soumises aux mêmes contrôles et les lots déjà enregistrés restent intacts. Cette correction ne change ni le schéma v2, ni le nom des banques, ni la préproduction. Reprendre directement la banque incomplète après déploiement du nouveau `Code.gs`.

## Étape 4 — Tester les trois modes de révision

Dans le projet TEST existant, remplacer uniquement `Code.gs` par `kit-test/Code.gs` de la version de développement et enregistrer. Mettre à jour le déploiement TEST existant avec une nouvelle version (ne pas lancer `installerTest`). Le site de préproduction utilise le serveur TEST déjà mémorisé. Si tu utilises directement la page intégrée Apps Script, mettre aussi à jour `Index.html` du kit avant de déployer.

1. Ouvrir la préproduction, puis **Mes cours à réviser → Afficher mes cours**. Choisir le cours des volcans dont la banque v2 est complète.
2. Essayer **Découverte** : une petite série de questions guidées, sans les six questions de la banque entière. Utiliser **Retour** à la fin.
3. Essayer **Entraînement** : questions guidées puis écrites. Répondre volontairement faux à une question, lire la correction et vérifier qu'une variante différente est proposée à la fin si disponible. Vérifier le score séparé des reprises.
4. Essayer **Avant l’évaluation** sur le cours dense (banque de 55 questions) : au plus 20 questions, davantage de réponses écrites et des tâches de compréhension si disponibles. Le résultat indique la couverture, pas une maîtrise certifiée de tout le cours.
5. Pour une liste, vérifier une réponse complète dans un ordre différent puis une réponse partielle sur une autre séance. Tester une coupure Internet pendant une correction écrite nécessitant le serveur.
6. Revenir aux modes et relancer : des questions sont renouvelées dans la limite de la banque. Vérifier que les questionnaires historiques s'ouvrent encore.

Les cours sans banque complète sont indiqués « Banque de questions à préparer ». En TEST, la préparation reste accessible dans le diagnostic pédagogique (`?analyse=1`). Les séries ne nécessitent ni nouveau scan ni génération IA ; les corrections sémantiques peuvent appeler Gemini. Aucun score n'est encore sauvegardé.


### Vérifier le correctif des réponses partielles (Étape 4 bis)

Après mise à jour du Code.gs TEST (et de l'Index.html uniquement pour la page intégrée Apps Script), conserver le même déploiement. Dans le parcours Entraînement ou Avant l'évaluation sur les volcans, à la question sur la position du magma et de la lave :
- Réponse « le magma est sous terre » : affichage attendu « Réponse partiellement correcte ! », avec la position du magma reconnue et celle de la lave à compléter.
- À la prochaine occurrence, réponse « le magma est sous terre et la lave à la surface » : elle doit être acceptée même si elle n'utilise pas mot pour mot la référence.
- Une réponse inversant les deux positions doit rester incorrecte. Un échec de correction réseau/IA doit laisser la réponse modifiable, sans perte de point.
- Le score compte les réponses entièrement correctes, les reprises restent séparées.

Les anciens quiz conservent leur mécanisme de correction. La banque v2 n'est pas à refaire.


## Étape 5 — Tester les résultats sauvegardés et le suivi

Dans **Révis’Facile – TEST**, remplacer le contenu de `Code.gs` par celui de `kit-test/Code.gs` et enregistrer. Mettre à jour le déploiement TEST existant avec une nouvelle version ; garder son URL et ses propriétés. Ne pas exécuter `installerTest`. L'interface préproduction est mise à jour séparément ; pour utiliser la page hébergée par Apps Script, remplacer aussi `Index.html` du kit.

1. Actualiser la préproduction. Dans **Mes cours à réviser**, ouvrir les volcans et choisir Entraînement. Vérifier la zone de progression (aucune séance si c'est le premier essai depuis cette mise à jour).
2. Faire une séance entière, avec une erreur volontaire, une correction écrite partielle et les questions de reprise proposées. Après le dernier « Vérifier », attendre « Résultat enregistré ». Le score initial ne change pas en fonction des reprises.
3. Revenir au cours : contrôler l'historique et les quatre catégories. Fermer puis rouvrir l'application ; la séance doit toujours apparaître. Vérifier aussi depuis un autre appareil déjà connecté au même serveur TEST.
4. Dans Drive, vérifier le dossier `Tentatives` de ce cours : un seul nouveau fichier `Tentative_<id>.json`. Les quiz et la banque sont inchangés.
5. Pour tester la reprise, utiliser une séance de Découverte et couper le Wi-Fi et les données mobiles avant de valider la dernière question guidée. Terminer la séance : le score s'affiche et la sauvegarde est signalée en attente. Rétablir la connexion, attendre (ou appuyer sur Réessayer). Vérifier que le résultat apparaît une seule fois, même après réouverture. Si le stockage local est effacé avant la confirmation, une sauvegarde encore non envoyée peut être perdue.
6. Essayer de nouveau une séance avec des réponses écrites correctes, vérifier les réussites en autonomie ; une réponse juste immédiatement après une correction reste à consolider. Une séance abandonnée avant la dernière réponse ne doit pas compter.

Les simulations vérifient en plus les signatures, les scores recalculés, les erreurs avant et après écriture Drive, la reprise après rechargement et la séparation des anciennes analyses. Aucune donnée réelle ni IA réelle n'est utilisée par ces tests.


## Étape 6 — Tester l'entraînement personnalisé

Mettre à jour uniquement le `Code.gs` du projet TEST existant depuis `kit-test/Code.gs` et déployer une nouvelle version sur la même URL, sans réinstaller le kit. L'interface préproduction est mise à jour séparément ; le `Index.html` du kit n'est nécessaire que si l'on utilise la page directement hébergée par Apps Script.

1. Revenir aux volcans, qui ont déjà des résultats sauvegardés. Si les trois connaissances sont à consolider, ouvrir **Entraînement** : la composition doit indiquer « 3 à consolider », avec des questions écrites si les trois variantes autonomes sont compatibles. Ne pas rescanner la leçon.
2. Répondre aux questions sans consulter le cours et enregistrer. Les bonnes réponses écrites hors reprise doivent apparaître comme réussies en autonomie. Si une réponse est erronée et sa reprise échoue aussi, elle reste à revoir ; si la reprise réussit, elle reste à consolider.
3. Revenir à l'entraînement. Vérifier la priorité des connaissances encore à revoir ou consolider, puis les rappels. Après réussite autonome de tout le petit cours, un entraînement de rappel reste possible.
4. Sur une séquence longue disposant déjà de résultats divers, vérifier la composition : au plus douze cibles initiales, priorité aux erreurs puis consolidations puis connaissances nouvelles ; au plus trois rappels si d'autres connaissances restent à travailler. La sélection respecte les contraintes de compatibilité de la banque et peut donc être plus courte.
5. Les modes Découverte et Avant l'évaluation conservent leur sélection générale. Les anciens questionnaires restent lisibles. Vérifier la persistance des scores et l'absence de doublons.

Les tests automatisés couvrent le passage d'une reprise réussie à une restitution autonome, la hiérarchie des états, les formats absents, les rappels limités, l'absence d'historique et l'indépendance des deux autres modes. Les essais réels restent nécessaires pour juger la pertinence des questions.


## Étape 6 bis — Tester l'accueil unifié et la préparation automatique

Remplacer le Code.gs du projet TEST existant par celui de ce kit, enregistrer puis mettre à jour le déploiement existant avec une nouvelle version (garder l'URL). Ne pas lancer installerTest. Pour la préproduction GitHub Pages et l'APK, seule la nouvelle page application.html doit être publiée ; pour la page intégrée Apps Script, remplacer aussi Index.html du kit.

1. Actualiser le site de préproduction : « Mes cours » affiche les cours existants, sans liste de quiz en double. Les anciens quiz indépendants figurent dans « Anciens questionnaires », si présents.
2. Appuyer sur un cours prêt : les trois modes et les résultats précédents sont accessibles. Revenir à l'accueil.
3. Déplier « Ajouter un cours », choisir une ou deux photos fictives, créer le cours, corriger si besoin le titre, puis « Enregistrer et préparer les questions ». Vérifier l'apparition du cours et la préparation automatique de sa banque, sans diagnostic ni création de quiz historique. Garder la page ouverte.
4. Si la préparation est interrompue (réseau, quota ou fermeture), rouvrir l'application après rétablissement du réseau, puis appuyer sur le cours non prêt. Vérifier la reprise sans nouveau scan et sans doublon du cours. Les questions déjà validées doivent être conservées.
5. Ouvrir le nouveau cours lorsqu'il est prêt, faire une séance et vérifier le suivi après réouverture.
6. Renommer ce cours fictif : son historique doit rester intact. Puis tester la suppression (annuler d'abord, puis confirmer uniquement pour ce cours jetable). Vérifier que le dossier de cours et les éventuels quiz liés sont dans la corbeille Drive et que les autres cours sont intacts. Pour restaurer un cours supprimé, restaurer le dossier ainsi que ses éventuels fichiers de quiz liés depuis Drive.

La préparation automatique dépend du réseau, des quotas de Gemini et de la page ouverte. Si aucun cours n'a été validé dans ce nouveau parcours, ne pas supprimer un ancien cours pour effectuer le test.


## Étape 7 — Tester le moteur des récompenses

Copier kit-test/Code.gs dans le projet TEST existant et mettre à jour le même déploiement, sans exécuter installerTest. La préproduction reçoit application.html ; la page intégrée Apps Script nécessite aussi kit-test/Index.html. L'APK garde son URL et ses données.

1. Actualiser la préproduction. L'accueil doit afficher 0 goutte au lancement de l'étape (les anciennes séances ne donnent pas de crédit rétroactif). Ouvrir Ma collection : trois éléments gratuits de départ et les autres verrouillés avec leurs paliers.
2. Sur un cours court, terminer Découverte. Attendre « Résultat enregistré » et vérifier 5 gouttes + une par bonne réponse initiale. Revenir à l'accueil. Refaire le même mode pour ce même cours dans la journée : pas de nouveau gain de séance, même si le résultat est correctement sauvegardé.
3. Faire Entraînement puis Avant l'évaluation : vérifier les reprises réussies et le bonus de 3 gouttes par première réussite autonome nouvelle, distinct de la note. À partir de 20 gouttes, la chouette se débloque et peut être choisie. À 35 gouttes, choisir la potion ; à 50, la bibliothèque change la couleur de fond. Les choix ne diminuent pas le solde. Les illustrations détaillées restent pour la refonte graphique.
4. Fermer puis rouvrir l'application sur un appareil déjà connecté ; vérifier le total, les éléments débloqués et les choix sur l'ordinateur puis le téléphone. Essayer de choisir un élément avant son palier : aucun déblocage possible.
5. Pour tester une coupure, terminer une nouvelle séance guidée pendant une interruption réseau. Vérifier que la récompense n'est annoncée qu'après la sauvegarde réussie, et qu'elle n'est créditée qu'une fois après le retour de la connexion.
6. Renommer puis supprimer uniquement un cours fictif dont les résultats ont été sauvegardés. Les gouttes et la collection doivent rester intactes. Dans Archives, vérifier la présence de Collection_RevisFacile.json à côté du dossier des cours. Ne pas modifier ce fichier ni la propriété COLLECTION_FICHIER_ID.

La confirmation de l'enregistrement de la tentative et celle des gouttes sont liées. Si une écriture du registre échoue, l'application demande une reprise du même enregistrement sans gonfler les gains. Les essais simulés n'utilisent ni Drive réel ni Gemini.


## Étape 8 — Vérifier la présentation

La préproduction reçoit application.html, les illustrations/ WebP, la page de configuration et le manifeste turquoise. Le Code.gs de l'étape 7 reste inchangé ; ni nouveau déploiement Apps Script ni nouvel APK pour le site préproduction. Si l'on utilise directement la page intégrée Apps Script, son Index.html doit être actualisé séparément et charge les illustrations HTTPS de la préproduction.

Une simple visite suffit pour le premier contrôle : ouvrir le site ou l'APK, naviguer entre Mes cours, Ajouter et Collection, ouvrir un cours existant et revenir. Le décor et le compagnon choisis doivent être présents, les cours prêts sans compteur et les actions de gestion derrière les trois points. Vérifier la lisibilité à la taille du téléphone. Les tests fonctionnels simulés sont à nouveau réussis ; le rendu Chromium local n'a pas pu être capturé. Aucun nouveau questionnaire à créer pour cette vérification de présentation.
