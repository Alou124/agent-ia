import json
import textwrap
import time
import ast

from analyse_ia import (
    analyser_code,
    client,
    extraire_json,
    MODELE,
    numeroter_lignes,
)

# ---------------------------------------------------------------
# CONFIGURATION
# ---------------------------------------------------------------

# Les trois champs texte que l'IA doit remplir pour chaque problème
CHAMPS_TEXTE = ("explication", "pourquoi", "question")

# Au-delà de MAX_LIGNES lignes, on n'envoie plus le fichier entier mais
# seulement des extraits de MARGE lignes avant et après chaque problème.
MAX_LIGNES = 400
MARGE = 25

# Nombre de tentatives auprès de l'IA si la réponse est inexploitable
NB_ESSAIS = 3

PROMPT_SYSTEME = """Tu es un mentor bienveillant pour des étudiants et des développeurs débutants.
On te donne du code (chaque ligne est précédée de son numéro, exemple « 12: x = 3 »)
et la liste des problèmes déjà repérés, chacun avec un "id".
Le code peut être un extrait : les numéros restent ceux du fichier complet et les passages omis sont marqués « ... ».

Pour CHAQUE problème, produis :
- "explication" : ce qui ne va pas, en 1 ou 2 phrases simples, sans jargon inutile
- "pourquoi" : pourquoi c'est un problème et ce qui peut arriver concrètement
- "question" : une question de réflexion qui aide l'étudiant à trouver la cause lui-même, sans donner la réponse
- "code_avant" : la ou les lignes concernées, recopiées EXACTEMENT comme dans le fichier, sans les numéros
- "code_apres" : la même portion de code, corrigée

Règles :
- Garde le même "id" que celui fourni.
- Tutoie toujours l'étudiant.
- "question" peut être une chaîne vide si aucune question n'aide vraiment, mais dans le doute, pose une question.
- "code_avant" et "code_apres" restent courts (quelques lignes au maximum).
- "code_avant" doit contenir TOUTES les lignes que "code_apres" remplace. Si ton "code_apres" contient une ligne qui existe déjà dans le fichier, inclus-la aussi dans "code_avant".
- "code_apres" doit être du code complet et valide : ne laisse jamais une instruction ouverte (par exemple un "with", un "for" ou un "if" sans son bloc en dessous).
- "code_apres" ne corrige que le problème décrit, jamais les autres problèmes du fichier.
- Si ta correction a besoin d'un import ou d'une ligne placée ailleurs dans le fichier, ajoute dans "code_apres" un commentaire qui l'indique (par exemple « # à ajouter en haut du fichier : import os »).
- Pour fermer une connexion sqlite3, n'utilise pas « with sqlite3.connect(...) » : il ne ferme pas la connexion (il gère seulement la validation des modifications). Propose plutôt un appel conn.close(), de préférence dans un bloc try / finally.
- Ne propose une correction que si tu es certain qu'elle règle vraiment le problème. Sinon, laisse "code_avant" et "code_apres" vides.
- Si aucune correction courte n'est possible, laisse "code_avant" et "code_apres" vides.
- Réponds UNIQUEMENT avec du JSON valide, sans texte avant ni après, sans balises Markdown.

Format exact :
{"explications": [{"id": 0, "explication": "...", "pourquoi": "...", "question": "...", "code_avant": "...", "code_apres": "..."}]}"""


# ---------------------------------------------------------------
# FONCTION 1 : extrait_numerote
# ---------------------------------------------------------------
# RÔLE : renvoyer les lignes de debut à fin (comprises), chacune précédée
#        de son VRAI numéro dans le fichier.
# POURQUOI : pour un gros fichier, on n'envoie que des extraits, mais l'IA
#            doit quand même citer les bons numéros de ligne.
def extrait_numerote(contenu, debut, fin):
    lignes = contenu.splitlines()
    return "\n".join(f"{i}: {lignes[i - 1]}" for i in range(debut, fin + 1))


# ---------------------------------------------------------------
# FONCTION 2 : code_a_envoyer
# ---------------------------------------------------------------
# RÔLE : décider quelle partie du code envoyer à l'IA.
# CAS 1 : fichier court (<= MAX_LIGNES) : on envoie tout le fichier.
# CAS 2 : fichier long : une « fenêtre » autour de chaque problème ;
#         les fenêtres qui se touchent sont fusionnées.
def code_a_envoyer(fichier, problemes):
    contenu = fichier["contenu"]
    nb_lignes = len(contenu.splitlines())
    if nb_lignes <= MAX_LIGNES:
        return numeroter_lignes(contenu)

    fenetres = []   # liste de [debut, fin]
    for p in sorted(problemes, key=lambda p: p["ligne"]):
        debut = max(1, p["ligne"] - MARGE)
        fin = min(nb_lignes, p["ligne"] + MARGE)
        if fenetres and debut <= fenetres[-1][1] + 1:
            fenetres[-1][1] = max(fenetres[-1][1], fin)
        else:
            fenetres.append([debut, fin])
    return "\n...\n".join(extrait_numerote(contenu, d, f) for d, f in fenetres)


# ---------------------------------------------------------------
# FONCTION 3 : construire_message
# ---------------------------------------------------------------
# RÔLE : préparer le texte envoyé à l'IA pour UN fichier : le code, puis la
#        liste de ses problèmes, chacun avec un id (0, 1, 2...).
def construire_message(fichier, problemes):
    liste = [
        {
            "id": i,
            "ligne": p["ligne"],
            "type_erreur": p["type_erreur"],
            "gravite": p["gravite"],
            "resume": p["resume"],
        }
        for i, p in enumerate(problemes)
    ]
    return (
        f"Fichier : {fichier['nom']}\n\n"
        f"{code_a_envoyer(fichier, problemes)}\n\n"
        f"Problèmes à expliquer :\n{json.dumps(liste, ensure_ascii=False, indent=2)}"
    )


# ---------------------------------------------------------------
# FONCTION 4 : interroger_ia
# ---------------------------------------------------------------
# RÔLE : envoyer la demande à l'IA et récupérer un JSON exploitable.
# NOUVEAUTÉ : si l'appel échoue ou si la réponse n'est pas du JSON lisible,
#             on réessaie (jusqu'à NB_ESSAIS fois). Les échecs de l'IA étant
#             parfois ponctuels, un nouvel essai suffit souvent.
# SORTIE : le dictionnaire JSON, ou None si tous les essais ont échoué
# DÉTAILS : - time.sleep(4 * essai) laisse 2 secondes de répit avant de réessayer
#             (utile si Groq limite temporairement les appels)
#           - finish_reason vaut "length" si la réponse a été coupée
#           - "or ''" évite un plantage si la réponse est vide
def interroger_ia(fichier, problemes):
    message = construire_message(fichier, problemes)

    for essai in range(1, NB_ESSAIS + 1):
        try:
            reponse = client.chat.completions.create(
                model=MODELE,
                temperature=0.3,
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

        choix = reponse.choices[0]
        texte = choix.message.content or ""
        donnees = extraire_json(texte)
        if donnees is not None:
            return donnees

        print(f"[!] Réponse inexploitable pour {fichier['nom']} "
              f"(essai {essai}/{NB_ESSAIS}, arrêt : {choix.finish_reason})")
        print(f"    Début de la réponse : {texte[:300]!r}")
        time.sleep(4 * essai)

    return None

# ---------------------------------------------------------------
# FONCTION : normaliser_retours_ligne
# ---------------------------------------------------------------
# RÔLE : réparer un double échappement. Si l'IA a écrit les deux caractères
#        « \ » et « n » à la place d'un vrai retour à la ligne, on les
#        remplace par un vrai retour à la ligne (idem pour les tabulations).
# QUAND : seulement si le texte n'a AUCUN vrai retour à la ligne mais contient
#         « \n » écrit en toutes lettres.
# ATTENTION : "\\n" dans le code Python signifie le texte « \n » (2 caractères).
def normaliser_retours_ligne(texte):
    if "\\n" in texte and "\n" not in texte:
        texte = texte.replace("\\n", "\n").replace("\\t", "\t")
    return texte

# ---------------------------------------------------------------
# FONCTION 5 : retrouver_dans_fichier
# ---------------------------------------------------------------
# RÔLE : vérifier que le code_avant donné par l'IA existe dans le fichier,
#        EN IGNORANT l'indentation et les espaces en début/fin de ligne.
# POURQUOI : l'IA recopie souvent le bon code mais avec une indentation
#            différente. L'ancienne vérification exacte rejetait ces cas à tort.
# SORTIE : le texte RÉEL du fichier (avec sa vraie indentation), ou None
#          si ce code n'existe pas dans le fichier.
# MÉTHODE : on compare ligne par ligne, après strip(), en faisant glisser
#           une « fenêtre » de la bonne taille sur le fichier.
def retrouver_dans_fichier(avant, contenu):
    voulu = [l.strip() for l in avant.splitlines() if l.strip()]
    if not voulu:
        return None

    lignes = contenu.splitlines()
    propres = [l.strip() for l in lignes]
    n = len(voulu)
    for debut in range(len(lignes) - n + 1):
        if propres[debut:debut + n] == voulu:
            return "\n".join(lignes[debut:debut + n])
    return None


# ---------------------------------------------------------------
# FONCTION : python_valide
# ---------------------------------------------------------------
# RÔLE : dire si un texte est du Python correct.
# DÉTAILS : compile() lit le code sans l'exécuter et signale aussi les erreurs
#           que la simple lecture ne voit pas (par exemple un "return" placé
#           en dehors d'une fonction). Il lève une SyntaxError si le code est invalide.
def python_valide(code):
    try:
        compile(code, "<fichier>", "exec")
        return True
    except SyntaxError:
        return False


# ---------------------------------------------------------------
# FONCTION : variantes_indentation
# ---------------------------------------------------------------
# RÔLE : produire plusieurs façons de caler le code_apres de l'IA sur
#        l'indentation réelle du fichier. L'IA n'est pas régulière : parfois
#        tout est bien indenté, parfois rien, parfois seulement la 1re ligne.
# DÉTAILS : "yield" renvoie les variantes une par une, dans cet ordre :
#           1. tout recalé  2. seule la première ligne recalée  3. tel quel
def variantes_indentation(apres, indentation):
    lignes = apres.splitlines()
    yield textwrap.indent(textwrap.dedent(apres), indentation)
    if lignes:
        yield "\n".join([indentation + lignes[0].lstrip()] + lignes[1:])
    yield apres


# ---------------------------------------------------------------
# FONCTION : choisir_code_apres
# ---------------------------------------------------------------
# RÔLE : choisir la bonne variante, ou renvoyer None si aucune ne convient.
# MÉTHODE : pour un fichier .py, on remplace code_avant (reel) par chaque
#           variante dans le fichier et on garde la première qui donne un
#           fichier Python valide. Cela écarte aussi les corrections
#           incomplètes (par exemple un "with" sans son bloc).
# LIMITE : pour les autres langages (JavaScript...), on ne peut pas vérifier
#          la syntaxe ainsi : on prend la première variante (l'indentation
#          ne casse pas le code en JavaScript, c'est seulement esthétique).
# DÉTAILS : replace(reel, candidat, 1) ne remplace que la 1re occurrence.
def choisir_code_apres(fichier, reel, apres, indentation):
    variantes = list(variantes_indentation(apres, indentation))
    if not fichier["nom"].endswith(".py") or not python_valide(fichier["contenu"]):
        return variantes[0]
    for candidat in variantes:
        nouveau = fichier["contenu"].replace(reel, candidat, 1)
        if python_valide(nouveau):
            return candidat
    return None
# ---------------------------------------------------------------
# FONCTION 6 : expliquer_fichier
# ---------------------------------------------------------------
# RÔLE : obtenir les explications de TOUS les problèmes d'UN fichier.
# ÉTAPES : 1. créer des résultats « vides » (les 5 nouveaux champs à "")
#          2. interroger l'IA (avec nouveaux essais)
#          3. remplir chaque problème grâce à son id
#          4. vérifier code_avant dans le fichier, et recaler l'indentation
#             de code_apres sur celle du fichier
#          5. signaler les problèmes restés sans explication
# SORTIE : la liste des problèmes enrichis. Même si l'IA échoue, les
#          problèmes d'origine sont renvoyés avec des champs vides.
# DÉTAILS : - dict(p, explication="", ...) copie p et ajoute des clés
#           - textwrap.dedent retire l'indentation commune, textwrap.indent
#             remet celle du fichier : « avant » et « après » s'alignent
def expliquer_fichier(fichier, problemes):
    resultats = [
        dict(p, explication="", pourquoi="", question="",
             code_avant="", code_apres="")
        for p in problemes
    ]

    donnees = interroger_ia(fichier, problemes)
    if donnees is None:
        print(f"[!] Aucune explication obtenue pour {fichier['nom']}")
        return resultats

    for e in donnees.get("explications", []):
        if not isinstance(e, dict):
            continue

        # On retrouve le problème grâce à son id (et non à son texte)
        try:
            i = int(e.get("id"))
        except (TypeError, ValueError):
            continue
        if not 0 <= i < len(resultats):
            continue

        cible = resultats[i]
        for champ in CHAMPS_TEXTE:
            cible[champ] = str(e.get(champ, "")).strip()

        # Contrôle du code : code_avant doit exister dans le fichier
        avant = str(e.get("code_avant", ""))
        apres = str(e.get("code_apres", "")).strip("\n")
        if not avant.strip():
            continue   # l'IA n'a proposé aucune correction

        reel = retrouver_dans_fichier(avant, fichier["contenu"])
        if reel is None:
            # Deuxième chance : peut-être un double échappement des retours à la ligne
            avant_repare = normaliser_retours_ligne(avant)
            if avant_repare != avant:
                reel = retrouver_dans_fichier(avant_repare, fichier["contenu"])
                if reel is not None:
                    apres = normaliser_retours_ligne(apres)
        if reel is None:
            print(f"[!] code_avant introuvable dans {fichier['nom']} "
                  f"(problème {i}) : proposition de correction écartée")
            print(f"    L'IA avait recopié : {avant!r}")
        else:
            indentation = reel[:len(reel) - len(reel.lstrip())]
            apres_final = choisir_code_apres(fichier, reel, apres, indentation)
            if apres_final is None:
                print(f"[!] code_apres invalide dans {fichier['nom']} "
                      f"(problème {i}) : proposition de correction écartée")
                print(f"    L'IA avait proposé : {apres!r}")
            else:
                cible["code_avant"] = reel
                cible["code_apres"] = apres_final

    # Vérification finale : un problème sans explication est signalé
    for i, r in enumerate(resultats):
        if not r["explication"]:
            print(f"[!] Aucune explication reçue pour le problème {i} "
                  f"de {fichier['nom']} (ligne {r['ligne']})")

    return resultats


# ---------------------------------------------------------------
# FONCTION 7 : expliquer_problemes
# ---------------------------------------------------------------
# RÔLE : expliquer TOUS les problèmes du projet. Pour chaque fichier, on
#        garde seulement ses problèmes (filtre par "chemin") et on appelle
#        expliquer_fichier. Les fichiers sans problème sont sautés.
# ENTRÉES : fichiers = la liste {"nom", "chemin", "contenu"}
#           problemes = ce que renvoie analyser_code
# SORTIE : la liste complète des problèmes enrichis, triée par fichier puis ligne
def expliquer_problemes(fichiers, problemes):
    resultats = []
    for f in fichiers:
        ceux_du_fichier = [p for p in problemes if p["fichier"] == f["chemin"]]
        if ceux_du_fichier:
            resultats.extend(expliquer_fichier(f, ceux_du_fichier))
    resultats.sort(key=lambda p: (p["fichier"], p["ligne"]))
    return resultats

# RÔLE : la seule fonction dont Abdou a besoin. Elle analyse puis explique.
# ENTRÉE : fichiers = liste de {"nom", "chemin", "contenu"}
# SORTIE : liste de problèmes avec leurs explications (9 champs + fichier)
def analyser_et_expliquer(fichiers):
    problemes = analyser_code(fichiers)
    return expliquer_problemes(fichiers, problemes)

# ---------------------------------------------------------------
# TEST MANUEL
# ---------------------------------------------------------------
if __name__ == "__main__":
    from charger_exemples import charger_exemples
    fichiers = charger_exemples()
    problemes = analyser_code(fichiers)
    for p in expliquer_problemes(fichiers, problemes):
        print("=" * 60)
        print(f"{p['fichier']} ligne {p['ligne']}")
        print(f"Type : {p['type_erreur']} | Gravité : {p['gravite']}")
        print(f"Résumé : {p['resume']}")
        print(f"\nExplication : {p['explication']}")
        print(f"Pourquoi    : {p['pourquoi']}")
        print(f"Question    : {p['question'] or '(aucune)'}")
        print(f"\nAvant :\n{p['code_avant']}")
        print(f"\nAprès :\n{p['code_apres']}")