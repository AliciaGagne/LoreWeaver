# ADR-004 — Hébergement de l'application avec Render et Neon

## Contexte

Dans le cadre du développement de LoreWeaver, l'application doit être déployée dans un environnement accessible publiquement afin de
permettre aux utilisateurs d'y accéder sans avoir à installer ou à configurer les outils nécessaires à son exécution locale.

Puisque LoreWeaver repose sur un serveur Node.js utilisant Express et une base de données relationnelle PostgreSQL, il est nécessaire de
sélectionner une solution permettant d'héberger le serveur applicatif ainsi que la base de données.

Plusieurs critères doivent être pris en considération dans cette décision :

- La compatibilité avec les technologies déjà utilisées dans LoreWeaver.
- La simplicité de configuration et de déploiement.
- La possibilité d'héberger l'application et sa base de données entièrement gratuitement. 
- La facilité de maintenance de l'infrastructure.
- L'intégration avec GitHub et le processus de développement existant.
- La possibilité de séparer les environnements de développement et de production.
- Le temps nécessaire à l'apprentissage et à la configuration des technologies.

Puisque LoreWeaver est un projet universitaire développé individuellement, les ressources financières et le temps disponible pour sa
réalisation sont limités. La solution retenue doit donc répondre aux besoins actuels de l'application sans introduire une complexité
disproportionnée par rapport à sa taille et à ses objectifs.

## Solutions envisagées pour l'hébergement de l'application

### Option 1 — Utilisation de Railway

Railway est une plateforme d'hébergement infonuagique permettant de déployer des applications, des services et des bases de données sans
avoir à configurer manuellement l'ensemble de l'infrastructure nécessaire à leur fonctionnement.

Railway prend notamment en charge les applications Node.js et permet de connecter un dépôt GitHub afin de simplifier le processus de
déploiement.

**Avantages :**

- Compatibilité avec Node.js et Express, permettant de conserver les technologies déjà utilisées dans LoreWeaver.
- Intégration avec GitHub, permettant d'automatiser le déploiement de l'application lorsque des modifications sont apportées au dépôt.
- Possibilité d'héberger l'application et sa base de données sur une même plateforme, facilitant la gestion de l'infrastructure.
- Gestion des variables d'environnement, permettant de configurer l'application sans exposer les informations sensibles dans le code source.
- Interface centralisée permettant de consulter les déploiements, les journaux d'exécution et l'utilisation des ressources.
- Possibilité de commencer gratuitement avec une quantité limitée de ressources.

**Inconvénients :**

- Modèle de tarification principalement basé sur la consommation des ressources, notamment la mémoire vive, le processeur et le stockage.
- Offre gratuite reposant sur un montant limité d'utilisation mensuelle, ce qui peut entraîner une interruption des services si cette
  limite est atteinte.
- Nécessité de surveiller la consommation des ressources afin de s'assurer que l'application demeure accessible gratuitement.
- Possibilité de devoir souscrire à une offre payante si les besoins de l'application dépassent les ressources comprises dans l'offre
  gratuite.

Bien que Railway constitue une solution intéressante en raison de sa simplicité et de sa compatibilité avec les technologies utilisées
dans LoreWeaver, son modèle de tarification rend la disponibilité gratuite de l'application davantage dépendante de sa consommation
réelle de ressources.

Puisque l'un de mes objectifs est de réaliser ce projet sans frais financiers, je privilégie une solution dont les ressources gratuites
sont plus prévisibles et adaptées à l'hébergement d'une petite application web.

### Option 2 — Utilisation de Microsoft Azure

Microsoft Azure est une plateforme de services infonuagiques proposant de nombreuses solutions permettant de développer, de déployer et
d'héberger des applications.

Dans le contexte de LoreWeaver, Azure App Service pourrait être utilisé pour héberger le serveur Node.js et Express, tandis qu'Azure
Database for PostgreSQL pourrait être utilisé pour héberger la base de données.

**Avantages :**

- Compatibilité avec les technologies utilisées dans LoreWeaver, notamment Node.js et PostgreSQL.
- Possibilité d'héberger l'ensemble de l'infrastructure au sein d'un même écosystème.
- Disponibilité de services administrés permettant de réduire certaines responsabilités liées à la maintenance des serveurs.
- Présence de fonctionnalités avancées de surveillance, de sécurité et de gestion des ressources.
- Possibilité d'augmenter les ressources disponibles à mesure que l'application évolue.
- Intégration avec GitHub et possibilité d'automatiser les déploiements.
- Disponibilité d'offres gratuites et de programmes destinés aux étudiants.

**Inconvénients :**

- Plateforme comportant un grand nombre de services et d'options de configuration, nécessitant davantage de connaissances pour
  identifier et configurer les ressources appropriées.
- Temps d'apprentissage supplémentaire concernant la gestion des ressources, les abonnements, les autorisations, les configurations 
  réseau et la tarification.
- Complexité potentiellement disproportionnée par rapport aux besoins actuels d'une petite application universitaire.
- Nécessité de vérifier les conditions d'admissibilité, les quotas et la durée de disponibilité des services gratuits.
- Possibilité de devoir utiliser des services payants si les ressources gratuites ne répondent plus aux besoins de l'application ou si
les avantages promotionnels prennent fin.

L'aspect financier constitue un élément important dans l'évaluation de cette solution. Microsoft propose notamment Azure for Students,
un programme permettant aux étudiants admissibles de bénéficier de services gratuits ainsi que d'un crédit de 100 dollars américains
utilisable sur une période de douze mois.

Toutefois, ces crédits représentent une quantité limitée de ressources financières et ne garantissent pas que l'ensemble des services
nécessaires à LoreWeaver demeurera accessible gratuitement à long terme. Certains services, notamment l'offre gratuite d'Azure Database
pour PostgreSQL destinée aux nouveaux clients admissibles, sont également soumis à une durée limitée.

Bien qu'il soit possible de configurer une infrastructure Azure sans frais en respectant certaines conditions, cette approche
nécessiterait une attention particulière à la sélection des services, à leur configuration et au suivi de leur consommation.

Au moment de prendre cette décision, le développement de LoreWeaver était déjà rendu à un stade avancé. L'intégration d'une infrastructure
Azure aurait représenté un investissement supplémentaire en temps et en apprentissage, alors que les besoins d'hébergement de
l'application demeuraient relativement simples.

Puisque je travaille seule sur ce projet, il est préférable de consacrer les ressources disponibles au développement des
fonctionnalités, aux tests automatisés, à la sécurité de l'application et à la documentation plutôt qu'à la configuration d'une
infrastructure dont plusieurs fonctionnalités avancées ne seraient pas exploitées.

Microsoft Azure demeure donc une solution viable et intéressante pour un projet nécessitant une infrastructure plus élaborée, mais les
bénéfices qu'il apporterait actuellement à LoreWeaver ne justifient pas suffisamment l'effort supplémentaire nécessaire à son adoption.

### Option 3 — Utilisation de Render

Render est une plateforme d'hébergement infonuagique permettant de déployer des applications web sans avoir à configurer ou à
administrer manuellement un serveur.

Elle propose notamment un environnement d'exécution natif pour les applications Node.js, permettant de déployer une application Express
directement à partir de son dépôt GitHub.

**Avantages :**

- Compatibilité native avec Node.js et Express, permettant de déployer LoreWeaver sans modifier considérablement son architecture
  existante.
- Disponibilité d'une offre gratuite permettant d'héberger une application web dans les limites des ressources attribuées.
- Intégration directe avec GitHub, facilitant le déploiement automatique des nouvelles versions de l'application.
- Possibilité de configurer les commandes nécessaires à l'installation des dépendances, à la génération des fichiers et au démarrage du
  serveur.
- Gestion des variables d'environnement à partir de l'interface de Render, permettant notamment de conserver les informations de
  connexion à la base de données et les secrets de l'application à l'extérieur du dépôt GitHub.
- Attribution d'une adresse web publique permettant aux utilisateurs d'accéder à l'application sans avoir à acheter un nom de domaine.
- Prise en charge du protocole HTTPS, permettant de chiffrer les communications entre les utilisateurs et l'application.
- Accès aux journaux d'exécution et de déploiement, facilitant l'identification et la résolution des problèmes rencontrés en production.
- Absence de nécessité d'administrer directement un serveur ou d'introduire une technologie de conteneurisation comme Docker.

**Inconvénients :**

- Les services web gratuits sont mis en veille après quinze minutes sans trafic entrant. Lorsqu'un utilisateur accède de nouveau à
  l'application, le serveur doit redémarrer, ce qui peut entraîner un délai lors du chargement initial.
- Les ressources informatiques disponibles dans l'offre gratuite sont limitées, ce qui pourrait affecter les performances si le nombre
  d'utilisateurs augmente considérablement.
- L'offre gratuite est soumise à des quotas d'utilisation, notamment concernant les heures d'exécution des services.
- La base de données PostgreSQL gratuite expire 30 jours après sa création. Une fois expirée, elle devient inaccessible sauf si le plan
  d'utilisation est amélioré à un plan payant.
- Dépendance envers une plateforme externe pour l'hébergement de la base de données dont les fonctionnalités, les restrictions et les
  conditions tarifaires peuvent évoluer.

Render constitue une solution adaptée aux besoins actuels de LoreWeaver, puisqu'il permet de déployer l'application avec un nombre
limité de modifications à son architecture existante.

La mise en veille automatique et les limitations de ressources représentent des compromis acceptables dans le contexte d'un projet
universitaire dont le nombre d'utilisateurs devrait demeurer relativement faible. J'ai apprécié le fait que les offres et leurs
limitations de cet outil soient clairement indiqué. Cela m'a permis de déterminé qu'il me faudrait hébergé ma base de données sur un autre
outil si je souhaitait sélectionné Render pour héberger l'application web. 

## Solutions envisagées pour l'hébergement de la base de données

### Option 4 — Utilisation de Supabase

Supabase est une plateforme de développement proposant une base de données PostgreSQL administrée ainsi que plusieurs services
complémentaires, notamment l'authentification, le stockage de fichiers et la synchronisation de données en temps réel.

Il serait possible d'utiliser uniquement sa base de données PostgreSQL tout en conservant Express et Prisma pour les interactions entre
LoreWeaver et la base de données.

**Avantages :**

- Utilisation de PostgreSQL, permettant de conserver le système de gestion de base de données déjà sélectionné pour LoreWeaver.
- Disponibilité d'une offre gratuite adaptée aux petites applications.
- Compatibilité avec les bibliothèques et les ORM permettant de communiquer avec PostgreSQL, notamment Prisma.
- Présence d'une interface graphique permettant de consulter les tables, d'exécuter des requêtes SQL et de gérer les données.
- Disponibilité de services complémentaires, notamment pour l'authentification et le stockage de fichiers.
- Gestion d'une partie de l'infrastructure de la base de données par la plateforme.

**Inconvénients :**

- L'offre gratuite impose des limitations concernant l'espace de stockage, les ressources et certaines fonctionnalités.
- Les projets gratuits peuvent être suspendus après une période d'activité insuffisante d'environ une semaine, nécessitant leur 
  éactivation. Cette situation pourrait affecter l'accessibilité de LoreWeaver durant une période où l'application est peu utilisée.
- Plusieurs fonctionnalités proposées par Supabase ne seraient pas exploitées par LoreWeaver, puisque l'application possède déjà son
  propre serveur Express et son propre système d'authentification.
- L'utilisation éventuelle des services complémentaires de Supabase pourrait introduire des dépendances supplémentaires envers des
  fonctionnalités propres à cette plateforme.

Supabase représente une alternative viable pour l'hébergement de PostgreSQL. Cependant, LoreWeaver possède déjà une architecture
applicative définie et ne nécessite pas actuellement l'ensemble des fonctionnalités proposées par cette plateforme.

Il est donc préférable de sélectionner une solution davantage orientée vers l'hébergement et la gestion de la base de données PostgreSQL,
sans nécessiter de changements importants à l'architecture existante.

### Option 5 — Utilisation de Neon

Neon est une plateforme proposant un service de base de données PostgreSQL administré reposant sur une architecture dite *serverless*.

Dans ce contexte, le terme *serverless* ne signifie pas que la base de données fonctionne sans serveur, mais plutôt que la gestion de
l'infrastructure sous-jacente est prise en charge par le fournisseur. Le développeur n'a donc pas à configurer et à administrer
directement le serveur hébergeant PostgreSQL.

Neon sépare notamment les ressources de calcul, responsables de l'exécution des requêtes, des ressources de stockage, responsables de la
conservation des données. Cette architecture permet de mettre en veille les ressources de calcul lorsqu'elles ne sont pas utilisées, sans
supprimer les données enregistrées.

**Avantages :**

- Utilisation de PostgreSQL, permettant de conserver la structure relationnelle et les technologies déjà utilisées dans LoreWeaver.
- Disponibilité d'une offre gratuite ne nécessitant pas de recourir à des crédits promotionnels temporaires pour son utilisation normale,
  dans les limites des quotas établis.
- Compatibilité avec Prisma, permettant de conserver la couche d'accès aux données sélectionnée précédemment.
- Gestion de l'infrastructure de la base de données par Neon, réduisant les responsabilités liées à l'administration d'un serveur
  PostgreSQL.
- Mise en veille automatique des ressources de calcul lorsqu'elles ne sont pas utilisées, permettant de limiter la consommation des
  ressources disponibles.
- Réactivation automatique des ressources de calcul lorsqu'une nouvelle connexion nécessite leur utilisation.
- Possibilité de créer des branches de base de données permettant de travailler sur des environnements distincts.
- Présence d'une interface graphique et d'un éditeur SQL permettant de consulter la structure de la base de données et de manipuler les
  données.
- Utilisation de chaînes de connexion PostgreSQL standards, facilitant l'intégration avec le serveur Express hébergé sur Render.

**Inconvénients :**

- Les ressources de calcul, l'espace de stockage et les transferts de données disponibles gratuitement sont limités.
- La mise en veille des ressources de calcul peut entraîner un délai supplémentaire lors de la première connexion suivant une période
  d'inactivité.
- La base de données étant hébergée sur une plateforme externe, son accessibilité dépend notamment de la disponibilité du service Neon
  et de la connexion réseau entre le serveur applicatif et la base de données.
- La configuration de plusieurs branches ou environnements nécessite une gestion rigoureuse des chaînes de connexion afin d'éviter
  de modifier accidentellement les données de production pendant le développement.
- Une augmentation importante du nombre d'utilisateurs ou du volume de données pourrait nécessiter le passage à une offre payante.

La fonctionnalité de création de branches constitue un avantage particulièrement intéressant pour LoreWeaver. Une branche de base de
données permet de disposer d'un environnement distinct dans lequel il est possible de modifier la structure ou les données sans affecter
directement la branche d'origine.

Cette fonctionnalité facilite notamment la séparation des environnements de développement et de production, permettant d'effectuer des
tests et de préparer des modifications à la structure de la base de données sans intervenir directement sur les données utilisées par
l'application en production.

Neon répond ainsi aux besoins actuels de LoreWeaver tout en permettant de conserver PostgreSQL et Prisma sans introduire de changements
importants dans le fonctionnement de l'application.

## Approche complémentaire envisagée — Utilisation de Docker

Docker est une technologie de conteneurisation permettant de regrouper une application, ses dépendances et les éléments nécessaires à son
exécution au sein d'une image pouvant être utilisée pour créer des conteneurs. Il s'agit d'un outil m'ayant été suggéré lors de 
l'entretient de mi-parcours de ce projet. Je tenais donc à intégrer une analyse de son utilité à mon projet suite aux recherches que j'ai
effectuées.

Un conteneur représente un environnement d'exécution isolé permettant à une application de fonctionner de manière relativement uniforme
sur différentes machines.

Contrairement à Render, Railway ou Microsoft Azure, Docker ne constitue pas directement un service d'hébergement. Une application
conteneurisée doit toujours être exécutée sur une infrastructure disposant des ressources nécessaires à son fonctionnement.

Docker aurait notamment pu être utilisé pour conteneuriser le serveur Express de LoreWeaver et, éventuellement, une instance PostgreSQL
destinée au développement local.

**Avantages :**

- Reproductibilité de l'environnement d'exécution de l'application.
- Réduction des différences de configuration entre les machines et les environnements.
- Isolation de l'application et de ses dépendances par rapport aux autres logiciels installés sur la machine.
- Simplification potentielle de l'installation du projet pour de nouveaux développeurs.
- Possibilité de regrouper plusieurs services, notamment le serveur applicatif et la base de données, à l'aide de Docker Compose.
- Amélioration de la portabilité de l'application entre différentes plateformes d'hébergement compatibles avec les conteneurs.
- Possibilité de définir précisément les versions des technologies et des dépendances nécessaires à l'exécution de l'application.

**Inconvénients :**

- Nécessité d'apprendre les concepts associés à la conteneurisation, notamment les images, les conteneurs, les volumes et les réseaux.
- Nécessité de créer et de maintenir des fichiers de configuration supplémentaires, notamment un `Dockerfile` et, dans le cas d'une
  architecture composée de plusieurs services, un fichier Docker Compose.
- Nécessité d'adapter le processus de construction et de déploiement de l'application afin de prendre en charge la création et
  l'exécution des images Docker.
- Responsabilités supplémentaires concernant la mise à jour des images de base, la gestion des dépendances et la sécurité des conteneurs.
- Possibilité d'introduire de nouveaux problèmes de configuration concernant les permissions, les ports, les variables d'environnement
  et les communications entre les conteneurs.
- Nécessité de disposer malgré tout d'une plateforme ou d'un serveur permettant d'héberger les conteneurs en production.
- Dans le cas d'une base de données PostgreSQL autohébergée dans un conteneur, nécessité de gérer la persistance des données, les
  sauvegardes et la maintenance de la base de données.

L'utilisation de Docker aurait pu apporter certains bénéfices à LoreWeaver, notamment en matière de reproductibilité et de portabilité
de l'environnement de développement.

Cependant, au moment où cette approche a été considérée, le projet était déjà rendu à un stade avancé. L'environnement de développement
était fonctionnel, les dépendances étaient déjà gérées à l'aide de npm et un pipeline d'intégration continue avait été mis en place.

L'introduction de Docker aurait donc nécessité un investissement supplémentaire en temps afin d'adapter une architecture et un processus
de développement déjà établis.

De plus, puisque LoreWeaver est développé individuellement, les avantages de Docker concernant l'uniformisation des environnements de 
ravail entre plusieurs développeurs présentent actuellement une utilité limitée. L'application ne repose pas non plus sur une architecture
complexe composée de nombreux services indépendants nécessitant une orchestration particulière.

Render proposant déjà un environnement d'exécution natif pour Node.js et Neon prenant en charge l'hébergement de PostgreSQL, il est
possible de répondre aux besoins de déploiement de LoreWeaver sans introduire Docker dans le processus.

La décision de ne pas utiliser Docker ne repose donc pas sur une incompatibilité technique ni sur un coût financier obligatoire, mais
plutôt sur le rapport entre les bénéfices attendus et le temps nécessaire à son intégration.

L'utilisation de Docker pourrait être réévaluée ultérieurement si LoreWeaver devait être développé par plusieurs personnes, si son
architecture devenait plus complexe ou si des besoins supplémentaires de portabilité et de reproductibilité apparaissaient.

## Décision

J'ai décidé d'utiliser Render (option 3) pour héberger le serveur applicatif de LoreWeaver et Neon (option 5) pour héberger sa base de
données PostgreSQL. Ces choix sont venues mains dans la mains, car les limitations de Render m'ont menée à chercher et trouver un outil
d'hébergement de base de données répondant à mes besoin.

Cette décision repose principalement sur la simplicité de configuration des deux plateformes, leur compatibilité avec les technologies
existantes, la disponibilité d'offres gratuites et la réduction des responsabilités associées à la gestion de l'infrastructure.

L'utilisation de Render permet de déployer directement le serveur Node.js et Express à partir du dépôt GitHub, sans avoir à administrer
un serveur ou à conteneuriser l'application. Cette approche permet de conserver le processus de développement existant et de limiter les
modifications nécessaires au déploiement.

L'utilisation de Neon permet de disposer d'une base de données PostgreSQL accessible à distance et compatible avec Prisma, tout en
bénéficiant d'une infrastructure administrée et de fonctionnalités facilitant la séparation des environnements de développement et de
production.

La séparation de l'hébergement du serveur applicatif et de la base de données permet également de faire évoluer ces deux composants
indépendamment. Si les besoins de LoreWeaver venaient à changer, il serait possible de remplacer l'une des plateformes sans nécessairement
remplacer l'autre, bien qu'une migration et des modifications de configuration puissent être nécessaires.

L'aspect financier constitue également un facteur déterminant dans cette décision. Puisque LoreWeaver est un projet universitaire réalisé
individuellement, je souhaite que son développement, son déploiement et son hébergement puissent être réalisés entièrement gratuitement.

Bien que Microsoft Azure, Railway et Supabase proposent également des possibilités d'utilisation gratuite, la combinaison de Render et
de Neon me semble davantage adaptée aux besoins actuels de LoreWeaver et aux contraintes financières du projet.

Les limitations associées aux offres gratuites, notamment la mise en veille automatique et les quotas de ressources, sont acceptables
considérant le nombre d'utilisateurs attendu et la nature universitaire du projet.

Finalement, l'intégration de Docker ou d'une infrastructure Azure plus élaborée aurait représenté un investissement supplémentaire en
temps et en apprentissage dont les bénéfices immédiats auraient été limités.

Puisque je travaille seule et que le développement de LoreWeaver était déjà rendu à un stade avancé, il était préférable de privilégier
une infrastructure simple, fonctionnelle et adaptée aux besoins réels de l'application plutôt que d'introduire des technologies
supplémentaires uniquement pour augmenter sa sophistication technique.

## Conséquences

### Conséquences positives

- **Hébergement sans frais financiers :** les offres gratuites de Render et de Neon permettent d'héberger LoreWeaver sans dépenses
  récurrentes tant que l'utilisation demeure dans les limites des ressources disponibles.
- **Accessibilité publique :** l'application peut être utilisée à partir d'un navigateur web sans nécessiter l'installation locale des
  technologies utilisées.
- **Simplification du déploiement :** l'intégration de Render avec GitHub permet d'automatiser le déploiement des nouvelles versions de
  l'application.
- **Conservation de l'architecture existante :** Node.js, Express, PostgreSQL et Prisma peuvent continuer à être utilisés sans nécessiter
  une refonte importante de l'application.
- **Réduction des responsabilités liées à l'infrastructure :** Render et Neon prennent en charge une partie de la gestion des serveurs et
  des ressources nécessaires au fonctionnement de l'application.
- **Séparation des environnements :** les fonctionnalités de Neon permettent de disposer d'environnements distincts pour le
  développement et la production.
- **Protection des informations sensibles :** les chaînes de connexion, les secrets et les autres informations de configuration peuvent
  être conservés dans des variables d'environnement plutôt que dans le dépôt GitHub.
- **Facilitation de la maintenance :** les interfaces d'administration et les journaux fournis par les plateformes permettent de
  surveiller le fonctionnement de l'application et d'identifier certains problèmes.
- **Meilleure répartition du temps de développement :** la réduction du temps consacré à l'infrastructure permet de se concentrer
  davantage sur les fonctionnalités, les tests, la sécurité et la documentation de LoreWeaver.

### Conséquences négatives

- **Délais lors de la reprise des services :** la mise en veille automatique du serveur Render et des ressources de calcul de Neon peut
  entraîner un délai supplémentaire lors du premier accès à l'application après une période d'inactivité.
- **Limitations des ressources :** les offres gratuites imposent des restrictions concernant les performances, le stockage et la
  consommation des ressources.
- **Dépendance envers des fournisseurs externes :** l'accessibilité de LoreWeaver dépend de la disponibilité de Render et de Neon ainsi
  que du maintien de leurs services.
- **Gestion de deux plateformes distinctes :** les configurations, les journaux, les variables d'environnement et les ressources doivent
  être administrés à partir de deux services différents.
- **Communication réseau supplémentaire :** les interactions entre le serveur applicatif et PostgreSQL passent par une connexion réseau
  entre les deux plateformes, pouvant introduire une latence supplémentaire.
- **Risque d'évolution des conditions tarifaires :** les fournisseurs peuvent modifier les fonctionnalités et les limites de leurs offres
  gratuites, ce qui pourrait nécessiter une réévaluation de la solution d'hébergement.
- **Possibilité de coûts futurs :** une augmentation importante du nombre d'utilisateurs ou des besoins en ressources pourrait nécessiter
  le passage à des offres payantes ou la migration vers d'autres plateformes.
- **Reproductibilité de l'environnement moins centralisée :** l'absence de conteneurisation signifie que les versions des technologies et
  les paramètres d'exécution doivent être maintenus de manière cohérente à travers les configurations existantes.
