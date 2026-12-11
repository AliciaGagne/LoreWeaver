# ADR-003 - Utilisation de Prisma comme ORM

## Contexte

LoreWeaver utilise PostgreSQL comme système de gestion de base de données et Express comme framework pour son serveur applicatif. 
Avec l'ajout de nouvelles fonctionnalités, notamment la gestion des utilisateurs et des univers fictifs, les interactions avec la
base de données deviennent de plus en plus nombreuses.

Il est donc nécessaire de mettre en place une méthode structurée permettant de simplifier les interactions avec la base de données,
de faciliter la maintenance du code et de gérer l'évolution du schéma relationnel.

Un ORM (*Object-Relational Mapping*) est un outil permettant d'établir une correspondance entre les entités d'une base de données
relationnelle et les objets manipulés dans le code de l'application. Son utilisation permet de réduire la quantité de requêtes SQL
écrites manuellement, d'améliorer la lisibilité du code et de simplifier la gestion des relations entre les différentes entités. 
Express ne vient pas avec un ORM intégré ce qui m'a menée à réfléchir sur l'outil que je souhaiterais utiliser au cours du développement.

## Solutions envisagées

### Option 1 - Utilisation de requêtes SQL manuelles avec pg

La bibliothèque pg permet à une application Node.js de communiquer directement avec PostgreSQL en exécutant des requêtes SQL rédigées 
par le développeur, sans recourir à un ORM.

**Avantages :**

- Contrôle direct sur la construction des requêtes SQL et sur les fonctionnalités de PostgreSQL utilisées.
- Peu de couches d'abstraction entre l'application et la base de données.
- Possibilité d'effectuer des optimisations précises des requêtes SQL selon les besoins de performance de l'application.
- Prise en charge des requêtes paramétrées permettant de prévenir les injections SQL lorsqu'elles sont correctement utilisées.

**Inconvénients :**

- Nécessité de rédiger, d'adapter et de maintenir manuellement les requêtes SQL.
- Risque de duplication des requêtes en l'absence d'une couche d'accès aux données centralisée et réutilisable.
- Gestion manuelle des jointures, des relations entre les tables et de la structuration des résultats.
- Absence d'un système intégré de gestion des migrations, nécessitant la mise en place d'un mécanisme supplémentaire.
- Augmentation potentielle de l'effort de maintenance à mesure que le nombre d'entités, de relations et de fonctionnalités augmente.

Bien que l'utilisation de requêtes SQL manuelles offre une grande flexibilité et un contrôle important sur les interactions avec 
PostgreSQL, cette approche implique davantage de responsabilités au niveau du développement.

Dans le contexte de LoreWeaver, qui repose sur plusieurs entités relationnelles et dont la structure est susceptible d'évoluer au cours
du développement, l'utilisation d'un ORM permettrait de réduire cet effort de maintenance et de simplifier la gestion des données.
  

### Option 2 - Utilisation de Sequelize

Sequelize est un ORM populaire dans l'écosystème Node.js, compatible avec plusieurs systèmes de gestion de bases de données 
relationnelles, dont PostgreSQL. Il permet de représenter les tables de la base de données sous forme de modèles JavaScript et
d'effectuer des opérations sur les données sans avoir à rédiger manuellement chaque requête SQL.

**Avantages :**

- Bibliothèque mature et largement utilisée, bénéficiant d'une communauté importante et de nombreuses ressources facilitant
  l'apprentissage et la résolution de problèmes.
- Compatibilité avec plusieurs systèmes de gestion de bases de données relationnelles, dont PostgreSQL.
- Gestion des associations entre les modèles, permettant de représenter les relations entre les différentes tables et de récupérer
  leurs données associées sans avoir à rédiger manuellement les jointures SQL.
- Prise en charge des migrations, permettant de versionner les modifications apportées à la structure de la base de données et de les
  reproduire dans différents environnements.
- Prise en charge des transactions, permettant de regrouper plusieurs opérations afin de garantir qu'elles soient toutes exécutées avec
  succès ou qu'elles soient toutes annulées en cas d'erreur.
- Réduction de la quantité de requêtes SQL à rédiger et à maintenir manuellement.

**Inconvénients :**

- Définition des modèles et de leurs associations généralement répartie dans plusieurs fichiers JavaScript, ce qui peut rendre la
  compréhension globale de la structure relationnelle plus difficile.
- Nécessité de rédiger ou d'adapter manuellement les opérations de migration lors des modifications apportées aux modèles avec
  Sequelize CLI.
- Risque d'incohérence entre les modèles de l'application et la structure réelle de la base de données si les migrations correspondantes
  ne sont pas correctement maintenues et appliquées.
- Configuration explicite des associations entre les modèles, pouvant augmenter la quantité de code à maintenir à mesure que le nombre
  d'entités et de relations augmente.

Bien que Sequelize réponde aux besoins fonctionnels de LoreWeaver, son approche nécessite davantage d'interventions manuelles concernant
la définition des associations et la gestion des migrations.

Puisque LoreWeaver repose sur plusieurs entités interconnectées et que la structure de sa base de données est susceptible d'évoluer au
cours du développement, je privilégie une solution permettant de centraliser la définition des modèles et de leurs relations, ainsi que
de générer automatiquement les migrations à partir des modifications apportées au schéma.

Sequelize demeure donc une solution viable, mais son approche correspond moins à mes objectifs de simplicité, de maintenabilité et
d'évolution de la base de données que ma troisième option.


### Option 3 - Utilisation de Prisma

Prisma est un ORM permettant de simplifier les interactions entre une application Node.js et une base de données relationnelle.
Contrairement à l'utilisation de requêtes SQL manuelles, Prisma permet d'effectuer des opérations sur la base de données à l'aide de
méthodes JavaScript.

Prisma repose principalement sur trois composants :
- **Prisma Schema :** permet de définir de manière déclarative les modèles de données, leurs attributs, leurs contraintes et les
  relations entre les différentes entités. Ces informations peuvent être centralisées dans un fichier nommé schema.prisma.
- **Prisma Client :** client généré à partir des modèles définis dans le schéma, permettant à l'application d'interagir avec la base de
  données sans avoir à rédiger manuellement chaque requête SQL.
- **Prisma Migrate :** outil permettant de générer, de versionner et d'appliquer les migrations de la base de données à partir des
  modifications apportées au schéma.

**Avantages :**

- Centralisation de la définition des modèles, de leurs attributs, de leurs contraintes et de leurs relations dans un schéma déclaratif.
  Cette approche permet de consulter et de comprendre plus facilement la structure globale de la base de données sans devoir parcourir
  plusieurs fichiers JavaScript.
- Syntaxe claire et lisible permettant d'effectuer des opérations sur les données à l'aide de méthodes JavaScript plutôt que de rédiger
  manuellement des instructions SQL.
- Génération d'un client personnalisé à partir des modèles définis dans le schéma Prisma. Ce client fournit des méthodes adaptées aux
  différentes entités de la base de données, notamment pour créer, consulter, modifier et supprimer des données.
- Gestion intégrée des migrations permettant de générer automatiquement les instructions SQL nécessaires à partir des modifications
  apportées au schéma. Les migrations peuvent ensuite être versionnées avec Git et appliquées dans différents environnements.
- Simplification de la gestion des relations entre les entités. Prisma permet de récupérer les données associées à une entité sans avoir
  à rédiger manuellement les jointures SQL ni à reconstruire la structure des résultats.
- Réduction de la quantité de code répétitif grâce aux méthodes fournies par Prisma Client pour les opérations courantes sur la base de
  données.
- Prise en charge de l'autocomplétion dans les environnements de développement compatibles, facilitant l'identification des méthodes, des
  modèles et des attributs disponibles.
- Possibilité d'utiliser Prisma Studio, une interface graphique permettant de consulter et de manipuler les données de la base de données
  sans avoir à rédiger de requêtes SQL. 
- Réduction du risque d'injection SQL grâce à la séparation automatique des instructions SQL et des valeurs fournies par l'utilisateur
  lors de l'utilisation des méthodes standards de Prisma Client.

**Inconvénients :**

- Introduction d'une couche d'abstraction supplémentaire entre l'application et PostgreSQL. En cas de problème, il peut être nécessaire
  d'examiner non seulement le code de l'application, mais également le schéma Prisma, sa configuration et les requêtes SQL générées.
- Nécessité d'apprendre la syntaxe propre à Prisma, notamment pour la définition des modèles, la configuration des relations,
  l'utilisation de Prisma Client et la gestion des migrations.
- Contrôle moins direct sur la construction des requêtes SQL, puisque celles-ci sont généralement générées par Prisma. Certaines
  opérations complexes ou nécessitant des optimisations particulières pourraient donc nécessiter l'utilisation de requêtes SQL manuelles.
- Nécessité de régénérer Prisma Client lorsque les modifications apportées au schéma affectent les modèles utilisés par l'application.
  Sans cette étape, le client pourrait ne pas refléter la nouvelle structure des modèles.
- Dépendance envers les fonctionnalités, les limitations et l'évolution de Prisma. Les mises à jour de l'ORM pourraient nécessiter des
  adaptations du code ou de la configuration de l'application.
- Bien que Prisma automatise la génération des migrations, celles-ci doivent tout de même être vérifiées avant leur application.
  Certaines modifications, comme le renommage ou la suppression d'une colonne, pourraient entraîner une perte de données si la migration
  générée n'est pas correctement adaptée.
  

## Décision

J'ai décidé d'utiliser Prisma comme ORM pour LoreWeaver.

Cette décision repose principalement sur la centralisation des modèles de données, la simplicité des interactions avec PostgreSQL,
la gestion des relations entre les entités et le système intégré de gestion des migrations.

LoreWeaver repose sur plusieurs entités interconnectées, notamment les utilisateurs, les univers, les lieux, les factions et les
relations. Puisque les interactions entre ces entités constituent une partie importante du fonctionnement de l'application, il est
préférable d'utiliser un outil permettant de représenter clairement ces relations et de simplifier leur manipulation dans le code.

Comparativement à l'utilisation de requêtes SQL manuelles avec pg, Prisma permet de réduire la quantité de requêtes à rédiger et à
maintenir. Il prend également en charge une partie de la gestion des relations et de la structuration des résultats retournés par la
base de données. Cela permet de consacrer davantage de temps au développement des fonctionnalités de LoreWeaver plutôt qu'à la gestion
technique des interactions avec PostgreSQL.

Comparativement à Sequelize, Prisma propose une approche déclarative permettant de centraliser la définition des modèles et de leurs
relations. Cette organisation facilite la compréhension de la structure globale de la base de données sans avoir à consulter plusieurs
fichiers JavaScript contenant les différentes définitions et associations.

La gestion des migrations constitue également un facteur déterminant dans cette décision. Alors que l'utilisation de pg nécessite la
mise en place d'un mécanisme supplémentaire de gestion des migrations et que Sequelize CLI nécessite généralement la rédaction manuelle
des opérations de migration, Prisma permet de générer ces opérations à partir des modifications apportées au schéma.

Cette fonctionnalité est particulièrement importante pour LoreWeaver, puisque l'application possède des environnements de développement
et de production distincts. La conservation d'un historique des migrations permet d'appliquer les mêmes modifications dans chaque
environnement et de réduire le risque d'incohérence entre leurs structures respectives.

L'intégration de Prisma avec TypeScript constitue un avantage supplémentaire. Les types générés à partir des modèles permettent
d'améliorer l'autocomplétion et, lorsque la vérification statique des types est utilisée, de détecter certaines erreurs avant
l'exécution du programme.

Finalement, puisque LoreWeaver est développé individuellement et que sa structure est susceptible d'évoluer au cours du développement,
je considère que Prisma offre un meilleur équilibre entre la simplicité d'utilisation, la maintenabilité, la sécurité des interactions
avec la base de données et la capacité d'évolution de l'application.

## Conséquences

### Conséquences positives

- Amélioration de la lisibilité et de la maintenabilité du code.
- Simplification des opérations de création, de lecture, de modification et de suppression des données.
- Meilleure organisation des entités et de leurs relations.
- Réduction du temps de développement des fonctionnalités nécessitant des interactions avec la base de données.
- Meilleure traçabilité des modifications apportées à la structure de la base de données.
- Facilitation de l'évolution future de LoreWeaver.

### Conséquences négatives

- Introduction d'une couche d'abstraction supplémentaire entre l'application et PostgreSQL.
- Dépendance envers Prisma et son évolution.
- Nécessité de vérifier les migrations avant leur application, particulièrement dans l'environnement de production.
- Possibilité de devoir recourir à des requêtes SQL manuelles pour certaines opérations complexes ou nécessitant une optimisation
  particulière.
