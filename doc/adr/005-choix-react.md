# ADR-005 - Utilisation de React pour le développement de l'interface utilisateur

## Contexte

Lors des premières étapes du développement de LoreWeaver, l'interface utilisateur reposait principalement sur l'utilisation de HTML, CSS
et JavaScript natif.

Bien que cette approche soit suffisante pour développer les premières pages de l'application, l'ajout progressif de nouvelles
fonctionnalités augmente la complexité de l'interface utilisateur et des interactions avec celle-ci.

LoreWeaver doit notamment permettre aux utilisateurs de créer, de consulter, de modifier et de supprimer différentes entités appartenant
à leurs univers fictifs. Ces opérations nécessitent une interface dynamique capable de communiquer avec le serveur Express, de récupérer
les données de la base de données et d'adapter son affichage en fonction des actions effectuées par les utilisateurs.

Il est donc pertinent d'évaluer différentes technologies permettant de simplifier le développement de l'interface utilisateur et
d'améliorer la maintenabilité du code. Lors de l'entretien de mi-parcours, l'utilisation d'un framework pour le frontend m'a été recommandé par 
mon professeur. J'ai donc recherché les différentes options avant de me porter sur un choix d'outil correspondant aux besoins de mon
application web.

Plusieurs critères doivent être pris en considération :

- La simplicité de développement des interfaces dynamiques.
- La possibilité de créer et de réutiliser des composants.
- La gestion des interactions avec les utilisateurs.
- La gestion de l'état de l'application.
- La lisibilité et la maintenabilité du code.
- La compatibilité avec l'architecture existante de LoreWeaver.
- La disponibilité de documentation et de ressources d'apprentissage.
- Le temps nécessaire à l'apprentissage et à l'intégration de la technologie.
- La capacité de faire évoluer l'interface utilisateur avec l'ajout de nouvelles fonctionnalités.

## Solutions envisagées

### Option 1 - Utilisation de HTML, CSS et JavaScript natif

Cette approche consiste à développer l'interface utilisateur sans recourir à une bibliothèque ou à un framework frontend supplémentaire.

HTML (*HyperText Markup Language*) permet de définir la structure et le contenu des pages web, tandis que CSS (*Cascading Style Sheets*)
permet de définir leur apparence. JavaScript permet quant à lui d'ajouter des comportements dynamiques, de gérer les interactions avec les
utilisateurs et de communiquer avec le serveur.

Puisque HTML et CSS ne permettent pas à eux seuls de gérer toutes les interactions nécessaires au fonctionnement de LoreWeaver,
l'utilisation de JavaScript natif serait nécessaire pour conserver cette approche.

**Avantages :**

- Utilisation des technologies fondamentales du développement web, directement prises en charge par les navigateurs.
- Absence de dépendance envers une bibliothèque ou un framework frontend supplémentaire, réduisant le nombre de dépendances à installe
  et à maintenir.
- Contrôle direct sur la structure des pages, leur apparence et leur comportement.
- Possibilité de modifier directement les éléments de l'interface à l'aide du DOM (*Document Object Model*), qui représente la structure
  d'une page web sous forme d'objets manipulables avec JavaScript.
- Absence de nécessité d'apprendre les concepts et la syntaxe propres à une bibliothèque ou à un framework supplémentaire.
- Absence de nécessité d'utiliser un processus de compilation ou de transformation du code pour les fonctionnalités standards du
  navigateur.
- Possibilité de conserver l'architecture initiale de LoreWeaver sans devoir réorganiser considérablement les fichiers existants.

**Inconvénients :**

- Nécessité de gérer manuellement les modifications de l'interface utilisateur à l'aide de JavaScript et du DOM. Par exemple, lorsqu'un
  utilisateur crée un nouvel univers, le code doit explicitement mettre à jour les éléments HTML concernés afin d'afficher les nouvelles
  données.
- Absence d'un système de composants directement intégré comparable à celui de React ou de Vue.js. Bien qu'il soit possible de créer des
  fonctions réutilisables ou d'utiliser les Web Components natifs, leur organisation et leur intégration doivent être davantage prises en
  charge par le développeur.
- Risque de duplication du code HTML et JavaScript lorsque plusieurs pages présentent des éléments similaires, tels que des formulaires,
  des boutons, des menus de navigation ou des cartes représentant les entités de LoreWeaver.
- Gestion manuelle de l'état de l'interface. Par exemple, il serait nécessaire de conserver les informations concernant l'utilisateur
  connecté, les données sélectionnées et les modifications en cours, puis de synchroniser ces informations avec les éléments affichés.
- Risque d'incohérence entre les données conservées dans les variables JavaScript et les informations affichées dans l'interface si les
  mises à jour ne sont pas correctement effectuées.
- Augmentation potentielle de la quantité de code à rédiger et à maintenir à mesure que le nombre de fonctionnalités et d'interactions
  augmente.
- Nécessité de définir soi-même une organisation permettant de séparer les responsabilités et de réutiliser efficacement les différentes
  parties de l'interface.

L'utilisation de HTML, CSS et JavaScript natif constitue une solution adaptée aux sites web relativement simples ou comportant un nombre
limité d'interactions.

Cependant, LoreWeaver est une application web dont l'interface doit évoluer en fonction des actions des utilisateurs et des données
récupérées depuis le serveur.

Bien qu'il soit possible de réaliser l'ensemble de ces fonctionnalités avec JavaScript natif, cette approche nécessiterait davantage de
travail concernant l'organisation du code, la gestion de l'état et la synchronisation de l'interface avec les données.

Puisque LoreWeaver est développé individuellement, il est préférable de sélectionner une technologie permettant de simplifier ces
opérations plutôt que de développer manuellement des mécanismes déjà proposés par des bibliothèques ou des frameworks frontend.


### Option 2 - Utilisation de Vue.js

Vue.js est un framework JavaScript progressif permettant de développer des interfaces utilisateur dynamiques.

Le terme *progressif* signifie que Vue.js peut être intégré graduellement à une application existante. Il peut être utilisé pour rendre
certaines parties d'une page web interactives ou pour développer l'ensemble de l'interface d'une application.

Vue.js repose notamment sur une architecture composée de composants réutilisables et sur un système de réactivité permettant de mettre
automatiquement à jour les éléments de l'interface lorsque les données dont ils dépendent sont modifiées.

Vue.js propose également une organisation appelée *Single-File Components* (SFC). Cette approche permet de regrouper la structure HTML,
la logique JavaScript et les styles CSS d'un composant dans un même fichier portant l'extension `.vue`.

**Avantages :**

- Architecture basée sur des composants réutilisables, permettant de diviser l'interface utilisateur en éléments indépendants pouvant
  être utilisés à plusieurs endroits de l'application.
- Système de réactivité permettant de mettre automatiquement à jour l'interface lorsque les données utilisées par les composants sont
  modifiées.
- Syntaxe de gabarits proche du HTML traditionnel, pouvant faciliter l'apprentissage pour un développeur possédant déjà des connaissances
  en développement web.
- Possibilité de regrouper la structure, la logique et les styles d'un composant dans un même fichier, facilitant leur organisation.
- Possibilité d'intégrer progressivement Vue.js à une application existante sans nécessairement devoir réécrire immédiatement l'ensemble
  de son interface.
- Disponibilité d'outils et de bibliothèques complémentaires, notamment Vue Router pour la navigation et Pinia pour la gestion de l'état
  partagé entre les composants.
- Documentation détaillée et communauté bien établie facilitant l'apprentissage et la résolution de problèmes.
- Compatibilité avec un serveur Node.js et Express, permettant de conserver l'architecture backend existante de LoreWeaver.
- Disponibilité gratuite et distribution sous licence libre.

**Inconvénients :**

- Nécessité d'apprendre les concepts propres à Vue.js, notamment son système de réactivité, ses directives et son fonctionnement par
  composants.
- Introduction d'une syntaxe spécifique au framework. Certaines instructions, telles que `v-if`, `v-for` et `v-model`, doivent être
  maîtrisées pour gérer respectivement les conditions, les listes et la liaison des données avec les éléments de formulaire.
- Présence de deux approches principales pour organiser la logique des composants, soit l'Options API et la Composition API. Le choix
  entre ces approches peut nécessiter un apprentissage supplémentaire afin de conserver une organisation cohérente du code.
- Nécessité d'introduire une étape de compilation lorsque l'application utilise les composants `.vue`, puisque ce format ne peut pas
  être interprété directement par le navigateur.
- Ajout de dépendances et de configurations supplémentaires au projet, nécessitant leur maintenance et leur mise à jour.
- Nécessité d'adapter une partie de l'interface utilisateur existante afin d'exploiter pleinement les fonctionnalités du framework.
- Dépendance envers les conventions et les fonctionnalités propres à Vue.js, ce qui pourrait rendre un éventuel changement de
  technologie plus laborieux.

Vue.js répond aux besoins fonctionnels de LoreWeaver et représente une alternative pertinente à React (option 3). Son système de composants et sa
gestion réactive des données permettraient de réduire la quantité de code nécessaire à la manipulation de l'interface.

Cependant, je privilégie l'approche de React, qui permet de définir les composants et leur comportement principalement à l'aide de
JavaScript et de JSX.

La disponibilité de nombreuses ressources d'apprentissage ainsi que la flexibilité offerte par l'écosystème React constituent également
des critères favorisant son adoption.

Le rejet de Vue.js ne repose donc pas sur une limitation fonctionnelle particulière, mais plutôt sur une préférence concernant
l'organisation du code, l'approche de développement et les outils disponibles dans l'écosystème React.


### Option 3 - Utilisation de React

React est une bibliothèque JavaScript destinée au développement d'interfaces utilisateur dynamiques. Contrairement à un framework
complet, React se concentre principalement sur la construction et la mise à jour des interfaces utilisateur, laissant au développeur
davantage de liberté concernant le choix des outils complémentaires et l'organisation de l'application.

React repose sur une architecture composée de composants. Un composant représente une partie indépendante et réutilisable de
l'interface utilisateur, pouvant posséder sa propre logique, recevoir des données et gérer certaines interactions.

Dans LoreWeaver, cette approche pourrait notamment être utilisée pour créer des composants représentant les menus de navigation, les
formulaires, les boutons, les cartes d'univers et les différents éléments permettant d'afficher les lieux et les factions.

React utilise généralement JSX (*JavaScript XML*), une extension de syntaxe permettant d'intégrer une représentation de la structure de
l'interface, similaire au HTML, directement dans le code JavaScript.

Cette approche permet de regrouper la structure et la logique d'un composant plutôt que de devoir manipuler séparément les éléments HTML
à partir de fichiers JavaScript.

React repose également sur une approche déclarative. Le développeur décrit l'apparence souhaitée de l'interface en fonction des données
disponibles, puis React se charge d'effectuer les mises à jour nécessaires lorsque ces données changent.

Cette gestion repose notamment sur deux concepts :

- **Les props (propriétés) :** données transmises à un composant par un autre composant, permettant notamment de personnaliser son
  contenu et de le réutiliser avec différentes informations.
- **Le state (état) :** données conservées et gérées par un composant, pouvant évoluer en fonction des interactions avec l'utilisateur et
  entraîner une mise à jour de l'interface.

React propose également des fonctions appelées *Hooks*, permettant notamment aux composants fonctionnels de gérer leur état et de se
synchroniser avec des systèmes externes, comme le serveur applicatif.

**Avantages :**

- Architecture basée sur des composants réutilisables, permettant de créer des éléments d'interface indépendants et d'éviter de
  reproduire leur structure et leur comportement à plusieurs endroits.
- Simplification des mises à jour de l'interface grâce à une approche déclarative. Le développeur décrit le résultat souhaité en
  fonction des données plutôt que de modifier manuellement chaque élément du DOM.
- Gestion intégrée de l'état des composants, permettant de conserver et de mettre à jour les informations nécessaires au fonctionnement
  de l'interface.
- Utilisation de JSX, permettant de regrouper la structure et la logique des composants dans un même environnement JavaScript.
- Possibilité de transmettre des données entre les composants à l'aide des props, permettant de réutiliser un même composant avec
  différents contenus.
- Réduction potentielle de la duplication du code, notamment pour les éléments visuels et les comportements communs à plusieurs pages.
- Séparation des responsabilités entre les composants, facilitant la compréhension, la modification et la maintenance des différentes
  parties de l'interface.
- Possibilité de communiquer avec les routes de l'API Express à l'aide des mécanismes standards de JavaScript, sans devoir remplacer le
  serveur applicatif existant.
- Flexibilité dans le choix des outils complémentaires, permettant d'introduire uniquement les dépendances nécessaires aux besoins de
  LoreWeaver.
- Présence d'un vaste écosystème de bibliothèques, d'outils de développement et de ressources d'apprentissage.
- Possibilité de conserver les feuilles de style CSS existantes et de les adapter aux composants React.
- Disponibilité gratuite et distribution sous licence libre.

**Inconvénients :**

- Nécessité d'apprendre les concepts propres à React, notamment les composants, les props, la gestion de l'état et les Hooks.
- Nécessité de se familiariser avec JSX, dont certaines conventions diffèrent de celles du HTML traditionnel.
- Introduction d'une couche d'abstraction entre le code JavaScript et les éléments réellement affichés dans le navigateur, pouvant rendre
  certains comportements moins immédiats à comprendre.
- Nécessité d'utiliser un mécanisme de transformation du JSX afin de produire du JavaScript pouvant être exécuté par le navigateur.
- React se concentrant principalement sur la gestion de l'interface utilisateur, certaines fonctionnalités, comme la navigation côté
  client ou la gestion avancée de l'état global, peuvent nécessiter l'ajout de bibliothèques complémentaires.
- Nécessité de réorganiser une partie du code HTML et JavaScript existant afin de le convertir en composants React.
- Possibilité d'introduire des problèmes liés à une mauvaise gestion de l'état, des dépendances des Hooks ou des mises à jour des
  composants.
- Augmentation du nombre de dépendances et des configurations à maintenir comparativement à une approche utilisant uniquement les
  technologies natives du navigateur.
- Dépendance envers l'évolution de React et de son écosystème, pouvant nécessiter des adaptations lors de certaines mises à jour.
- Possibilité d'augmenter la taille des fichiers JavaScript transmis au navigateur, particulièrement si de nombreuses dépendances
  supplémentaires sont introduites.


## Décision

J'ai décidé d'utiliser React pour le développement de l'interface utilisateur de LoreWeaver.

Cette décision repose principalement sur la possibilité de créer des composants réutilisables, la gestion déclarative de l'interface
utilisateur, la simplification de la gestion de l'état et la maintenabilité du code.

LoreWeaver repose sur plusieurs entités possédant des caractéristiques et des comportements similaires. Les utilisateurs doivent
notamment pouvoir créer, consulter, modifier et supprimer leurs univers, leurs lieux et leurs factions.

Ces fonctionnalités nécessitent plusieurs éléments d'interface, tels que des formulaires, des cartes, des boutons et des listes
de données. L'utilisation de composants React permet de réutiliser ces éléments en adaptant leur contenu et leur comportement selon
le contexte dans lequel ils sont utilisés.

Par exemple, un composant représentant une carte d'univers peut être réutilisé pour afficher plusieurs univers différents. Plutôt que
de reproduire la structure HTML et la logique associée à chaque univers, il est possible de transmettre les informations de chacun au
même composant à l'aide de ses props.

Cette approche permet de réduire la duplication du code et de faciliter les modifications futures. Une modification apportée à un
composant réutilisable peut ainsi être propagée à l'ensemble des endroits où celui-ci est utilisé.

Comparativement à une approche utilisant uniquement HTML, CSS et JavaScript natif, React permet également de simplifier la gestion des
modifications de l'interface.

Lorsqu'un utilisateur effectue une opération, comme la création ou la suppression d'un univers, les données conservées dans l'état de
l'interface peuvent être mises à jour. React se charge ensuite d'adapter l'affichage en fonction de ces nouvelles données, sans
nécessiter la manipulation manuelle de chaque élément HTML concerné.

Cette approche est particulièrement intéressante pour LoreWeaver, puisque les informations affichées dépendent régulièrement des données
récupérées depuis le serveur et des interactions effectuées par les utilisateurs.

Comparativement à Vue.js, React propose également une architecture basée sur des composants et une gestion dynamique des données. Les
deux technologies permettraient donc de répondre aux besoins fonctionnels de LoreWeaver.

Cependant, je privilégie l'approche de React, qui permet de définir la structure et le comportement des composants à l'aide de
JavaScript et de JSX. La disponibilité de nombreuses ressources d'apprentissage constituent également des avantages pour le développement individuel du projet.

L'adoption de React ne nécessite pas de remplacer les technologies backend déjà sélectionnées. Le serveur Express demeure responsable
du traitement des requêtes, de l'application de la logique métier, de l'authentification et des interactions avec PostgreSQL à l'aide de
Prisma. React est principalement responsable de la présentation des données et des interactions avec les utilisateurs.

Bien que l'intégration de React nécessite un investissement initial en temps afin d'apprendre son fonctionnement et de réorganiser une
partie du code existant, les bénéfices attendus en matière de réutilisation, de maintenabilité et de développement des interfaces
dynamiques justifient cet investissement.

Pour accompagner React, j'ai choisi Vite comme outil de développement et de compilation. Vite permet de démarrer rapidement un serveur frontend, de visualiser les modifications pendant le développement et de générer les fichiers statiques nécessaires au déploiement sur Render. J'ai retenu cet outil pour sa simplicité de configuration et sa bonne intégration avec React, plutôt que d'utiliser une solution nécessitant une configuration plus importante, comme Webpack.

Puisque Lore Weaver est développé individuellement et que de nouvelles fonctionnalités sont susceptibles d'être ajoutées, je considère que React offre un équilibre adapté entre la flexibilité, la simplicité de gestion des interfaces dynamiques et la capacité d'évolution de l'application. L'utilisation de Vite vient compléter ce choix en simplifiant la configuration de l'environnement de développement, en facilitant les tests des modifications apportées à l'interface et en permettant de générer les fichiers nécessaires au déploiement. Cette combinaison me semble donc particulièrement appropriée pour un projet individuel, puisqu'elle permet de limiter la complexité du développement tout en conservant une architecture évolutive.

## Conséquences

### Conséquences positives

- **Réutilisation des éléments de l'interface :** les composants peuvent être utilisés à plusieurs endroits de l'application sans
  nécessiter la reproduction complète de leur structure et de leur logique.
- **Réduction de la duplication du code :** les éléments visuels et les comportements communs peuvent être centralisés dans des composants
  réutilisables.
- **Simplification des interfaces dynamiques :** React adapte automatiquement les parties concernées de l'interface lorsque les données
  utilisées par les composants sont modifiées.
- **Amélioration de la gestion de l'état :** les informations nécessaires au fonctionnement de l'interface peuvent être conservées et
  mises à jour de manière structurée.
- **Amélioration de la maintenabilité :** la division de l'interface en composants permet de modifier certaines parties de l'application
  sans devoir intervenir directement sur l'ensemble de son code.
- **Amélioration de la cohérence visuelle :** la réutilisation des mêmes composants facilite le maintien d'une apparence et de
  comportements similaires dans les différentes pages de LoreWeaver.
- **Réduction potentielle du temps de développement :** une fois les composants communs créés, ceux-ci peuvent être réutilisés lors de
  l'ajout de nouvelles fonctionnalités.
- **Facilitation des tests :** les composants peuvent être testés individuellement afin de vérifier leur affichage et leur comportement
  dans différents contextes.
- **Conservation de l'architecture backend :** l'utilisation de React permet de conserver Express, PostgreSQL et Prisma tout en faisant
  évoluer l'interface utilisateur.
- **Facilitation de l'évolution future de LoreWeaver :** de nouvelles fonctionnalités et interfaces peuvent être ajoutées en réutilisant
  les composants existants ou en créant de nouveaux composants.

### Conséquences négatives

- **Coût d'apprentissage :** il est nécessaire de comprendre les concepts et les conventions propres à React avant de pouvoir exploiter
  efficacement ses fonctionnalités.
- **Réorganisation du code existant :** une partie des pages HTML et du code JavaScript initial doit être adaptée afin de correspondre à
  une architecture basée sur des composants.
- **Ajout d'une étape de construction :** le JSX et les autres fonctionnalités utilisées lors du développement doivent être transformés en
  fichiers pouvant être interprétés par le navigateur.
- **Adaptation du processus de déploiement :** les commandes de construction et la distribution des fichiers frontend doivent être prises
  en considération lors du déploiement sur Render.
- **Dépendance technologique :** LoreWeaver dépend désormais de React pour une partie importante de son interface. Un éventuel changement
  de technologie pourrait nécessiter une réécriture considérable du frontend.
- **Maintenance des dépendances :** React et les bibliothèques complémentaires doivent être maintenus à jour afin de préserver leur
  compatibilité et de corriger les éventuelles vulnérabilités.
- **Complexité supplémentaire liée à la gestion de l'état :** une mauvaise organisation des données partagées entre les composants peut
  rendre le comportement de l'interface plus difficile à comprendre et à déboguer.
- **Nécessité de maintenir les contrôles de sécurité côté serveur :** les validations et les restrictions effectuées dans React ne
  remplacent pas les contrôles d'authentification, d'autorisation et de validation réalisés par Express.
