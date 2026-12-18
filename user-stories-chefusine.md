# User stories — Segment Chef d’usine

Version de travail du 16 décembre 2026. Le « patron » correspond provisoirement au rôle `MANAGER`. Les règles marquées **À préciser** ne sont pas encore validées. Périmètre : montage initial des véhicules ; réparation, SAV et paiements exclus.

## US-CU-01 — Créer et modifier la liste de pièces d’un modèle

### User story
En tant que chef d’usine, je veux créer et modifier les pièces et quantités nécessaires à l’assemblage d’un modèle, afin de préparer les prochains montages.

### Priorité
Must

### Préconditions
- Le modèle du véhicule existe dans le dashboard.
- Le chef d’usine est connecté et son compte est actif.

### Règles métier
- Le chef d’usine crée une première liste ou publie une nouvelle version sans validation du patron.
- Chaque version est identifiable avec son auteur et sa date.
- Une nouvelle version ne change pas les besoins ou réservations des montages déjà ouverts.
- Une liste contient des références de pièces et des quantités strictement positives.

### Règles de sécurité
- Le rôle `CHEFUSINE` est vérifié côté serveur avant l’écriture.
- L’auteur est déterminé depuis la session, jamais depuis le formulaire.
- Les pièces et quantités sont validées côté serveur ; la version et son auteur sont tracés.

### Informations affichées
Modèle, version de liste, pièces, quantités, état de validation, auteur et date.

### Critères d’acceptation
- Une liste valide devient utilisable pour les prochains montages.
- Une pièce absente ou une quantité non positive entraîne un refus.
- Un autre rôle ne peut pas créer ou modifier la liste par un appel direct au serveur.

### Cas d’erreur
Modèle ou pièce introuvable ; liste vide ; doublon de référence ; modification concurrente ; compte non autorisé.

### Dépendances
Catalogue de modèles, référentiel de pièces, identité et rôles.

### Tâches techniques
Définir les entités de liste, version et lignes ; valider les entrées ; protéger le service serveur ; tester les droits et la conservation des anciennes versions.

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
- **À préciser :** autres champs obligatoires, notamment consignes, date souhaitée, priorité et lien au conteneur.

### Règles de sécurité
Création réservée au `MANAGER` côté serveur ; VIN et modèle validés ; identité de l’émetteur issue de la session.

### Informations affichées
Référence de l’ordre, véhicules et VIN, modèles, émetteur, date et état.

### Critères d’acceptation
- Le chef d’usine voit les ordres transmis et les véhicules qui les composent.
- Aucun ordre ne peut être transmis avec un VIN manquant ou déjà attribué à un autre montage actif.
- Un autre rôle ne peut pas créer un ordre par appel direct.

### Cas d’erreur
VIN invalide ou en doublon ; modèle inconnu ; commande inexistante ; rôle insuffisant.

### Dépendances
Catalogue des modèles, gestion des commandes et VIN existants.

### Tâches techniques
Adapter l’ordre existant, définir son lien avec chaque VIN, valider côté serveur, contrôler l’unicité utile du VIN et tester les droits.

---

## US-CU-03 — Corriger un ordre reçu

### User story
En tant que chef d’usine, je veux corriger moi-même une erreur dans un ordre reçu, afin de disposer des bonnes informations avant que le montage poursuive son parcours.

### Priorité
Must

### Préconditions
L’ordre existe ; le chef d’usine est connecté et actif.

### Règles métier
- Le chef d’usine corrige lui-même l’ordre sans demander l’accord du patron.
- L’ancienne valeur, la nouvelle valeur, l’auteur, la date et le motif restent traçables.
- **À préciser :** champs corrigibles et effet sur un montage déjà commencé.

### Règles de sécurité
Contrôle des rôles et des transitions côté serveur ; auteur, anciennes et nouvelles valeurs tracés.

### Informations affichées
Ordre concerné, champs corrigés, motif et historique des corrections.

### Critères d’acceptation
- Une correction autorisée met à jour l’ordre et conserve son historique.
- Un autre rôle ne peut pas corriger l’ordre par appel direct.

### Cas d’erreur
Ordre introuvable ; modification concurrente ; correction incompatible avec un montage en cours ; accès interdit.

### Dépendances
US-CU-02.

### Tâches techniques
Définir les champs corrigibles selon l’état, valider côté serveur, conserver l’historique et tester les droits et conflits.

---

## US-CU-04 — Vérifier les pièces et réserver le stock pour un VIN

### User story
En tant que chef d’usine, je veux comparer le stock à la liste publiée du modèle et réserver les pièces pour un VIN, afin de garantir que le montage pourra démarrer sans prendre les pièces d’un autre véhicule.

### Priorité
Must

### Préconditions
L’ordre et son VIN existent ; une liste publiée existe pour le modèle ; le magasinier a mis le stock à jour.

### Règles métier
- Les besoins du véhicule sont fixés à partir de la version publiée applicable au moment de son ouverture.
- La réservation est impossible si une seule pièce nécessaire est insuffisante.
- Les réservations des autres VIN sont soustraites de la disponibilité.
- Les montages ouverts gardent leur version de liste même après la publication d’une nouvelle version.
- **À préciser :** conditions de libération des réservations en cas d’annulation, de retour ou de fin de montage.

### Règles de sécurité
Vérification du rôle `CHEFUSINE` côté serveur ; contrôle et réservation dans une transaction qui évite la double réservation ; motif et acteur tracés.

### Informations affichées
VIN, modèle, version de liste, quantité requise, disponible et réservée pour chaque pièce, manquants éventuels.

### Critères d’acceptation
- Si toutes les pièces sont disponibles, elles sont réservées pour un seul VIN.
- Si une pièce manque, aucune réservation partielle n’est créée et le montage reste bloqué.
- Deux chefs d’usine agissant simultanément ne peuvent pas réserver la même unité de stock deux fois.

### Cas d’erreur
Liste absente ; stock insuffisant ; réservation déjà faite ; stock modifié pendant la vérification ; rôle insuffisant.

### Dépendances
US-CU-01, US-CU-03, stock mis à jour par le magasinier.

### Tâches techniques
Modéliser la réservation et la version de liste figée, calculer le disponible, transaction atomique, tests de concurrence et d’insuffisance.

---

## US-CU-05 — Autoriser et démarrer un montage

### User story
En tant que chef d’usine, je veux autoriser le démarrage du montage d’un VIN préparé, afin que les équipes puissent intervenir sur ce véhicule.

### Priorité
Must

### Préconditions
Ordre valide, liste de pièces publiée et figée, pièces nécessaires intégralement réservées.

### Règles métier
- Le montage ne démarre pas si une pièce requise manque ou si l’ordre attend une correction bloquante.
- Le démarrage change l’état du véhicule et conserve la date et l’auteur.
- Le VIN est l’identifiant métier du véhicule ; l’identifiant technique du montage reste distinct.

### Règles de sécurité
Contrôle `CHEFUSINE` et des préconditions côté serveur, sans se fier à un bouton désactivé dans l’interface ; transition unique et auditée.

### Informations affichées
VIN, modèle, ordre, état, date de démarrage, équipe affectée et réservations.

### Critères d’acceptation
- Un montage prêt peut passer en cours une seule fois.
- Un montage avec pièces manquantes ou sans liste publiée est refusé.
- Un autre rôle ne peut pas forcer l’état « en cours » par API.

### Cas d’erreur
Ordre invalide ; état incompatible ; réservation manquante ; correction incompatible avec l’état du montage ; accès refusé.

### Dépendances
US-CU-04.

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

## US-CU-07 — Remettre et confirmer la réception des pièces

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
- **À préciser :** traitement d’un refus de réception ou d’un retour de pièce non utilisée.

### Règles de sécurité
Le magasinier ne confirme pas à la place du chef d’équipe ; le chef d’équipe ne déclare pas une sortie de magasin ; droits et quantités vérifiés côté serveur.

### Informations affichées
Pièces réservées, remises, reçues, quantités et acteurs de chaque étape.

### Critères d’acceptation
- Une remise valide reste « à confirmer » jusqu’à l’action du chef d’équipe.
- La confirmation établit qui a reçu quoi pour quel VIN.
- Les mouvements ne peuvent pas être enregistrés deux fois avec le même identifiant d’opération.

### Cas d’erreur
Réservation absente ; quantité excessive ; mauvais destinataire ; confirmation répétée ; droits insuffisants.

### Dépendances
US-CU-04, US-CU-06.

### Tâches techniques
Modéliser les mouvements et confirmations, contrôler les quantités et acteurs, journaliser et tester les transitions.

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
- **À préciser :** forme de l’accord de l’équipe de test et contenu de sa checklist.

### Règles de sécurité
Seule l’équipe de test autorisée renseigne son rapport ; seul le `CHEFUSINE` affecte la correction et clôture le travail de l’usine ; actions et versions conservées.

### Informations affichées
VIN, rapports successifs, défauts, corrections, équipes responsables, décision finale et dates.

### Critères d’acceptation
- Un test raté interdit la clôture et permet une affectation en correction.
- Le retest crée un nouveau rapport sans effacer l’ancien.
- Une clôture sans rapport favorable ni accord requis est refusée côté serveur.

### Cas d’erreur
Rapport absent ; état incompatible ; équipe de correction introuvable ; test encore ouvert ; accès interdit.

### Dépendances
US-CU-06, US-CU-07, modèles de tests et rapports existants.

### Tâches techniques
Définir checklist et rapports liés au VIN/montage, transitions test-correction-retest, contrôles de clôture et tests métier.

---

## Décisions à obtenir avant les migrations et les routes

1. Quels champs supplémentaires sont obligatoires dans l’ordre de montage ?

Je n'en ais pas en tête

2. Qui gère le référentiel des pièces individuelles et leurs références ?

Ce qui gère la base de données, sa sera la section informatique,

3. Quels champs de l’ordre le chef d’usine peut-il corriger avant et après le démarrage du montage ?

Le plus simple et d'annuler le montage puis de le relancer avec de nouveaux ordres

4. Quand une réservation de pièces est-elle libérée ou consommée exactement ?

elle est libérée si le montage est annulé, consommée si le montage est terminé et qu'elle as été utilisé

5. Une correction de VIN ou de modèle après réservation impose-t-elle de libérer puis recalculer les pièces ?

Non

6. Quelle preuve représente l’accord de l’équipe de test lors de la clôture ?

Elle réprésente la preuve que le véhicule est correctement construit, et ne présente aucune anomalie