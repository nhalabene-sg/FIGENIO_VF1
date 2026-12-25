# Rapport de continuité — ABENE (Genius Raros)

**Mis à jour le :** 2026-10-20  
**Objet :** garder une trace lisible des besoins exprimés, des constats connus, des tests et des travaux restant à vérifier. Ce document est un état de continuité, pas une certification de mise en production.

## Consigne prioritaire pour tout agent qui reprend ABENE

**Lisez ce rapport avant toute modification. La priorité absolue est de ne jamais supprimer ce que l’utilisateur n’a pas expressément demandé de supprimer.** Les échanges consignés servent à comprendre le projet et à éviter qu’une reprise efface une fonction, une donnée ou un comportement existant.

- Ne pas supprimer, nettoyer, renommer pour cacher, réécrire ou remplacer un fichier, module, option, document, donnée ou flux qui n’est pas précisément visé par une demande explicite.
- Faire des changements ciblés et additifs. Si une demande semble nécessiter une suppression indirecte, vérifier les dépendances et demander l’accord de l’utilisateur avant d’agir.
- Une ancienne version de ce rapport affirmait que l’utilisateur avait demandé de supprimer Excel et l’envoi d’e-mails. Cette affirmation n’est pas corroborée par la conversation examinée ici : l’utilisateur a au contraire demandé que l’envoi d’e-mails côté comptable soit possible, et aucune demande de suppression d’Excel n’est confirmée. **Ne supprimer ni Excel ni l’e-mail sur la seule base de ce rapport.**
- Ne pas toucher à `API_URL` ou `ACCOUNT_EMAIL`. Ne jamais demander, saisir, stocker ou recopier un mot de passe Google, une clé privée ou un jeton dans le code, ce rapport ou un message.
- Garder le pt-PT par défaut et les quatre langues demandées. Le périmètre métier est rapport, devis seul, rapport + devis et reçu commercial — pas de facture.
- Maintenir séparés Arquivo, brouillon Drive `SYNC_DOCUMENT` et Google Docs natif. Aucun OT/CRDT, merge HTML automatique ni fusion de ces flux.
- Ne pas publier sur GitHub Pages ni déployer Apps Script sans demande explicite dans la tâche en cours. Un ancien accord de déploiement ne vaut pas validation d’un changement ultérieur non testé.
- Avant d’éditer, inspecter l’état réel des fichiers et des changements non publiés ; ne pas écraser les modifications de l’utilisateur. Après chaque ticket, noter les fichiers touchés, ce qui a été ajouté/modifié/supprimé, les tests réellement passés et ce qui reste inconnu.

**Si une demande future est ambiguë : préserver l’existant et demander une précision avant toute suppression.** Les résultats de conversations antérieures sont historiques ; vérifier le code courant avant d’agir.

## 1. But et périmètre du programme

ABENE doit aider à créer et organiser des documents de projet :

- rapport seul ;
- rapport accompagné d’un devis ;
- devis seul ;
- reçu commercial.

Le programme **ne doit pas créer de factures**. SAF-T, ATCUD et la certification de logiciel de facturation sont hors périmètre tant que l’utilisateur ne change pas explicitement cette décision. Un éventuel parcours de refus a été évoqué ; sa forme exacte (statut de devis refusé, document de refus ou autre) doit être clarifiée et testée avant de le déclarer livré.

Les documents servent aussi à conserver l’historique des projets/travaux, à retrouver les pièces et à préparer des paquets de documents pour le comptable.

## 2. Règles de travail non négociables

1. Ne rien supprimer ni modifier hors demande explicite. Privilégier des ajouts et correctifs minimaux ; préserver le comportement qui fonctionne.
2. Ne jamais placer de mot de passe, jeton, clé privée ou autre secret dans le code, l’index public, GitHub, ce rapport ou un message. Aucun mot de passe n’est consigné ici.
3. Le portugais du Portugal (pt-PT) reste la langue par défaut. Les autres langues demandées sont le français, l’anglais et l’espagnol ; le guide doit être intégré dans le même index.
4. Conserver séparés le brouillon Drive (`SYNC_DOCUMENT`), la fiche Arquivo et le Google Doc natif. Ne pas fusionner les mécanismes Google Docs et de synchronisation des brouillons ; pas d’OT/CRDT ni de fusion HTML automatique.
5. Préserver les comportements existants d’édition, de sauvegarde, d’export, de conflit et de lecture seule. Ne pas pousser sur GitHub Pages ni déployer Apps Script sans demande explicite et tests locaux préalables.
6. Lorsqu’une pièce jointe est importée, préserver son format original ; les formats comptables déjà utiles ne doivent pas être retirés sans demande.

## 3. Demandes fonctionnelles consignées

### Édition, mise en page et exports

- Compléter et tester la mise en page de l’éditeur, en gardant la vue actuelle d’une page à la fois.
- Ouvrir facilement le document courant dans Google Docs et pouvoir récupérer manuellement les changements dans ABENE.
- Préserver autant que possible la structure, les styles, les images et l’en-tête lors de l’import et du téléchargement Word. Le rendu DOCX doit être comparé au document affiché ; le PDF doit rester fonctionnel.
- Garder les fichiers et formats déjà utiles au comptable.
- La version exportée pour un client peut être traitée comme version finale, tandis que le document en cours reste un brouillon modifiable.
- Permettre une création de devis seule, sans devoir créer un rapport.
- Ajouter des conditions et moyens de paiement sans enlever les options existantes. Les textes personnalisés des devis doivent pouvoir devenir les valeurs par défaut des prochains devis, avec une action de restauration des textes d’origine.
- Les options cochées doivent apparaître dans le devis uniquement tant qu’elles sont cochées.

### Arquivo, projets et comptabilité

- Adapter l’Arquivo au téléphone et aux dimensions d’écran ; tester les parcours de navigation complets.
- Organiser chaque pièce par client/projet, type de document et période à laquelle elle appartient (date précise, mois/année ou raccourci « aujourd’hui »), sans confondre cette période avec la date de téléchargement.
- Faciliter la recherche, l’ouverture, le téléchargement et la préparation de paquets destinés au comptable.
- Analyser une gestion additive des fichiers : ouvrir/éditer, copier ou dupliquer, télécharger, éventuellement déplacer et supprimer. Toute suppression doit être clairement identifiée et protégée par une confirmation ou une corbeille récupérable.
- L’historique des projets et des travaux doit être conservé et consultable.

### Connexion, stockage et confidentialité

- Les documents doivent pouvoir être stockés/synchronisés dans Google Drive et ouverts dans Google Docs, idéalement avec le compte professionnel prévu.
- L’utilisateur final doit autoriser lui-même l’accès Google ; le mot de passe ne doit jamais être demandé ou stocké dans ABENE.
- L’Apps Script/API est destiné principalement au stockage et à la synchronisation. Les éventuels secrets côté serveur ne doivent pas être exposés dans l’interface publique.
- Le souhait d’accès Google obligatoire et limité aux comptes autorisés doit être vérifié séparément : la documentation publique actuelle décrit encore la connexion Google comme optionnelle.
- L’utilisateur a demandé d’analyser et de permettre l’envoi d’e-mails côté comptable. Le code d’envoi existe, mais son parcours réel et ses autorisations Google restent à vérifier. Ne pas retirer cette fonction sans demande explicite ultérieure.

### Utilisation et performance

- Rendre la navigation et les commandes plus rapides sans supprimer de fonctionnalités non visées.
- Sur téléphone, les infobulles ou descriptions d’icônes ne doivent pas masquer durablement les choix ; elles doivent disparaître rapidement ou se placer sans couvrir les commandes.
- Garder le guide d’aide dans l’index de l’application, avec les quatre langues et pt-PT par défaut.
- Actualiser régulièrement ce rapport pour permettre à une autre personne ou IA de reprendre le travail.

## 4. État vérifié et limites connues

| Sujet | État connu | Ce qui manque pour conclure |
|---|---|---|
| Dépôt GitHub | Le dépôt `nhalabene-sg/FIGENIO_VF1` est consultable publiquement. | L’accès public ne donne pas les droits du compte pour modifier ou publier. |
| Langue / guide | Le code de cette copie contient pt-PT, français, anglais et espagnol ; le pt-PT est le repli par défaut. Un « Guia do Arquivo » est intégré à `index.html`. | Le changement de langue et les textes du guide doivent être parcourus à l’écran dans les quatre langues. |
| Éditeur / mise en page | Des fonctions de mise en page ont passé des tests précédents rapportés. | Refaire un parcours de bout en bout sur la version exacte destinée à l’usage. |
| PDF | Un test local précédent l’a déclaré fonctionnel. | Retest sur la version courante et contrôle visuel du résultat. |
| DOCX | La fidélité à la mise en page et à l’en-tête reste le point important signalé. | Télécharger puis ouvrir/réimporter dans Word/ABENE ; comparer titres, styles, tableaux et images. Ne pas déclarer PASS sans ce test. |
| Google Docs / Drive | Des boutons et une logique de lien sont présents dans les versions auditées. | Configurer et vérifier l’Apps Script `/exec`, les permissions Google, l’ouverture du bon document et le retour manuel des modifications. Aucun test réel multi-compte n’est confirmé ici. |
| Synchronisation hors ligne / Guardar | Dans `libs/abene-document-sync.js`, le code contient une file avec snapshot, le flush d’autres fiches, un indicateur `pendingExplicitSave`, l’exclusion des documents protégés/lecture seule et la gestion manuelle des conflits. | Test réseau réel/hors ligne, reprise de la file, conflit et Guardar sous réseau lent non exécutés dans cette copie. |
| Arquivo / périodes / actions | Le code contient périodes jour/mois/année, raccourci « aujourd’hui », filtre, copie comme modèle/rapport/devis/reçu, ouverture Docs, téléchargement/paquet, Lixo restaurable et protection individuelle. | Parcours complet et adaptation responsive à contrôler à l’écran ; ce relevé confirme la présence du code, pas chaque comportement. |
| Devis / conditions | Le module permet désormais d’enregistrer les textes et le délai de paiement par défaut pour les prochains devis, puis de restaurer les textes standard. Les préférences sont conservées dans les paramètres entreprise et incluses dans les échanges Google Sheets existants. | Le parcours doit encore être vérifié dans l’interface et entre deux appareils ; une actualisation Google est nécessaire sur l’autre appareil. |
| Excel et envoi e-mail | Les modules Excel et les commandes d’envoi d’e-mail sont présents. L’utilisateur a demandé que l’e-mail comptable soit possible ; aucune autorisation de retrait d’Excel ou de l’e-mail n’est confirmée dans cette conversation. | Ne rien supprimer sur ce sujet sans demande explicite ; les intégrations réelles restent à tester. |
| Contrôle syntaxique | Une vérification antérieure dans une copie `deploy-FIGENIO_VF1-clean-20260923` a rapporté des contrôles JavaScript, Apps Script, JSON et scripts intégrés réussis. | Ces contrôles ne prouvent pas le bon fonctionnement à l’écran ; les relancer sur la version réellement retenue. |
| Simulation UI complète | Non réalisée. L’outil de contrôle a interrompu l’accès au navigateur faute de pouvoir confirmer l’URL avec assez de certitude. | Reprendre dans un profil/test isolé, sans compte réel ni données personnelles, quand un navigateur de test peut être ciblé en sécurité. |
| Déploiement | Le fait qu’un dépôt soit public ne prouve pas que les dernières modifications locales y sont publiées. | Comparer la version testée à la branche publiée et ne publier qu’après validation et accord explicite. |

## 5. Fonctions déjà présentes dans les fichiers ABENE

Les éléments ci-dessous ont été relevés dans les fichiers de cette copie locale le 2026-09-27. « Présent dans le code » ne signifie pas « testé de bout en bout ».

### Application et édition

- `index.html` est l’entrée principale ; il inclut l’éditeur et charge les modules de l’application. L’interface définit le portugais du Portugal comme langue HTML initiale et propose pt-PT, fr-FR, en-US et es-ES.
- Le guide de l’Arquivo est déjà appelé depuis le ruban et le menu Ficheiro ; ses styles et son dialogue sont intégrés à `index.html`.
- Les fichiers d’application contiennent les modules Word/édition, géométrie et pagination des pages, tableaux, commandes, historique, notes, objets et barre d’outils.
- L’importeur accepte `.html`, `.htm`, `.txt`, `.docx` et `.json`. Des bibliothèques DOCX, PDF/HTML-PDF et ZIP sont fournies dans `libs/`.
- L’interface expose l’export PDF et DOCX. Le helper de téléchargement DOCX existe ; l’identité visuelle/fidélité Word doit néanmoins être contrôlée sur des documents réels de test.
- Le module Excel et son moteur sont encore dans le dossier et le README décrit toujours Excel. Aucune demande explicite de retrait n’étant confirmée ici, ces fichiers et fonctions sont préservés.

### Devis et reçus commerciaux

- Le module commercial contient des options de paiement et de conditions, des lignes de devis, des quantités/prix, des calculs de totaux et TVA, ainsi que des blocs rapport/devis/reçu.
- Un état de dernier devis est conservé dans le stockage local sous `abeneLastQuote`. Les préférences de conditions sont stockées sous `companyData.quoteConditionDefaults`, reprises sur les nouveaux devis seulement et envoyées par le PUSH Google Sheets existant si la synchronisation est configurée. L’autre appareil doit actualiser ses paramètres Google ; ce parcours n’a pas encore été testé de bout en bout.
- Les reçus du module sont identifiés comme reçus commerciaux ; le module comptable indique explicitement qu’ils ne remplacent pas le reçu officiel lié à une facture certifiée.
- Aucun parcours de facture n’est retenu dans le périmètre demandé. Les exports comptables contiennent des totaux et suggestions de préparation ; ils ne certifient pas l’émission de factures.

### Arquivo et organisation

- Le module Arquivo contient des catalogues client/dossier, des filtres/recherches, le classement et la modification des métadonnées de la fiche.
- La période du document a ses propres champs (jour/mois/année, valeur, début/fin) et un raccourci « aujourd’hui », distincts de l’horodatage d’archivage/téléchargement.
- Les actions visibles dans le code comprennent l’ouverture pour modifier/consulter, copier comme nouveau ou copier séparément rapport/devis/reçu, ouvrir/créer une liaison Google Docs, télécharger les éléments sélectionnés et créer un pack comptable.
- La suppression est implémentée sous forme de Lixo restaurable pour les brouillons admissibles ; les documents finaux et les fiches protégées sont exclus. La documentation décrit l’ajout des colonnes `DeletedAt`, `Protected` et `ProtectedAt` sans effacer les enregistrements existants.
- Des styles et une logique mobile dédiés à l’Arquivo existent. La navigation complète sur téléphone n’a pas été retestée dans cette mise à jour.

### Google, stockage et synchronisation

- `libs/abene-gdocs.js` contient des fonctions pour créer/ouvrir le Google Doc lié, envoyer les changements d’ABENE et récupérer manuellement les changements du Doc. Le ruban et le menu proposent ces actions ; l’Arquivo comporte aussi une action Google Docs par fiche.
- `libs/abene-document-sync.js` contient la synchronisation distincte `SYNC_DOCUMENT`, des snapshots dans la file hors ligne, le flush des fiches en attente sans changer la fiche affichée, le filet de sécurité Guardar lorsque la synchronisation est occupée, les conflits manuels et l’exclusion lecture seule/protection.
- `libs/abene-sheets.js` relie les opérations à l’API Apps Script. Le README et `apps-script/LEIA-ME.txt` décrivent Drive/Sheets et les autorisations à installer dans le compte choisi.
- La copie locale conserve les paramètres configurables `API_URL` et `ACCOUNT_EMAIL` dans l’index, conformément à la demande de ne pas les retirer. Leur présence côté navigateur ne doit pas être confondue avec un mot de passe ou une clé privée ; aucun secret ne doit être ajouté au code public.
- Les actions réelles auprès de Google restent dépendantes d’une URL `/exec`, d’une clé API et d’autorisations Apps Script valides. Le fait que les fonctions existent dans le code ne confirme pas que le compte, les permissions ou le déploiement Apps Script sont opérationnels.

### Préparation comptable et e-mail

- `libs/abene-contabilidade.js` sait construire des paquets ZIP avec différents fichiers CSV de préparation, des résumés et des PDF finals disponibles ; il permet de filtrer par période/type et de sélectionner les pièces.
- La génération comprend notamment un index, des informations client, un récapitulatif, des périodes et des exports compatibles avec la préparation/importation dans un logiciel comptable. Les instructions précisent que les suggestions ne remplacent pas le modèle officiel du logiciel du comptable.
- **L’envoi par e-mail existe dans cette copie** : l’aperçu devis/reçu permet « Envoyer PDF au client » et le pack comptable propose une case d’envoi par e-mail. Apps Script documente également GmailApp. Cela correspond à la demande de rendre l’envoi possible, mais ne prouve pas que l’envoi réel est opérationnel ; aucun e-mail réel n’a été envoyé pour cette revue.

### Marque et fichiers de livraison

- Le dossier contient les logos/icônes SVG, `manifest.webmanifest`, `404.html`, `.nojekyll`, README, licence, modules de l’application et fichiers Apps Script.
- `docs/EXCEL-EXPORT-LIMITES.md` est présent. Les fichiers de développement et de sauvegarde restent séparés du code d’exécution.

## 6. Historique des conversations ABENE

Cette section est une synthèse chronologique, pas une transcription mot à mot. Elle rassemble les demandes de ce fil et les tâches ABENE distinctes retrouvées dans le projet Codex. La liste couvre les tâches visibles et identifiables comme liées à ABENE lors de la consultation ; aucune conversation archivée supplémentaire n’a été renvoyée. Les conversations externes à Codex ne sont pas accessibles depuis ce rapport. Aucun mot de passe, jeton ou secret n’est retranscrit.

### Décisions et demandes de fond

1. **Langue et aide.** Garder le portugais du Portugal comme langue par défaut, proposer français/anglais/espagnol et intégrer le guide dans l’index principal.
2. **Documents et fidélité.** Préserver le format d’origine des pièces importées et leur apparence lors de l’export Word/PDF ; ne pas retirer les formats comptables déjà utiles. Le problème de fidélité DOCX et de nom de fichier a été signalé à plusieurs reprises.
3. **Édition et Google Docs.** Donner un accès facile au Google Doc du document courant et de la fiche Arquivo, permettre l’envoi des changements vers le même Doc et le retour manuel dans ABENE. Les échanges ont aussi précisé qu’il ne faut pas confondre Docs natif avec la synchronisation des brouillons Drive.
4. **Travail hors ligne.** Préserver les modifications hors réseau et les rejouer au retour en ligne, y compris pour plusieurs fiches sans changer le document affiché. Un autre ticket a demandé de ne jamais perdre « Guardar » lorsqu’un sync est déjà occupé. Pas de merge automatique/OT/CRDT ; les conflits doivent rester visibles et manuels.
5. **Arquivo et clients.** Faciliter le classement et la recherche par client/dossier/travaux, ajouter la période propre du document (jour/mois/année/aujourd’hui), rendre la navigation utilisable sur téléphone et ajouter des actions de gestion prudentes des fichiers.
6. **Devis et reçus.** Ajouter des options de conditions et paiement, rendre les textes personnalisés réutilisables pour les futurs devis et proposer une restauration des textes d’origine. Pouvoir faire un devis seul ou rapport + devis ; le reçu commercial reste distinct d’une facture. Le périmètre rappelé par l’utilisateur est rapport, rapport + devis, devis ou reçu — pas facture.
7. **Comptable et projets.** Garder un historique des projets/travaux, retrouver les pièces et préparer des paquets par client/période pour le comptable. Le programme ne doit pas se présenter comme logiciel de facturation certifié.
8. **Confidentialité et configuration.** Le compte Google doit être autorisé par l’utilisateur, et les secrets ne doivent pas être intégrés au code public. `API_URL` et `ACCOUNT_EMAIL` doivent rester configurables conformément aux consignes antérieures. L’utilisateur a demandé de ne pas utiliser ni recopier le mot de passe communiqué dans une conversation ; il n’est pas enregistré dans ce rapport.
9. **E-mail et Excel.** La conversation disponible demande que l’envoi comptable soit possible ; aucun retrait d’Excel n’y est confirmé. Les deux fonctionnalités restent intactes. Toute suppression nécessitera une demande explicite et distincte.
10. **Rapports, tests et publication.** Tenir à jour un rapport pour faciliter la reprise par une autre IA, faire une vérification complète et une simulation, ne rien supprimer sans demande, et tester localement. L’utilisateur a explicitement demandé la publication GitHub des seuls fichiers nécessaires dans sa dernière demande ; aucune publication Apps Script n’était autorisée ni nécessaire.

### Tâches ABENE distinctes retrouvées dans l’historique Codex

Ces titres sont conservés tels qu’ils apparaissaient dans la liste du projet ; ils indiquent des conversations retrouvées, pas nécessairement leur état actuel :

- **« Corriger les régressions ABENE »** — format conservé à la copie/import, navigation par client, et retests de Ctrl+Entrée/défilement. Les résumés antérieurs rapportent des tests automatisés pour caret et recherche, mais le rendu visuel restait à confirmer.
- **« EST CE QU'IL MANQUE BEAUCOUP A FAIRE DANS LE PROJET OU PROGRAMME ABENE »** — bilan d’avancement et points manquants.
- **« Vérifier la mise en page sauvegardée »** — contrôle de la visibilité et de la mise en page des documents.
- **« Corriger le format des documents »** — analyse des pièces importées et de leur format.
- **« # Recommandations pour Cursor AI — Genius Raros 1.0 (version finale, sans duplication) »** — consignes de préservation et de livraison.
- **« ABENE APRES AVOIIR MIS ÇA SUR GITHUB IL NE MARCHE PAS »** — diagnostic de publication/utilisation après GitHub.
- **« # RÈGLE MAÎTRESSE DE DÉVELOPPEMENT — ABENE WORD »** — règles de développement de l’éditeur Word.
- **« ici on fera analyse de comment cela sera garder dans le google drige d'une maniere tres bien organisé avec les dossie… »** — organisation de Drive et des dossiers.
- **« dans ce conversation nous allons etudier comment pouvont bien faire le devis et reçus afin que son implimentation pui… »** — conception des devis et reçus.
- **« @PROJETO AFONSO/Fligenio/GENIUS RAROS VF/ABENE veuillez analyser et voir si tous les fonctionnalites de tous les tache… »** — revue globale des fonctionnalités.
- **« veuillez voir si c plan est bien mise en place Implémentati… »** — vérification d’un plan d’implémentation et des fonctions Google/synchronisation.
- **« @PROJETO AFONSO/Fligenio/GENIUS RAROS VF/ABENE fait un analyse et fait aussi une recherche sur editor microsoft word … »** — analyse de l’éditeur et comparaison des besoins de mise en page.
- **« @PROJETO AFONSO/Fligenio/GENIUS RAROS 1.0/PC/LOGO dans ce logo veuillez corriger ou c'est mal ecrit canalusação const… »** — demande de correction liée à l’identité visuelle du projet.
- **« @PROJETO AFONSO/Fligenio/GENIUS RAROS 1.0 nous alons nous concentrer que dans la modificatioin de ce dossier »** — cadrage du travail sur Genius Raros 1.0.
- **« fait analyse sur ce projet et dite moi ce qu'on peut ameliorer soit ajouter ou retiter afin qu'il puisse etre complet… »** — analyse des ajouts/améliorations possibles.
- **« @PROJETO AFONSO/Fligenio/GENIUS RAROS VF/ABENE @PROJETO AFONSO/Transfer NL/Transfer NL/originaux ORGANISEZ CELUI DE F… »** — organisation de fichiers/projets et conservation des originaux.
- **« Guide d’utilisation d’Arquivo dans ABENE »** — guide utilisateur Arquivo, clients, dossiers, brouillons/finals, mobile et synchronisation.

### Résultats antérieurs conservés avec leur limite temporelle

- Un audit navigateur antérieur a rapporté que les neuf onglets du ruban s’ouvraient sans erreur JavaScript, tout en signalant des fonctions partielles ou cachées : conversion rapport→devis/reçu, suivi des modifications, SmartArt/graphique/orthographe. Ce résultat est historique et doit être retesté sur la copie actuelle avant de conclure.
- Les retests de Ctrl+Entrée et de recherche client ont été rapportés comme automatisés dans une tâche antérieure ; l’affichage réel sur le document de l’utilisateur restait à confirmer.
- Les résultats précédents PDF/DOCX et Google Docs concernent des versions/configurations différentes. Ils ne remplacent pas les tests décrits dans la section suivante.

## 7. Protocole de simulation recommandé

Utiliser uniquement un profil de test et des données fictives (client « Test ABENE », projet « Démo », pièces sans données personnelles). Ne pas utiliser le mot de passe d’un compte réel.

1. Lancer l’application et vérifier que l’interface démarre en pt-PT ; ouvrir le guide et vérifier les quatre langues.
2. Créer un rapport seul, un devis seul, un rapport + devis et un reçu commercial. Vérifier qu’aucun parcours ne produit une facture.
3. Modifier les textes/options du devis, créer un second devis pour confirmer les valeurs par défaut, puis restaurer les textes d’origine.
4. Importer une pièce de test, renseigner client/projet/type/période et « aujourd’hui », rechercher la pièce, ouvrir/copier/télécharger ; vérifier confirmation et récupération avant tout essai de suppression.
5. Tester les commandes d’Arquivo sur téléphone ou viewport réduit, y compris les infobulles, onglets et bouton de fermeture.
6. Exporter en PDF et DOCX ; contrôler la mise en page, l’en-tête, les titres, tableaux et images dans un lecteur approprié.
7. Tester le mode hors ligne et la reprise uniquement avec une configuration de test, puis l’ouverture Google Docs/Drive avec un projet/compte de test autorisé. Éviter toute donnée client réelle.
8. Vérifier les erreurs visibles, les statuts de sauvegarde et la conservation après actualisation ; nettoyer les seules données fictives créées dans le profil temporaire.

## 8. Vérification exécutée lors de l’audit initial

- Inspection en lecture seule de `README.md`, `index.html`, `libs/`, `apps-script/` et `branding/` dans le dossier ABENE fourni.
- `node --check` a réussi sur les 32 fichiers JavaScript présents dans `libs/` ; zéro erreur de syntaxe rapportée.
- Lors de l’audit initial, aucun fichier fonctionnel n’avait été modifié ; les changements ci-dessous sont une mise à jour distincte.
- Pour l’audit initial : pas de test UI, test DOCX/PDF, connexion réelle Google, synchronisation en ligne, ni publication. Pour l’addendum du 2026-09-27, voir la section « État de la mise à jour locale » ci-dessous.

### État de la mise à jour locale — 2026-09-27

- Fichiers modifiés : `index.html`, `libs/abene-comercial.js`, `libs/abene-sheets.js`, `libs/abene-i18n.js` et `rapport.md`.
- Ajout des commandes « Enregistrer pour les prochains devis » et « Rétablir le texte standard » dans les conditions du devis, en portugais, français, anglais et espagnol. Elles mémorisent/restaurent le texte des notes et le délai de paiement. Le devis actuellement ouvert n’est pas modifié par ces commandes ; l’application des valeurs est limitée aux nouveaux devis, pas au chargement d’un devis existant.
- La comparaison avec la version GitHub a révélé que l’éditeur des noms et textes détaillés des options de paiement, moyens de paiement et clauses, présent sur GitHub, manquait dans cette copie locale. Il a été réintégré de façon additive, sans remplacer le nouvel enregistrement des conditions par défaut. Les réglages sont conservés dans les données de l’entreprise et le stockage local, puis inclus dans la demande de synchronisation Google si elle est configurée. La provenance de cette différence (Grok Bot, Cursor ou autre) n’est pas établie.
- Le contrôle i18n a aussi révélé cinq libellés de conflit de synchronisation non traduits en français, anglais et espagnol ; leurs traductions ont été ajoutées. `abeneI18nSelfTest` passe ensuite avec `ok: true`, sans langue manquante, fuite de langue ni recours au repli.
- Les préférences sont enregistrées dans les paramètres locaux de l’entreprise et incluses dans le PUSH Google Sheets déjà existant. Au retour du PUSH, l’autre ordinateur doit actualiser les données Google pour recevoir les préférences. Il ne s’agit pas d’une synchronisation instantanée en temps réel ; le partage n’a pas été vérifié avec un Apps Script actif.
- Le code Apps Script n’a pas été modifié et aucun déploiement Google n’a été fait. Durant cette intervention, aucun fichier ou document utilisateur n’a été supprimé ni remplacé.
- Le document vierge ne contient plus le texte d’aide comme contenu réel : ce texte apparaissait dans le document et était conservé à la première frappe. L’éditeur démarre maintenant sur un paragraphe vide afin de ne pas ajouter de phrase involontaire aux rapports.
- Vérification locale isolée : 30 scripts applicatifs passent `node --check`; l’application démarre; Ctrl+Entrée produit deux pages et le texte saisi après la coupure reste visible; un brouillon de test survit à l’actualisation. Dans le devis, l’éditeur réintégré sauvegarde un nom et un texte personnalisés, applique le texte choisi aux notes et conserve le réglage après actualisation. Le clic sur « Restaurer les textes originaux » a bien déclenché une confirmation, mais le navigateur de test s’est bloqué avant que le résultat de cette restauration puisse être constaté. Aucun document client n’a été ouvert ou modifié.
- Limites : pas de contrôle visuel d’export PDF/DOCX, de connexion Apps Script/API réelle, de Google Docs, ni de synchronisation multi-appareils. Une configuration Google valide et un essai avec un compte de test sont nécessaires pour valider ces parcours.
- Publication GitHub Pages : effectuée après la demande explicite de l’utilisateur, en ne mettant à jour que les fichiers runtime nécessaires : `index.html`, `libs/abene-comercial.js`, `libs/abene-i18n.js` et `libs/abene-sheets.js`. Les déploiements Pages des deux commits sont marqués « Deployed (completed) » : `29e3923d0e7ae0f2b154a6a363a990f9a06fa4cd` (trois scripts de bibliothèque) et `8d53cc45e1d438ea8366c97dc20164e7838286f6` (`index.html`). Aucun fichier Apps Script n’a été ajouté ou modifié, aucun fichier distant n’a été supprimé, et ce rapport reste local. Les valeurs de configuration publique de `index.html` étaient déjà présentes dans le dépôt public avant cette intervention ; leur présence n’a donc pas été introduite par cette mise à jour. La clé secrète d’accès n’est pas incluse dans le code publié et doit rester dans les paramètres de l’application.
- Simulation UI isolée — 2026-09-27, origine locale `127.0.0.1:8891`, données fictives uniquement (aucun document utilisateur ni compte Google utilisé) : démarrage sans erreur console ; 32 scripts de `libs/` passent `node --check`. Ctrl+Entrée crée deux pages et le texte de la deuxième reste visible après Enregistrer et actualisation. L’index inséré au curseur apparaît sur la page 2. Le devis fictif accepte le plan 50/50, MB WAY, une clause et du texte libre ; le calcul de 100,00 € + 23 % donne 123,00 €, et les notes survivent à l’actualisation. Le formulaire de reçu commercial s’ouvre séparément. La carte « Técnico » génère bien le rapport structuré ; le bouton « Adicionar linha » fait passer la checklist de 3 à 4 lignes. Le mailing expose plusieurs clients sélectionnables et les sorties PDF/ZIP, mais la génération de série n’a pas été lancée.
- Défaut reproduit : depuis le formulaire d’image, l’application ferme le dialogue mais n’insère aucune image, même avec le curseur dans le document et une source locale valide ou une image PNG intégrée. Aucun message d’erreur console n’apparaît. Le parcours d’ajout d’image et son formatage restent donc un point P0 à corriger avant de considérer l’édition d’images comme utilisable.
- Limite mobile reproduite à 390 × 844 : les onglets Pastas/Ficheiros/Pré-visualização, la sélection d’un client, l’ouverture de ses travaux et la prévisualisation fonctionnent. En revanche, les barres d’actions internes dépassent la largeur disponible (jusqu’à 1 077 px de contenu pour 378 px visibles), ce qui cache une partie des commandes derrière un défilement horizontal.
- La sauvegarde locale et l’actualisation ont été testées, mais pas la synchronisation réelle Apps Script/Drive/Docs entre appareils ni l’envoi d’e-mail. Les fichiers DOCX/PDF n’ont pas été générés et examinés visuellement, et aucun DOCX original réel ou fictif n’a été importé/réexporté : la fidélité de format n’est pas certifiée. Les données fictives restent uniquement dans le stockage du navigateur pour l’origine locale de test ; le serveur de test est arrêté. Aucun code source n’a été modifié ou publié pendant cette simulation.

## 9. Conclusion initiale (avant les correctifs locaux du 2026-09-28)

Dans cet état initial, avant la reprise locale décrite plus bas, ABENE **ne pouvait pas être certifié « complet à 100 % »**. Une simulation locale partielle avait confirmé plusieurs parcours (Ctrl+Entrée, index sur la page active, devis, reçu, modèle Técnico, ajout de lignes à la checklist et navigation client d’Arquivo), mais l’insertion d’image échouait encore et l’Arquivo mobile conservait un débordement horizontal. Les intégrations Google et e-mail n’étaient pas validées en conditions réelles, et la fidélité DOCX/PDF n’avait pas été examinée visuellement. Le site publié est disponible à l’adresse GitHub Pages du projet.

La portée métier retenue est : **rapport, devis seul, rapport + devis et reçu commercial — pas de facture**. Priorités restantes : corriger et retester l’insertion/formatage des images, corriger l’overflow de l’Arquivo mobile, puis vérifier exports Word/PDF, import d’un DOCX d’essai, synchronisation Google multi-appareils et e-mail dans un environnement de test autorisé. Ne supprimer aucun contenu non expressément visé.

## 10. Règle de mise à jour de ce rapport

À chaque intervention, ajouter la date, les fichiers concernés, les ajouts/correctifs, les tests réellement exécutés, leurs résultats, les limites restantes et l’état de publication. Ne jamais y copier de mot de passe, jeton, clé API, URL privée ou données de client.

### Contrôle automatique de publication — 2026-09-27, 08:12 (Europe/Lisbon)

- Vérification en lecture seule des dates locales : `index.html` (06:09), `libs/abene-comercial.js` (06:36), `libs/abene-i18n.js` (06:48) et `libs/abene-sheets.js` (05:30) ont des horodatages du jour. Ces dates ne permettent pas d’attribuer les changements à Cursor ni de confirmer qu’un agent a fini.
- Cette copie locale n’est pas un dépôt Git ; aucune comparaison fiable avec GitHub ni liste de différences n’a donc pu être établie. La lecture de l’historique GitHub a également échoué dans l’outil de consultation disponible.
- Aucun code, fichier utilisateur ou fichier Apps Script modifié ; aucune suppression ; aucun test fonctionnel exécuté pendant ce contrôle.
- Publication laissée en attente : la consigne explicite la plus récente exige de demander l’accord de l’utilisateur avant toute publication. Aucun envoi vers GitHub n’a été fait. État de publication non vérifié lors de ce contrôle.

### Déploiement autorisé par l’utilisateur — 2026-09-27, 14:25 (Europe/Lisbon)

- Après la demande explicite de déploiement, seuls les quatre fichiers runtime locaux modifiés après le 2026-09-25 ont été publiés sur `main` : `libs/abene-comercial.js`, `libs/abene-i18n.js`, `libs/abene-sheets.js` (commit `7e9f9d2f2d081ceba1564660f74da38f5d4a65d8`) puis `index.html` (commit `49f30474f6da9c23333efadb2bf4b1fd0cf6e69e`).
- GitHub Actions affiche le workflow GitHub Pages du dernier commit terminé avec succès (run `36322347340`, run #60). Aucun fichier distant n’a été supprimé ; aucun autre fichier n’a été ajouté.
- Le code Apps Script local (`apps-script/emaildrive.gs.txt`) n’a pas été modifié depuis le 2026-09-20 ; aucun changement Apps Script réel n’a donc été publié. Le projet Apps Script et la feuille communiqués dans le fil n’ont pas été modifiés.
- La validation locale antérieure (32 scripts JavaScript syntaxiquement valides et simulation UI partielle) reste la base de test. Les limites déjà signalées persistent : insertion d’image défaillante, débordement mobile d’Arquivo, et validation réelle Google/e-mail/export DOCX/PDF incomplète. Ce déploiement ne certifie pas ABENE à 100 %.
- Ce rapport reste local et n’a pas été publié sur GitHub.

### Vérification hors ligne — 2026-09-27

- `index.html` sauvegarde le brouillon dans `localStorage`. `libs/abene-document-sync.js` conserve une file locale et tente de la vider au retour de l’événement `online`; `libs/abene-sheets.js` marque aussi une synchronisation Sheets en attente et la relance à la reconnexion. L’envoi d’e-mail indique qu’il est indisponible hors ligne.
- Aucun service worker n’a été trouvé : GitHub Pages ne garantit pas un nouveau chargement ou une réouverture sans réseau. La file et le brouillon sont propres à ce navigateur/appareil et ne deviennent visibles sur un autre PC qu’après synchronisation Internet.
- Il s’agit d’une inspection du code, pas d’un test réel en mode avion. Ne pas effacer les données du navigateur avant synchronisation.

### Reprise du rapport et correctifs locaux — 2026-09-28

- Correctif d’insertion d’image : `libs/abene-commands.js` vérifie maintenant le résultat réel de `execCommand('insertHTML')` et utilise une insertion par plage de sélection uniquement si celle-ci appartient à l’éditeur. `libs/abene-objects.js` renvoie un résultat explicite, ajoute un repli par plage et n’insère plus silencieusement l’image à la fin du document. `libs/abene-toolbar.js` conserve le point d’insertion saisi avant que le ruban ne prenne le focus; `libs/abene-modals.js` restaure ce point, laisse la fenêtre ouverte si l’insertion échoue et affiche un message localisé. Le message existe en PT-PT, FR, EN et ES dans `libs/abene-i18n.js`.
- Correctif mobile d’Arquivo : `libs/abene-arquivo.js` présente les actions des outils et de sélection en grille à deux colonnes, avec libellés pouvant revenir à la ligne et défilement vertical si la hauteur est réduite. Cela vise à rendre les commandes atteignables sans devoir faire défiler une rangée de près d’un mètre de large.
- Vérifications exécutées : les 32 scripts JavaScript de `libs/` passent `node --check`. `abeneI18nSelfTest()` renvoie `ok: true`, sans langue manquante, fuite linguistique ni repli; la nouvelle erreur d’image est présente dans les quatre langues.
- Limite du contrôle visuel : l’outil navigateur a bloqué l’adresse locale de test (`ERR_BLOCKED_BY_CLIENT`), puis a refusé l’ouverture `file:` en indiquant que sa politique de sécurité interdit les contournements par d’autres navigateurs ou moyens. Je n’ai pas essayé de contourner ce blocage. Une copie runtime temporaire créée pour le test a été supprimée; aucun document ni stockage de l’application de l’utilisateur n’a été ouvert ou modifié.
- Par conséquent, l’insertion d’image et Arquivo mobile sont corrigés par inspection et validés syntaxiquement, mais ne sont **pas encore confirmés visuellement dans le navigateur**. Les exports et rendus PDF/DOCX, l’import DOCX, le mode hors ligne avec rechargement, la synchronisation Apps Script/Google Docs/Drive/Sheets entre appareils et l’envoi d’e-mail restent non certifiés faute de parcours de test isolé autorisé et de validation réelle avec un environnement de test.
- Aucun fichier Apps Script n’a été modifié ou déployé. Aucun fichier n’a été publié sur GitHub pendant cette intervention; toute publication reste en attente de l’accord explicite préalable de l’utilisateur. Aucun fichier ou document existant n’a été supprimé ou remplacé.

### Conclusion après cette reprise

Les deux défauts locaux prioritaires du rapport ont reçu un correctif, et un cache du shell applicatif hors ligne a été ajouté. Les contrôles statiques et une simulation isolée du cache passent. ABENE ne peut toujours pas être certifié « 100 % prêt » tant que l’éditeur et Arquivo ne sont pas vérifiés dans un navigateur, que les exports DOCX/PDF et l’import DOCX ne sont pas examinés visuellement et que les intégrations réelles ne sont pas validées. Conserver les modifications locales; ne rien publier ni déployer avant l’autorisation explicite de l’utilisateur.

### Complément de l’audit hors ligne — 2026-09-28

- Ajout local de `service-worker.js` et de son enregistrement dans `index.html`, actif uniquement sur HTTPS ou localhost. À l’installation, le worker lit l’index et met en cache les fichiers statiques locaux référencés, y compris les modules différés DOCX/PDF, les icônes et le manifeste. La navigation essaie le réseau puis utilise l’index mis en cache; les fichiers statiques essaient le réseau et retombent sur le cache si nécessaire.
- Le cache est limité au shell de l’application (`index.html`, manifeste, scripts, images et polices statiques locales). Les fichiers/documents utilisateur, les réponses API, les appels Apps Script/Google et les e-mails ne sont pas mis en cache. Aucun cache n’est purgé ni aucune donnée utilisateur supprimée.
- Simulation sans navigateur : dans un bac Node isolé, l’installation a trouvé et mis en cache 38 ressources locales; une navigation hors ligne a rendu l’index (HTTP simulé 200), un script de synchronisation déjà mis en cache a été rendu (200), et une requête vers l’endpoint Apps Script n’a pas été interceptée. Les fichiers locaux ont servi de sources; aucune requête réseau réelle, donnée client ou compte n’a été utilisé.
- Vérifications additionnelles : les 32 modules JavaScript, `service-worker.js` et le fichier Apps Script passent le contrôle de syntaxe; les six blocs JavaScript intégrés dans l’index sont analysables; l’auto-test i18n reste `ok: true` et le message d’échec d’image est traduit dans les quatre langues.
- Limite importante : cette simulation n’est pas un essai dans Chrome. Un service worker ne peut pas s’installer sur l’URL locale `file://` que l’utilisateur ouvre actuellement. Il nécessitera la version HTTPS (par exemple GitHub Pages), ouverte une première fois avec Internet; cette intervention n’a ni publié ni déployé cette version. Le rechargement hors ligne réel n’est donc pas encore certifié.
- Les tests visuels PDF/DOCX/import DOCX, les essais réels d’Apps Script/Google Docs/Drive/Sheets, de synchronisation entre appareils et d’envoi d’e-mail restent à faire dans un environnement de test autorisé. Le navigateur local demeure bloqué par la politique décrite dans la section précédente.
- Aucun fichier Apps Script n’a été modifié ou déployé. Aucune publication GitHub n’a eu lieu. Aucun fichier ou document existant n’a été supprimé ou remplacé.

### Complément DOCX et vérification finale — 2026-09-28

- Relecture des commandes d’image : `index.html` expose dans la barre contextuelle le redimensionnement (dimensions et proportions), l’alignement/habillage en ligne, gauche, droite, centre, au-dessus, au-dessous, libre, derrière et devant le texte, les petits déplacements, légende, rotation, recadrage et styles. `libs/abene-objects.js` contient le traitement des modes et des ancres pour les images flottantes. Leur présence dans le code est confirmée ; leur utilisabilité et leur rendu après export restent à tester à l’écran.
- Avant publication, comparaison de la copie locale avec `main` : `libs/abene-arquivo.js` local ne contenait plus plusieurs flux déjà présents dans la version GitHub (joindre et retrouver le fichier original, conservation IndexedDB des originaux, reprise Drive, options de téléchargement/aperçu, métadonnées et export original dans les paquets comptables). L’origine de cet écart n’est pas déterminable. Ces fonctions ont été rétablies dans la copie locale depuis la version GitHub, puis seul le correctif responsive des actions mobiles a été réappliqué. La comparaison finale ne laisse différer que les anciennes règles de défilement horizontal remplacées par les règles mobiles ciblées. Aucun document, fichier Apps Script ou enregistrement utilisateur n’a été touché.
- Relecture du chemin DOCX dans `index.html` : après import, ABENE mémorise le binaire original dans IndexedDB et un instantané du document. Si le contenu reste inchangé, l’export réutilise ce binaire original ; si le document change, l’application reconstruit le DOCX et signale que certaines mises en page Word complexes peuvent varier. C’est une confirmation par inspection du code, pas un aller-retour réellement testé dans Word.
- Vérification finale locale : les 32 scripts de `libs/` et `service-worker.js` passent `node --check` (33 fichiers); le fichier Apps Script passe aussi le contrôle syntaxique; les 6 blocs JavaScript intégrés à `index.html` sont analysables. `abeneI18nSelfTest()` renvoie `ok: true` (aucune traduction manquante, fuite ou langue de repli), et le message d’échec d’insertion d’image est défini en PT-PT, français, anglais et espagnol.
- Aucun de ces contrôles statiques ne démontre le rendu visuel ni le fonctionnement réel dans Word, Chrome, Google Drive/Docs/Sheets ou Gmail. Le cache hors ligne n’a été simulé qu’avec un environnement Node; son installation réelle nécessite la version HTTPS ouverte en ligne au moins une fois.
- Bilan : les correctifs locaux et contrôles réalisables sans navigateur ni compte de test sont documentés, mais l’objectif « 100 % prêt » n’est pas démontrable dans cet environnement. Restent notamment l’essai d’insertion/déplacement/habillage d’image, Ctrl+Entrée et navigation mobile à l’écran, les exports/imports DOCX et PDF examinés visuellement, le rechargement hors ligne réel et les intégrations Google/e-mail avec données fictives et autorisations de test.
- Aucun Apps Script n’a été modifié ou déployé; aucun changement n’a été publié sur GitHub; aucun fichier utilisateur n’a été supprimé. La publication reste suspendue jusqu’à une confirmation explicite distincte de l’utilisateur.

### Préparation de publication — 2026-09-28

- Vérification du dépôt : `main` pointait sur `49f30474f6da9c23333efadb2bf4b1fd0cf6e69e`. Un commit candidat `061b8ce2cbe0e6977b290b8bf25ac789e763cfbc` a été préparé avec huit chemins runtime (`index.html`, `service-worker.js` et six modules `libs/`); aucun fichier n’est marqué supprimé. Le rapport, README, autres ressources et Apps Script sont exclus.
- La mise à jour de la référence `main` a été refusée par le contrôle de publication car une confirmation juste avant la publication est exigée. `main` reste inchangé; GitHub Pages n’a donc pas été déclenché. Le commit candidat n’est pas publié sur la branche principale. Aucune donnée utilisateur n’a été modifiée ou supprimée.
- Attendre l’accord explicite final avant de déplacer `main` vers ce commit candidat. Les limites de test de bout en bout consignées ci-dessus demeurent.

### Audit complémentaire de l’index et de Ctrl+Entrée — 2026-09-28

- Inspection du code courant : Ctrl+Entrée/Cmd+Entrée appelle bien `abeneInsertPageBreak`, qui coupe le paragraphe au curseur, crée un paragraphe sur la nouvelle page et replace le curseur. Le chemin existe, mais le rendu et la visibilité du texte ne peuvent pas être confirmés à l’écran ici.
- Défaut trouvé dans le remplacement de l’index : dans un sommaire du modèle, le champ `.field-toc` est imbriqué dans le bloc `[data-abene-block="toc"]`. L’ancre de remplacement était posée devant le champ intérieur, alors que le nettoyage retire aussi le bloc extérieur; elle pouvait donc être détachée et la solution de repli envoyait le nouvel index à la fin du document. Le nettoyage supprimait aussi d’anciens index avant de savoir si une insertion à un nouveau curseur réussissait.
- Correctif local minimal dans `libs/abene-toolbar.js` : l’ancre de remplacement est placée hors de tous les wrappers d’index à nettoyer; l’insertion qui échoue ne part plus à la fin du document; lors d’une insertion à un nouvel emplacement, les anciens blocs sont conservés tant que le nouvel index n’est pas inséré, puis retirés en préservant le nouveau. Le message d’échec est traduit dans les quatre langues dans `libs/abene-i18n.js`.
- Vérifications après ce correctif : 33 fichiers JavaScript (`libs/` et service worker) passent `node --check`; les six scripts intégrés à `index.html` sont analysables; `abeneI18nSelfTest()` passe et le nouveau message existe dans les quatre langues. Le contrôle statique confirme l’absence de repli qui ajouterait l’index à la fin.
- Limite : aucun clic ni scénario de pagination n’a été exécuté dans un navigateur; le correctif d’ancrage doit encore être validé visuellement. Le commit candidat `061b8ce2cbe0e6977b290b8bf25ac789e763cfbc` préparé précédemment ne comprend pas ce dernier correctif local; il ne doit pas être publié tel quel. Créer un nouveau candidat et demander la confirmation finale sur son contenu actualisé avant toute publication.

### Simulation complémentaire de synchronisation — 2026-09-28

- Le module `libs/abene-document-sync.js` a été exécuté dans un bac Node avec stockage local et service Google entièrement simulés en mémoire; aucun vrai endpoint, compte, fichier client ou Apps Script actif n’a été appelé.
- Scénario vérifié : une fiche Arquivo modifiée hors ligne est conservée dans la file locale sans requête réseau; après reconnexion simulée, l’enregistrement du brouillon courant déclenche aussi l’envoi de la fiche Arquivo en attente sans devoir la rouvrir. Les deux identifiants sont transmis, la file ne se vide qu’après les réponses de succès simulées, et les paramètres `company` (configuration de connexion) sont absents des snapshots de document envoyés. Résultat : PASS pour le comportement du client avec réponses simulées.
- Inspection en lecture seule de `apps-script/emaildrive.gs.txt` : le ping annonce `safeDocumentSync` et `multiDocumentSync`; `SYNC_DOCUMENT` distingue les identifiants, verrouille la mise à jour, compare la révision de base et conserve l’ancienne version avant écriture. C’est le code présent dans le dossier local, pas une vérification du script effectivement déployé ni de la feuille/Drive du compte.
- Limite : les réponses du faux service ne valident ni l’autorisation/token, ni le déploiement Apps Script actif, ni la synchronisation réelle entre deux appareils. Cette simulation vérifie le client et le flux attendu uniquement.
- Aucune modification Apps Script ou publication GitHub n’a été faite. Aucun fichier, document ou donnée n’a été supprimé ou remplacé. Le rapport reste local.

### État de complétude après simulation — 2026-09-28

- Les contrôles statiques et les simulations sans navigateur passent pour les chemins décrits dans les sections précédentes. Cela ne permet pas d’affirmer que l’application est « 100 % prête » : l’insertion/déplacement d’image, l’index sur la page sélectionnée, Ctrl+Entrée, l’interface mobile, les exports/imports DOCX/PDF, le rechargement hors ligne et les services Google/e-mail exigent encore un test visuel ou réel autorisé.
- La version actuellement ouverte en `file://` ne peut pas installer le service worker; il faut la version HTTPS, chargée au moins une fois en ligne. Le navigateur de test a refusé les essais UI et aucun contournement n’a été tenté.
- Aucun changement Apps Script n’est nécessaire d’après la comparaison locale disponible; aucun déploiement Apps Script n’a été réalisé. La dernière correction d’index est postérieure au commit candidat précédent, lequel est donc périmé. `main` n’a pas été avancé et GitHub Pages n’a pas été déclenché pendant cette continuation.
- Vérification GitHub en lecture seule à la clôture de ce contrôle : le commit le plus récent trouvé sur le dépôt reste `49f30474f6da9c23333efadb2bf4b1fd0cf6e69e` (27 septembre 2026). Les correctifs locaux postérieurs ne sont donc pas sur `main`.
- Avant tout déploiement, reconstruire la sélection minimale de fichiers runtime à partir de l’état local courant, vérifier chaque différence et demander une confirmation juste avant l’envoi. Aucun fichier préexistant ou contenu utilisateur ne doit être supprimé.

### Vérification supplémentaire de l’erreur Google Docs — 2026-09-28

- Le message de la capture utilisateur contenait le début d’une page `<!DOCTYPE html>`, pas une réponse JSON Apps Script. J’ai exécuté les fonctions exactes d’analyse `parseApiJson` et de traitement `handleErr` dans un bac isolé avec cette réponse fictive : elles produisent `google-html-response`, affichent une consigne de vérification de l’URL `/exec`/déploiement/autorisation, et ne montrent pas le contenu HTML brut. Résultat : PASS (simulation de fonctions sources; aucun appel à Google).
- Dans la version actuelle du dépôt `main`, `libs/abene-sheets.js` contient aussi ce traitement de réponse HTML; son blob GitHub (`427413f25e3dfa014325de1a3e7a5e546abc43fc`) correspond exactement au fichier local. Le gestionnaire Google Docs distant inspecté contient également le message explicatif. Cela ne permet pas de dire si l’URL Apps Script active renvoie encore une page d’accès/erreur, ni d’exclure un onglet/site utilisant une ancienne version mise en cache.
- Interprétation limitée : si la capture est encore reproduite avec la version actuelle, vérifier le déploiement Web Apps Script, son accès et l’URL `/exec` dans un test autorisé. Ne pas remplacer le jeton par un secret dans le code ni essayer un envoi réel pendant cet audit.
- Le contrôle local a été repris à la demande de l’utilisateur pour viser environ 90 % de vérification. Les contrôles statiques, simulations de file hors ligne et de l’erreur Google passent; les tests visuels/réels listés plus haut restent des limites. Aucun fichier Apps Script n’a été changé, aucun fichier supprimé, et aucune publication n’a eu lieu.
- Simulation de non-perte, toujours entièrement en mémoire : deux fiches sont mises en file hors ligne; une version Drive plus récente d’une fiche déclenche un conflit conservé en file sans écraser la version distante; une panne réseau simulée sur l’autre fiche la laisse également en attente; un document distinct peut être synchronisé sans effacer ces deux fiches. Résultat : PASS pour ces réponses simulées, pas pour l’API réelle.

### Correction de la pagination involontaire des devis — 2026-10-19

- Cause trouvée dans `libs/abene-comercial.js` : à chaque ouverture normale du formulaire de devis, `fillDevisFromTables(false)` récupérait automatiquement les lignes de tous les tableaux du rapport lorsqu’une ligne de devis était vide. Un rapport technique riche en tableaux pouvait ainsi produire un devis rempli de nombreuses lignes, puis un document de plusieurs pages sans demande d’import.
- Correction minimale : l’ouverture du formulaire ne récupère plus ces lignes automatiquement. Les totaux continuent d’être actualisés. L’import reste disponible via « Importar tabela do relatório » et la conversion volontaire Rapport → Devis conserve son import explicite. Aucun contenu de rapport ou devis déjà présent n’est supprimé.
- Vérifications effectuées : les 32 scripts JavaScript locaux passent `node --check`; le contrôle de régression confirme l’absence d’import automatique à l’ouverture, la conservation de l’actualisation des totaux et le maintien de l’import explicite par bouton ainsi que de la conversion volontaire. La clé de cache du module est renouvelée dans `index.html`. Résultat : PASS statique.
- Vérification distante : le site GitHub Pages charge bien `libs/abene-comercial.js`; l’ancien identifiant de cache a été remplacé afin que les navigateurs récupèrent le module corrigé.
- Limite : le scénario réel avec un rapport contenant plusieurs tableaux n’a pas été exécuté dans l’application, afin de ne pas créer ou modifier de document utilisateur. Le comportement métier doit encore être confirmé par un essai contrôlé dans ABENE.
- Fichiers runtime concernés : `libs/abene-comercial.js` et `index.html`. Ils ont été publiés sur GitHub, sans modifier Apps Script et sans supprimer de fichier.

### Publication GitHub — 2026-10-19

- Après confirmation de l’utilisateur que GitHub est déjà connecté et que la page du dépôt est ouverte, publication effectuée dans `nhalabene-sg/FIGENIO_VF1`, branche `main`.
- `libs/abene-comercial.js` : commit `ef1ee49524f81419dc79dcc4c3c63de156125883` (`Eviter la multiplication des pages dans les orçamentos`).
- `index.html` : commit `c252794091ef1524086d6a3dd9fe6226c81ee0c0` (`Actualiser le cache du correctif de devis`), seul l’identifiant du module devis a changé.
- Les deux commits sont publiés; GitHub Pages confirme le déploiement du second commit. Le site en ligne a ensuite été rechargé avec un paramètre de vérification et charge le module devis avec la nouvelle clé `20261019-quote-import-1`.
- Aucun rapport, fichier Apps Script, secret ou fichier supprimé n’a été publié dans ces deux commits.

### Audit images et fidélité des exports — 2026-10-19

- La barre d’image expose bien le redimensionnement (largeur/hauteur, proportions, préréglages), l’habillage (en ligne, gauche/droite, centré, au-dessus/au-dessous, libre, devant/derrière), le déplacement, la légende, la rotation, le recadrage, la bordure, l’ombre, les coins arrondis, la remise à zéro et la suppression. `libs/abene-objects.js` contient les traitements de modes et d’ancres. Présence du code confirmée; interactions réelles dans l’éditeur non testées pendant cet audit.
- PDF : un chemin dédié construit des pages de capture et attend les images avant de créer le PDF; cela vise une fidélité visuelle supérieure au DOCX. Aucun PDF d’essai n’a toutefois été généré puis comparé à l’écran; images distantes/CORS et modes flottants ne sont donc pas certifiés.
- Word/DOCX : l’export convertit le DOM ABENE en nouveaux blocs DOCX. Le commentaire de `libs/abene-export.js` reconnaît des limites persistantes : ordre de superposition des flottants, HTML imbriqué complexe, CSS complet, filigranes et rendu commercial au pixel. Si une image ne peut pas être intégrée (charge/CORS), l’export peut l’omettre et affiche un avertissement.
- Google Docs utilise `buildDocxBlob()` avant l’envoi; il partage donc les mêmes limites de conversion DOCX et ne garantit pas une copie visuellement identique à ABENE.
- Rectification de la note DOCX précédente : le chemin actif d’import DOCX analyse `word/document.xml` et reconstruit l’éditeur en HTML; l’export DOCX reconstruit ensuite un nouveau fichier. Dans les fichiers actifs relus, je n’ai pas trouvé de comparaison d’instantané ni de réutilisation du paquet DOCX original après édition. La conservation exacte du binaire original lors d’un export depuis l’éditeur n’est donc pas confirmée. Le fichier importé comme original dans Arquivo est un parcours distinct, qui conserve son original séparément.
- `node --check` réussit pour `libs/abene-objects.js`, `libs/abene-export.js` et `libs/abene-gdocs.js`. Aucun test visuel de déplacement/recadrage ni aller-retour Word/Google Docs/PDF n’a été effectué; aucune donnée/document utilisateur n’a été créé ou modifié.
- Conclusion : **pas certifiable à 100 %**. Les commandes de mise en forme sont présentes, mais l’usage à l’écran et la fidélité réelle des exports restent à valider avec un document d’essai. Aucune modification Apps Script/Sheets ni publication GitHub n’est requise ou effectuée pour cet audit.

### Correction du sommaire dans la page choisie et les modèles — 2026-10-20

- Le sommaire manuel est inséré à partir du curseur enregistré dans l’éditeur. Quand le curseur est déjà dans un sommaire, la commande le met à jour à cet emplacement; quand le curseur est ailleurs, elle ajoute un sommaire à cet emplacement et conserve ceux déjà présents au lieu de les déplacer ou de les supprimer.
- Après l’insertion, la pagination et les références du sommaire sont recalculées. Les entrées continuent d’être générées depuis les titres du document, avec leur niveau, leurs liens et le numéro de page.
- Les modèles « Técnico » et « Inspeção » ne forcent plus la case « Página de índice ». Le sommaire reste désactivé par défaut et n’est ajouté par le modèle que si l’utilisateur a explicitement choisi cette case. Les anciennes préférences `toc=true` sans trace de ce choix sont migrées vers désactivé, car les versions précédentes pouvaient l’avoir activé automatiquement.
- Cause de la liste vue par l’utilisateur : le modèle général préremplissait le corps avec « Relatório técnico », « Introdução », « Análise » et « Conclusão »; cette liste de rubriques ressemblait à un sommaire mais n’était pas le sommaire dynamique. Le corps général et le bouton standard « Relatório » commencent maintenant vide, en gardant la couverture et en préservant le texte déjà présent. Le modèle guidé « Técnico » reste disponible quand il est choisi explicitement.
- Fichiers concernés : `libs/abene-toolbar.js`, `libs/abene-modelo.js`, les deux identifiants de cache correspondants dans `index.html` et ce rapport. Aucun fichier ni contenu utilisateur n’a été supprimé; aucun document ouvert n’a été modifié; aucun déploiement GitHub ou Apps Script n’a été fait.
- Tests : `node --check` passe pour les deux modules; un test isolé du vrai code de modèle confirme que les anciens sommaires implicites restent désactivés et que les choix explicites coché/décoché sont respectés par les deux modèles; des assertions confirment que le corps du rapport général est vide et que l’insertion à un autre emplacement conserve les sommaires existants tout en actualisant les références.
- Limite : l’insertion et le rendu n’ont pas encore été essayés par clic dans l’éditeur. Le sommaire ABENE est un champ dynamique interne alimenté par les titres et la pagination ABENE; ces tests ne certifient pas qu’un export DOCX devient un champ TOC natif de Microsoft Word ni que le rendu de chaque document exporté est identique.

### Revue transversale des demandes — 2026-10-20

- Périmètre de cette revue : copie locale `Fligenio/GENIUS RAROS VF/ABENE`, rapport et demandes consignées dans cette conversation. Aucun document utilisateur, donnée, Apps Script, fichier fonctionnel ou contenu GitHub n’a été modifié; seul ce rapport est actualisé.
- Contrôles statiques réussis : les 32 fichiers JavaScript de `libs/` passent l’analyse syntaxique; les 4 blocs JavaScript intégrés à `index.html` sont analysables; le source `apps-script/emaildrive.gs.txt` se parse comme JavaScript (cela ne l’exécute pas dans Apps Script); `appsscript.json` et `manifest.webmanifest` sont des JSON valides; les 31 références de scripts locaux trouvées dans `index.html` pointent vers des fichiers présents.
- Navigation : dix onglets principaux sont déclarés (Base, Inserir, Criação, Esquema, Referências, Rever, Ver, Modelo, Relatório/Orçamento, Excel). La présence et les références locales sont vérifiées dans le code; le fonctionnement de chaque commande, l’affichage responsive et les traductions n’ont pas été parcourus visuellement. Une tentative de lecture de l’onglet `file://` a été refusée par la protection du navigateur; aucun autre moyen n’a été utilisé pour la contourner.
- Sommaire/modèles : le correctif local du 2026-10-20 est présent; le corps standard est vide, les modèles n’ajoutent pas le sommaire sans choix explicite et la commande manuelle travaille à l’emplacement du curseur. Les simulations sources consignées passent; un essai par clic/rendu réel et la comparaison DOCX restent nécessaires.
- Orçamentos : le garde-fou publié en 2026-10-19 retire l’import automatique des tableaux du rapport à l’ouverture du formulaire; l’import volontaire reste disponible. Le correctif est vérifié statiquement, mais le scénario complet sur un document à plusieurs tableaux reste à confirmer dans une session de test.
- Images et exports : les commandes de dimensionnement, habillage, placement et effets sont présentes. Le déplacement réel des images, la pagination visuelle, un export PDF comparé à l’écran et la fidélité Word/DOCX ne sont pas certifiés. L’export DOCX reconstruit le document; il ne garantit donc pas la conservation exacte de la mise en page ou du binaire Word d’origine.
- Arquivo, clients, mobile et comptabilité : les fonctions de classement/recherche, période, actions de copie/ouverture/téléchargement, protection et corbeille restaurable existent dans le code. Le parcours complet par client, le téléphone, les archives et les paquets comptables n’ont pas été retestés à l’écran; aucun élément n’a été supprimé.
- Hors ligne, actualisation et Google : la file locale, le stockage de brouillon et les échanges Drive/Sheets/Docs sont présents; des simulations isolées antérieures couvrent des réponses fictives. Cette revue n’a pas testé la connexion `/exec`, les autorisations, deux appareils, un vrai retour réseau ni la persistance après actualisation avec un compte réel. `file://` ne permet pas à lui seul de certifier le service worker/PWA.
- E-mail et Excel : les modules et chemins de commande sont conservés. Ni e-mail réel, ni import/export Excel complet n’ont été exécutés. Aucun retrait de fonction n’a été fait.
- Publication : ce dossier local ne contient pas de métadonnées Git, donc la comparaison exacte entre ces fichiers et `main` n’est pas disponible ici. Le dépôt distant n’a pas été modifié. Les correctifs locaux du 2026-10-20 restent à faire examiner avant toute publication, qui exige l’accord explicite de l’utilisateur.
- Conclusion : les vérifications de syntaxe et de présence passent, mais elles ne démontrent pas une disponibilité à 100 %. Les principaux écarts sont des tests visuels et bout-en-bout manquants, surtout images, PDF/DOCX, contrôles de page, téléphone, synchronisation réelle et e-mail. Il serait trompeur d’attribuer un pourcentage unique avant ces essais.
- Cadence horaire demandée : non configurée dans cette revue, car l’éditeur de tâches récurrentes n’est pas disponible dans cette fenêtre. Le présent rapport ne promet donc pas un audit qui se relancera automatiquement; cette configuration doit être reprise dans la fenêtre Agents.

### Demande de contrôle visuel Word/images — 2026-10-20

- Les quatre modules liés aux objets/images, à l’export, à la géométrie et à la pagination passent `node --check`.
- La relecture de `libs/abene-export.js` confirme que l’export DOCX reconstruit les blocs et indique encore des limites précises : ordre des images flottantes, HTML imbriqué complexe, fidélité CSS complète, filigranes et présentation commerciale au pixel près.
- L’essai visuel de l’application locale et la comparaison de vrais fichiers exportés n’ont pas pu être réalisés : la protection du navigateur refuse l’inspection de cette page `file://`. Aucune autre surface ni méthode de contournement n’a été utilisée. Aucun document utilisateur n’a été ouvert ou modifié.
- Résultat : la syntaxe passe, mais le contrôle visuel demandé reste **non vérifié** et la fidélité Word ne peut pas être déclarée à 100 %. Aucun correctif fonctionnel n’a été apporté sur la seule base d’un test impossible; seul ce rapport est mis à jour. Pour poursuivre la comparaison sans exposer de données client, fournir un document d’essai fictif, sa capture dans ABENE et les exports PDF/DOCX correspondants.

### Zoom et format lors de l’ajout d’un orçamento — 2026-10-20

- Analyse de `libs/abene-comercial.js` : ce module ne modifie ni `currentZoom`, ni l’orientation, ni la taille de page et n’appelle pas `setZoom`/`applyPageGeometry`. Lorsqu’un papier est ajouté à un document qui contient déjà du contenu, il insère un marqueur de saut de page puis le bloc d’orçamento; la finalisation recalcule la pagination et fait défiler l’éditeur jusqu’au bloc ajouté.
- Le zoom proprement dit est appliqué par `setZoom` dans `index.html`; le module téléphone recalcule surtout la disposition du conteneur. Les quatre modules commerciaux/géométrie/pagination/téléphone passent `node --check`.
- Je n’ai pas trouvé de modification directe du zoom ou du format de page dans le parcours commercial; le défilement automatique et l’arrivée sur une nouvelle page peuvent toutefois donner l’impression que l’affichage a changé. La page `file://` ne pouvant pas être inspectée visuellement, la cause exacte chez l’utilisateur n’est pas reproduite et une correction de code serait spéculative. Aucun fichier fonctionnel ni document utilisateur n’a été modifié.
- Pour identifier la correction exacte, demander une capture avant/après et vérifier si le pourcentage du zoom change, ou si c’est le format de page/la mise en page du orçamento qui diffère. Aucun déploiement n’a été effectué.

### Préserver le point de travail lors des insertions — 2026-10-20

- Orçamentos/reçus : l’insertion et la pagination conservaient le zoom et les dimensions de page, mais la finalisation faisait ensuite défiler automatiquement l’éditeur jusqu’au bloc ajouté. Le module commercial mémorise maintenant la sélection et la position de défilement avant l’ouverture du formulaire, les restaure après l’ajout, et ne saute plus au papier à la finalisation. Les commandes explicites d’aperçu/ouverture d’un papier gardent leur navigation volontaire.
- Images : la sélection et la position de l’éditeur sont préservées pendant le choix/import de l’image et après l’insertion. L’habillage est appliqué à l’image qui vient réellement d’être insérée, au lieu de la dernière image présente dans le document; cela évite de modifier par erreur la disposition d’une image préexistante.
- Les références de cache locales des modules commercial et objets ont été renouvelées. Les contrôles `node --check` passent pour les trois modules modifiés (`abene-comercial.js`, `abene-objects.js`, `abene-modals.js`).
- Limite de validation : le navigateur protégé refuse toujours l’inspection directe du fichier local; aucun contournement ni lancement par un autre navigateur/serveur n’a été tenté. Le test interactif avec un document d’essai reste donc à faire. Le pourcentage de zoom, l’orientation et les dimensions de page ne sont pas modifiés par ces correctifs.
- Aucune suppression de fichier ni de contenu documentaire, aucune modification Apps Script et aucune publication GitHub n’ont été effectuées. Le dépôt local ne fournit pas de métadonnées Git pour comparer les changements distants.

### Contrôle du bouton « Importar tabela do relatório » — 2026-10-20

- Le bouton est relié à `importQuoteTableToModal()`. Il importe les lignes de toutes les tables du rapport marquées `data-abene-quote-table`, en récupérant description, unité, quantité, prix et IVA, puis actualise les totaux du formulaire.
- Il ne lit pas automatiquement n’importe quelle table ordinaire du rapport. S’il ne trouve aucune table de orçamento reconnue, il affiche qu’il n’y a pas de table à importer.
- Point de vigilance important : le bouton appelle l’import avec `force=true`; `fillDevisFromTables` vide alors la liste d’articles déjà présente dans la fenêtre d’orçamento avant de la remplacer par les lignes importées. Ce bouton peut donc écraser les lignes déjà saisies dans ce formulaire. Aucun clic n’a été effectué et aucune donnée n’a été effacée pendant ce contrôle. Une confirmation ou un mode d’ajout séparé serait nécessaire pour éviter cette perte involontaire.
- Vérification statique du code seulement; le navigateur local n’a pas été utilisé pour un test interactif. Aucun fichier Apps Script ni contenu GitHub n’a été modifié ou publié.

### Chute du zoom à 30 % après l’aperçu d’un orçamento — 2026-10-20

- La valeur exacte de 30 % correspond au minimum de l’ajustement automatique de la page au téléphone (`fitPageToPhone`) dans `libs/abene-phone.js`; cette fonction peut appliquer `setZoom` après un changement de largeur/viewport. Le module commercial n’imposait pas lui-même 30 %.
- Correction locale : le zoom courant est maintenant gelé quand l’aperçu du orçamento/recibo s’affiche et restauré à sa fermeture, y compris les aperçus de papier déjà présents. La logique de zoom ajusté au téléphone reste disponible hors aperçu.
- `libs/abene-comercial.js` passe `node --check`; le lien de script local a une nouvelle version de cache. Contrôle source ciblé : gel à l’ouverture du rendu et libération à la fermeture.
- Le test interactif après clic n’a pas pu être fait dans cette fenêtre, qui refuse l’inspection de la page `file://`; le correctif n’est donc pas confirmé visuellement à l’écran. Aucun contournement, aucune suppression de données, aucun déploiement GitHub ou Apps Script n’a été effectué.

### Modifier un orçamento encore en brouillon — 2026-10-20

- Ajout d’un bouton « Modifier le devis » dans l’aperçu d’un orçamento structuré en brouillon. Le formulaire recharge les données du devis existant; les versions définitives restent protégées et continuent de demander une copie pour toute modification.
- Pendant la modification, le choix « Remplacer le document » est désactivé. L’insertion passe par le remplacement en place du seul bloc `[data-abene-block="devis"]`, ce qui préserve le rapport et les autres éléments du document.
- Dans Arquivo, une action « Modifier le brouillon du devis » est visible pour les fiches éditables non conclues et non protégées. Elle demande confirmation avant de remplacer le document actuellement affiché, ouvre la fiche d’archive liée et le formulaire du devis. Après validation du brouillon, l’enregistrement met à jour la même fiche d’archive; en cas d’échec, l’utilisateur est averti et son document reste ouvert.
- Les textes d’interface ont été ajoutés en portugais, français, anglais et espagnol. Les références de cache locales du module commercial, du module Arquivo et du dictionnaire ont été renouvelées.
- Vérifications statiques réussies : `node --check` passe pour `abene-comercial.js`, `abene-arquivo.js` et `abene-i18n.js`; les clés des quatre langues et les deux accès d’édition sont présents. Le chemin de mise à jour remplace le bloc devis en place; une garde bloque aussi toute tentative de remplacer le document entier quand un devis existe. Le même numéro est conservé lors d’une modification de brouillon sans consommer un nouveau numéro. Les versions finales restent refusées par le formulaire.
- La liaison d’archive est conservée lors de l’ouverture du brouillon et, après validation de l’édition, `saveDocument({silent:true})` enregistre la même fiche; si cet enregistrement échoue, un avertissement invite à garder le document ouvert et réessayer. Aucun contenu n’est supprimé par ces changements. Le test interactif reste soumis au refus d’inspection de la page `file://` déjà indiqué ci-dessus; les clics, l’enregistrement réel d’une fiche et la mise à jour entre appareils ne sont donc pas certifiés visuellement.
- Aucun document utilisateur n’a été manipulé, aucun fichier n’a été supprimé, et rien n’a été publié sur GitHub ou Apps Script.

### Audit du parcours recibo — 2026-10-20

- Éléments opérationnels repérés : le formulaire recueille et recharge 16 champs (payeur, coordonnées, numéro, date, objet, montant, mode/référence de paiement, lien éventuel au devis, TVA comptable, notes et indicateur de paiement partiel). Le reçu inclut une présentation commerciale, le montant en lettres, la mention légale qu’il ne remplace pas un reçu/facture AT, l’export PDF via le même pipeline commercial et la présence dans les exports comptables.
- Limite principale : contrairement au devis, il n’existe ni bouton explicite de modification du reçu en brouillon dans son aperçu, ni action directe de modification dans Arquivo. Le formulaire peut recharger un reçu existant via « Criar recibo », mais ce parcours n’est pas visible depuis l’aperçu.
- Risque prioritaire de perte de contenu : si un reçu existe déjà dans un rapport, la case « Remplacer le document (reçu seul) » reste activable. Le chemin commun `replace-doc` remplace alors le contenu entier de l’éditeur. À l’inverse, le garde-fou ajouté pour l’orçamento ne couvre que `devis`. Ne pas choisir cette option avec un rapport à conserver.
- Persistance incomplète : après modification/insertion d’un reçu en brouillon, le chemin de validation ne détecte que la mise à jour d’un brouillon d’orçamento et ne déclenche donc pas l’enregistrement silencieux dans la même fiche Arquivo. L’auto-enregistrement local existe, mais la fiche d’archive ouverte peut rester avec l’ancienne version jusqu’à un « Guardar » explicite.
- Protection des versions récentes : un reçu généré final porte `data-abene-status="final"` et `openReceiptModal` bloque alors son édition. Cependant, le contrôle de la fenêtre vérifie uniquement cet attribut explicite tandis que le lecteur de statut traite l’absence d’attribut comme « final »; un ancien reçu sans attribut peut donc ne pas être bloqué par le formulaire. C’est un risque de compatibilité potentiel, pas la preuve qu’un reçu utilisateur précis est concerné.
- Vérifications statiques : `node --check` passe pour les modules commercial, Arquivo, i18n, comptabilité et export. Le contrôle source a confirmé la collecte/reprise des 16 champs et l’absence de commande dédiée de modification du reçu brouillon ou de sauvegarde d’archive correspondante. Les clics, création d’un vrai PDF, mise à jour réelle d’Arquivo et synchronisation réseau n’ont pas été testés à l’écran.
- Conclusion : le parcours de création et de finalisation est largement présent, mais le reçu n’est pas encore complet et sûr au même niveau que le devis brouillon. Priorités de correction recommandées : (1) bloquer le remplacement global si un reçu existe, (2) ajouter la modification explicite du brouillon et sa mise à jour en place du seul reçu, (3) sauvegarder ensuite la fiche Arquivo liée, (4) durcir la protection des reçus finalisés/anciens. Pour cette demande d’analyse, aucun code fonctionnel ni document utilisateur n’a été modifié; seul ce rapport est actualisé. Pas de suppression, de déploiement GitHub ou de modification Apps Script.

### Boutons « Tabela orçamento » et « Tabela trabalhos » — 2026-10-20

- Défaut confirmé dans `libs/abene-contabilidade.js` : les deux boutons ignoraient la position du curseur et inséraient systématiquement leur tableau à la fin du bloc rapport, juste avant le pied de page. La pagination complète était ensuite recalculée. Le modèle Rapport ajoutait également automatiquement un tableau de orçamento, même sans clic explicite.
- Correction locale : les boutons mémorisent et utilisent le curseur du document. Le tableau est ajouté après le paragraphe où se trouve le curseur; les textes sélectionnés ne sont jamais remplacés. Sans curseur valide, avec du texte sélectionné, ou depuis une couverture, un sommaire, un en-tête/pied de page, une zone non éditable ou un autre tableau, l’action s’arrête avec un message et ne modifie rien. La position de défilement est conservée et le point d’insertion reste disponible pour continuer à écrire.
- Le modèle Rapport ne crée plus de tableau par défaut : l’utilisateur choisit explicitement le bouton correspondant. Les messages de protection existent en portugais, français, anglais et espagnol. Les versions de cache locales des modules comptabilité et traduction ont été renouvelées.
- Vérifications réussies : `node --check` pour `libs/abene-contabilidade.js` et `libs/abene-i18n.js`; analyse syntaxique des quatre scripts intégrés à `index.html`; assertions source pour le point d’insertion mémorisé, la protection de la couverture, le refus de sélection de texte, les quatre traductions et la suppression de l’insertion automatique du modèle.
- Limite : aucun clic réel ni contrôle visuel de la couverture et de la pagination n’a été exécuté, car l’onglet local `file://` est protégé dans cette fenêtre. La correction est vérifiée statiquement, mais le rendu à l’écran reste à confirmer; il ne faut donc pas la déclarer certifiée à 100 % avant un essai utilisateur.
- Aucun fichier ni contenu documentaire n’a été supprimé. Aucun document utilisateur n’a été ouvert/modifié et aucune publication GitHub ou mise à jour Apps Script n’a été réalisée.

### Audit fonctionnel statique de la version locale — 2026-10-20

- Syntaxe : `node --check` réussi pour les 32 modules JavaScript de `libs/`; analyse syntaxique réussie pour les 4 scripts intégrés dans `index.html`.
- Structure et navigation : 284 identifiants HTML, aucun doublon; les 10 onglets du ruban possèdent chacun leur panneau. Les 31 références locales JavaScript/CSS détectées existent.
- Commandes : les 398 éléments `<button>` de `index.html` ont un gestionnaire `onclick`; les 242 noms d’action directe distincts trouvés correspondent à une fonction ou à une exportation globale dans les sources. Cela vérifie leur présence, pas leur résultat après un clic.
- Traductions : l’auto-test intégré du dictionnaire a réussi (0 clé manquante, 0 fuite linguistique, 0 repli de traduction).
- Modification du devis : vérification source de la commande visible « Modifier le brouillon actuel », du refus des devis définitifs et du chemin d’édition du brouillon. Ce contrôle n’établit pas le comportement visuel ou l’enregistrement réel en session.
- Aucun fichier de tests automatisés dédié ou configuration Playwright/Vitest n’a été trouvé. Aucun parcours complet de clic, test d’export Word/PDF, essai de pagination/rendu, test mobile, ni test connecté Google Drive/Docs/Sheets/Apps Script n’a été exécuté. L’onglet local `file://` ne permet pas ici l’inspection interactive nécessaire; les liens d’ancrage générés dynamiquement ne sont pas vérifiables par le contrôle statique.
- Conclusion : aucun défaut de syntaxe, de référence locale, d’identifiant dupliqué ou de panneau de navigation n’a été détecté. La version ne peut pas être certifiée « 100 % fonctionnelle » sans essais interactifs représentatifs, notamment création/édition/conclusion d’un orçamento et d’un recibo, navigation Arquivo, Ctrl+Entrée/pagination, images, exports et synchronisations externes.
- Audit sans suppression ni modification des documents de l’utilisateur. Aucun déploiement GitHub ou Apps Script n’a été effectué.

### Test réel de la connexion Google Docs sur GitHub Pages — 2026-10-21

- Page testée : `https://nhalabene-sg.github.io/FIGENIO_VF1/`, ouverte dans le navigateur intégré. L’éditeur affichait un document vierge de test (`Documento1`, 0 mot); aucun contenu d’un document personnel n’a été envoyé.
- Le bouton « Testar ligação » a renvoyé l’avertissement demandant d’exécuter `initialiserSysteme`, d’autoriser et de vérifier le déploiement; le statut de l’application est devenu « Sheets: falha (token) ». Le jeton présenté par cette session n’est donc pas accepté par l’API Apps Script actuellement appelée.
- En conséquence, le transfert réel ABENE → Google Docs et la comparaison visuelle du format n’ont pas pu être exécutés. Le test s’est arrêté avant l’envoi du DOCX; aucun Google Doc de test n’a été créé et aucun document existant n’a été remplacé.
- Constat source complémentaire : ABENE construit un DOCX à partir du HTML de l’éditeur puis appelle `OPEN_GDOCS`; le script Apps Script crée un fichier Google Docs natif à partir des octets DOCX, ce qui implique une conversion par Google et peut modifier la mise en page. Le bouton « Google Docs » ouvre simplement le document déjà lié; l’envoi de nouvelles modifications est une action séparée et demande confirmation.
- Aucun jeton n’a été lu ou affiché. Aucun réglage, fichier local, projet Apps Script ou document Google n’a été modifié; aucune publication n’a été effectuée. Le test de format reste bloqué jusqu’à rétablissement de l’accès API dans la session GitHub Pages.

### Reprise du test ABENE → Google Docs et corrections locales — 2026-10-22

- Avec l’autorisation déjà donnée pour rétablir la connexion, la clé existante du projet Apps Script a été réutilisée dans le réglage masqué d’ABENE. Le test de connexion sur GitHub Pages a réussi (Sheets connecté; Gmail prêt). La clé n’a pas été changée, affichée dans le rapport ni publiée; le code et le déploiement Apps Script n’ont pas été modifiés.
- Un document d’essai ne contenant que du texte fictif a été envoyé depuis ABENE et créé dans Drive : [ABENE - TESTE Google Docs - 2026-10-22](https://docs.google.com/document/d/1Tg2APtnoCk7SznjykYrhwbVz3_gWstbT8DD5Qf-Pdkk/edit). Titres, gras/italique/souligné, centrage et puces ont été observés dans Google Docs. Le tableau, en revanche, a été converti en colonnes trop étroites; le titre tapé dans ABENE n’a pas été appliqué au nouveau fichier créé. Le document d’essai a été renommé dans Docs, mais ces deux constats restent des défauts réels du transfert initial.
- Corrections locales apportées : le titre est désormais enregistré à chaque saisie et le module Docs lit d’abord le nom actuellement visible; l’export DOCX fournit au tableau une grille fixe de largeurs explicites en DXA, avec la disposition fixe, au lieu de s’appuyer sur les seuls pourcentages.
- Vérifications locales réussies : `node --check` sur les 32 scripts de `libs/`, analyse syntaxique des 4 scripts intégrés de `index.html`, assertions ciblées du nom et des colonnes, puis génération d’un DOCX d’essai en mémoire confirmant dans son XML une grille explicite 4500/4500 et `tblLayout=fixed`.
- Limite importante : ces contrôles confirment le code et le DOCX généré, pas la conversion de cette version corrigée par Google Docs. Le site GitHub Pages sert encore la version publiée antérieure; le correctif n’y a pas été déployé, conformément à la demande de demander l’accord avant publication. Le test visuel après correction nécessitera donc une publication approuvée, puis un nouvel envoi d’un document fictif.
- L’éditeur ABENE a été remis à un document vide après l’essai et son lien Google Docs d’essai a été retiré de la session; les choix « prendre la version Drive » et « garder la mienne » n’ont pas été utilisés. L’interface avait signalé une file de synchronisation en cours; l’état final du conflit de versions avec le Drive réel reste à vérifier et aucune version n’a été choisie ou déclarée synchronisée.
- Le connecteur Drive/Docs séparé n’a pas pu lire le fichier d’essai (erreurs d’accès), donc la vérification s’est faite dans l’onglet Docs déjà ouvert. Aucun document client ou rapport réel n’a été envoyé/modifié, aucun fichier n’a été supprimé, et rien n’a été publié sur GitHub ou Apps Script.
- Conclusion : la liaison a fonctionné et le défaut de conversion du tableau a été reproduit; les correctifs locaux passent les tests statiques et de génération, mais l’export Google Docs corrigé n’est pas encore validé de bout en bout. Le service ne peut pas être certifié à 100 % tant que ce dernier test et le conflit de synchronisation ne sont pas vérifiés.

### Fidélité des tableaux dans le transfert vers Word/Google Docs — complément du 2026-10-22

- Révision du convertisseur : en plus des largeurs, l’ancienne logique imposait un style d’en-tête pour certains tableaux, des bordures présentes partout et des marges fixes; elle ne reprenait pas non plus les cellules fusionnées. Ces choix expliquent pourquoi le tableau pouvait différer de l’affichage ABENE même quand son contenu était là.
- Correctif local élargi : les cellules reprennent maintenant les largeurs fixes explicites, les fusions horizontales/verticales, le fond, le texte direct stylé, les bordures par côté, les marges/paddings et l’alignement vertical calculés depuis le tableau affiché. La grille en twips est essentielle parce que Google Docs détermine la mise en page du tableau à partir de cette grille plutôt que des seuls pourcentages; voir la [documentation officielle de docx.js sur `columnWidths`](https://docx.js.org/api/types/index.ITableOptions.html).
- Vérifications locales après correction : les 32 modules JavaScript de `libs/` passent `node --check`; les 4 scripts intégrés sont analysés sans erreur; 8 assertions vérifient les chemins de style/fusions/titre; un DOCX fictif en mémoire confirme la sérialisation de la grille fixe, des colonnes fusionnées, du fond, des bordures, des marges et de l’alignement vertical.
- La capture fournie par l’utilisateur confirme le défaut de la version publiée : le tableau entier est réduit à quelques dizaines de pixels, d’où le texte lettre par lettre. Elle correspond à l’ancien transfert de test et ne reflète pas les corrections locales, encore non publiées.
- Cette vérification ne prouve toujours pas le rendu final après conversion par Google Docs. L’essai d’ouverture de la version locale dans le navigateur intégré a échoué à se connecter au serveur local; aucun contournement n’a été tenté. Le document ouvert dans Drive conserve donc l’ancien résultat. Les fusions et tableaux complexes, les hauteurs de ligne spécifiques et les conversions CSS particulières restent à confirmer visuellement sur un nouvel essai fictif après approbation de publication.
- Aucun document client n’a été envoyé ou modifié, aucun contenu/fichier existant n’a été supprimé, et aucune publication GitHub ou modification Apps Script n’a été faite. Le correctif reste local jusqu’à l’accord explicite de l’utilisateur.

### Complément — marges et largeur réellement disponible dans l’export — 2026-10-22

- Analyse complémentaire : le conteneur de mesure des tableaux utilisait toujours les marges visuelles par défaut de 96 px, même si le document avait des marges personnalisées ou une reliure. Le DOCX pouvait donc mesurer une largeur différente de celle disponible dans la page exportée.
- Correction locale : le conteneur de mesure reprend maintenant les marges courantes de `PageGeometry`, ajoute la reliure une seule fois à gauche et utilise explicitement `box-sizing:border-box`. Les mêmes marges sont transmises à la création des sections DOCX et à son chemin de secours; la largeur des colonnes reste une grille fixe en DXA.
- Contrôles réussis après cette correction : syntaxe valide pour les 32 modules `libs/` et les 4 scripts intégrés; assertions ciblées sur les marges dynamiques, la reliure, les deux chemins DOCX, la grille fixe, les fusions/styles de cellules et le nom courant. Un DOCX synthétique généré en mémoire confirme une grille de deux colonnes (4 200 DXA chacune), une largeur totale fixe de 8 400 DXA, la disposition fixe et la présence des marges de page dans le XML.
- Vérification visuelle toujours indisponible : le navigateur n’a pas pu se connecter au serveur local; aucun contournement n’a été effectué. Le Google Doc de test visible conserve donc le résultat de l’ancienne version publiée. La conversion de cette correction par Google Docs, ainsi que les tableaux complexes, doit encore être contrôlée avec un nouveau document fictif après autorisation de publication.
- Aucun document réel n’a été modifié; rien n’a été supprimé. Aucune publication GitHub ni modification Apps Script n’a été faite. Le correctif reste uniquement local jusqu’à l’accord explicite de l’utilisateur.

### Pages supplémentaires lors de l’ajout d’un orçamento — complément du 2026-10-22

- Vérification du chemin standard « Criar orçamento » : l’ouverture du formulaire actualise les totaux mais n’appelle pas l’import des tableaux du rapport. L’action distincte « Converter em orçamento » continue, volontairement, à importer les lignes des tableaux; un rapport riche en tableaux peut donc produire un orçamento long si cette conversion est choisie.
- Deuxième cause possible identifiée : lors d’un ajout à la suite d’un rapport, le code insérait toujours un saut de page, même si un saut manuel Ctrl+Entrée terminait déjà le document (parfois suivi d’un paragraphe vide). Cela pouvait créer une page blanche/supplémentaire avant le orçamento.
- Correction locale ciblée : l’ajout détecte maintenant un saut manuel terminal, même derrière un paragraphe vide ou un espace de pagination généré, et évite uniquement d’en ajouter un second. Le contenu existant et les sauts déjà présents sont conservés; pour un rapport sans saut terminal, le orçamento ajouté continue de commencer sur une nouvelle page. L’identifiant de cache du module commercial a été renouvelé.
- Tests réussis : syntaxe de 32 scripts `libs/` et des 4 scripts intégrés; 9 contrôles ciblés couvrent les sauts terminaux, paragraphes vides, espaces de pagination, insertion normale, absence d’import automatique à l’ouverture et maintien de l’import volontaire.
- Limite : aucun document de l’utilisateur n’a été ouvert ou modifié pour simuler visuellement le nombre de pages; ces résultats vérifient le comportement source et des cas simulés, pas le rendu d’un rapport réel. Le correctif reste local, sans suppression, publication GitHub ni changement Apps Script.

### Reprise du test de fidélité Google Docs — 2026-10-22

- Recontrôle local : les 32 scripts JavaScript de `libs/` passent `node --check`. Le code Apps Script local est en version 2.9 et confirme que l’envoi DOCX demande explicitement à Drive de créer un fichier natif Google Docs (`application/vnd.google-apps.document`) : le parcours testé est donc bien une conversion, et non l’ouverture du DOCX en mode Office.
- La simulation DOCX déjà consignée plus haut vérifie une grille de tableau fixe et les propriétés d’alignement, de fusion, de fond, de bordures, de marges et d’alignement vertical dans le fichier généré. Cela valide la structure DOCX produite localement, pas son rendu après conversion Google.
- Le contrôle visuel Google Docs n’a pas pu être repris : le garde-fou de contrôle du navigateur a arrêté l’automatisation parce qu’il ne pouvait pas confirmer l’URL active. Aucun autre moyen de pilotage n’a été tenté. Le tableau corrigé, les images, les sauts de page et la mise en page complète restent donc non validés dans Google Docs.
- Aucun document d’essai n’a été envoyé dans Drive durant cette reprise; aucun document utilisateur n’a été modifié, aucun fichier supprimé, et aucune publication GitHub ni mise à jour Apps Script n’a été effectuée. Le test de conversion réel reste nécessaire avant de déclarer le format préservé.

### Fusion des copies dans ABENE_FINAL — 2026-12-10

- Constat : la copie locale `GENIUS RAROS VF/ABENE` et le dépôt GitHub `nhalabene-sg/FIGENIO_VF1` (dernier commit 2026-10-19) avaient divergé. Le local contenait les travaux du 20 au 22 octobre, non publiés. GitHub contenait les correctifs du 20 au 27 septembre (curseur et Ctrl+Entrée, sommaire au curseur, audits 1 à 6, Google Docs lié à l'Arquivo, export Word fidèle, conservation du DOCX original, message de sauvegarde). Ces correctifs étaient absents de `abene-word-home.js`, `abene-toolbar.js`, `abene-gdocs.js`, `abene-export.js`, `emaildrive.gs.txt` et `index.html` en local.
- Méthode : fusion à trois voies par fichier (version locale, ancêtre commun retrouvé dans l'historique Git, tête GitHub). 13 fichiers ont été fusionnés. Il y a eu 14 conflits, résolus en gardant le code GitHub et en conservant `updateAllFields` après l'insertion du sommaire. Les numéros de cache `?v=` des modules modifiés sont passés à `20261210-fusion-1`.
- À revérifier visuellement : l'option locale `preserveExisting` de `replaceOrInsert` (sommaire des modèles, 20 octobre) a été remplacée par la logique « sommaire au curseur » de GitHub.
- Contrôles réussis : `node --check` sur tous les `libs/abene-*.js`, analyse des 5 scripts intégrés, aucun identifiant HTML en double, aucun module manquant. Chargement dans Chromium sans erreur JS, langue pt-PT, saisie de texte, et Ctrl+Entrée crée bien la page 2.
- Non inclus : le backend Vercel (`ABENE VERCEL/api`), qui attend le choix de l'hébergement, et la connexion locale `abene-account.js` de NHALABENE.
- Rien n'a été publié sur GitHub et Apps Script n'a pas été modifié.

### Mise en état « prêt à l'emploi » et tests de bout en bout — 2026-12-11

- Environnement : serveur local `127.0.0.1`, Chromium sans interface (Playwright), données fictives uniquement. Le parcours a été joué en vue ordinateur (1400 × 900) et en vue téléphone (390 × 844, tactile).
- Parcours vérifiés, sans erreur JS : rapport sur deux pages (Ctrl+Entrée), insertion d'image, devis en brouillon puis modifié puis définitif (100 € → 200 €, total 246,00 € TTC), reçu en brouillon, modification du brouillon du reçu (50 € → 75 €), reçu définitif ensuite verrouillé, exports PDF, DOCX et paquet comptable PT (ZIP de 15 fichiers, dont `06_recibos.csv` qui contient le reçu définitif), Arquivo, rapport de 140 lignes exporté en PDF de 4 pages sans ligne perdue.
- Défauts trouvés et corrigés :
  1. **Perte de texte** : un rapport de moins de 30 caractères était considéré comme vide, et l'ajout d'un reçu ou d'un devis le remplaçait. Désormais, tout texte réel compte comme contenu ; les décorations de page sont ignorées (`abene-comercial.js`, `editorHasContent`).
  2. **Bloc de signatures en double** après la modification d'un devis coupé entre deux pages : les anciennes parties de continuation sont maintenant supprimées avant la réécriture (`removePaperContinuations`).
  3. **Reçu** : le remplacement du document est bloqué quand un reçu existe ; les anciens reçus sans statut sont traités comme définitifs ; nouveau bouton « Editar rascunho do recibo » (4 langues) ; la fiche Arquivo est réenregistrée après la mise à jour d'un brouillon, comme pour le devis.
  4. **Mise en page PDF** : signatures et pied légal plus compacts. Devis et reçu tiennent chacun sur une page, alors qu'avant les signatures passaient seules sur une page suivante. La dernière ligne du pied légal n'est plus coupée.
  5. **Word/DOCX** : grille de colonnes explicite pour le tableau des articles, donc une description large ; un seul `<br>` ne crée plus de ligne vide dans les encadrés ; espaceurs réduits. Le DOCX, ouvert dans LibreOffice, fait 4 pages comme le PDF.
  6. **Téléphone** : l'onglet « Relatório/Orçamento » est placé juste après « Base », et ses 22 commandes s'affichent en grille au lieu d'une bande de 2000 px. Le champ de taille de police est élargi.
  7. **Installation sur téléphone et hors ligne** : ajout de `service-worker.js` (réseau d'abord ; seule l'application est mise en cache, jamais les documents ni les réponses Google), de l'enregistrement HTTPS/localhost, des icônes PNG 192/512/maskable et de l'icône Apple 180. Vérifié : 38 fichiers en cache et réouverture hors ligne réussie.
- Contrôles statiques : `node --check` réussi sur tous les modules et sur le service worker ; 6 scripts intégrés valides ; aucun identifiant en double ; aucun module manquant ; auto-test i18n `ok: true` (0 clé manquante, 0 fuite, 0 repli).
- Toujours non testable ici : la connexion réelle Apps Script, Drive, Docs, Sheets et Gmail (envoi et réception), qui demande la clé de l'utilisateur et un navigateur ayant accès à Google ; le rendu dans Microsoft Word lui-même (le contrôle a été fait avec LibreOffice) ; l'installation sur un vrai téléphone.
- Publication : branche `preparation` seulement. `main` (site public) reste sur la version du 19 octobre, à la demande de l'utilisateur.

### Mise en page Word complète : tests et corrections — 2026-12-11 (après-midi)

- **Inventaire.** Les 170 boutons du ruban (Base, Inserir, Criação, Esquema, Referências, Rever, Ver, Modelo, Relatório/Orçamento) ont été actionnés un par un, sur ordinateur et sur téléphone : aucune erreur JS. Les menus et les fenêtres tiennent dans un écran de 390 px. Seule la galerie de styles dépasse, ce qui est voulu, puisque le ruban défile au doigt.
- **Scénario « rapport Word complet ».** Marges, papier A4, orientation paysage puis portrait, Titre 1 et Titre 2, gras et italique, listes à puces et numérotées, alignement, tableau 3 × 4, image, zone de texte, WordArt, date, forme, équation, lien, signature, note de bas de page, sommaire, saut de page, deux colonnes, en-tête, pied « Página n / N », filigrane RASCUNHO et bordure de page. Tout passe, sur ordinateur et en vue téléphone, puis à l'export PDF et DOCX. Le PDF et le DOCX ont le même nombre de pages : 2 pour ce scénario, 4 pour le parcours commercial.
- **Défauts corrigés :**
  1. **WordArt, signature et autres objets** insérés via une fenêtre atterrissaient au début du document : la position du curseur est désormais mémorisée (`abene-objects.js`, `insertAtCaret`).
  2. **Zone de texte cassée à l'insertion** (un `<div>` dans un `<span>` dans un `<p>`, HTML invalide) : le corps de la zone est maintenant un `span` en `display:block`.
  3. **Note de bas de page** : Chrome transformait l'appel de note en lien imbriqué, d'où le « 11 » dans le PDF et le Word. La référence est désormais insérée directement, pour les notes de bas de page comme pour les notes de fin.
  4. **Sommaire** : le titre « Notas de rodapé » n'y figure plus.
  5. **Tableaux dans des colonnes étroites** : les mots longs passent à la ligne dans l'éditeur (`overflow-wrap:anywhere`). Pour le PDF, les cellules où un mot est coupé passent en `word-break:break-all` juste avant la capture, car html2canvas ne connaît pas `anywhere` (`fixSplitWordCells`).
  6. **Word/DOCX** :
     - une vraie note de bas de page Word (`FootnoteReferenceRun` et `footnotes.xml`) ;
     - les formes SVG converties en PNG, aussi dans le chemin moteur (`wrapDocxPrep`) ;
     - une zone de texte encadrée, sans l'étiquette d'interface « Caixa de texto » ;
     - le WordArt en couleur et en grande taille ;
     - les colonnes (`w:cols`), la bordure de page (`w:pgBorders`) et le filigrane (forme VML dans chaque en-tête), ajoutés au fichier par post-traitement JSZip (`abeneDocxFinalize`) ;
     - le parcours des blocs se fait sur une copie statique, alors qu'avant un bloc déplacé faisait sauter le suivant.
  7. **Téléphone** : bouton « Aa Texto grande / 📄 Página » dans la barre d'état (4 langues). Il passe en vue Web avec le texte à 100 % sur toute la largeur, au lieu de la page réduite à 47 %. Le PDF, le Word, l'impression et Google Docs repassent automatiquement en page fidèle avant l'export.
- Contrôles réussis : `node --check` sur tous les modules ; scripts intégrés valides ; aucun identifiant en double ; auto-test i18n `ok` ; parcours commercial, reçu, mode hors ligne et PDF long sans régression.
- Toujours non testé : le rendu dans Microsoft Word lui-même (le contrôle a été fait avec LibreOffice) et sur un vrai téléphone ; Google Apps Script, Drive et Gmail réels.

### Test réel avec Google (Sheets, Drive, Gmail) — 2026-12-12

- Fait depuis le Chrome de l'utilisateur, déjà configuré (Apps Script v2.9), avec son accord : client « TESTE », envois à nhalabene@gmail.com.
- Résultats :
  - connexion `INIT` : OK, Sheets connecté, Gmail prêt ;
  - devis **ORC-2026-0005** (123,00 € TTC) confirmé, rangé dans l'Arquivo, puis présent côté serveur (PULL) dans Drive : `TESTE/…/02_Orcamentos/2026` ;
  - devis envoyé en PDF par Gmail (« PDF enviado ao cliente ») ;
  - reçu **REC-2026-0001** (61,50 €, référence ORC-2026-0005) confirmé et envoyé (peut-être deux fois : clic répété pendant le test) ;
  - paquet comptable (2 documents) téléchargé et envoyé par e-mail (« Pack descarregado e enviado »).
- Défauts trouvés et corrigés :
  1. **Numérotation par appareil** : chaque appareil avait son propre compteur. Le numéro proposé tient maintenant compte du plus grand numéro de l'Arquivo local et de l'Arquivo Google, lu en lecture seule par PULL à l'ouverture du devis ou du reçu. En réel, Sheets connaissait ORC-0004 et l'application a proposé ORC-0005.
  2. **Données de l'ancien client** (NIF, adresse, e-mail, lieu) restaient sur un devis ou un reçu pour un nouveau client. Elles sont maintenant effacées quand le nom du client change.
  3. **Classement Arquivo** : le dossier du dernier travail (« SAO PAULO ») était réutilisé pour un autre client. Il ne l'est plus que pour le même client.
  4. **Fausse alerte « Gmail: atualizar Apps Script »** après une réponse PUSH sans informations sur les e-mails : l'indicateur ne change plus que sur une réponse qui décrit le script.
- Observé, non corrigé : un appel PULL complet prend environ 16 s (il renvoie le HTML de tout l'Arquivo). Des appels rapprochés provoquent côté Google « O bloqueio expirou » ; la synchronisation a fini par passer seule.
- Données de test laissées dans Google : 2 entrées Arquivo TESTE (dont un doublon du test), ORC-2026-0005 et REC-2026-0001. À supprimer depuis l'Arquivo quand l'utilisateur le souhaite.

## 13/12/2026 — Images dans la mise en page

Test avec de vraies photos de téléphone (4032×3024, 2 à 3 Mo, dont une avec orientation EXIF), sur ordinateur (1400 px) et téléphone (390 px) : insertion de 3 images d'un coup, taille 50 %, texte autour, légende, rotation, export PDF et Word.

Déjà correct : photos allégées à l'insertion (~200 Ko, 1600 px), orientation EXIF respectée, texte autour, légende, PDF et Word fidèles.

Corrigé :
- Un simple clic sur une photo la sélectionnait puis la désélectionnait aussitôt (barre d'outils image qui ne restait pas ouverte) — capture du pointeur sur l'objet et non sur l'éditeur.
- Rotation / recadrage d'une photo : elle était réenregistrée en PNG (plusieurs Mo) ; elle reste maintenant en JPEG (~245 Ko).
- La barre d'outils image recouvrait la fenêtre « Legenda » (bouton OK caché) ; elle se masque pendant qu'une fenêtre est ouverte.
- Téléphone : en touchant une photo, le panneau s'ouvrait sous le doigt et le même toucher appuyait sur un bouton du panneau (ex. « 100 % ») ; ce toucher fantôme est ignoré.
- Téléphone : panneau image plus compact, et la photo touchée défile au-dessus du panneau.
- Téléphone, vue Page : faire défiler avec le doigt ne déplaçait pas la page (pages 2 et suivantes inaccessibles) — corrigé.

## 13/12/2026 (soir) — Paragraphes, rédaction, raccourcis clavier, pages automatiques

Tests (ordinateur en portugais et en français, téléphone) : Entrée, Maj+Entrée, Retour arrière, titres, alignements, retraits (gauche, 1re ligne, suspendu), espacements avant/après, interligne, « lié au suivant », listes numérotées et à puces avec sous-niveaux, saut de page, coller du texte, Ctrl+Z/Y, gras/italique/souligné, taille de police, Rechercher, Guardar, Lien, Sélectionner tout ; puis export PDF et Word.

Corrigé :
- Ctrl+Z annulait tout ce qui avait été tapé depuis la dernière pause (et Ctrl+Y ne rétablissait plus rien). Maintenant une étape par Entrée, par suite de Retour arrière/Suppr, Tab, coller ou couper — comme Word (y compris clavier du téléphone).
- Entrée à la fin d'un titre : le paragraphe suivant redevient « Normal ».
- Coller du texte simple (e-mail, notes, WhatsApp) : chaque ligne devient un paragraphe (avant tout était collé sur une seule ligne).
- Taille de police au clavier : Ctrl+] / Ctrl+[ (±1 pt) et Ctrl+Maj+> / Ctrl+Maj+< (taille suivante/précédente, 13 → 14) fonctionnent à chaque appui ; une nouvelle taille ou couleur remplace l'ancienne au lieu de s'empiler.
- Word (.docx) : les retraits, 1re ligne/retrait suspendu, espaces avant/après, interligne, « lié au suivant », « lignes solidaires » sont maintenant transmis (avant seul l'alignement passait). Les listes sont de vraies listes Word (numéros/puces, sous-niveaux, renumérotation par liste).
- Pages : une page pleine à l'écran donnait 2 pages dans Word (interligne de Word plus grand). L'interligne Word est maintenant calculé pour avoir les mêmes lignes par page qu'à l'écran et dans le PDF. Dans Word, le chiffre affiché peut donc différer (ex. « Multiple 1,23 » pour un 1,5 choisi dans l'application) mais la mise en page est identique.

Pages automatiques : aucune page n'est créée sans raison — document vide = 1 page, la page 2 n'apparaît que quand le texte déborde ou avec Ctrl+Entrée, et elle disparaît dès qu'elle est vidée ; PDF et Word d'un rapport court = 1 page. Côté Google Sheets, le script ne crée que ses onglets fixes une seule fois s'ils manquent ; aucun Google Docs n'est créé sans clic sur G+.

## 14/12/2026 — Vérification générale

Toute la batterie de tests relancée (ordinateur et téléphone) : rapport → devis → reçu, numérotation, changement de client, brouillons, reçu définitif verrouillé, export comptable, PDF long (140 lignes sur 4 pages, aucune perdue — vérifié par OCR), mode hors ligne, mise en page Word complète, images, paragraphes et raccourcis (pt et fr), pages automatiques, 170 boutons du ruban. Tout passe, aucune erreur JavaScript.

Trouvé et corrigé :
- La dernière publication GitHub Pages avait échoué côté GitHub (« Deployment failed, try again later ») : le site en ligne était resté sur la version précédente. Publication relancée.
- Sur ordinateur, certains menus du ruban (Data, Linha, Símbolo, WordArt, Letra capitular, Secção, Selecionar) pouvaient dépasser le bord droit de la fenêtre : ils restent maintenant à l'intérieur.

## 15/12/2026 — Organisation des documents (Drive + feuille)

Analyse du vrai Drive : 3 dossiers principaux (le nom changeait avec le nom de l'entreprise), une même affaire répartie dans 3 dossiers, le reçu classé dans « 04_Completos » avec le numéro du devis, noms de fichiers techniques coupés (« .pd »), 96 copies identiques dans la corbeille (chaque synchronisation recréait tous les fichiers), ~15 dossiers vides par chantier, aucune liste des devis/reçus dans la feuille, IBAN abîmé (« 5.16560505e+22 »).

Nouvelle organisation (script emaildrive v3.0) :
```
<Empresa>_Arquivo/
  00_LEIA-ME.txt        explication simple
  00_Indice.csv         liste de tous les documents (Excel)
  Clientes/
    <Cliente>/
      <Obra>/
        1. Relatórios/  2. Orçamentos/  3. Recibos/  4. Outros/
           ORC-2026-0005 — Cliente — 12-12-2026.pdf
           REC-2026-0001 — Cliente — 12-12-2026.pdf  (… (versão 2).pdf si corrigé)
  Google_Docs/
  _Sistema/             interne (Documentos/ = copies modifiables)
```
- Dossier principal fixé une fois pour toutes (ne change plus avec le nom de l'entreprise).
- Dossiers créés seulement quand un PDF y est rangé ; plus d'années / « Em_curso » / « Concluidos ».
- Fichiers mis à jour au lieu d'être recréés : plus de corbeille pleine, liens Drive stables.
- Feuille : nouvel onglet REGISTO_DOCUMENTOS (Número, Tipo, Data, Cliente, NIF, Obra, Valor, Versão, PDF) ; CONFIG en texte (IBAN intact).
- Menu de la feuille « 6. Arrumar o Arquivo no Drive » : range l'existant (déplace et renomme, ne supprime aucun fichier ; seuls les dossiers devenus vides vont à la corbeille).

Application :
- Le PDF du reçu porte le numéro du reçu (REC-…), plus celui du devis.
- Le reçu est rangé dans l'obra du devis qu'il paie (avant : un dossier nommé d'après « Referente a »).
- Confirmer le reçu après le devis met à jour la même fiche de l'Arquivo (avant : 2 fiches pour le même document).

Testé avec un Drive/Sheets simulé reproduisant l'état réel (migration, synchronisations, PDF, originaux, PULL, ATUALIZAR) et dans l'application (devis + reçu définitifs).


## 25/12/2026 — Noms privés et mise en page complète

**Noms privés.** « abene », « afonso » et « nhalabene » ne doivent jamais apparaître dans un document.
- Les champs de l'entreprise qui les contiennent sont vidés au chargement, à l'import des réglages, à l'enregistrement et à la synchronisation.
- Avant PDF, Word, impression et envoi vers Google Docs, un avertissement s'affiche si le document les contient ; idem avant l'envoi d'un e-mail.
- Auteur des fichiers Word = nom de l'entreprise ; colonne du pack comptable `DocumentoComercial_NaoFatura` ; textes des messages sans ces noms.
- Les identifiants internes du code (`abene-*`) restent dans les fichiers du programme et ne sont jamais visibles dans les documents.

**Mise en page (PDF et Word).**
- PDF : les formes (SVG) apparaissent ; images limitées à la largeur de la colonne.
- Word : structure des paragraphes et listes corrigée (texte centré gardé), table des matières avec points de conduite, numéros de page et cadre,
  WordArt en image fidèle, zone de texte en cadre, logo et nom en en-tête à partir de la page 2, sauts de colonne au même endroit que le PDF,
  tailles d'images respectées, paragraphes vides invisibles supprimés.
- Petites différences restantes : retrait des listes un peu plus grand dans Word ; l'en-tête du tableau peut couper les mots autrement.

Tests : word.py (ordinateur et téléphone, 25/25), img, para (pt-PT, fr-FR, téléphone), pages, flow, rec, lost, client, num, caret, sw, longpdf,
orgdocs, sweep2, tests du script Google (simulation) — sans erreur.
