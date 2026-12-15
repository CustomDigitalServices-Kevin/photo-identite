# Planche photos d'identité

Comment fonctionne l'outil : [article en français](https://www.custom-digital-services.com/blog/photo-identite-planche-impression-mm-css/?utm_source=github&utm_medium=readme&utm_campaign=photo-identite) · How it works: [English article](https://www.custom-digital-services.com/en-us/blog/photo-identite-planche-impression-mm-css/?utm_source=github&utm_medium=readme&utm_campaign=photo-identite)

Générateur de planches de **photos d'identité** prêtes à imprimer, au bon format
officiel selon le pays et le document (France / Canada). Un seul fichier HTML,
**sans installation et sans envoi de la photo sur Internet**.

> Choisis le document, importe une photo, choisis le nombre de tirages, imprime
> sur A4 à taille réelle. Le cadrage et l'impression fonctionnent hors ligne.
> Seule l'option de fond blanc en taille personnalisée nécessite des téléchargements.

**English.** Cropping and printing work offline. Printing requires a valid photo
and a grid that fits on the sheet. Exceeding the selected margins only triggers
a warning. Canadian permanent resident cards
and citizenship applications (online or by mail) use 50 × 70 mm photos with a
31 to 36 mm chin-to-crown height. Automatic white backgrounds are disabled for
Canadian and French documents. Switching to either restores the original photo.
For custom sizes, check that edited photos are accepted. The first use downloads
Transformers.js and ONNX Runtime from jsDelivr and MODNet from Hugging Face.
These hosts see your IP address. Your photo stays in your browser.

## Pourquoi cet outil

- **Gratuit et sans compte.** Aucune limite, aucun filigrane, aucune clé API.
- **Privé.** La photo ne quitte jamais ton ordinateur (tout se fait dans le navigateur).
- **Hors ligne.** Ouvre `index.html` par double-clic pour préparer et imprimer la planche sans connexion.
- **Tailles officielles vérifiées** (France ANTS / Canada IRCC), pas devinées.
- **Impression à la taille réelle exacte** (dimensionnement en millimètres natif).

## Fonctionnalités

- Presets par **besoin documentaire** : la taille du masque s'adapte automatiquement.
- **Une photo dupliquée** sur toute la planche, masque au format exact.
- **Disposition** au choix : 4, 6, 8, 10, 12, 20, ou grille personnalisée (colonnes × lignes).
- **Formats papier** : A4 (défaut), A5, 10 × 15 cm, Lettre US. Marge et espacement réglables.
- **Cadrage** du visage : zoom et position (curseurs, ou glisser à la souris + molette).
- **Traits de coupe** imprimables ; **repère visage** (zone menton-crâne) affiché à l'écran.
- **Fond blanc automatique (IA)** en taille personnalisée uniquement.
- Impression activée après le décodage de la photo si la grille tient sur la feuille.

## Besoins documentaires (tailles officielles)

| Besoin | Pays | Photo | Visage (menton-crâne) | Fond |
|---|---|---|---|---|
| CNI / Passeport / Permis | France | 35 × 45 mm | 32-36 mm | uni clair (blanc interdit) |
| Passeport | Canada | **50 × 70 mm** | 31-36 mm | uni blanc ou clair |
| Carte de résident permanent | Canada | 50 × 70 mm | 31-36 mm | blanc uni |
| Citoyenneté (en ligne ou par la poste) | Canada | 50 × 70 mm | 31-36 mm | uni blanc ou clair |
| Visa / Immigration IRCC | Canada | 35 × 45 mm | 31-36 mm | blanc uni |
| Taille personnalisée | - | au choix (20-100 mm) | ~70-80 % indicatif | - |

Consulte les consignes de [Service Public pour la France](https://www.service-public.gouv.fr/particuliers/vosdroits/F10619)
et celles du Canada pour le [passeport](https://www.canada.ca/fr/immigration-refugies-citoyennete/services/passeports-canadiens/photos.html),
la [carte de résident permanent](https://www.canada.ca/fr/immigration-refugies-citoyennete/services/residents-permanents/carte/photos.html),
la [citoyenneté](https://www.canada.ca/fr/immigration-refugies-citoyennete/services/demande/formulaires-demande-guides/demande-citoyennete-specifications-photographie.html)
et le visa (fiche IRCC `photospecs-e.pdf`).

## Prérequis

Un navigateur moderne (Chrome, Edge, Firefox ou Safari récent). Rien d'autre à installer.

## Installation

Trois façons, au choix :

1. **Le plus simple** : télécharger le fichier [`index.html`](index.html)
   (bouton « Raw » puis enregistrer), puis double-cliquer dessus.
2. **Télécharger le ZIP** : bouton vert *Code* → *Download ZIP*, décompresser,
   double-cliquer sur `index.html`.
3. **Cloner** :
   ```bash
   git clone https://github.com/CustomDigitalServices-Kevin/photo-identite.git
   cd photo-identite
   # puis ouvrir index.html dans le navigateur
   ```

Aucune compilation, aucune dépendance à installer.

## Utilisation

1. Ouvre `index.html` (double-clic).
2. **Besoin documentaire** : choisis le document (France / Canada). La taille du masque s'adapte.
3. **Choisis une photo** par clic, au clavier (Tabulation puis Entrée ou Espace) ou par glisser-déposer. La même photo remplit toute la grille.
4. **Disposition**. Si la grille dépasse les marges choisies, un avertissement s'affiche.
   Tu peux imprimer tant que la grille tient sur la feuille.
   Sur A4 avec des marges de 5 mm et sans espacement, les photos de 50 × 70 mm
   tiennent sur 4 colonnes au maximum. La disposition « 12 photos (4 x 3) » convient.
5. **Cadre** le visage (zoom + position).
6. **Imprime la planche** ; dans la boîte de dialogue, règle :
   - **Échelle = 100 % (Taille réelle)**, surtout pas « Ajuster à la page »
   - **Marges = Aucune**
   - le bon **format papier** (A4 par défaut)

> L'échelle 100 % et les marges « Aucune » sont indispensables pour que les
> photos sortent exactement aux bonnes dimensions en millimètres.

## Fond blanc automatique (IA, optionnel)

Le bouton **Fond blanc auto (IA)** détoure le sujet et le pose sur fond blanc.

- **Canada.** Le bouton est désactivé pour tous les documents canadiens. Le Canada refuse une photo dont le fond a été modifié par logiciel.
- **France.** Le bouton est désactivé car le fond blanc est interdit. Choisis un fond uni clair.
- **Taille personnalisée.** Avant d'utiliser le bouton, vérifie que l'administration accepte une photo retouchée.

Si tu choisis un document canadien ou français après un détourage, la planche
retrouve la photo originale et un message te le confirme.

- Modèle **MODNet** (licence **Apache 2.0**) via
  [Transformers.js](https://github.com/huggingface/transformers.js), exécuté
  **dans le navigateur** : la photo ne quitte jamais la machine.
- **Gratuit, sans quota, sans clé API.**
- Au premier usage, le navigateur télécharge le moteur et le modèle (**environ 26 Mo pour MODNet**).
- Bouton **Revenir à l'original** pour annuler.

Un détourage IA peut laisser des artefacts autour des cheveux et ne corrige ni
l'éclairage ni les ombres. Il ne garantit pas la conformité officielle.

> **Note** : la planche et l'impression fonctionnent en double-clic
> (`file://`). En revanche, certains navigateurs (Chrome notamment) bloquent le
> chargement du modèle IA depuis un fichier ouvert en double-clic. Si le détourage
> échoue en taille personnalisée, sers le dossier via un petit serveur
> local puis ouvre `http://localhost:8000` :
> ```bash
> cd photo-identite
> python -m http.server 8000
> ```

## Confidentialité

La photo reste dans ton navigateur. Si tu utilises le fond blanc automatique,
le navigateur télécharge Transformers.js et ONNX Runtime depuis jsDelivr et le
modèle MODNet depuis Hugging Face. Ces hébergeurs voient ton adresse IP.
Les téléchargements peuvent se répéter selon le cache du navigateur.

Les navigateurs qui prennent en charge le champ `integrity` des cartes d'importation
vérifient les empreintes SHA-384 des modules JavaScript. Le téléchargement du
fichier WebAssembly utilise aussi une empreinte SHA-384. La révision de MODNet est fixée.

## Détails techniques

- Tout est dimensionné en **`mm` CSS natif** : à 100 % d'échelle, 1 mm CSS = 1 mm
  physique. Une cellule de `35mm` mesure 132,28 px à 96 dpi (= 35 / 25,4 × 96).
- Les photos sont des balises `<img>` : elles s'impriment sans avoir à activer
  « Graphiques d'arrière-plan ».
- La règle `@page { size: <w>mm <h>mm; margin: 0 }` est injectée dynamiquement
  selon le format papier, et la feuille imprimée est réduite de 1 px pour éviter
  qu'une page exactement à la taille du papier ne déborde sur une 2e page.
- Le repère visage est un guide **écran uniquement**, il ne s'imprime jamais.

## Capacité A4

Photos 35 × 45 mm sur A4 (210 × 297) : maximum théorique 6 colonnes × 6 lignes =
36 vignettes (avant marges). Les dispositions 4 / 6 / 12 passent très largement.

## Licence

Code du projet sous licence **MIT** (voir [`LICENSE`](LICENSE)).

Le modèle IA **MODNet** (chargé à l'exécution, non inclus dans ce dépôt) est sous
licence Apache 2.0, et **Transformers.js** sous Apache 2.0.

## Crédits

- [MODNet](https://github.com/ZHKKKe/MODNet), détourage de portrait (Apache 2.0)
- [Transformers.js](https://github.com/huggingface/transformers.js), exécution du modèle dans le navigateur (Apache 2.0)

## À propos

Conçu et maintenu par [Kevin Tomas](https://www.custom-digital-services.com/?utm_source=github&utm_medium=readme&utm_campaign=photo-identite), consultant freelance Power Platform et IA Microsoft (Custom Digital Services).
Essayer en ligne : [www.custom-digital-services.com/outils/photo-identite](https://www.custom-digital-services.com/outils/photo-identite/?utm_source=github&utm_medium=readme&utm_campaign=photo-identite). Autres outils gratuits : [www.custom-digital-services.com/outils](https://www.custom-digital-services.com/outils/?utm_source=github&utm_medium=readme&utm_campaign=photo-identite)
