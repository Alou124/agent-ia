import json
import os
import time

from dotenv import load_dotenv
from groq import Groq


# ---------------------------------------------------------------
# CONFIGURATION
# ---------------------------------------------------------------

# Lit le fichier .env pour récupérer la clé API et le nom du modèle
load_dotenv()

# Le client est l'objet qui envoie nos demandes à Groq
client = Groq(api_key=os.environ.get("GROQ_API_KEY"))

# Nom du modèle : lu dans le .env, sinon valeur par défaut
MODELE = os.environ.get("GROQ_MODEL", "openai/gpt-oss-120b")

# Les seules valeurs acceptées pour "type_erreur" et "gravite".
# Si l'IA en invente une autre, le problème sera écarté (voir nettoyer_probleme).
TYPES_VALIDES = {"bug", "securite", "qualite"}
GRAVITES_VALIDES = {"faible", "moyen", "grave"}

# Nombre de tentatives auprès de l'IA si la réponse est inexploitable
NB_ESSAIS = 3

# Le prompt système : les consignes données à l'IA avant le code.
# C'est la partie à modifier si tu veux changer le comportement de l'analyse.
PROMPT_SYSTEME = """Tu es un assistant de revue de code destiné à des étudiants et des développeurs débutants.
On te donne UN fichier de code dont chaque ligne est précédée de son numéro (exemple : « 12: x = 3 »).
Ta mission : repérer les vrais problèmes du fichier. Tu ne corriges rien et tu n'expliques pas en détail : tu les listes seulement.

Valeurs possibles du champ "type_erreur" :
- "bug" : le code plante ou donne un résultat faux
- "securite" : faille ou mauvaise pratique de sécurité
- "qualite" : code fragile ou difficile à maintenir

Valeurs possibles du champ "gravite" :
- "grave" : le programme plante, donne un résultat faux, ou une faille est exploitable (un mot de passe ou une clé écrit dans le code est toujours grave)
- "moyen" : le problème peut causer une erreur dans certains cas seulement
- "faible" : mauvaise pratique sans conséquence immédiate (par exemple une ressource qui n'est pas fermée)

Règles :
- Ne signale que des problèmes réels et précis, jamais de simples préférences de style.
- Si le fichier ne contient aucun problème, renvoie une liste vide.
- Réponds UNIQUEMENT avec du JSON valide, sans texte avant ni après, sans balises Markdown.

Règles de localisation :
- "ligne" est un nombre entier : le numéro de la ligne qui contient l'instruction réellement responsable du problème, tel qu'il apparaît dans la numérotation fournie. Ne modifie jamais ces numéros.
- Si un défaut se trouve dans une fonction et qu'un appel de cette fonction le déclenche, signale uniquement la ligne de l'instruction problématique dans la fonction, pas celle de l'appel.
- Un même défaut (une même cause) est signalé une seule fois, avec une seule ligne de référence. Deux défauts distincts, même de même type, à des endroits différents, sont deux problèmes distincts.

Format exact :
{"problemes": [{"ligne": 3, "type_erreur": "bug", "gravite": "grave", "resume": "Phrase courte décrivant le problème"}]}"""
# ---------------------------------------------------------------
# FONCTION 1 : numeroter_lignes
# ---------------------------------------------------------------
# RÔLE : préparer le code avant de l'envoyer à l'IA, en ajoutant le numéro
#        de chaque ligne au début de celle-ci.
# POURQUOI : sans numéros, l'IA devine les lignes et se trompe souvent.
#            Avec "7: conn = ...", elle n'a qu'à recopier le numéro.
# ENTRÉE : contenu = tout le texte du fichier (une seule chaîne de caractères)
# SORTIE : le même texte, avec "1: ", "2: ", etc. devant chaque ligne
# ASTUCE : splitlines() découpe le texte en une liste de lignes ;
#          enumerate(..., start=1) donne le numéro en commençant à 1 (pas à 0).
def numeroter_lignes(contenu):
    lignes = contenu.splitlines()
    return "\n".join(f"{i}: {texte}" for i, texte in enumerate(lignes, start=1))


# ---------------------------------------------------------------
# FONCTION 2 : extraire_json
# ---------------------------------------------------------------
# RÔLE : récupérer le JSON dans la réponse de l'IA et le transformer en
#        dictionnaire Python.
# POURQUOI : malgré nos consignes, l'IA entoure parfois son JSON de balises
#            Markdown (```json) ou d'une phrase. On ne garde donc que ce qui
#            se trouve entre le premier "{" et le dernier "}".
# ENTRÉE : texte = la réponse brute de l'IA
# SORTIE : un dictionnaire, ou None si aucun JSON exploitable n'a été trouvé
# CONCEPT : json.loads() convertit du texte JSON en objet Python. Il déclenche
#           une erreur si le texte n'est pas du JSON valide, d'où le try/except.
def extraire_json(texte):
    debut = texte.find("{")        # position du premier "{"
    fin = texte.rfind("}")         # position du dernier "}"
    if debut == -1 or fin == -1 or fin < debut:
        return None                # pas d'accolades : rien à lire
    try:
        return json.loads(texte[debut:fin + 1])
    except json.JSONDecodeError:
        return None                # des accolades, mais pas du JSON valide


# ---------------------------------------------------------------
# FONCTION 3 : nettoyer_probleme
# ---------------------------------------------------------------
# RÔLE : vérifier UN problème renvoyé par l'IA et le remettre au propre.
# POURQUOI : on ne fait pas confiance aveuglément à l'IA. Un problème est
#            écarté si sa ligne n'existe pas dans le fichier, ou si son type
#            ou sa gravité ne figurent pas dans nos listes.
# ENTRÉES : p = le problème brut (dictionnaire renvoyé par l'IA)
#           chemin = chemin du fichier, ajouté par NOTRE code (l'IA ne le renvoie pas)
#           nb_lignes = nombre de lignes du fichier, pour contrôler le champ "ligne"
# SORTIE : un dictionnaire propre, ou None si le problème est invalide
# DÉTAILS : - isinstance(p, dict) vérifie que p est bien un dictionnaire
#           - int(...) convertit la ligne en entier ; il échoue si ce n'est pas un nombre
#           - .strip().lower() enlève les espaces et met en minuscules ("Bug" devient "bug")
def nettoyer_probleme(p, chemin, nb_lignes):
    if not isinstance(p, dict):
        return None

    try:
        ligne = int(p.get("ligne"))
    except (TypeError, ValueError):
        return None
    if not 1 <= ligne <= nb_lignes:     # numéro de ligne inventé
        return None

    type_ = str(p.get("type_erreur", "")).strip().lower()
    gravite = str(p.get("gravite", "")).strip().lower()
    if type_ not in TYPES_VALIDES or gravite not in GRAVITES_VALIDES:
        return None

    return {
        "fichier": chemin,
        "ligne": ligne,
        "type_erreur": type_,
        "gravite": gravite,
        "resume": str(p.get("resume", "")).strip(),
    }

# ---------------------------------------------------------------
# FONCTION 4 : analyser_fichier
# ---------------------------------------------------------------
# RÔLE : analyser UN seul fichier. C'est la fonction qui parle à l'IA.
# ÉTAPES : 1. numéroter les lignes du code
#          2. envoyer à l'IA le prompt système + le code (jusqu'à NB_ESSAIS fois)
#          3. extraire le JSON de la réponse
#          4. vérifier chaque problème avec nettoyer_probleme
# DÉTAILS : - temperature=0 : le moins de hasard possible
#           - si l'appel échoue ou si la réponse n'est pas du JSON lisible, on
#             réessaie : sinon un fichier avec un vrai bug passerait pour sain
#           - "or ''" évite un plantage si la réponse est vide
def analyser_fichier(fichier):
    nb_lignes = len(fichier["contenu"].splitlines())
    message = (f"Fichier : {fichier['nom']}\n\n"
               f"{numeroter_lignes(fichier['contenu'])}")

    donnees = None
    for essai in range(1, NB_ESSAIS + 1):
        try:
            reponse = client.chat.completions.create(
                model=MODELE,
                temperature=0,
                messages=[
                    {"role": "system", "content": PROMPT_SYSTEME},
                    {"role": "user", "content": message},
                ],
            )
        except Exception as erreur:
            print(f"[!] Appel échoué pour {fichier['nom']} "
                  f"(essai {essai}/{NB_ESSAIS}) : {erreur}")
            time.sleep(4 * essai)
            continue

        texte = reponse.choices[0].message.content or ""
        donnees = extraire_json(texte)
        if donnees is not None:
            break

        print(f"[!] Réponse inexploitable pour {fichier['nom']} "
              f"(essai {essai}/{NB_ESSAIS})")
        time.sleep(4 * essai)

    if donnees is None:
        print(f"[!] Analyse impossible pour {fichier['nom']}")
        return []

    problemes = []
    for brut in donnees.get("problemes", []):
        propre = nettoyer_probleme(brut, fichier["chemin"], nb_lignes)
        if propre is None:
            print(f"[!] Problème écarté pour {fichier['nom']} : {brut}")
        else:
            problemes.append(propre)
    return problemes

# ---------------------------------------------------------------
# FONCTION 5 : analyser_code
# ---------------------------------------------------------------
# RÔLE : analyser TOUS les fichiers du projet. C'est la fonction qu'Abdou
#        appellera depuis app.py : n'en change ni le nom ni les paramètres
#        sans le prévenir.
# ENTRÉE : fichiers = liste de dictionnaires {"nom", "chemin", "contenu"}
# SORTIE : la liste de tous les problèmes, triée par fichier puis par ligne
# POURQUOI LE TRI : l'IA ne renvoie pas toujours les problèmes dans le même
#                   ordre. On trie pour que le front affiche toujours la
#                   même chose.
# DÉTAILS : - extend() ajoute tous les éléments d'une liste à une autre
#           - sort(key=...) trie selon le couple (fichier, ligne)
def analyser_code(fichiers):
    tous = []
    for f in fichiers:
        tous.extend(analyser_fichier(f))
    tous.sort(key=lambda p: (p["fichier"], p["ligne"]))
    return tous


# ---------------------------------------------------------------
# TEST MANUEL
# ---------------------------------------------------------------
# Ce bloc ne s'exécute que si tu lances CE fichier directement
# (python analyse_ia.py). Il ne se lance pas quand app.py importe ce fichier.
if __name__ == "__main__":
    from charger_exemples import charger_exemples
    resultats = analyser_code(charger_exemples())
    print(json.dumps(resultats, indent=2, ensure_ascii=False))