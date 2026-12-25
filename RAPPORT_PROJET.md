# RAPPORT DU PROJET — ABENE / Genius Raros (Fligenio)

> **À lire en premier par tout agent (Claude, Codex, Cursor, Copilot, Gemini…).**
> Ce fichier est le **point d'entrée court**. L'historique complet est dans `docs/rapport.md` et les règles détaillées de continuité
> dans `docs/RAPPORT_CONTINUITE.md` : lisez-les avant toute modification.
> **Obligation :** à la fin de chaque travail, mettez à jour « État actuel », la date, le « Journal » ci-dessous **et** ajoutez une section
> datée dans `docs/rapport.md`.
> **Dépôt PUBLIC :** n'y mettez jamais d'URL `/exec` privée, de clé API, de jeton, d'e-mail privé ni de données de client.
> Ce projet n'a aucun lien avec les projets Next Level ni BissauRide.

Dernière mise à jour : 2026-12-25

## 1. Résumé

L'entreprise Genius Raros fait des travaux de maison : plomberie, cuisine, robinets, portes, tables…
ABENE est son application de **gestion des documents**. Le parcours est le suivant :

**constat → rapport → devis (seul ou avec le rapport) une fois accepté → reçu après paiement**,
puis un **pack pour le comptable** au Portugal qui liste tous les reçus.

- **Application :** une seule page web (`index.html`, ruban de type Word, mise en page complète avec images, PDF, Word),
  hors ligne possible (`service-worker.js`) et publiée sur **GitHub Pages** depuis la racine de ce dépôt.
- **Google (optionnel, compte du client) :** script `apps-script/emaildrive.gs.txt` (v3.0). Google Drive, Docs et Sheets servent de base
  de données et d'archive, et Gmail sert à envoyer les PDF. Le classement Drive est `<Empresa>_Arquivo/Clientes/<Cliente>/<Obra>/1. Relatórios, 2. Orçamentos, 3. Recibos, 4. Outros`.
- **Numérotation :** ORC-AAAA-NNNN (devis) et REC-AAAA-NNNN (reçus), partagée entre appareils.
- **Code :** GitHub (public) `nhalabene-sg/FIGENIO_VF1`. Sur le PC : `PROJETO AFONSO\Fligenio\ABENE_FINAL\` = copie de travail unique,
  identique au dépôt (voir `ORGANISATION.md`). Les autres dossiers de `Fligenio\` (`ABENE 1.0`, `GENIUS RAROS VF`, `NHALABENE`,
  `Claude outputs`, `LOGO`) sont d'anciennes copies ou des archives : n'y travaillez pas.

## 2. Règles du propriétaire (à respecter toujours)

1. **Ne jamais supprimer** ce qui n'a pas été expressément demandé. Les changements doivent être ciblés et additifs.
   **Ne rien ajouter ni retirer qui n'a pas été demandé.**
2. **Un reçu officiel Genius Raros, pas une facture.** SAF-T, ATCUD et la certification AT sont hors périmètre.
3. Les conditions de paiement sont variées (moitié, 10 %, total…), comme déjà dans l'application.
4. **Langue :** pt-PT par défaut ; français, anglais et espagnol disponibles.
5. **Objectif principal :** gérer les documents. Un système comptable complet est une idée pour plus tard.
6. **Comptable :** un fichier ou un pack qui liste tous les reçus, pour qu'il les déclare.
7. **Publication :** tout préparer et tester d'abord, sur ordinateur et sur téléphone. Ne pas publier pour l'utilisateur final sans demande explicite.
8. Ne pas modifier `API_URL` ni `ACCOUNT_EMAIL`. Garder séparés Arquivo, le brouillon Drive `SYNC_DOCUMENT` et Google Docs natif.
9. Garder le projet organisé dans un seul dossier, sans fichiers inutiles.

## 3. Où trouver quoi

| Élément | Emplacement |
|---|---|
| Application | `index.html`, `libs/`, `branding/`, `manifest.webmanifest`, `service-worker.js` |
| Script Google (à coller dans le compte du client) | `apps-script/emaildrive.gs.txt`, `apps-script/LEIA-ME.txt` |
| Historique complet (à lire avant toute modification) | `docs/rapport.md` |
| Règles et besoins consolidés | `docs/RAPPORT_CONTINUITE.md` |
| Limites de l'export Excel | `docs/EXCEL-EXPORT-LIMITES.md` |
| Organisation du dossier | `ORGANISATION.md`, `README.md` |

## 4. État actuel (au 2026-12-25)

- Version unique fusionnée le 10/12/2026 (`ABENE_FINAL`), avec les corrections de septembre et les travaux d'octobre.
- Testé le 14/12 sur ordinateur et sur téléphone : rapport → devis → reçu, numérotation, brouillons, reçu définitif verrouillé, export comptable,
  PDF long, mode hors ligne, mise en page Word, images, paragraphes et raccourcis, 170 boutons du ruban, sans erreur JavaScript.
- 15/12 : nouvelle organisation des documents dans Drive (script v3.0) et onglet `REGISTO_DOCUMENTOS` dans la feuille ; le reçu porte son
  propre numéro REC et il est rangé dans le chantier du devis.
- 25/12 : les mots « abene », « afonso » et « nhalabene » n'apparaissent plus dans aucun document (PDF, Word, impression, Google Docs,
  e-mails, pack comptable). Les champs de l'entreprise qui les contiennent sont vidés : le propriétaire doit saisir l'e-mail, le site, le CAE
  et le BIC propres à l'entreprise. Un avertissement s'affiche si un document les contient encore.
- 25/12 : mise en page revue : formes dans le PDF, images limitées à la colonne, listes et texte centré corrects dans Word, table des
  matières avec points et numéros de page (et son cadre), WordArt et zones de texte fidèles, en-tête à partir de la page 2, sauts de colonne
  au même endroit dans le PDF et dans Word.
- Reste : installer le script v3 dans Google (quand le PC est allumé) ; publication pour l'utilisateur final quand le propriétaire le demandera.

## 5. Procédure de mise à jour (obligatoire pour chaque agent)

1. **Avant de commencer :** lisez ce fichier, `AGENTS.md`, `docs/rapport.md` et `docs/RAPPORT_CONTINUITE.md`. Inspectez l'état réel des fichiers.
2. **À la fin du travail, dans le même commit :**
   - mettez à jour la section 4 et la date ;
   - ajoutez une ligne en haut du journal ci-dessous ;
   - ajoutez une section datée dans `docs/rapport.md` (fichiers touchés, tests réellement passés, limites) ;
   - gardez `Fligenio\ABENE_FINAL\` sur le PC identique au dépôt.
3. N'effacez jamais l'historique : ajoutez seulement.

## 6. Journal des mises à jour (le plus récent en haut)

| Date | Changement | Reste à faire / à tester |
|---|---|---|
| 2026-12-25 | Noms privés retirés des documents ; analyse complète de la mise en page et corrections PDF/Word | Installer le script v3 dans Google ; saisir e-mail/site/CAE/BIC de l'entreprise |
| 2026-12-18 | Création de ce rapport d'entrée, de `AGENTS.md` et de `CLAUDE.md` | — |
| 2026-12-15 | Organisation des documents Drive (Clientes/Cliente/Obra/Tipo), `REGISTO_DOCUMENTOS`, script v3.0 | — |
| 2026-12-14 | Vérification générale ; menus du ruban gardés dans la fenêtre ; publication GitHub Pages relancée | — |
| 2026-12-13 | Images (sélection, rotation, légende), paragraphes, annuler/rétablir, export Word | — |
| 2026-12-12 | Test réel avec Google (Sheets, Drive, Gmail) ; numérotation partagée entre appareils | — |
| 2026-12-10 → 12-11 | Fusion des copies dans `ABENE_FINAL` ; mise en état « prêt à l'emploi » | — |
| 2026-09 → 2026-10 | Voir `docs/rapport.md` | — |
