# ADR-007 — Utilisation d'Express Session

## Contexte

Le protocole HTTP est sans état (*stateless*), ce qui signifie que chaque requête est traitée indépendamment des précédentes. Il est donc nécessaire de mettre en place un mécanisme permettant à LoreWeaver de reconnaître un utilisateur déjà authentifié sans lui demander de fournir ses identifiants à chaque requête.

Deux solutions ont été évaluées afin de maintenir l'état d'authentification des utilisateurs : Express Session et JWT.

Les principaux critères de sélection sont la sécurité, la simplicité d'intégration, la gestion de l'expiration et de l'invalidation des accès ainsi que la maintenabilité du code.

## Solutions envisagées

### Option 1 — Utilisation de JWT

JWT (*JSON Web Token*) est un format standardisé permettant de transmettre des informations sous forme de jetons. Après l'authentification, le serveur génère un jeton signé contenant notamment l'identifiant de l'utilisateur et une date d'expiration. Le client transmet ensuite ce jeton lors de ses requêtes afin que le serveur puisse vérifier sa validité.

**Avantages :**

- Possibilité de vérifier l'authenticité d'un jeton sans consulter un stockage de sessions côté serveur.
- Bonne adaptation aux architectures distribuées comportant plusieurs services indépendants.
- Possibilité de transmettre certaines informations relatives à l'utilisateur directement dans le jeton.
- Compatibilité avec différents types de clients, notamment les applications web et mobiles.

**Inconvénients :**

- Invalidation immédiate d'un jeton plus complexe, puisqu'un jeton signé peut demeurer valide jusqu'à son expiration en l'absence d'un mécanisme de révocation.
- Nécessité de gérer la génération, la signature, la vérification et éventuellement le renouvellement des jetons.
- Nécessité de sécuriser le stockage des jetons côté client afin de limiter les risques de vol.
- Risque de conserver des informations devenues obsolètes dans un jeton encore valide, notamment les permissions d'un utilisateur.

### Option 2 — Utilisation d'Express Session

Express Session est un middleware permettant de gérer les sessions utilisateur dans une application Express. Les informations de session sont conservées côté serveur, tandis qu'un identifiant de session signé est transmis au navigateur à l'aide d'un cookie.

Lors des requêtes suivantes, le navigateur transmet ce cookie, permettant au serveur de retrouver la session correspondante et d'identifier l'utilisateur.

**Avantages :**

- Intégration directe avec Express, déjà utilisé dans LoreWeaver.
- Conservation des informations de session côté serveur, permettant de mieux contrôler leur contenu.
- Possibilité d'invalider immédiatement une session en la supprimant du stockage côté serveur.
- Gestion intégrée des cookies et de l'expiration des sessions.
- Réduction de la complexité liée à la gestion et au renouvellement des jetons d'authentification.

**Inconvénients :**

- Nécessité de disposer d'un mécanisme de stockage des sessions côté serveur.
- Risque de perte des sessions lors du redémarrage du serveur si celles-ci sont uniquement conservées en mémoire.
- Nécessité de sécuriser les cookies et de mettre en place des protections appropriées contre le détournement de session et les attaques CSRF.
- Nécessité d'utiliser un stockage partagé des sessions si l'application est éventuellement exécutée sur plusieurs instances du serveur.

## Décision

J'ai décidé d'utiliser Express Session pour maintenir l'état d'authentification des utilisateurs de LoreWeaver.

Cette décision repose principalement sur la simplicité d'intégration, la facilité de gestion des sessions, le contrôle de leur invalidation
et la compatibilité avec l'architecture existante de l'application.

LoreWeaver repose sur une architecture relativement simple comprenant un serveur Express et une base de données PostgreSQL. L'application
ne comporte pas plusieurs services indépendants nécessitant de vérifier l'identité des utilisateurs sans avoir recours à un stockage centralisé
des sessions. Ainsi, les avantages d'une architecture JWT sans état ne justifient pas actuellement la complexité supplémentaire que pourrait
représenter la gestion de la génération, du renouvellement et de la révocation des jetons.

Express Session permet également de conserver un contrôle direct sur les sessions utilisateur. Puisque les informations de session sont
conservées côté serveur, il est possible d'invalider immédiatement une session en la supprimant du stockage. À l'inverse, un JWT déjà émis peut
demeurer valide jusqu'à son expiration en l'absence d'un mécanisme de révocation supplémentaire. Cette différence est particulièrement intéressante
pour la gestion de la déconnexion et la protection des comptes en cas de compromission.

De plus, puisque je développe LoreWeaver seule, je privilégie une solution qui s'intègre facilement à Express et qui réduit le nombre de mécanismes
personnalisés à développer, à tester, à sécuriser et à maintenir.

Cependant, Express Session utilise par défaut un mécanisme de stockage en mémoire appelé `MemoryStore`, qui conserve les sessions dans la mémoire vive
du serveur. Cette approche n'est pas adaptée à un environnement de production, notamment parce que les sessions sont perdues lorsque le processus du
serveur s'arrête ou redémarre. Cette limitation est particulièrement importante pour LoreWeaver, puisque l'offre gratuite de Render prévoit une mise en
veille automatique du serveur après une période d'inactivité.

Afin de résoudre ce problème, j'ai choisi d'utiliser la bibliothèque *connect-pg-simple*, qui permet de conserver les sessions dans la base de données
PostgreSQL hébergée sur Neon. Les sessions peuvent ainsi être récupérées après un redémarrage ou une mise en veille du serveur, permettant aux utilisateurs
de demeurer authentifiés tant que leur session et leur cookie sont valides.

Cette solution permet également de réutiliser l'infrastructure existante de LoreWeaver sans nécessiter l'ajout d'un service de stockage supplémentaire. Elle
répond ainsi à mon objectif de réaliser le projet entièrement gratuitement, dans les limites des offres d'hébergement sélectionnées.

Finalement, bien que l'utilisation de JWT constitue une solution viable, Express Session offre un meilleur équilibre entre la simplicité d'implémentation,
la gestion de la sécurité, la maintenabilité et les contraintes financières de LoreWeaver. Cette solution répond aux besoins actuels de l'application sans
introduire une complexité architecturale dont les bénéfices seraient limités dans le contexte du projet.

## Conséquences

### Conséquences positives

- Simplification de la gestion de l'état d'authentification des utilisateurs.
- Meilleur contrôle sur l'expiration et l'invalidation des sessions.
- Intégration cohérente avec l'architecture existante.
- Réduction de la quantité de mécanismes d'authentification à développer et à maintenir.

### Conséquences négatives

- Nécessité de gérer un stockage persistant des sessions en production.
- Consommation de ressources supplémentaires pour le stockage et la récupération des sessions.
- Nécessité de configurer adéquatement les cookies, notamment à l'aide des attributs *HttpOnly*, *Secure* et *SameSite*.
- Nécessité de régénérer les identifiants de session lors de l'authentification afin de prévenir les attaques par fixation de session.
- Adaptations supplémentaires potentiellement nécessaires si l'architecture de LoreWeaver évolue vers plusieurs instances du serveur.
