# Home Gym V8.2

## Nouveautés de la V8.2

Les 28 variantes du catalogue passent à la vidéo 3D. Dans une séance, touche Technique pour voir le geste avec le matériel configuré. Dans le Guide, choisis une variante pour la comparer sans modifier le programme.

- La vue d’ensemble et le second angle sont synchronisés dans un seul MP4. Les élévations latérales utilisent une vue large pour garder les mains dans le cadre.
- Le bouton × 1 bascule entre vitesse normale et ralenti × 0,5. Départ et Fin du geste mettent la vidéo en pause sur une position. Fais glisser le curseur pour examiner une autre position.
- Les indications suivent les trois phases du geste. Masquer les consignes libère de la place sous la vidéo.
- La lecture s’arrête quand la démonstration quitte l’écran. Si Réduire les animations est activé, lance-la manuellement.
- Les réglages de matériel, les corrections V7 et le format des sauvegardes de la V8.1 sont inchangés. Aucun réimport nécessaire.

## Nouveautés de la V8.1

Dans Réglages → Matériel par exercice, choisis le matériel des prochaines séances A et B. Les réglages propres à chaque programme restent modifiables. Un brouillon garde le matériel prévu au démarrage. La séance affiche le matériel et permet de saisir la résistance.

Progression ouvre le matériel utilisé le plus récemment et ne propose que les matériels avec des séries validées. Les séances V7 réapparaissent aussi après la V8.0.1, sans réimport. Les mentions de machine et les couleurs sont lues directement. Les matériels déduits des anciennes valeurs numériques portent la mention « estimé V7 ». Les exceptions confirmées pour les anciennes séances concernées de curl et d’élévations sont appliquées par empreinte de séance. Les valeurs d’origine sont conservées. Cette version est personnalisée pour ce journal.

Réglages → Historique V7 permet de corriger les séries individuellement ou en groupe. Annuler les corrections rétablit la lecture initiale. Les suggestions de résistance utilisent aussi les anciennes séries interprétées. Les exports du Journal incluent le matériel interprété. Le JSON des Réglages conserve les valeurs brutes et corrections. Les poids nominaux des bandes ne sont pas additionnés aux kilos des machines.

## Changements de la V8 à la V8.0.1

- Avant de remplacer les données V7, la migration et l’import vérifient que chaque valeur d’origine est conservée. Le numéro de schéma passe de 2 à 3.
- Au démarrage, l’application relit la copie de sécurité avant d’écrire les données converties.
- En cas d’échec, une alerte explique le problème. Les données locales restent intactes et les enregistrements courants sont bloqués en cas d’échec au démarrage.

## Changements de la V7 à la V8

- Programme A de 19 à 23 séries avec développé épaules, curl bilatéral à trois séries et nouvel ordre. Curl et élévations latérales passent à l’élastique. B conserve 21 séries.
- Éditeur A/B dans Réglages pour modifier les exercices, leur ordre, le matériel, les séries, les répétitions et le repos.
- Matériel et résistance enregistrés série par série. Mémoire des charges et graphiques séparés par matériel. Ajout ponctuel de séries sans modification du programme.
- Début, fin, durée et heure de validation des séries. Notes par exercice en complément de la note générale.
- Exports TXT, CSV et JSON par période avec options de commentaires et d’horodatage.
- 28 animations locales selon le mouvement et le matériel. Les mises à jour réutilisent les images inchangées.

## Mise à jour sur iPhone

1. Avant de remplacer la V7, ouvre Réglages → Exporter JSON depuis l’app installée et conserve le fichier dans Fichiers. Ne désinstalle pas l’app.
2. Décompresse le ZIP et publie tout son contenu à la même adresse HTTPS et au même chemin. Garde index.html à la racine avec icons et exercises. Publie sw.js en dernier si les fichiers sont transférés un par un. Le serveur doit servir les .mp4 comme video/mp4 et permettre la revalidation de sw.js.
3. Ouvre l’app en ligne. Termine la séance en cours puis ferme toutes les fenêtres de l’app et les onglets du site. Rouvre en ligne et vérifie « Home Gym V8.2 » dans Réglages. Contrôle le journal et les brouillons avant de passer en mode avion.
4. Si l’adresse ou le téléphone change, utilise Réglages → Importer JSON dans la nouvelle installation. L’import remplace les données après confirmation. Le JSON du Journal sert à l’analyse. Seul celui des Réglages constitue une sauvegarde complète.

## Utilisation

Le programme A comporte 23 séries dont le développé épaules bilatéral avec 90 s de repos. B garde les huit mouvements et 21 séries du code V7. Le tableau demandé indique une machine pour le leg extension mais le fichier program.js V7 indique un élastique. La V8.1 utilise désormais la machine par défaut, y compris à la première ouverture après la V8.0.1. La variante machine utilise la poulie basse et une sangle de cheville. Une validation unilatérale représente le nombre de répétitions par jambe ou par côté, les deux côtés effectués. Les deux semaines du Guide alternent ABA et BAB.

Réglages → Modifier A ou B permet d’ajouter, retirer, déplacer et configurer les exercices. Un repos de 0 suit le réglage général. Les paramètres sont enregistrés avec le bouton en bas. Chaque brouillon conserve sa liste et ses objectifs. Les changements concernent les futures séances.

Utilise Démarrer la séance dès le début. Sinon la première validation fixe le début. Enregistrer la séance fixe la fin. Les temps sont des instants ISO 8601 UTC avec suffixe Z. La durée inclut les pauses, y compris si l’app reste fermée. Saisir une séance passée aujourd’hui enregistre les heures de saisie réelles. Il n’y a pas de connexion à Apple Santé.

Le Guide permet d’explorer les variantes. Touche les répétitions d’une série cochée pour corriger ses valeurs sans changer son heure. Ouvre une séance du Journal pour modifier aussi les notes. Le bouton + Série est ponctuel.

La charge proposée vient de la dernière série validée et renseignée pour le même mouvement et le même matériel, y compris dans les brouillons actifs. Les haltères sont en kg par haltère. La V7 contient un champ libre pour les bandes, sans table de caractéristiques. Les références saisies restent libres et les bandes confirmées alimentent des suggestions selon le navigateur. Aucune conversion de bande en kilos. La progression filtre le matériel et distingue les valeurs anciennes inconnues.

Journal → Exporter · ChatGPT présente le texte, la copie et les fichiers TXT, CSV et JSON. Les périodes utilisent la date locale de séance, bornes incluses. Les options de notes et heures de séries sont actives par défaut. Le texte résume les séries validées. Le JSON et le CSV incluent aussi les lignes non cochées. Dans le JSON, g identifie le matériel selon gear, load la valeur, reps les répétitions, done la validation et at son instant. Les notes peuvent contenir des informations personnelles. Aucun envoi automatique.

## Stockage et récupération

La clé localStorage homegym_v6_data_v1, le manifeste, le périmètre et les icônes sont conservés. Au premier chargement d’un ancien format, le texte brut est copié sous homegym_v6_data_v1_before_v8 avant la conversion du schéma 2 vers 3. Réglages → Copie avant migration télécharge cette copie locale. La réinitialisation l’efface aussi. Elle ne protège pas contre l’effacement des données du site par iOS.

Le chargeur valide les sauvegardes, conserve les tableaux, identifiants, notes, paramètres, charges et brouillons, et écrit le résultat sans concaténer de séances. Les démarrages suivants relisent le schéma 3. En cas d’échec de lecture ou d’écriture, le stockage original reste exportable via Réglages. Libère de l’espace ou restaure une sauvegarde vérifiée. Ne reviens pas directement à la V7 sur des données V8.

La V7 enregistrait la création de la fiche mais pas le début, la fin ni l’heure des séries. Ces instants restent absents. Ses séries sans preuve de matériel portent u, même si la valeur paraît numérique. Les anciennes charges globales sont conservées sans servir de référence automatique. Les choix affichés pour poursuivre un ancien brouillon ne qualifient pas les anciennes séries. L’ancienne clé crunch reste lisible. Les nouvelles séances utilisent bandcrunch pour les deux variantes. Aucun éditeur d’exercices personnalisés ni commentaire par exercice distinct n’a été trouvé en V7.

## Images et mode hors ligne

Les vidéos H.264 sans piste audio sont rendues localement à 30 images/s. Le modèle humain est dérivé de la base MakeHuman et des morphologies caucasian-male-young et universal-male-young-maxmuscle-averageweight, publiées sous CC0 1.0 par les contributeurs de MakeHuman. La géométrie des équipements, les poses, la coloration musculaire et le rendu sont réalisés pour Home Gym. Les vidéos peuvent être copiées, modifiées et redistribuées avec l’application.

- Modèle et morphologies sur https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data
- Licence sur https://creativecommons.org/publicdomain/zero/1.0/

Les icônes, styles et textes de base viennent du projet V7 fourni et restent soumis aux droits d’origine. Le lien Bodylastics est une référence facultative. Aucune image externe n’est chargée pour jouer les vidéos.

Le service worker installe les MP4 en arrière-plan et vérifie leur empreinte SHA-256 abrégée. Il réutilise les vidéos inchangées lors des mises à jour suivantes. Il répond aux requêtes de lecture partielle du navigateur depuis le cache. Une seule vidéo est ouverte dans le lecteur à la fois. Après installation, ferme tous les clients de l’ancienne version pour activer la nouvelle. Les anciens caches de l’application sont alors supprimés, indépendamment du journal.

Lors du premier passage depuis la V8.1, le téléphone a besoin de suffisamment de place pour les deux versions. Si un fichier manque ou que le stockage est saturé, le cache incomplet est supprimé et le précédent service worker reste actif. Vérifie que le dossier exercises contient les 28 MP4 et rouvre l’application en ligne. Les étapes écrites restent disponibles en cas d’erreur de lecture.

## Vérifications de la V8.2

Protocole de contrôle de la distribution sous Chromium avec Playwright sur serveur local et écran mobile simulé de 390 × 844. Lecture de chaque variante hors ligne, ralenti, pause, navigation, réduction des animations, panne de vidéo et requêtes HTTP partielles. Passage depuis la V8.1 avec le journal V7, contrôle des graphiques et des matériels, import et migration directs depuis la V7. Aucun fichier de sauvegarde personnel n’est inclus dans le ZIP.

## Limites et vérifications à faire sur iPhone

Les personnages sont des mannequins 3D stylisés. Leur anatomie, les prises et la mécanique des appareils sont simplifiées. Il ne s’agit pas de captures de mouvement ni de gestes validés par un professionnel. Priorités de perfectionnement pour les deux matériels lorsqu’ils existent :

- Tirage vertical, rowing et développé poitrine — trajectoires des coudes, guidage des poignées et géométrie des poulies.
- Crunch à genoux et squat — articulation du rachis, bassin et profondeur.
- Développé épaules, élévations, triceps et curl — poignets, doigts et mouvement des omoplates.
- Leg curl, leg extension, kickback, mollets et Pallof — contacts avec les appuis, sangles et stabilité du tronc.

Sur un iPhone physique, vérifier Safari et la PWA installée, le confort tactile, la fluidité et la batterie, le réveil après verrouillage, les téléchargements dans Fichiers, la copie, les limites de stockage et la réouverture en mode avion. Les tests ne couvrent pas les données personnelles réelles, un quota Safari saturé ni une validation biomécanique indépendante.

## Contrôle de migration V8.0.1

La migration automatique et l’import manuel vérifient la conservation des champs du schéma 2 avant toute écriture. Seul le numéro de schéma change et des métadonnées peuvent être ajoutées. Pour le stockage existant, la copie locale est relue et comparée avant remplacement. Si un contrôle échoue, l’application ouvre les réglages avec une alerte et bloque les enregistrements courants. Exporte alors le JSON original et conserve-le. Une restauration ou un effacement volontaire avec confirmation reste possible. Si une importation échoue, le stockage existant est conservé.
