# ADR-008 – Mise en place d'une corbeille avec suppression différée des univers

- **Issue associée :** https://github.com/AliciaGagne/LoreWeaver/issues/16

## Contexte

Dans Lore Weaver, les utilisateurs peuvent créer des univers fictifs contenant plusieurs types de données : personnages, lieux, factions, événements et relations.

Une suppression définitive immédiate pourrait entraîner la perte accidentelle d'un travail important. Un utilisateur pourrait également vouloir mettre temporairement de côté un univers sans nécessairement vouloir le détruire.

Il est donc nécessaire de prévoir un mécanisme permettant de retirer temporairement un univers des listes actives tout en conservant ses données pendant une période de récupération.

La solution doit également respecter les permissions : un univers archivé ne doit plus être accessible publiquement, même si sa visibilité était publique avant son archivage.

## Options envisagées

### Option A – Suppression définitive immédiate

L'univers et toutes les données qui lui sont associées sont supprimés dès que l'utilisateur confirme l'opération.

**Avantages :**
- Implémentation relativement simple.
- Aucune gestion supplémentaire des univers archivés.
- Les données inutiles sont immédiatement retirées de la base de données.

**Inconvénients :**
- Une erreur de manipulation entraîne une perte définitive du travail.
- L'utilisateur ne dispose d'aucune possibilité de récupération.
- La suppression doit gérer correctement toutes les relations entre les tables.

Cette approche a été écartée, car les univers peuvent représenter un travail créatif important que les utilisateurs ne souhaitent pas nécessairement perdre définitivement.

### Option B – Archivage permanent

L'univers est retiré des listes actives, mais reste conservé dans la base de données indéfiniment.

**Avantages :**
- L'utilisateur peut retrouver ses anciens univers.
- Les données associées sont conservées.
- La restauration est possible sans reconstruire les relations entre les tables.

**Inconvénients :**
- Les univers abandonnés s'accumulent dans la base de données.
- Une gestion supplémentaire des archives est nécessaire.
- Aucun mécanisme ne permet de libérer automatiquement l'espace occupé par les anciennes données.

Cette approche a été écartée, car elle ne prévoit aucune suppression automatique des univers dont les utilisateurs ne souhaitent plus conserver les données.

### Option C – Corbeille temporaire avec suppression différée

Lorsqu'un utilisateur supprime un univers, celui-ci est placé dans une corbeille pendant sept jours.

Pendant cette période, le propriétaire peut restaurer l'univers ou demander sa suppression définitive avant l'expiration du délai.

Après sept jours, un processus automatique supprime définitivement l'univers et les données qui lui sont associées.

**Avantages :**
- Protège les utilisateurs contre les suppressions accidentelles.
- Permet de restaurer un univers sans perdre son contenu.
- Offre la possibilité de supprimer définitivement un univers sans attendre la fin des sept jours.
- Évite de conserver indéfiniment les univers abandonnés.
- Préserve les relations entre les personnages, lieux, factions et événements pendant la période de récupération.

**Inconvénients :**
- Nécessite une gestion supplémentaire des permissions.
- Les requêtes doivent distinguer les univers actifs des univers archivés.
- Un processus automatique de suppression doit être mis en place et surveillé.
- La suppression définitive doit tenir compte des dépendances entre les tables de la base de données.

## Décision

L'option C est retenue.

Lore Weaver utilisera un système de corbeille temporaire avec une période de récupération de sept jours.

Pour mettre en place ce mécanisme, un champ nullable `date_archivage` sera ajouté au modèle `univers` dans Prisma.

- Une valeur `NULL` indique que l'univers est actif.
- Une date indique que l'univers est archivé.

La date de suppression prévue sera calculée à partir de la date d'archivage, en ajoutant sept jours. Aucun champ supplémentaire ne sera nécessaire pour stocker cette échéance.

### Règles de fonctionnement

1. Seul le propriétaire peut archiver un univers.
2. Un univers archivé disparaît des listes actives.
3. Un univers archivé n'est plus accessible publiquement, même si sa visibilité précédente était publique.
4. Seul le propriétaire peut consulter les univers dans sa corbeille.
5. Le propriétaire peut restaurer un univers pendant les sept jours suivant son archivage.
6. La restauration conserve la visibilité précédente de l'univers.
7. Le propriétaire peut supprimer définitivement un univers avant l'expiration du délai.
8. Après sept jours, la restauration n'est plus autorisée et la suppression définitive devient automatique.

La suppression définitive devra également supprimer les données associées à l'univers, en respectant les contraintes relationnelles de PostgreSQL.

## Conséquences techniques

### Base de données

Le modèle `univers` recevra le champ suivant :

`date_archivage DateTime? @db.Timestamptz(6)`

Les autres modèles ne nécessitent pas de champ d'archivage individuel, puisque leurs données restent associées à leur univers.

### Backend

Les requêtes existantes devront être adaptées afin d'exclure les univers archivés des listes et des consultations publiques.

De nouvelles routes seront ajoutées pour :
- Archiver un univers.
- Consulter la corbeille.
- Restaurer un univers.
- Supprimer définitivement un univers.

Les vérifications de propriété seront effectuées dans le backend et non uniquement dans l'interface React.

### Suppression automatique

Un processus planifié recherchera les univers dont la date d'archivage remonte à au moins sept jours.

La suppression définitive devra être effectuée de manière sécurisée, en tenant compte des dépendances entre les différentes tables.

La restauration et la suppression définitive devront également vérifier le délai directement dans le backend, indépendamment du fonctionnement du processus automatique.

### Frontend

Une nouvelle page React permettra au propriétaire de consulter sa corbeille.

Elle affichera les univers archivés, le temps restant avant leur suppression définitive ainsi que les possibilités de restauration et de suppression définitive.

## Conséquences sur le projet

Cette décision ajoute une certaine complexité au backend et à la gestion des données, notamment en raison des permissions et du processus de suppression automatique.

En contrepartie, elle offre une meilleure protection des créations des utilisateurs et une gestion plus complète du cycle de vie des univers.

Cette approche correspond davantage à la nature de Lore Weaver, où les univers peuvent représenter des projets créatifs développés sur une longue période.
