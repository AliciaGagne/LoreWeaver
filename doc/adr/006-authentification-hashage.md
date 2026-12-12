# ADR-006 — Gestion de l'authentification et hachage des mots de passe avec Argon2id

## Contexte

LoreWeaver permet aux utilisateurs de créer un compte, de se connecter et de gérer leurs propres univers fictifs. Il est donc nécessaire 
de mettre en place un système d'authentification permettant de vérifier l'identité des utilisateurs et de protéger l'accès à leurs données
personnelles.

L'authentification constitue une composante importante de la sécurité de l'application. Une mauvaise gestion des informations de 
connexion pourrait notamment permettre à une personne malveillante d'accéder à des comptes appartenant à d'autres utilisateurs.

Il est particulièrement important de distinguer les trois concepts suivants :

- **Authentification :** mécanisme permettant de vérifier l'identité d'un utilisateur, notamment à l'aide d'une adresse courriel et d'un
  mot de passe.
- **Autorisation :** mécanisme permettant de déterminer les ressources auxquelles un utilisateur authentifié est autorisé à accéder.
- **Hachage :** mécanisme permettant de transformer une donnée, comme un mot de passe, en une empreinte numérique à l'aide d'un algorithme
  conçu pour être à sens unique.

Contrairement au chiffrement, le hachage n'est pas conçu pour permettre de retrouver la donnée originale à partir de son empreinte. Il 
permet ainsi de vérifier un mot de passe sans avoir à conserver celui-ci en clair dans la base de données.

Lorsqu'un utilisateur crée un compte, son mot de passe est haché avant d'être enregistré. Lors de la connexion, le mot de passe fourni 
est vérifié à partir de l'empreinte précédemment enregistrée.

Plusieurs critères doivent être considérés dans le choix d'une solution d'authentification :

- La sécurité du stockage des mots de passe.
- La résistance aux attaques visant à retrouver les mots de passe.
- La compatibilité avec Express, PostgreSQL, Prisma et React.
- Le contrôle sur les informations et les comptes des utilisateurs.
- La simplicité d'intégration dans l'architecture existante.
- La quantité de code à développer et à maintenir.
- La consommation des ressources disponibles sur le serveur.
- La possibilité de réaliser le projet entièrement gratuitement.
- La dépendance envers des services externes.

## Solutions envisagées

### Option 1 — Utilisation de Neon Auth

Neon Auth est un service d'authentification administré proposé par Neon, la plateforme utilisée pour héberger la base de données
PostgreSQL de LoreWeaver.

Cette solution permet de déléguer une partie importante de la gestion de l'authentification à un service spécialisé plutôt que de
développer directement ces mécanismes dans le serveur Express.

Neon Auth propose notamment des fonctionnalités permettant de gérer la création des comptes, la connexion des utilisateurs, les sessions
et différentes méthodes d'authentification.

Les informations liées à l'authentification sont conservées dans un schéma dédié de la base de données PostgreSQL hébergée sur Neon.

**Avantages :**

- Réduction de la quantité de code à développer, puisque plusieurs mécanismes d'authentification sont déjà pris en charge par le service.
- Réduction des responsabilités directement associées au stockage et au hachage des mots de passe.
- Intégration avec Neon, la plateforme déjà sélectionnée pour l'hébergement de PostgreSQL.
- Prise en charge de la création des comptes et de la gestion des sessions utilisateur.
- Possibilité d'intégrer des fonctionnalités supplémentaires, notamment la réinitialisation des mots de passe, la vérification des
  adresses courriel et la connexion à l'aide de fournisseurs externes.
- Maintenance d'une partie des mécanismes d'authentification assurée par le fournisseur du service.
- Réduction potentielle des risques associés au développement incorrect d'un système d'authentification interne.
- Possibilité de bénéficier d'une offre gratuite dans les limites établies par la plateforme.

**Inconvénients :**

- Introduction d'une dépendance supplémentaire envers Neon. En plus de dépendre de cette plateforme pour l'hébergement de PostgreSQL,
  LoreWeaver en dépendrait également pour l'authentification des utilisateurs.
- Contrôle moins direct sur certains mécanismes internes de l'authentification, notamment les méthodes utilisées pour protéger les
  identifiants et gérer les sessions.
- Nécessité d'adapter le système de gestion des utilisateurs de LoreWeaver afin de l'intégrer aux comptes administrés par Neon Auth.
- Nécessité de maintenir une correspondance entre les identifiants des utilisateurs authentifiés par Neon Auth et les entités
  appartenant à ces utilisateurs dans LoreWeaver.
- Nécessité d'apprendre le fonctionnement du service, de ses interfaces de programmation et des bibliothèques nécessaires à son
  intégration.
- Possibilité de devoir modifier certaines parties de l'architecture existante afin d'assurer la communication entre React, Express,
  Prisma et Neon Auth.
- Dépendance envers les fonctionnalités, les limites d'utilisation et les conditions tarifaires établies par le fournisseur.
- Complexité potentielle d'une migration vers une autre solution d'authentification si Neon Auth ne répond plus aux besoins de
  l'application.

Bien que Neon Auth permette de réduire considérablement certaines responsabilités liées à la gestion de l'authentification, LoreWeaver
possède déjà une architecture reposant sur Express, Prisma et une table destinée à la gestion des utilisateurs.

L'utilisation de Neon Auth nécessiterait donc d'adapter cette architecture afin de déléguer l'authentification au service tout en
conservant les relations entre les utilisateurs et leurs différentes entités.

Puisque LoreWeaver nécessite principalement un mécanisme classique d'inscription et de connexion à l'aide d'une adresse courriel et d'un
mot de passe, plusieurs fonctionnalités supplémentaires proposées par Neon Auth ne sont pas nécessaires aux besoins actuels de
l'application.

De plus, le développement d'un système d'authentification interne représente une occasion d'approfondir ma compréhension des mécanismes
de sécurité associés à la gestion des comptes, au hachage des mots de passe et aux sessions utilisateur.

Neon Auth demeure une solution viable, particulièrement pour une application souhaitant déléguer la maintenance de son système
d'authentification. Cependant, je privilégie une approche permettant de conserver davantage de contrôle sur son intégration dans
LoreWeaver, tout en assumant les responsabilités de sécurité supplémentaires qui en découlent.

### Option 2 — Gestion interne de l'authentification avec bcrypt

bcrypt est un algorithme de hachage conçu spécifiquement pour la protection des mots de passe. Il repose sur des opérations
volontairement coûteuses en temps de calcul afin de ralentir les tentatives visant à retrouver un mot de passe à partir de son empreinte.

Contrairement aux algorithmes de hachage généralistes, tels que SHA-256, bcrypt est conçu pour rendre la vérification successive d'un
grand nombre de mots de passe plus coûteuse.

bcrypt utilise notamment un sel (*salt*), soit une valeur aléatoire ajoutée au processus de hachage. Cette valeur permet d'obtenir des
empreintes différentes pour deux utilisateurs possédant le même mot de passe.

Le sel permet également de limiter l'efficacité des tables précalculées, qui contiennent des correspondances entre des mots de passe et
leurs empreintes.

bcrypt possède également un facteur de coût configurable permettant d'ajuster la quantité de travail nécessaire au calcul d'une
empreinte. L'augmentation de ce facteur rend les tentatives de récupération des mots de passe plus coûteuses, mais augmente également
le temps nécessaire à leur vérification par l'application.

Dans cette approche, le serveur Express serait responsable de l'inscription, de la connexion et de la gestion des utilisateurs. bcrypt
serait utilisé uniquement pour le hachage et la vérification des mots de passe.

**Avantages :**

- Algorithme spécifiquement conçu pour le hachage des mots de passe.
- Technologie mature, largement utilisée et bénéficiant de nombreuses années d'utilisation et d'analyse.
- Disponibilité de bibliothèques compatibles avec Node.js, facilitant son intégration dans Express.
- Gestion intégrée des sels aléatoires dans les bibliothèques appropriées, permettant de produire des empreintes différentes pour des
  mots de passe identiques.
- Facteur de coût configurable permettant d'ajuster le temps nécessaire au calcul des empreintes.
- Résistance accrue aux attaques par force brute comparativement à l'utilisation directe d'algorithmes de hachage généralistes et rapides.
- Possibilité de conserver le contrôle sur les comptes des utilisateurs et leur stockage dans PostgreSQL.
- Compatibilité avec l'architecture existante de LoreWeaver, sans nécessiter un service d'authentification externe.
- Disponibilité de bibliothèques gratuites et distribuées sous licence libre.

**Inconvénients :**

- bcrypt possède une faible consommation de mémoire comparativement aux algorithmes modernes conçus pour rendre le hachage coûteux à
  la fois en temps de calcul et en mémoire. Cette caractéristique limite sa résistance relative à certaines attaques utilisant du
  matériel spécialisé.
- La plupart des implémentations de bcrypt ne prennent en considération que les 72 premiers octets d'un mot de passe. Les données
  dépassant cette limite peuvent être ignorées, ce qui nécessite une attention particulière lors de la validation des mots de passe.
- Le facteur de coût permet principalement d'ajuster le travail de calcul nécessaire, sans offrir le même niveau de configuration de la
  consommation de mémoire qu'Argon2id.
- L'augmentation du facteur de coût entraîne une augmentation du temps nécessaire à l'inscription et à la connexion des utilisateurs.
- Nécessité de configurer un facteur de coût suffisamment élevé pour protéger les mots de passe sans affecter excessivement les
  performances du serveur.
- Nécessité de développer et de maintenir les autres mécanismes d'authentification, notamment la gestion des sessions, la validation des
  informations reçues et la protection contre les tentatives répétées de connexion.
- bcrypt n'est plus l'algorithme privilégié par les recommandations modernes de l'OWASP pour les nouveaux systèmes lorsque des
  alternatives telles qu'Argon2id sont disponibles.

bcrypt constitue une solution éprouvée et demeure capable de protéger efficacement les mots de passe lorsqu'il est correctement
configuré et utilisé.

Cependant, puisque le système d'authentification de LoreWeaver est nouvellement développé, il n'existe pas de contrainte de
compatibilité avec un système d'authentification ancien qui justifierait de privilégier bcrypt.

Il est donc pertinent d'utiliser un algorithme plus récent permettant de mieux prendre en considération les capacités de calcul du
matériel moderne, notamment les processeurs graphiques utilisés pour effectuer un grand nombre d'opérations en parallèle.

### Option 3 — Gestion interne de l'authentification avec Argon2id

Argon2 est un algorithme de hachage spécialement conçu pour la protection des mots de passe. Il se distingue notamment par sa capacité
à rendre le calcul d'une empreinte coûteux à la fois en temps de calcul et en mémoire.

Cette caractéristique est particulièrement importante pour la protection des mots de passe. Une personne malveillante ayant obtenu
les empreintes enregistrées dans une base de données pourrait tenter de retrouver les mots de passe correspondants en effectuant un
grand nombre de tentatives.

En exigeant une certaine quantité de mémoire pour chaque calcul, Argon2 augmente le coût nécessaire à l'exécution simultanée d'un grand
nombre de tentatives.

Argon2 possède trois variantes principales :

- **Argon2d :** utilise des accès à la mémoire dépendant des données traitées, offrant une résistance à certains compromis entre le
  temps de calcul et la mémoire, mais présentant davantage de risques liés aux attaques par canaux auxiliaires.
- **Argon2i :** utilise des accès à la mémoire indépendants des données traitées, réduisant les risques associés à certaines attaques
  par canaux auxiliaires.
- **Argon2id :** combine les approches d'Argon2i et d'Argon2d afin d'offrir un compromis entre la résistance aux attaques par canaux
  auxiliaires et la résistance aux attaques utilisant des optimisations matérielles.

Une attaque par canal auxiliaire consiste à exploiter des informations indirectes provenant de l'exécution d'un programme, notamment
son temps d'exécution ou ses comportements d'accès à la mémoire, plutôt qu'à attaquer directement l'algorithme cryptographique.

Argon2id permet de configurer trois paramètres principaux :

- **Coût en mémoire (*memory cost*) :** quantité de mémoire nécessaire au calcul d'une empreinte.
- **Coût en temps (*time cost*) :** nombre de passes effectuées durant le processus de hachage.
- **Parallélisme (*parallelism*) :** degré de parallélisme utilisé pendant le calcul.

Ces paramètres permettent d'adapter le niveau de protection aux capacités du serveur sur lequel l'application est exécutée.

Dans cette approche, Express demeure responsable de la gestion de l'authentification, tandis qu'Argon2id est utilisé pour protéger et
vérifier les mots de passe.

**Avantages :**

- Algorithme moderne spécifiquement conçu pour la protection des mots de passe.
- Possibilité de rendre le calcul des empreintes coûteux en mémoire et en temps, augmentant les ressources nécessaires aux tentatives
  massives de récupération des mots de passe.
- Résistance accrue à certaines attaques utilisant des processeurs graphiques ou du matériel spécialisé grâce à son coût configurable
  en mémoire.
- Combinaison des caractéristiques d'Argon2i et d'Argon2d, permettant d'obtenir un compromis entre différents objectifs de sécurité.
- Possibilité de configurer la consommation de mémoire, le nombre de passes et le degré de parallélisme selon les ressources disponibles.
- Gestion des sels aléatoires par les bibliothèques appropriées, permettant de produire des empreintes différentes pour des mots de
  passe identiques.
- Absence de la limitation particulière de 72 octets associée à la plupart des implémentations de bcrypt.
- Possibilité de conserver la gestion des utilisateurs directement dans le serveur Express et la base de données PostgreSQL.
- Disponibilité de bibliothèques compatibles avec Node.js, facilitant son intégration dans LoreWeaver.
- Absence de nécessité de souscrire à un service d'authentification externe payant.

**Inconvénients :**
- Consommation de mémoire volontairement plus importante, pouvant affecter les ressources disponibles sur le serveur.
- Coût supplémentaire en temps de calcul lors de l'inscription et de la connexion des utilisateurs.
- Nécessité de sélectionner des paramètres adaptés afin de maintenir un équilibre entre la sécurité des mots de passe et les
  performances de l'application.
- Possibilité de saturer les ressources du serveur si un grand nombre de demandes de connexion sont traitées simultanément sans
  mécanisme de protection approprié.
- Ajout d'une dépendance supplémentaire au projet, nécessitant de maintenir la bibliothèque de hachage à jour.
- Selon la bibliothèque utilisée, présence possible de dépendances natives nécessitant une attention particulière lors de l'installation
  et du déploiement.
- Nécessité de développer et de maintenir les autres mécanismes associés à l'authentification, puisqu'Argon2id est un algorithme de
  hachage et non un service d'authentification complet.
- L'utilisation d'Argon2id nécessite une attention particulière concernant les ressources disponibles sur Render, puisque LoreWeaver
  utilise une offre d'hébergement gratuite.
- Cependant, le nombre d'utilisateurs attendu demeure relativement faible. Il est donc raisonnable de privilégier un algorithme moderne
  de protection des mots de passe, à condition de vérifier que les paramètres sélectionnés correspondent aux capacités réelles du serveur.

## Décision

J'ai décidé de gérer l'authentification directement dans le serveur Express de LoreWeaver et d'utiliser Argon2id pour le hachage et la
vérification des mots de passe.

Cette décision repose principalement sur la sécurité du stockage des mots de passe, les recommandations actuelles en matière de sécurité
des applications web, la compatibilité avec l'architecture existante et le contrôle souhaité sur la gestion des utilisateurs.

Comparativement à Neon Auth, la gestion interne de l'authentification permet de conserver une architecture dans laquelle Express est
directement responsable de la création des comptes, de la vérification des informations de connexion et de l'identification des
utilisateurs.

Les comptes peuvent ainsi être gérés directement à l'aide des modèles définis dans Prisma et des relations établies dans PostgreSQL
entre les utilisateurs et leurs univers fictifs.

Cette approche limite également la dépendance envers les mécanismes d'authentification propres à un fournisseur externe. Bien que Neon
demeure responsable de l'hébergement de la base de données, le système d'authentification de LoreWeaver ne dépend pas directement de
Neon Auth.

Je reconnais toutefois que cette décision augmente mes responsabilités concernant la sécurité de l'application. Le choix de gérer
directement l'authentification implique notamment de mettre en place des mécanismes appropriés de validation des données, de gestion
des sessions et de protection contre les tentatives de connexion malveillantes.

Comparativement à bcrypt, Argon2id permet d'ajuster non seulement le travail de calcul nécessaire au hachage des mots de passe, mais
également la quantité de mémoire utilisée.

Cette caractéristique augmente les ressources nécessaires aux attaques visant à retrouver un grand nombre de mots de passe à partir
d'empreintes compromises. Elle permet ainsi de mieux prendre en considération les capacités du matériel informatique moderne.

L'utilisation d'Argon2id correspond également aux recommandations de l'OWASP concernant le stockage des mots de passe dans les nouvelles
applications. Puisque LoreWeaver ne repose pas sur un ancien système d'authentification utilisant bcrypt, il est préférable d'adopter
directement un algorithme moderne plutôt que de devoir envisager une migration ultérieure.

L'aspect financier constitue également un critère important. LoreWeaver étant un projet universitaire développé individuellement, je
souhaite que son développement et son hébergement puissent être réalisés entièrement gratuitement.

L'utilisation d'une bibliothèque de hachage libre et gratuite permet de répondre aux besoins actuels de l'application sans introduire de
dépendance envers la tarification ou les quotas d'un service d'authentification supplémentaire.

Finalement, cette décision présente également un intérêt pédagogique. Le développement d'un système d'authentification interne me permet
d'approfondir mes connaissances concernant le stockage sécurisé des mots de passe, la gestion des sessions, la validation des
informations reçues et la protection des ressources appartenant aux utilisateurs.

Il est important de préciser que cette approche ne consiste pas à développer mon propre algorithme cryptographique. LoreWeaver utilise
une implémentation existante d'Argon2id afin de bénéficier d'un algorithme reconnu et étudié.

## Conséquences

### Conséquences positives

- **Protection des mots de passe :** les mots de passe ne sont pas conservés en clair dans la base de données, mais sous forme d'empreintes
générées à l'aide d'Argon2id.
- **Résistance accrue aux attaques hors ligne :** le coût en mémoire et en temps du hachage augmente les ressources nécessaires aux tentatives
de récupération des mots de passe à partir d'empreintes compromises.
- **Respect des recommandations de sécurité modernes :** l'utilisation d'Argon2id correspond aux recommandations de l'OWASP concernant la
protection des mots de passe.
- **Contrôle sur l'authentification :** le serveur Express demeure directement responsable des mécanismes d'inscription et de connexion.
- **Intégration avec l'architecture existante :** les informations des utilisateurs peuvent être gérées avec Prisma et PostgreSQL sans
nécessiter une refonte importante du modèle relationnel.
- **Réduction de la dépendance envers des services externes :** LoreWeaver ne dépend pas d'un fournisseur supplémentaire pour effectuer
l'authentification des utilisateurs.
- **Absence de frais de licence :** l'utilisation d'une bibliothèque libre de hachage ne nécessite pas de souscription à un service payant.
- **Approfondissement des connaissances en sécurité :** la gestion interne de l'authentification permet de mieux comprendre les
  mécanismes de protection des comptes et des informations sensibles.
- **Possibilité d'adapter la protection :** les paramètres d'Argon2id peuvent être réévalués à mesure que les ressources disponibles et les recommandations de sécurité évoluent.

### Conséquences négatives

- **Responsabilités de sécurité supplémentaires :** la gestion interne de l'authentification implique de développer, de tester et de
  maintenir les mécanismes nécessaires à la protection des comptes utilisateur.
- **Consommation des ressources :** les opérations de hachage et de vérification des mots de passe nécessitent du temps de calcul et de la
  mémoire.
- **Risque de saturation du serveur :** des demandes répétées de connexion pourraient consommer une quantité importante de ressources,
  particulièrement dans un environnement d'hébergement gratuit. Des mécanismes de limitation des requêtes doivent donc être considérés.
- **Nécessité de gérer les sessions :** Argon2id permet de vérifier un mot de passe, mais ne permet pas à lui seul de maintenir l'état d'authentification d'un utilisateur entre plusieurs requêtes.
- **Nécessité de maintenir les contrôles d'autorisation :** l'authentification d'un utilisateur ne garantit pas qu'il possède les
  permissions nécessaires pour accéder à une ressource particulière.
- **Maintenance des dépendances :** la bibliothèque utilisée pour Argon2id doit être maintenue à jour afin de bénéficier des corrections de
  sécurité et de préserver sa compatibilité avec Node.js.
- **Développement de fonctionnalités supplémentaires :** des fonctionnalités telles que la réinitialisation des mots de passe, la
  vérification des adresses courriel ou l'authentification multifacteur devront être développées ou intégrées séparément si elles
  deviennent nécessaires.
- **Nécessité de réévaluer les paramètres de hachage :** les paramètres utilisés doivent être vérifiés en fonction des capacités du
  serveur et de l'évolution des recommandations de sécurité.
