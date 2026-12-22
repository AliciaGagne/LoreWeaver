# ADR-009 — Gestion des états des formulaires React

## Contexte

LoreWeaver permet aux utilisateurs de créer et de modifier différentes entités appartenant à leurs univers fictifs, notamment les lieux,
les personnages, les factions et les événements. Le frontend repose sur React et utilise des formulaires permettant de recueillir les
informations fournies par les utilisateurs avant de les transmettre à l'API du serveur Express.

Chaque formulaire contient plusieurs champs dont les valeurs doivent être conservées, modifiées et validées. Il est également nécessaire
de gérer les états associés au fonctionnement du formulaire, notamment le chargement lors de la soumission et l'affichage des erreurs.

React permet de gérer ces informations à l'aide du hook useState. Il est toutefois nécessaire de déterminer si chaque champ doit
posséder son propre état ou si les valeurs appartenant à un même formulaire doivent être regroupées dans un objet unique.

Plusieurs critères doivent être considérés dans cette décision :

- La lisibilité et la maintenabilité des composants React.
- La quantité de code nécessaire à la gestion des champs.
- La facilité d'ajout de nouveaux champs.
- La simplicité de transmission des données à l'API.
- La séparation des données métier et des états liés au fonctionnement de l'interface.
- La cohérence entre les différents formulaires de l'application.

## Solutions envisagées

### Option 1 — Utilisation d'un état indépendant pour chaque champ

Cette approche consiste à déclarer un useState distinct pour chaque champ du formulaire. Chaque valeur possède ainsi sa propre
fonction de mise à jour.

**Avantages :**

- Approche simple à comprendre et à mettre en œuvre pour les formulaires contenant peu de champs.
- Possibilité de modifier chaque champ indépendamment sans avoir à préserver les autres valeurs du formulaire.
- Possibilité de définir une logique de mise à jour particulière pour chaque champ.

**Inconvénients :**

- Multiplication des déclarations d'états et des fonctions de mise à jour lorsque le nombre de champs augmente.
- Nécessité de regrouper manuellement les valeurs dans un objet avant de les transmettre à l'API.
- Nécessité de réinitialiser chaque état individuellement lorsque le formulaire doit être vidé.
- Augmentation du nombre de modifications à effectuer dans le composant lors de l'ajout de nouveaux champs.

Cette approche demeure pertinente pour des composants simples ou pour des informations possédant des responsabilités distinctes.
Cependant, les champs des formulaires de LoreWeaver représentent généralement les propriétés d'une même entité et sont destinés à
être transmis ensemble à l'API.

### Option 2 — Regroupement des champs dans un objet d'état unique

Cette approche consiste à regrouper les valeurs des champs d'un même formulaire dans un objet géré par un seul useState.
Une fonction générique permet de modifier dynamiquement la propriété correspondant au champ modifié.

Les états liés au fonctionnement du formulaire, comme le chargement et les erreurs, sont conservés séparément des données saisies
par l'utilisateur.

**Avantages :**

- Regroupement logique des données appartenant à une même entité.
- Réduction du nombre de déclarations d'états et de fonctions de mise à jour.
- Possibilité d'utiliser une fonction commune pour gérer les modifications des différents champs.
- Transmission simplifiée des données à l'API lorsque les propriétés de l'objet correspondent au format attendu par le backend.
- Possibilité de réinitialiser l'ensemble des champs en une seule mise à jour.
- Cohérence accrue entre les formulaires de création et de modification des différentes entités.

**Inconvénients :**

- Nécessité de préserver les autres propriétés de l'objet lors de la modification d'un champ.
- Nécessité de maintenir une correspondance entre les attributs name des champs et les propriétés de l'objet lorsque la fonction
  générique est utilisée.
- Nécessité d'adapter la fonction de mise à jour aux différents types de champs, notamment aux cases à cocher et aux champs numériques.
- Possibilité de rendre la gestion de l'état plus complexe si les formulaires comportent des structures imbriquées ou des règles
  particulières entre plusieurs champs.
- Aucun gain de performance systématique par rapport à l'utilisation de plusieurs états indépendants.

## Décision

J'ai décidé de regrouper les valeurs des champs d'un même formulaire dans un objet d'état unique à l'aide de useState, tout en
conservnt des états indépendants pour les opérations liées au fonctionnement de l'interface.

Cette décision repose principalement sur la cohérence des données et la maintenabilité des composants React. Les champs d'un formulaire
représentent les propriétés d'une même entité et sont généralement utilisés ensemble lors de la validation et de la soumission du
formulaire. Il est donc logique de les regrouper dans une structure commune.

Comparativement à l'utilisation d'un état indépendant pour chaque champ, cette approche permet de réduire la duplication du code.
Une seule fonction de mise à jour peut être utilisée pour les différents champs en déterminant dynamiquement la propriété à modifier.

Cette approche facilite également la communication entre React et Express. Lorsque les propriétés de l'objet correspondent aux données
attendues par l'API, il est possible de transmettre directement cet objet au service responsable de la requête, sans reconstruire
manuellement une structure à partir de plusieurs états.

Cette décision est notamment appliquée dans le composant *CreerUnivers.jsx*, dans lequel les valeurs *nom_univers*, *desc_univers*,
*histoire_univers* et *est_public* sont regroupées dans l'état formulaire. Les états chargement et erreur demeurent indépendants,
puisqu'ils concernent le fonctionnement du formulaire et non les informations de l'univers.

La séparation des états selon leurs responsabilités est également appliquée dans les pages de consultation. Par exemple, dans le
composant *DetailsPersonnage.jsx*, les informations du personnage, les factions, les événements et les relations sont conservés dans
des états distincts. Chaque liste possède ses propres états de chargement et d'erreur afin de permettre une gestion indépendante
des requêtes et de leurs résultats.

L'objectif n'est donc pas de regrouper systématiquement tous les états d'un composant, mais de regrouper les données qui possèdent une
responsabilité commune et de séparer celles qui doivent être gérées indépendamment.

Finalement, cette décision permet de répondre aux besoins actuels de LoreWeaver en utilisant les fonctionnalités déjà disponibles dans
React, sans introduire une bibliothèque supplémentaire pour la gestion des formulaires. Cette approche pourra être réévaluée si la
complexité des formulaires augmente et justifie une solution plus spécialisée.

## Conséquences

### Conséquences positives

- **Réduction de la duplication du code :** une fonction générique peut gérer la modification de plusieurs champs du formulaire.
- **Amélioration de la maintenabilité :** les valeurs appartenant à une même entité sont regroupées dans une structure commune,
  facilitant la compréhension du composant.
- **Simplification de la communication avec l'API :** les données peuvent être transmises directement au service lorsque leur structure
  correspond au format attendu par le serveur Express.
- **Facilité d'évolution :** de nouveaux champs peuvent être ajoutés à l'objet sans devoir créer un nouvel état et une fonction de
  mise à jour pour chacun d'eux.
- **Réinitialisation simplifiée :** il est possible de restaurer les valeurs initiales de l'ensemble des champs en une seule mise à jour.
- **Séparation des responsabilités :** les données saisies par l'utilisateur sont distinguées des états associés au chargement,
  aux erreurs et aux autres opérations de l'interface.
- **Cohérence du frontend :** cette convention peut être appliquée aux différents formulaires de création et de modification
  de LoreWeaver.
- **Absence de dépendance supplémentaire :** les fonctionnalités natives de React permettent de répondre aux besoins actuels.

### Conséquences négatives

- **Respect de l'immutabilité :** les propriétés de l'objet d'état ne doivent pas être modifiées directement. Une nouvelle structure
  doit être créée à chaque mise à jour, en conservant les propriétés qui ne sont pas concernées par la modification.
- **Gestion de l'état précédent :** la fonction de mise à jour doit s'appuyer sur l'état précédent lorsqu'elle en conserve les valeurs,
  notamment à l'aide de l'opérateur de décomposition (...).
- **Correspondance des noms :** les attributs name des champs doivent correspondre aux propriétés de l'objet si la fonction générique
  repose sur ces attributs. Une erreur de nom pourrait entraîner la modification d'une propriété incorrecte.
- **Gestion des types de données :** certains champs nécessitent un traitement particulier. Par exemple, une case à cocher doit être
  lue à partir de sa propriété checked plutôt que de sa propriété value.
- **Complexité potentielle :** si les formulaires deviennent plus complexes, la gestion d'un objet d'état unique pourrait nécessiter
  des fonctions de mise à jour ou de validation plus spécialisées.
- **Maintien de la validation côté serveur :** le regroupement des valeurs et leur validation dans React ne remplacent pas les
  contrôles de validation et d'autorisation effectués par le backend Express.
