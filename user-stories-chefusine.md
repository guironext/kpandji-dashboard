# User stories — Segment Chef d’usine

Version actualisée du 18 décembre 2026. La section informatique est représentée provisoirement par le rôle `DEVELOPPEUR`. Les user stories sont développées et validées dans leur ordre numérique ; les mécanismes déjà développés peuvent être réutilisés sans anticiper de nouvelles fonctionnalités. Le « patron » correspond provisoirement au rôle `MANAGER`. Les règles marquées **À préciser** ne sont pas encore validées. Périmètre : montage initial des véhicules ; réparation, SAV et paiements exclus.

## US-CU-01 — Gérer le référentiel des pièces et les compositions de montage

### User story

En tant que magasinier, je veux proposer les références inconnues identifiées pendant l’audit physique des conteneurs. En tant que chef d’usine, je veux composer les listes de pièces par modèle et proposer uniquement les modifications nécessaires. En tant que développeur, je veux administrer le référentiel et contrôler ces propositions afin de garantir la cohérence des données utilisées pour le montage.

### Priorité

Must

### Préconditions

Comptes actifs et rôles appropriés ; catalogue des modèles existant ; pièces physiques identifiées lors de l’audit pour les propositions du magasinier.

### Règles métier

#### 1. Référentiel central

- Seul `DEVELOPPEUR` peut créer ou modifier directement une référence centrale.
- Une référence possède un code unique et un nom de pièce. Elle ne porte ni quantité physique ni quantité de montage ni association directe à un modèle.
- Le magasinier, le chef d’usine et le développeur peuvent consulter le référentiel.

#### 2. Proposition de références par le magasinier

- Pendant l’audit physique, `MAGASINIER` identifie les références inconnues et peut proposer une ou plusieurs références. Une pièce sans association n’est pas nécessairement une référence inconnue : vérifier d’abord le référentiel existant.
- Chaque référence proposée comporte uniquement le code et le nom de la pièce comme données métier à saisir. Les identifiants des enregistrements physiques explicitement concernés, l’origine, l’auteur et la date sont conservés pour la traçabilité.
- La quantité reçue reste dans les données d’audit physique ; elle n’est pas saisie dans la proposition. Aucun modèle de véhicule n’est demandé.
- Une proposition n’est enregistrée qu’à son envoi. Aucun brouillon persistant.

#### 3. Contrôle individuel des références

- `DEVELOPPEUR` accepte ou refuse chaque référence indépendamment, même lorsque plusieurs références ont été soumises ensemble.
- Un refus exige un motif. Une proposition refusée peut donner lieu à une nouvelle soumission corrigée, sans écraser l’historique.
- L’acceptation crée la référence centrale et associe automatiquement les enregistrements physiques explicitement liés à la proposition. Création, associations et décision sont atomiques.
- Aucune association automatique générale par ressemblance de nom ou de code ; vérifier la compatibilité des enregistrements liés avant validation.
- L’acceptation ne crée pas de quantité de stock et ne modifie ni les quantités physiques ni les compositions de montage.

#### 4. Audit physique, rangement et réservation

- La vérification physique et la validation informatique des références sont indépendantes.
- Le magasinier peut terminer la vérification et ranger les pièces non référencées, y compris celles dont la proposition est en attente ou refusée, sous réserve des autres règles logistiques.
- Les pièces sans référence centrale associée sont exclues du stock réservable pour le montage. Après association, elles deviennent éligibles sous réserve des autres règles de l’US-CU-04.

#### 5. Composition par le chef d’usine

- `CHEFUSINE` utilise exclusivement les références centrales existantes pour composer les listes.
- L’interface de composition et celle de contrôle informatique présentent les quatre colonnes métier suivantes : Référence, Pièce, Quantité, Modèles visés.
- La quantité est le nombre d’unités nécessaires pour un véhicule du modèle concerné. Une ligne peut viser plusieurs modèles partageant la même quantité.
- Une référence peut figurer sur plusieurs lignes si les quantités diffèrent selon les modèles. Une paire référence/modèle ne peut apparaître plusieurs fois dans une même proposition.

Exemple de composition :

| Référence | Pièce  | Quantité | Modèles visés |
| --------- | ------ | -------: | ------------- |
| REF-001   | Roue   |        4 | A, B          |
| REF-002   | Siège  |        4 | A             |
| REF-002   | Siège  |        5 | B             |
| REF-003   | Moteur |        1 | A, B          |
| REF-004   | Caméra |        2 | C             |

#### 6. Proposition des modifications

- Pour un modèle sans composition validée, le chef d’usine propose sa composition initiale. Pour un modèle déjà composé, il soumet uniquement les ajouts, retraits et changements de quantité nécessaires.
- Les opérations doivent être distinguées sans ambiguïté dans les interfaces, en conservant les quatre colonnes métier. La présentation exacte reste à concevoir.
- Les quantités d’ajout et de modification sont des entiers strictement positifs. Un retrait est explicite, et non une quantité négative.
- Les lignes non concernées restent inchangées. La composition résultante de chaque modèle doit être non vide, sans doublon et valide.
- La proposition est enregistrée uniquement à l’envoi et devient immuable. Aucun brouillon persistant.

#### 7. Validation globale et versionnage

- `DEVELOPPEUR` accepte ou refuse la proposition de composition dans son ensemble. Aucune validation partielle par ligne ou par modèle.
- Un refus exige un motif et ne modifie aucune composition validée. Une correction fait l’objet d’une nouvelle proposition.
- L’acceptation applique toutes les modifications dans une seule transaction. Le serveur reconstruit les compositions complètes à partir des versions de base et des modifications acceptées.
- Chaque modèle effectivement modifié reçoit une nouvelle version ; les modèles inchangés ne reçoivent pas de nouvelle version.
- Une proposition fondée sur une version devenue obsolète ne doit pas écraser silencieusement une composition plus récente. Le traitement précis du conflit sera défini lors de la conception.
- Les anciennes versions validées restent immuables et consultables. Les ordres de montage déjà associés à une version conservent cette association.
- Seules les compositions validées peuvent être utilisées pour les montages.

#### 8. États et historique

- Les propositions utilisent les états fonctionnels `EN_ATTENTE_VALIDATION`, `ACCEPTEE`, `REFUSEE` ; aucun état `BROUILLON`.
- Pour les références, la décision est individuelle ; pour les compositions, elle est globale.
- Conserver les auteurs, dates, décisions, motifs de refus, liens physiques et versions résultantes pertinentes. Une nouvelle soumission ne remplace pas l’ancienne.

### Règles de sécurité

- Contrôler côté serveur l’identité, le rôle actif et les permissions de chaque lecture et mutation concernée ; ne pas se fier uniquement au middleware ou à l’interface.
- Déduire les auteurs et décideurs de la session authentifiée.
- Valider les entrées, l’existence des modèles, références et pièces physiques, les quantités, l’unicité et les transitions.
- Empêcher les doubles décisions, les créations concurrentes de références en doublon, les publications concurrentes incohérentes et les associations physiques incompatibles.
- Préserver les versions historiques et les liens existants avec les ordres de montage et réservations.

### Informations affichées

- Magasinier : état du référencement pendant l’audit, code et nom proposés, origine, date, décision et motif de refus ; suivi accessible après l’audit.
- Chef d’usine : références disponibles, compositions validées, quatre colonnes métier, modifications proposées, état, motif de refus et historique des versions.
- Développeur : référentiel, propositions de références et de compositions, auteurs, dates, origine, décisions et historique. Le découpage exact des pages reste à concevoir.

### Critères d’acceptation

- CA01 — Le magasinier propose une référence pendant l’audit sans saisir de quantité ni de modèle.
- CA02 — Le magasinier ne peut pas créer directement une référence centrale ; seul le développeur peut la créer ou la modifier.
- CA03 — Plusieurs références peuvent être proposées et chacune reçoit une décision indépendante.
- CA04 — Une référence acceptée est créée et les pièces explicitement liées sont automatiquement associées, dans une opération atomique.
- CA05 — L’acceptation ne modifie pas les quantités physiques ni les compositions.
- CA06 — Un refus est motivé et conservé ; une correction est une nouvelle soumission.
- CA07 — Une pièce non référencée peut être vérifiée et rangée, mais pas réservée pour le montage.
- CA08 — Une pièce associée à une référence validée est éligible à la réservation sous réserve des autres conditions métier.
- CA09 — Le chef d’usine compose exclusivement avec des références existantes.
- CA10 — Les interfaces de composition et de contrôle présentent Référence, Pièce, Quantité, Modèles visés ; plusieurs modèles peuvent partager une ligne.
- CA11 — Les quantités peuvent varier selon le modèle ; les doublons référence/modèle et quantités invalides sont refusés.
- CA12 — Pour une composition existante, seuls les changements nécessaires sont soumis ; les lignes inchangées sont préservées.
- CA13 — Les ajouts, retraits et changements de quantité sont distingués ; une composition résultante invalide est refusée.
- CA14 — Aucune proposition n’est enregistrée avant l’envoi ; une proposition envoyée ne peut être modifiée.
- CA15 — Le développeur accepte ou refuse globalement une proposition de composition ; aucune application partielle n’est possible.
- CA16 — Une acceptation crée une nouvelle version complète pour chaque modèle effectivement modifié ; un refus ne crée aucune version.
- CA17 — Les anciennes versions restent consultables et les ordres existants conservent leur version ; aucune proposition non validée n’est utilisable pour un montage.
- CA18 — Les conflits concurrents et doubles validations sont contrôlés ; aucune modification partielle ou perte silencieuse de données.
- CA19 — Les appels directs non autorisés et les comptes inactifs sont refusés côté serveur.
- CA20 — Les propositions, décisions et associations sont traçables ; les 46 tests existants continuent de réussir.

### Cas d’erreur

Référence existante ou inconnue selon l’opération ; code ou nom vide ; modèle inconnu ; pièce physique inexistante ou incompatible ; doublon référence/modèle ; quantité invalide ; composition résultante vide ; proposition déjà traitée ; version de base obsolète ; conflit concurrent ; accès interdit.

### Dépendances

Catalogue des modèles, référentiel des pièces, conteneurs et sous-caisses, audit physique, stock, identité et rôles. La réservation relève de l’US-CU-04.

### Tâches techniques

1. Finaliser les spécifications métier.
2. Concevoir les modèles Prisma de propositions et leurs relations ; conserver `PieceReference`, `SparePart`, `ModelPartListVersion`, `ModelPartListLine` et les liens aux ordres existants. Séparer les propositions des versions validées.
3. Préparer une migration sécurisée sans réinitialiser la base Neon ; traiter la divergence de l’historique des migrations avant toute opération risquée. Adapter les autorisations et validations Zod.
4. Développer le référentiel informatique, les propositions magasinier, les décisions individuelles et les associations physiques atomiques.
5. Adapter l’interface d’audit et créer les interfaces de suivi et de contrôle des références.
6. Développer les propositions de compositions, la reconstruction des versions complètes, la validation globale et la gestion des conflits.
7. Adapter l’interface chef d’usine et créer le contrôle informatique des compositions ; supprimer les anciens accès de création et publication directe du chef d’usine.
8. Tester chaque bloc puis valider les critères d’acceptation, la sécurité et la non-régression avant de passer à l’US-CU-02.

### État de référence avant développement

Audit technique effectué sur les fichiers examinés ; 46 tests existants réussis. Aucun développement ni migration effectué dans le cadre de cet audit. Les anomalies logistiques indépendantes du référencement sont à traiter séparément, sauf lorsqu’elles compromettent directement la sécurité ou l’intégrité de cette US.

---

## US-CU-02 — Transmettre un ordre de montage

### User story

En tant que patron (`MANAGER` provisoire), je veux transmettre un ordre de montage au chef d’usine, afin qu’il organise le montage d’un ou plusieurs véhicules identifiés.

### Priorité

Must

### Préconditions

Le véhicule ou la commande concernée existe ; le patron est connecté et actif.

### Règles métier

- Chaque véhicule à monter possède un VIN et un modèle connus dès l’ordre.
- Un ordre peut couvrir plusieurs véhicules ; chaque véhicule doit rester suivi individuellement par son VIN.
- Aucun champ supplémentaire obligatoire identifié à ce stade ; consignes, date souhaitée, priorité et lien au conteneur restent hors du périmètre obligatoire initial.

### Règles de sécurité

Création réservée au `MANAGER` côté serveur ; VIN et modèle validés ; identité de l’émetteur issue de la session.

### Informations affichées

Référence de l’ordre, véhicules et VIN, modèles, émetteur, date et état.

### Critères d’acceptation

- Le chef d’usine voit les ordres transmis et les véhicules qui les composent.
- Aucun ordre ne peut être transmis avec un VIN manquant ou déjà attribué à un autre montage actif.
- Un autre rôle ne peut pas créer un ordre initial par appel direct ; le remplacement relève de l’US-CU-03.

### Cas d’erreur

VIN invalide ou en doublon ; modèle inconnu ; commande inexistante ; rôle insuffisant.

### Dépendances

Catalogue des modèles, gestion des commandes et VIN existants.

### Tâches techniques

Adapter l’ordre existant, définir son lien avec chaque VIN, valider côté serveur, contrôler l’unicité utile du VIN et tester les droits.

---

## US-CU-03 — Annuler et remplacer un ordre de montage

### User story

En tant que chef d’usine, je veux annuler un montage erroné et créer un ordre de remplacement sans accord du manager, afin de corriger les informations sans effacer l’historique.

### Priorité

Must

### Préconditions

Ordre existant ; chef d’usine connecté et actif.

### Règles métier

- L’annulation est autorisée avant ou après démarrage, quel que soit l’avancement du montage non clôturé.
- L’ancien ordre est conservé avec le motif, l’auteur et la date de l’annulation ; le nouvel ordre est lié à l’ancien.
- Les réservations sont libérées en cas d’annulation, sous réserve du traitement physique des pièces remises ou installées.
- Le chef d’usine crée l’ordre de remplacement avec les informations corrigées ; aucune modification directe du VIN ou du modèle de l’ancien ordre.
- Pas de recalcul automatique imposé par une correction de VIN ou de modèle ; le traitement des réservations du remplacement doit néanmoins garantir leur compatibilité et éviter toute double affectation.
- **À préciser :** traitement des pièces déjà installées, transfert éventuel des réservations compatibles et modalités de réutilisation du VIN.

### Règles de sécurité

Contrôle CHEFUSINE côté serveur ; transitions et annulation atomiques ; traçabilité ; interdiction de supprimer l’historique ou de rendre disponibles des pièces physiquement indisponibles.

### Informations affichées

Ordre initial, état, motif, auteur, date, ordre de remplacement et état des réservations.

### Critères d’acceptation

- Le chef d’usine peut annuler un montage non clôturé, même commencé, et créer son remplacement.
- L’historique et le lien entre les ordres sont conservés.
- Un autre rôle ne peut effectuer ces opérations par appel direct.
- L’annulation ne rend pas disponibles des pièces non récupérées.

### Cas d’erreur

Ordre introuvable ; état terminal ; conflit concurrent ; VIN incompatible ; pièces non récupérées ; accès interdit.

### Dépendances

US-CU-02 ; interfaces de libération des réservations (US-CU-04) et de retour (US-CU-07).

### Tâches techniques

Définir les transitions, le lien de remplacement et l’audit ; sécuriser les opérations ; définir les contrats de traitement des réservations et tester les droits et conflits.

---

## US-CU-04 — Vérifier, réserver, libérer et consommer les pièces

### User story

En tant que chef d’usine, je veux consulter les besoins et disponibilités ; en tant que magasinier, je veux réserver les pièces pour un VIN et suivre leur libération ou consommation afin de garantir la disponibilité réelle du stock.

### Priorité

Must

### Préconditions

L’ordre et son VIN existent ; une liste publiée existe pour le modèle ; le magasinier a mis le stock à jour.

### Règles métier

- Les besoins du véhicule sont fixés à partir de la version publiée applicable au moment de son ouverture.
- La réservation est impossible si une seule pièce nécessaire est insuffisante.
- Les réservations des autres VIN sont soustraites de la disponibilité.
- Les montages ouverts gardent leur version de liste même après la publication d’une nouvelle version.
- Le stock éligible est constitué des pièces référencées à l’état `RANGE`, indépendamment du statut de vérification ; réservation par référence et quantité, sans distinction de lot.
- Les réservations restent actives pendant le montage. En cas d’annulation, les quantités récupérées sont libérées ; les pièces non récupérées ne redeviennent pas disponibles.
- À la fin du montage, seules les quantités effectivement utilisées sont consommées ; les pièces inutilisées retournent au magasin avant libération.
- La consommation et la sortie du stock doivent être cohérentes et atomiques. **À préciser :** représentation des consommations partielles et traitement des pièces installées lors d’une annulation.

### Règles de sécurité

Vérification du rôle `MAGASINIER` pour la réservation côté serveur ; contrôle et réservation dans une transaction qui évite la double réservation ; motif et acteur tracés.

### Informations affichées

VIN, modèle, version de liste, quantité requise, disponible et réservée pour chaque pièce, manquants éventuels.

### Critères d’acceptation

- Si toutes les pièces sont disponibles, elles sont réservées pour un seul VIN.
- Si une pièce manque, aucune réservation partielle n’est créée et le montage reste bloqué.
- Deux magasiniers agissant simultanément ne peuvent pas réserver la même unité de stock deux fois.

- Une consommation partielle distingue les quantités utilisées et retournées ; aucun retour non confirmé ne rend le stock disponible.

### Cas d’erreur

Liste absente ; stock insuffisant ; réservation déjà faite ; stock modifié pendant la vérification ; rôle insuffisant.

### Dépendances

US-CU-01, US-CU-02, US-CU-03, stock mis à jour par le magasinier ; contrat de retour US-CU-07.

### Tâches techniques

Modéliser la réservation et la version de liste figée, calculer le disponible, transaction atomique, cycle de vie des quantités, tests de concurrence, insuffisance, consommation et libération.

---

## US-CU-05 — Autoriser et démarrer un montage

### User story

En tant que chef d’usine, je veux autoriser le démarrage du montage d’un VIN préparé, afin que les équipes puissent intervenir sur ce véhicule.

### Priorité

Must

### Préconditions

Ordre valide, liste de pièces publiée et figée, pièces nécessaires intégralement réservées et réceptionnées par une équipe affectée.

### Règles métier

- Le montage ne démarre pas si une pièce requise manque ou si l’ordre est annulé ou incompatible avec le démarrage.
- Chaque réservation nécessaire doit avoir une remise intégrale confirmée par le chef de l’équipe affectée.
- Le démarrage ne consomme pas les réservations.
- Le démarrage change l’état du véhicule et conserve la date et l’auteur.
- Le VIN est l’identifiant métier du véhicule ; l’identifiant technique du montage reste distinct.

### Règles de sécurité

Contrôle `CHEFUSINE` et des préconditions côté serveur, sans se fier à un bouton désactivé dans l’interface ; transition unique et auditée.

### Informations affichées

VIN, modèle, ordre, état, date de démarrage, équipe affectée et réservations.

### Critères d’acceptation

- Un montage prêt peut passer en cours une seule fois.
- Un montage avec pièces manquantes, sans liste publiée ou avec réception non confirmée est refusé sans modification des états.
- Un autre rôle ne peut pas forcer l’état « en cours » par API.

### Cas d’erreur

Ordre invalide ; état incompatible ; réservation manquante ; correction incompatible avec l’état du montage ; accès refusé.

### Dépendances

US-CU-04 ; mécanismes existants d’affectation et de réception (US-CU-06 et US-CU-07).

### Tâches techniques

Adapter les routes de montage existantes, imposer la machine d’états et les droits côté serveur, tester les refus et les doubles appels.

---

## US-CU-06 — Affecter les équipes et tracer les interventions

### User story

En tant que chef d’usine, je veux affecter des équipes et leurs membres à un véhicule et suivre leurs interventions, afin de savoir qui a fait quoi pendant le montage.

### Priorité

Must

### Préconditions

Le véhicule et les employés existent ; le chef d’usine est connecté et actif.

### Règles métier

- Le chef d’usine décide des équipes et de leurs membres.
- Plusieurs équipes peuvent intervenir sur un véhicule sur plusieurs jours.
- Chaque intervention indique au minimum l’équipe, ses membres, le véhicule, le travail effectué et la date.
- **À préciser :** une personne peut-elle appartenir simultanément à plusieurs équipes actives ?

### Règles de sécurité

Affectation réservée au `CHEFUSINE` côté serveur ; identité de l’auteur et modifications tracées ; membres validés comme employés existants.

### Informations affichées

VIN, équipes, chefs d’équipe, membres, missions et historique des interventions.

### Critères d’acceptation

- Le chef d’usine peut affecter puis consulter les équipes d’un véhicule.
- L’historique conserve les affectations et interventions précédentes même si une équipe change.
- Un autre rôle ne peut pas affecter une équipe par appel direct.

### Cas d’erreur

Employé introuvable ; équipe inactive ; VIN inexistant ; affectation incohérente ; accès interdit.

### Dépendances

US-CU-02, employés et équipes existants.

### Tâches techniques

Réexaminer les modèles `Equipe`, `EquipeMembre` et `Montage`, conserver l’historique, protéger les mutations et tester la traçabilité.

---

## US-CU-07 — Remettre, réceptionner et retourner les pièces

### User story

En tant que magasinier, je veux enregistrer la remise des pièces réservées à une équipe ; en tant que chef d’équipe, je veux confirmer leur réception, afin de suivre les pièces réellement sorties du magasin.

### Priorité

Must

### Préconditions

Pièces réservées pour le VIN ; équipe affectée ; magasinier et chef d’équipe connectés et actifs.

### Règles métier

- La remise et sa confirmation sont deux actions distinctes effectuées par deux acteurs.
- Chaque mouvement associe pièce, quantité, VIN, équipe, magasinier, destinataire et date.
- Une quantité remise ne dépasse pas la quantité réservée.
- Seul le chef de l’équipe destinataire confirme la réception.
- Les pièces inutilisées retournent au magasin ; la libération intervient après confirmation du retour physique.
- **À préciser :** traitement d’un refus de réception et acteur autorisé à confirmer le retour.

### Règles de sécurité

Le magasinier ne confirme pas à la place du chef d’équipe ; le chef d’équipe ne déclare pas une sortie de magasin ; droits et quantités vérifiés côté serveur.

### Informations affichées

Pièces réservées, remises, reçues, quantités et acteurs de chaque étape.

### Critères d’acceptation

- Une remise valide reste « à confirmer » jusqu’à l’action du chef d’équipe.
- La confirmation établit qui a reçu quoi pour quel VIN.
- Les mouvements ne peuvent pas être enregistrés deux fois avec le même identifiant d’opération.
- Un retour confirmé libère uniquement les quantités effectivement récupérées.

### Cas d’erreur

Réservation absente ; quantité excessive ; mauvais destinataire ; confirmation répétée ; droits insuffisants.

### Dépendances

US-CU-04, US-CU-06.

### Tâches techniques

Modéliser les mouvements et confirmations, contrôler les quantités et acteurs, journaliser les retours et tester les transitions.

---

## US-CU-08 — Traiter les tests, corrections et clôture de l’usine

### User story

En tant que chef d’usine, je veux examiner le rapport de test, affecter les corrections nécessaires et valider la fin du travail de l’usine avec l’équipe de test, afin qu’aucun véhicule défectueux ne soit déclaré terminé.

### Priorité

Must

### Préconditions

Montage exécuté ; équipe de test identifiée ; rapport de test enregistré pour le VIN.

### Règles métier

- L’équipe de test renseigne ses contrôles et les problèmes constatés.
- Un test raté renvoie le véhicule en correction ; le chef d’usine choisit l’équipe de correction.
- Après correction, le chef d’usine autorise un nouveau test ; les anciens rapports restent consultables.
- La fin du travail de l’usine exige un rapport favorable et l’accord du chef d’usine avec l’équipe de test.
- La preuve de conformité repose sur une checklist obligatoire et un rapport numérique favorable, authentifié et horodaté, attestant l’absence d’anomalie.
- **À préciser :** contenu exact de la checklist et modalités de validation par l’équipe de test.

### Règles de sécurité

Seule l’équipe de test autorisée renseigne son rapport ; seul le `CHEFUSINE` affecte la correction et clôture le travail de l’usine ; actions et versions conservées.

### Informations affichées

VIN, rapports successifs, défauts, corrections, équipes responsables, décision finale et dates.

### Critères d’acceptation

- Un test raté interdit la clôture et permet une affectation en correction.
- Le retest crée un nouveau rapport sans effacer l’ancien.
- Une clôture sans checklist complète, rapport favorable ou accord requis est refusée côté serveur.

### Cas d’erreur

Rapport absent ; état incompatible ; équipe de correction introuvable ; test encore ouvert ; accès interdit.

### Dépendances

US-CU-04, US-CU-05, US-CU-06, US-CU-07, modèles de tests et rapports existants.

### Tâches techniques

Définir checklist et rapports liés au VIN/montage, transitions test-correction-retest, contrôles de clôture et tests métier.

---

## Points restant à préciser

- US-CU-01 : conception Prisma détaillée, traitement des conflits de versions, association des références déjà existantes aux pièces non liées, règles de modification des codes historiques et organisation définitive des interfaces. Aucun brouillon persistant.
- US-CU-02 : structure des ordres multi-véhicules.
- US-CU-03 : pièces déjà installées lors d’une annulation, réutilisation du VIN et traitement des réservations compatibles.
- US-CU-04 : représentation des consommations partielles et cohérence du stock physique.
- US-CU-06 : appartenance simultanée à plusieurs équipes actives.
- US-CU-07 : refus de réception et confirmation des retours.
- US-CU-08 : contenu de la checklist et modalités de validation.

## Ordre de développement

Valider chaque US de 01 à 08 avant de passer à la suivante. Réutiliser les mécanismes existants pour les dépendances transversales ; si une dépendance manque, expliciter le blocage et faire valider son traitement avant de développer hors ordre. Aucun statut de réalisation n’est déduit de cette spécification.
