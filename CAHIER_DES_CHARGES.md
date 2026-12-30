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

**Statut : banque initiale développée et testée par simulation ; validation Gemini réelle à effectuer sur TEST.**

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
