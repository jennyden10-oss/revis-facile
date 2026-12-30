# Cahier des charges — Révis'Facile

## Étape 2 bis — Analyse détaillée des cours

**Statut : validée sur les deux cours réels de TEST.** Volcans : 3 connaissances essentielles. Islam (quatre pages) : 30 connaissances, dont 25 essentielles. La matière peut être absente du résultat et des connaissances secondaires peuvent manquer ; les essais ne garantissent pas une lecture parfaite de tous les cours.

- Analyser chaque page et chaque partie visible, y compris les informations portées par des documents visuels.
- Décomposer les notions en connaissances élémentaires avec identifiant, importance, indice source et numéro de photo. Ne pas traiter des connaissances absentes ou illisibles.
- Distinguer mémorisation, compréhension, application et nécessité d’un support visuel.
- Enregistrer la couverture page par page, les incertitudes et le nombre de connaissances distinctes et essentielles. L’estimation des variantes possibles n’est ni le nombre de questions d’une séance ni un objectif obligatoire.
- Conserver les analyses de schémas 1 et 2 et les anciens questionnaires. Dans la page intégrée au serveur TEST, actualiser volontairement un seul cours archivé à la fois, sans nouveau scan : sauvegarder la version précédente, mettre à jour le manifeste, ne modifier ni les photos ni les questionnaires. La répétition d’une opération terminée ne rappelle pas Gemini.
- La validation du JSON vérifie la cohérence structurelle et les références aux pages, pas l’exactitude du contenu lu par Gemini. Vérifier les analyses de la leçon courte sur les volcans et de la séquence dense sur l’Islam avant l’étape 3.

### Affinement suite au premier essai réel

Le schéma 3 conserve un inventaire par bloc de chaque photo. Chaque entrée a une question et une réponse cibles de granularité. Le serveur construit lui-même les connaissances à partir de cet inventaire et ne fusionne que les énoncés textuellement identiques, en conservant toutes les sources. Ce n'est pas encore la génération de la banque de questions. Une requête Gemini par photo, avec un résultat de reprise sauvegardé après chaque photo validée. Les identifiants, les numéros physiques des photos et les regroupements sont calculés par le serveur. Les variantes de format non pédagogiques sont normalisées, sans inventer une preuve ou une connaissance. Aucun modèle payant activé, aucune migration massive. Les quotas Gemini et les délais peuvent imposer une reprise. Le schéma reste 3, avec la méthode `photo-par-photo-v1` ; une ancienne analyse v3 sans cette méthode reste consultable et peut être actualisée volontairement. Vérifier à nouveau le cours dense et le cours court avant de poursuivre : la couverture structurelle ne garantit pas la couverture pédagogique.

## Étape 3 V2 — Banque de questions

**Statut : étape 3 validée techniquement en TEST.** Volcans : 6 questions sur 3 connaissances essentielles. Séquence dense : 55 questions, couverture des 30 connaissances recensées et deux formats pour les 25 essentielles. Audit pédagogique : 52 questions de mémorisation, 3 de compréhension déclarée, seulement des niveaux 1 et 2 ; des listes incomplètement interrogées et des réponses dévoilées. L'étape 3 bis corrige ces limites.

### Finalité

La banque de questions doit permettre de créer progressivement plusieurs entraînements utiles à partir d'un même cours analysé, sans imposer à l'élève de répondre à toutes les questions au cours d'une seule séance.

### Couverture et traçabilité des connaissances

- Couvrir toutes les connaissances essentielles réellement présentes dans le cours.
- Associer chaque question à une ou plusieurs connaissances élémentaires identifiées dans l'analyse pédagogique du cours.
- Ne jamais inventer une connaissance absente, incertaine ou illisible dans les documents source.
- Prévoir, pour une même connaissance, plusieurs formulations et plusieurs niveaux de difficulté lorsque cela est pertinent.
- Adapter la couverture, les formulations et la difficulté à la matière enseignée et au contenu réel du cours.

### Diversité des apprentissages

- Distinguer explicitement les questions de mémorisation de celles qui évaluent la compréhension ou l'application.
- Varier les opérations intellectuelles mobilisées : reconnaître, mémoriser, restituer, expliquer, comparer et appliquer.
- Ne pas confondre la variété des formats de questions avec la variété des apprentissages évalués.
- Prévoir des questions de restitution autonome ainsi que des questions qui demandent plusieurs éléments de réponse.

### Qualité et cohérence des séries

- Construire des distracteurs plausibles pour les QCM, fondés autant que possible sur les confusions possibles entre les connaissances du cours.
- Éviter les mauvaises réponses manifestement absurdes.
- Équilibrer la position des bonnes réponses dans les QCM.
- Éviter les questions redondantes dans une même série, sauf lorsqu'une reprise pédagogique ciblée est nécessaire après une erreur.
- Vérifier qu'une question ne fournit pas involontairement la réponse à une autre question de la même série.

### Correction et enrichissement progressif

- Enregistrer les éléments attendus de chaque réponse afin de permettre une correction précise, y compris lorsqu'une réponse est partiellement juste.
- Enrichir la banque progressivement : la quantité de questions disponible ne doit pas obliger l'élève à tout traiter en une fois.

### Mise en œuvre initiale

- Une variante guidée et une variante autonome pour chaque connaissance essentielle interrogeable sans document, une question pour chaque connaissance complémentaire interrogeable. Les connaissances nécessitant un document sont signalées, non transformées en questions impossibles sans le cours.
- Génération depuis l’analyse photo par photo enregistrée, sans rescanner ni renvoyer les photos. Jusqu’à cinq connaissances par appel Gemini ; six petits lots au maximum par clic. Seuls les objectifs manquants sont demandés à la reprise.
- Banque JSON versionnée dans le dossier du cours, nommée selon l’identifiant du cours et l’empreinte de l’analyse. Les banques associées aux analyses précédentes sont conservées. Les quiz existants restent inchangés.
- Panneau de diagnostic en TEST et préproduction explicite, invisible dans l’application ordinaire. Couverture, types et validation structurelle ; la qualité des questions, réponses et distracteurs reste à vérifier sur de vraies banques.

### Hors périmètre de cette étape

Les séances de découverte, d’entraînement et d’évaluation, le choix des séries sans redondances, les reprises ciblées, la correction partielle, le suivi des acquis et les récompenses ne sont pas encore implémentés. La banque initiale ne constitue pas un questionnaire à faire intégralement. L’interface de révision ordinaire reste inchangée.


## Étape 3 bis — Qualité pédagogique de la banque

**Statut : validée sur les vraies banques TEST des volcans (6 questions) et de l’Islam (55 questions).** L’audit a relevé une amélioration de la restitution et de la compréhension, mais encore quelques questions ambiguës, des variantes partielles et peu de diversité des formats. L’étape 4 ajoute des contrôles de sélection et de correction ; elle ne prétend pas résoudre toutes les limites de la banque.

- Conserver le même budget : deux formats par connaissance essentielle textuelle et un par connaissance complémentaire. Aucun objectif chiffré artificiel de niveau 3 sur un cours court.
- Programmer les restitutions complètes de listes identifiées (nombre explicitement indiqué dans la cible de l'analyse, ou énumération claire en plusieurs items). Une réponse partielle ne peut pas figurer parmi les formulations complètes ; les variantes de chaque élément sont conservées. Les questions qui dévoilent un élément de réponse sont rejetées.
- Réserver certaines questions autonomes à la compréhension lorsque la source s'y prête, et, pour une séquence étoffée, à la mise en relation de connaissances distinctes d'une même notion. La connaissance d'appui peut être dans un autre lot, sans être à nouveau une cible générée. Au plus cinq cibles à produire par appel et deux appuis par objectif de liaison.
- Distinguer reconnaître, restituer, expliquer, comparer, ordonner, relier et appliquer. Le serveur calcule l'opération et la difficulté à partir de la démarche et du nombre d'éléments ou de connaissances réellement référencées. Les contrôles vérifient la forme et les liens, pas la pertinence intellectuelle réelle de chaque question. L'application doit reposer sur une règle enseignée, non sur un fait inventé.
- Exiger des distracteurs plausibles, des exemples et formulations équivalentes, des explications courtes et utiles. Le choix des questions d'une séance, la correction sémantique et la correction partielle restent des travaux ultérieurs.
- Nouvelle banque `Banque_<coursId>_<empreinte>_v2.json` : la v1 reste conservée, son lien actif est maintenu jusqu'à la fin d'une v2 complète. Aucun rescan, aucune réanalyse automatique, aucun remplacement des quiz existants. La génération se poursuit de lot en lot avec reprise des objectifs manquants.
- La préproduction affiche explicitement le schéma de banque, les niveaux, les restitutions structurées et les questions de compréhension/mise en relation. Un test réel est nécessaire pour confirmer que les choix de listes, relations, difficulté et réponses acceptées sont pédagogiquement pertinents. Le profil de l'analyse ne garantit ni l'exhaustivité de sa lecture ni la justesse de Gemini. Aucun changement de modèle ni de facturation.

Les modes de séance progressifs, la persistance des résultats, les révisions ciblées et la collection de récompenses restent à développer après validation.

### Robustesse des retours Gemini

Sur le premier test de banque v2, Gemini a produit un JSON illisible puis une question présentée dans un tableau sans objet englobant. Le parseur accepte ces variantes structurales (objet, tableau, question unique), retire uniquement les virgules finales hors chaînes et les marques de bloc JSON, et tente au plus une relance de format. Pas de relance au-delà du budget de trois appels HTTP par lot. La validation pédagogique reste identique ; pas de nouvelle version du fichier de banque ni de modification des questions existantes.

## Étape 4 — Parcours de révision à partir de la banque v2

**Statut : les trois parcours ont été validés par les essais réels en préproduction, y compris les reprises et le renouvellement des séries.** Le défaut de correction partielle constaté sur les volcans a été corrigé et testé en préproduction (étape 4 bis). Les banques v2 réelles (volcans et Islam) ont été validées comme base de travail. La sélection est indépendante de Gemini et ne crée ni nouveau quiz JSON ni nouvelles photos. La banque et les anciens quiz restent inchangés.

- Entrée « Mes cours à réviser » à partir des cours archivés. Seules les banques v2 complètes et associées à l'analyse actuelle permettent les trois modes. Les autres cours sont signalés comme non prêts ; leur banque peut encore être préparée dans le diagnostic TEST. L'automatisation de cette préparation dans le parcours d'ajout de cours est à traiter séparément.
- Découverte : priorité aux connaissances essentielles et formats guidés, 5 à 8 questions quand le cours le permet. Entraînement : 8 à 12 questions, d'abord guidées puis autonomes, difficulté progressive. Avant l'évaluation : 12 à 20, majorité de restitutions autonomes et priorité aux explications, mises en relation et réponses structurées quand elles existent. Les nombres sont des bornes indicatives, pas des minima à atteindre artificiellement ; un petit cours a moins de questions.
- Répartition entre notions, exclusion des connaissances déjà interrogées dans la série initiale (y compris les connaissances liées), détection simple de réponses dévoilées par une autre consigne. Rééquilibrage des choix QCM au sein de la série. Préférence pour des questions différentes lors d'une nouvelle séance du même mode tant que la page reste ouverte. Aucun antécédent durable à ce stade. Une série est un échantillon et ne garantit pas de couvrir l'intégralité du cours.
- Correction expliquée au fil des réponses. Les variantes reconnues sont corrigées sans IA ; la comparaison stricte des réponses à une liste accepte les éléments dans un ordre quelconque. Les variantes manifestement partielles d'une réponse structurée ne sont pas validées comme complètes. Si le sens n'est pas reconnu, le serveur utilise Gemini avec les éléments attendus et distingue une réponse partiellement juste. La limite existante de 30 corrections IA par heure est partagée avec les anciens quiz. Une panne ne pénalise pas l'élève.
- En mode Entraînement, jusqu'à trois questions de reprise distinctes sur des connaissances échouées sont proposées à la fin, si une variante existe. Le score initial reste séparé des reprises, qui ne procurent pas de points supplémentaires dans ce score. Pas de reprises longues ou systématiques en Découverte ni en Avant l'évaluation.
- Écrans distincts avec retour explicite, une question à la fois, sans consultation du cours. Les scores et réponses ne sont pas encore sauvegardés ; cela reste l'étape 5. Les anciennes suppressions ne suppriment pas les cours partagés. La suppression d'une séquence entière et la refonte turquoise complète avec collection restent des évolutions distinctes.
- Le filtrage est heuristique : il ne corrige pas toutes les ambiguïtés ou erreurs factuelles de la banque et ne crée pas de nouveaux formats absents de celle-ci. Les corrections sémantiques nécessitent encore un essai réel. Aucun changement de modèle ni de facturation.

### Étape 4 bis — Correction explicite des réponses partielles

Après un essai sur les volcans, la réponse correcte sur la position du magma, mais incomplète sur celle de la lave, avait été présentée comme fausse. Le correcteur des nouvelles séances évalue désormais chaque demande indépendamment sur la base de la question, des connaissances liées dans l'analyse, des références et de l'explication. Il reçoit des critères acquis, manquants ou incorrects, calcule le verdict et indique les éléments compris et ceux à compléter/corriger. Les citations qui justifient un élément acquis ou incorrect doivent provenir de la réponse saisie. Les listes explicites exigent le nombre demandé de critères, et les comparaisons ou demandes multiples contenant plusieurs éléments exigent au moins deux critères. Ces contrôles ne prouvent pas la justesse sémantique du jugement IA.

Les listes et réponses partielles reconnues localement donnent les mêmes détails sans appel IA. Pour un jugement sémantique, une seule requête Gemini (sortie JSON plus détaillée, plafond 1536 tokens au lieu de 256), sans réanalyse ni renvoi de photos, avec le même quota global. Un retour incomplet, contradictoire ou formellement invalide rend la correction indisponible sans pénaliser l'élève. Le score initial continue à compter les réponses entièrement correctes ; une reprise est proposée si disponible en entraînement. Pas de modification des anciennes banques, des quiz ni de leur correcteur historique. La réponse incomplète et la réponse complète reformulée ont été vérifiées en préproduction sur les volcans.


## Étape 5 — Résultats et progression persistants

**Statut : validée en préproduction sur les volcans.** Les essais réels ont confirmé le score initial et les reprises séparés, la progression et l'historique conservés après fermeture, puis l'enregistrement différé d'une séance de Découverte après rétablissement du Wi-Fi (deux séances distinctes, aucun doublon).

- À la validation de la dernière réponse d'une nouvelle séance, sauvegarder une tentative complète dans le sous-dossier `Tentatives` du cours (fichier `Tentative_<uuid>.json`). Conserver les réponses, identifiants de questions/connaissances, mode, empreinte d'analyse, date de commencement, date d'enregistrement et détail des corrections. Aucune modification du quiz historique, de la banque ni des sources.
- Le serveur signe le plan de séance et les corrections écrites rendues par le serveur. Il vérifie les identifiants, les reprises attendues et les preuves de correction, recalcule les choix et les réponses reconnues, et calcule le score sans croire un score fourni par le client. Les réponses partielles et les reprises sont dénombrées séparément. La sauvegarde ne sollicite pas Gemini.
- Écriture sous verrou avec identifiant unique. Une confirmation perdue ou un échec Drive entraîne une reprise de la même tentative ; un résultat déjà créé est renvoyé sans modification. Une tentative incomplète, un plan non signé ou une correction non vérifiable ne sont pas enregistrés.
- File d'envoi locale associée à l'adresse du serveur : une tentative complète reste en attente jusqu'à confirmation, reprise automatique à la reconnexion ou réouverture et reprise manuelle possible. Si le navigateur interdit ou efface son stockage, garder la page ouverte jusqu'à confirmation. Les séances interrompues avant leur dernière réponse ne sont pas reprises. Un plan non encore enregistré expire après 30 jours et n'est pas réutilisable après une modification de l'analyse.
- Dans le choix des modes, afficher le nombre de séances enregistrées, les dix dernières (date d'enregistrement, mode, score, partielles et reprises) et le suivi des connaissances textuelles essentielles. Quatre états : pas encore travaillées, à revoir (échec ou réponse partielle), à consolider (réussite guidée ou après correction), réussies en autonomie (réponse écrite complète hors reprise). Ne pas confondre ce dernier état avec une maîtrise durable ; une réussite ultérieure guidée ne l'efface pas, mais un nouvel échec remet la connaissance à revoir. Les connaissances d'appui ne reçoivent pas automatiquement le crédit de la principale.
- Les erreurs et réussites sont conservées sur le serveur et utilisables sur le téléphone après réouverture, y compris si la séance a été faite sur ordinateur. Une nouvelle série du même mode peut tenir compte de la dernière séance enregistrée. Les résultats d'analyses anciennes restent dans l'historique mais ne contribuent pas aux acquis de l'analyse courante. Les anciens quiz s'ouvrent comme avant, sans rétroactivité des scores.
- Pas de nouveaux appels IA pour conserver ou relire les résultats. Le calcul du suivi relit les tentatives du cours : à surveiller si l'historique devient très volumineux. Les séries ciblées sur les erreurs, les récompenses, l'affichage turquoise et la gestion complète de la séquence seront traités ultérieurement.


## Étape 6 — Entraînement adapté aux connaissances

**Statut : validée sur les essais réels en TEST.**

- Aucun nouveau mode ni bouton. L'entraînement exploite exclusivement les résultats des séances terminées et enregistrées pour l'analyse actuelle du cours. Sans historique pertinent, il conserve le choix progressif de questions de l'étape 4. La découverte et l'évaluation gardent leur sélection générale.
- Priorités de sélection par connaissance principale : à revoir, à consolider, pas encore travaillées, réussies en autonomie. Dans chaque priorité, favoriser les connaissances essentielles, celles travaillées le moins récemment puis le moins souvent. Une variante existante ne doit pas faire passer une connaissance moins prioritaire avant une autre simplement parce qu'elle est différente.
- À revoir : privilégier un format guidé pour reprendre appui. À consolider : privilégier la réponse autonome pour permettre de démontrer une réussite sans aide. Nouvelle connaissance : réutiliser l'équilibre guidé/écrit dans la limite des places disponibles. Rappel : privilégier la restitution. Accepter le format restant si le format souhaité n'existe pas ou est incompatible avec les questions retenues. Présenter les questions guidées avant les écrites, puis du niveau le plus simple au plus difficile.
- Garder au plus 12 questions initiales, sans répétition des connaissances liées ni consignes révélant les réponses. Si du travail reste à faire, au plus trois rappels de connaissances déjà réussies en autonomie ; la série est plus courte plutôt que remplie artificiellement. Si tout a été réussi en autonomie, faire un rappel de cinq questions au maximum. Seules les séries d'entraînement sont adaptées. Les reprises de fin de séance (maximum trois) et les scores non gonflés restent inchangés.
- Afficher la composition de la séance personnalisée (nombre de cibles à revoir, à consolider, à découvrir ou en rappel). Le nombre de cibles ainsi affiché correspond aux questions initiales, pas aux points attribués. Les connaissances d'appui ne bénéficient toujours pas automatiquement d'un crédit.
- Ne pas faire appel à Gemini pour sélectionner la série ; les corrections sémantiques de réponses écrites conservent le quota existant. Une séance comportant davantage d'écrits peut donc nécessiter davantage de corrections IA. Aucun changement de modèle, d'archives ou de structure des fichiers de tentatives. Une sauvegarde encore en attente ne peut pas influencer le choix serveur jusqu'à sa confirmation.
- La sélection est heuristique : des consignes incompatibles, les liens entre connaissances et les formats absents peuvent raccourcir la série ou empêcher une restitution autonome sur une cible. Aucun objectif de maîtrise durable n'est déduit d'un seul succès. Les récompenses et la refonte graphique restent à réaliser séparément.


## Étape 6 bis — Un seul parcours de révision et préparation automatique

- Accueil « Mes cours » : liste chargée dès la connexion, choix d'un cours pour accéder directement aux trois modes et à sa progression. Les cours prêts indiquent le nombre de questions disponibles ; les cours non prêts permettent de reprendre la préparation en appuyant sur leur titre.
- « Ajouter un cours » : sélectionner les photos, créer le cours, modifier si besoin le titre proposé après analyse, puis enregistrer et préparer les questions. Le cours et son analyse sont archivés avant de produire la banque v2, sans créer de questionnaire d'ancien format.
- La banque se prépare automatiquement, par lots successifs, tant que la page reste ouverte (maximum 30 lots par lancement). En cas de coupure, de limite Gemini ou d'absence de progression, le cours reste enregistré ; une nouvelle pression sur son titre reprend les objectifs manquants sans rescanner les pages. Une analyse ancienne peut être actualisée à cette occasion. Une banque vide ne permet pas de lancer une séance.
- Renommer le cours modifie uniquement le titre affiché. Supprimer demande une confirmation explicite et met à la corbeille le dossier du cours (sources, analyses, banques et tentatives) ainsi que les quiz liés. Le dossier et les fichiers liés sont restaurables séparément dans Drive. Aucun quiz historique n'est supprimé automatiquement.
- Les quiz historiques sans cours visible restent accessibles dans une rubrique repliable « Anciens questionnaires ». Les quiz liés à un cours visible ne doublonnent plus sa carte. Les données existantes sont conservées.
- Les modes de révision, le suivi, la correction et les sessions sont conservés. Aucun changement de modèle IA, de facturation, d'APK ou d'interface de production. La refonte graphique et les récompenses restent à venir.
- Validation simulée sur les deux transports et validation réelle en TEST confirmée : accueil, création automatique, révision, renommage, corbeille et reprise après coupure.


## Étape 7 — Gouttes, collection et personnalisation

- Récompenser une séance terminée et vérifiée côté serveur : 5 gouttes + 1 par réponse initiale entièrement correcte + 1 par reprise réussie. Ces trois gains ne sont accordés que lors de la première séance enregistrée du même cours et du même mode pour le jour civil Europe/Paris. Les séances suivantes restent libres et leurs résultats pédagogiques sont toujours sauvegardés.
- Bonus de 3 gouttes par première réussite autonome (réponse écrite complète hors reprise) d'une connaissance identifiée du cours, même au-delà du plafond quotidien. Pas de nouveau bonus après un échec puis une nouvelle réussite de la même connaissance. Le calcul repose sur l'identifiant stable de connaissance et de cours ; une réanalyse qui change les identifiants peut créer de nouveaux objectifs. Une réussite ne certifie pas une maîtrise durable.
- Aucune perte de gouttes, aucun achat, aucune durée limite, aucune récompense aléatoire. Ne pas rétrocréditer les tentatives enregistrées avant l'étape 7 : le suivi pédagogique existant est préservé. Les anciens questionnaires indépendants n'attribuent pas de gouttes.
- 16 éléments originaux répartis en compagnons, objets et lieux : un choix de départ par catégorie, puis déblocage cumulatif par paliers de 20 à 600 gouttes. Choisir un élément déjà débloqué ne coûte rien. Les choix sont indépendants et modifiables à tout moment. Première représentation : pictogrammes, noms et couleurs de fond pour les lieux ; les illustrations originales et la refonte graphique complète restent à réaliser.
- Profil familial dans Collection_RevisFacile.json, à la racine de DOSSIER_TRAITES, à l'extérieur des dossiers de cours. Le registre conserve des identifiants et les gains, pas les réponses, ni les photos, ni les titres. Total dérivé des gains, choix et révision serveur. Toutes les actions exigent une session valide ; aucun calcul de gain ni déblocage n'est accepté du client. Ne pas effacer ce registre ni changer la propriété COLLECTION_FICHIER_ID ; une disparition ou une ambiguïté est signalée au lieu de recommencer à zéro.
- Le serveur attribue le gain après écriture de la tentative, sous le même verrou. En cas d'échec ou d'accusé perdu, rejouer la tentative avec son identifiant ; le gain déjà enregistré est renvoyé sans duplication. Avant suppression d'un cours, créditer les éventuelles tentatives éligibles non créditées ; ne pas effacer une tentative non confirmée. La corbeille et le renommage ne retirent aucune récompense. L'interface affiche les gouttes uniquement après confirmation serveur. Les choix et gains sont partagés entre les appareils du même compte familial.
- Aucun appel IA supplémentaire, ni changement de facturation, ni réinstallation de l'APK. Registre unique relu lors des accès : adapté à cet usage familial, à surveiller si le nombre de séances devient très important.
- Tests simulés sur serveur de production et serveur TEST : réponses correctes et reprises vérifiées, bonus unique, plafond par jour, écriture interrompue avant/après sauvegarde, réouverture, choix non autorisés, disparition du registre, déblocage et choix dans les trois catégories, suppression et persistance sur plusieurs sessions. Validation réelle partielle : 8 gouttes en découverte, plafond quotidien, 17 gouttes en entraînement, chouette débloquée, total de 25 et choix conservés à la réouverture. Les autres récompenses restent couvertes par les simulations.


## Étape 8 — Refonte graphique smartphone

- Palette originale bleu-vert/turquoise, univers enchantés, champs et boutons tactiles et lisibles, sans dépendance de police ou de bibliothèque externe. Conservation du nom et de l'icône d'installation d'origine. Navigation principale en trois entrées : Mes cours, Ajouter, Collection. Les modes, la progression d'un cours et les séances restent des écrans séparés avec retour. La barre principale est masquée pendant les modes et les quiz pour limiter les distractions.
- Accueil avec le lieu, le compagnon et l'objet choisis ; compteur de gouttes en haut. 17 illustrations WebP originales (six compagnons, cinq objets, cinq lieux et goutte), générées pour le projet, optimisées (environ 420 Ko au total). Les lieux changent le décor d'accueil et le fond de l'application. Les compagnons et objets choisis sont visibles sur l'accueil ; le compagnon accompagne aussi l'écran de résultat.
- Cartes de cours prêtes sans compteur de questions ni message d'instruction redondant ; court état « Préparation à terminer » si nécessaire. Options Renommer et Supprimer regroupées derrière un bouton à trois points, avec confirmations conservées.
- Écran d'ajout dédié ; sélection photo/galerie et reprise inchangées. Collection organisée par trois onglets, images, seuils et progression vers le prochain déblocage. Les déblocages et sélections restent ceux du serveur de l'étape 7.
- Quiz : barre de progression, choix sélectionnés visibles, corrections en couleurs avec textes explicites (pas uniquement une couleur), bouton de suite et score final illustré, retour au cours. Aucune modification du moteur pédagogique, de Gemini, de Drive, du modèle de données, des sessions ni de Code.gs. La préproduction ne nécessite qu'une mise à jour des fichiers statiques ; la page intégrée Apps Script utilise les ressources HTTPS de préproduction et son Index.html actualisé.
- Tests simulés sur les deux transports : navigation entre les écrans, menus, illustrations déclarées, collection, quiz, reprises et résultats. Le Chromium local n'a pas démarré (binaire absent) ; vérification visuelle réelle et compatibilité Galaxy S8/Firefox/APK restent à confirmer par un rapide examen de l'écran. Ne pas imposer de refaire toutes les séances déjà validées.

### Étape 8 — Intégration dans le paysage

- Suite au retour visuel, compagnons et objets sélectionnés sont affichés directement devant le paysage, sans fond ni cadre, avec des silhouettes détourées WebP originales et une ombre douce. Les cartes de collection conservent leurs illustrations. Le paysage et les deux choix restent indépendants et personnalisables. Aucun changement de serveur, de récompenses, de navigation ni de données.

## Installation définitive — départ à zéro

- Nouveau projet Apps Script sur le compte Google secondaire et nouveaux dossiers Drive dédiés. L'installateur `installerProduction` ne réutilise ni les anciens dossiers ni ceux de TEST ; il refuse un projet déjà configuré, crée les trois dossiers vides et n'ajoute aucun quiz fictif. La première lecture de la collection démarre à zéro. Aucun effacement de données historiques.
- Marqueur public de production sans données privées, adresse de déploiement à configurer avant la publication du site définitif. Secrets et clés uniquement dans Apps Script. Le projet TEST et le dépôt de préproduction restent disponibles.
- Le téléphone cible est désormais un Galaxy S21. Conserver un APK à navigation verrouillée indépendant du navigateur afin de préserver les restrictions existantes. L'URL et l'identité de signature de l'APK seront vérifiées avant la distribution définitive.
- Les simulations d'installation (nouveaux dossiers, refus de réutilisation, nouvelle session, aucune question ni récompense importée) et les régressions des deux transports passent. Déploiement réel et APK à effectuer après configuration.

- Décision révisée : conserver le projet Apps Script historique Révis’Facile-Automatisation plutôt que créer un nouveau projet. La fonction `installerProductionExistante` crée les dossiers neufs, conserve les trois anciens identifiants dans `PRODUCTION_ANCIENS_DOSSIERS` et refuse les configurations inconnues (dont TEST ou une collection déjà liée). Aucun fichier n'est effacé. Les tests de migration simulés vérifient le refus des configurations non prévues, la sauvegarde, l'absence de doublon à la relance et le démarrage sans ancien cours ni récompense. Prévoir une pause d'utilisation durant la bascule car les déploiements partagent les propriétés du projet.
