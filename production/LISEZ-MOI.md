# Révis’Facile — installation définitive
La version de production part avec des dossiers vides et une collection à zéro. Le projet TEST, sa page GitHub Pages et les anciens dossiers restent distincts et ne sont jamais effacés.

## 1 — Serveur Apps Script, compte Google secondaire
Créer un **nouveau projet**, nommé **Révis’Facile — Production**, dans le même compte secondaire utilisé pour TEST. Remplacer le contenu de Code.gs par [le Code.gs de production](../Code.gs). Ne pas copier le fichier du kit-test ni créer de fichier HTML : l'interface est hébergée sur GitHub Pages.

Dans Paramètres du projet → Propriétés du script, ajouter seulement les trois propriétés suivantes :
- CODE_ACCES : un code familial privé, robuste, différent de celui des essais.
- SESSION_SECRET : un nouveau secret aléatoire de 64 caractères hexadécimaux minuscules.
- GEMINI_API_KEY : la clé Gemini associée au compte secondaire. Vérifier de conserver les réglages de gratuité souhaités.

Ne jamais transmettre ces valeurs dans le chat ni les mettre sur GitHub. Pour générer le secret sous Windows avec PowerShell :
```powershell
$octetsSession = New-Object byte[] 32
$aleatoireSession = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$aleatoireSession.GetBytes($octetsSession)
$aleatoireSession.Dispose()
([BitConverter]::ToString($octetsSession).Replace('-', '').ToLowerInvariant()) | Set-Clipboard
```
Coller uniquement dans SESSION_SECRET, puis effacer le presse-papiers.

Dans l'éditeur sélectionner installerProduction et l'exécuter avant tout déploiement. Autoriser l'accès au compte secondaire. Ce programme crée un nouveau dossier Révis’Facile — Production et ses trois sous-dossiers (Cours à traiter, Questionnaires, Archives), configure les identifiants Drive, et enregistre le marqueur REVIS_FACILE_PRODUCTION. Aucun fichier de test, aucune question fictive, aucune récompense n'est copiée. Un appel répété n'efface rien ; un projet déjà configuré est refusé.

## 2 — Déploiement puis publication
Déployer comme application web (exécuter en tant que moi, accès Toute personne), si disponible. Copier seulement l'adresse /exec ; ajouter temporairement ?production=verifier pour vérifier le marqueur public revis-facile-production-v1 sans accès aux données. Le code familial protège toutes les actions privées. N'exposer jamais les secrets de configuration.

Une fois cette URL confirmée, renseigner la balise meta apps-script-url de l'interface de production, publier les fichiers statiques de la version validée uniquement dans le dépôt principal et vérifier le lancement. Ne pas publier la page de configuration TEST, ni le kit de test, comme interface définitive. L'ancienne branche main et son déploiement restent intacts jusqu'à cette étape.

L'APK définitif doit viser uniquement le site de production et conserver les restrictions de navigation. Vérifier la signature et l'identifiant de paquet avant de décider entre une mise à jour et une installation à côté de l'APK TEST. Ne supprimer aucun APK tant que la version définitive n'est pas fonctionnelle. Le serveur, le site et l'APK seront validés sur le Galaxy S21, sans répéter toutes les séances déjà testées.

## Variante retenue — réutiliser Révis’Facile-Automatisation
L'utilisateur a choisi de garder le projet historique, sur le compte Google secondaire. Ne pas créer de projet supplémentaire. Sauvegarder le code d'origine et relever le déploiement actif (version, URL) ; vérifier les déclencheurs avant de changer de configuration. Garder l'application fermée pendant la transition, puisque les déploiements d'un même projet partagent ses propriétés.
Conserver CODE_ACCES, GEMINI_API_KEY et les trois anciennes propriétés Drive ; ajouter SESSION_SECRET avec un nouveau secret. Coller le nouveau Code.gs et exécuter **installerProductionExistante** (et non installerProduction). Cette fonction refuse un projet TEST ou une configuration inconnue. Elle crée de nouveaux dossiers vides, sauvegarde les anciens identifiants dans PRODUCTION_ANCIENS_DOSSIERS et conserve tous les anciens fichiers. En cas de retour arrière, restaurer les trois identifiants à partir de cette propriété, après avoir remis l'ancien déploiement et l'ancienne interface. Ne jamais effacer les nouveaux ou les anciens dossiers lors d'un retour arrière. Les secrets ne sont pas inclus dans cette sauvegarde.
