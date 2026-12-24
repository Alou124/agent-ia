import json
import os
from groq import Groq

try:
    from dotenv import load_dotenv

    load_dotenv()
except ImportError:
    pass


# Variable globale pour garder en mémoire tout le projet importé
projet_en_memoire: list = []

MODELE_GROQ = os.environ.get("GROQ_MODEL", "llama-3.3-70b-versatile")


def _creer_client_groq() -> Groq:
    """Crée et retourne un client Groq configuré avec la clé API."""
    api_key = os.environ.get("GROQ_API_KEY")
    if not api_key:
        raise ValueError(
            "La clé API Groq est manquante. Définissez la variable d'environnement GROQ_API_KEY."
        )
    return Groq(api_key=api_key)


def _formater_projet(liste_des_fichiers: list) -> str:
    """Transforme la liste des fichiers importés en texte lisible pour l'IA."""
    if not liste_des_fichiers:
        return ""

    blocs = []
    for index, fichier in enumerate(liste_des_fichiers, start=1):
        if isinstance(fichier, dict):
            nom = (
                fichier.get("nom")
                or fichier.get("name")
                or fichier.get("filename")
                or f"fichier_{index}"
            )
            chemin = (
                fichier.get("chemin")
                or fichier.get("path")
                or fichier.get("filepath")
                or nom
            )
            contenu = (
                fichier.get("contenu")
                or fichier.get("content")
                or fichier.get("code")
                or ""
            )
            blocs.append(f"--- Fichier {index} : {nom} ({chemin}) ---\n{contenu}")
        else:
            blocs.append(f"--- Fichier {index} ---\n{json.dumps(fichier, ensure_ascii=False) if isinstance(fichier, list) else str(fichier)}")

    return "\n\n".join(blocs)


def enregistrer_projet(liste_des_fichiers: list) -> dict:
    """Reçoit la liste des fichiers du projet et la garde en mémoire pour le chat."""
    global projet_en_memoire

    if liste_des_fichiers is None:
        projet_en_memoire = []
    elif isinstance(liste_des_fichiers, list):
        projet_en_memoire = liste_des_fichiers
    else:
        projet_en_memoire = [liste_des_fichiers]

    return {
        "message": "Projet enregistré en mémoire pour le chat.",
        "nombre_fichiers": len(projet_en_memoire),
    }


def chat_utilisateur(question: str) -> str:
    """Répond à une question de l'utilisateur en se basant uniquement sur le projet en mémoire."""
    if not question or not str(question).strip():
        return "Veuillez saisir une question sur votre projet."

    if not projet_en_memoire:
        return "Aucun projet n'est encore chargé en mémoire. Veuillez d'abord importer un projet."

    code_complet_projet = _formater_projet(projet_en_memoire)

    prompt = (
        "Tu es un assistant intelligent.\n"
        "Voici le code complet du projet de l'utilisateur.\n"
        "L'utilisateur va te poser des questions sur ce projet.\n"
        "Tu dois répondre uniquement en te basant sur ce projet.\n"
        "Tu dois répondre en langage simple et clair.\n\n"
        f"=== CODE COMPLET DU PROJET ===\n{code_complet_projet}\n\n"
        f"=== QUESTION DE L'UTILISATEUR ===\n{question.strip()}"
    )

    client = _creer_client_groq()
    reponse_ia = client.chat.completions.create(
        model=MODELE_GROQ,
        messages=[
            {
                "role": "system",
                "content": (
                    "Tu es un assistant intelligent spécialisé en programmation. "
                    "Tu réponds uniquement en te basant sur le projet fourni, "
                    "en langage simple et clair, en français."
                ),
            },
            {"role": "user", "content": prompt},
        ],
        temperature=0.3,
    )

    contenu_reponse = reponse_ia.choices[0].message.content
    return contenu_reponse.strip() if contenu_reponse else "Aucune réponse générée par l'IA."
