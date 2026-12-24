import json
import os
import re
from groq import Groq

try:
    from dotenv import load_dotenv

    load_dotenv()
except ImportError:
    pass


MODELE_GROQ = os.environ.get("GROQ_MODEL", "llama-3.3-70b-versatile")


def _creer_client_groq() -> Groq:
    """Crée et retourne un client Groq configuré avec la clé API."""
    api_key = os.environ.get("GROQ_API_KEY")
    if not api_key:
        raise ValueError(
            "La clé API Groq est manquante. Définissez la variable d'environnement GROQ_API_KEY."
        )
    return Groq(api_key=api_key)


def _formater_donnee(donnee) -> str:
    """Convertit un résultat d'analyse ou d'explication en texte lisible."""
    if donnee is None:
        return "Aucune donnée fournie."
    if isinstance(donnee, str):
        return donnee
    return json.dumps(donnee, ensure_ascii=False, indent=2)


def _extraire_json(texte: str) -> dict | None:
    """Extrait un objet JSON depuis la réponse de l'IA si possible."""
    if not texte:
        return None

    try:
        return json.loads(texte)
    except json.JSONDecodeError:
        pass

    correspondance = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", texte, re.DOTALL)
    if correspondance:
        try:
            return json.loads(correspondance.group(1))
        except json.JSONDecodeError:
            pass

    return None


def _normaliser_rapport(donnees: dict | None, texte_brut: str, nom_projet: str, total_fichiers: int | None) -> dict:
    """Garantit la présence de tous les champs attendus dans le rapport final."""
    if not isinstance(donnees, dict):
        return {
            "nom_projet": nom_projet,
            "total_fichiers": total_fichiers if total_fichiers is not None else 0,
            "nombre_bugs": 0,
            "nombre_avertissements": 0,
            "nombre_ameliorations": 0,
            "note_qualite": 0,
            "points_forts": [],
            "points_faibles": [],
            "recommandations": [],
            "rapport_texte": texte_brut,
        }

    def _entier(cle: str, defaut: int = 0) -> int:
        valeur = donnees.get(cle, defaut)
        try:
            return int(valeur)
        except (TypeError, ValueError):
            return defaut

    def _liste(cle: str) -> list:
        valeur = donnees.get(cle, [])
        if isinstance(valeur, list):
            return valeur
        if isinstance(valeur, str) and valeur.strip():
            return [valeur.strip()]
        return []

    note = max(0, min(100, _entier("note_qualite", 0)))

    return {
        "nom_projet": donnees.get("nom_projet") or nom_projet,
        "total_fichiers": _entier(
            "total_fichiers", total_fichiers if total_fichiers is not None else 0
        ),
        "nombre_bugs": _entier("nombre_bugs", 0),
        "nombre_avertissements": _entier("nombre_avertissements", 0),
        "nombre_ameliorations": _entier("nombre_ameliorations", 0),
        "note_qualite": note,
        "points_forts": _liste("points_forts"),
        "points_faibles": _liste("points_faibles"),
        "recommandations": _liste("recommandations"),
        "rapport_texte": donnees.get("rapport_texte") or texte_brut,
    }


def generer_rapport(
    resultat_analyse,
    resultat_explication,
    nom_projet: str = "Projet analysé",
    total_fichiers: int | None = None,
) -> dict:
    """Génère le rapport final professionnel du projet à partir de l'analyse et des explications."""
    analyse_str = _formater_donnee(resultat_analyse)
    explication_str = _formater_donnee(resultat_explication)

    info_projet = f"Nom du projet connu : {nom_projet}\n"
    if total_fichiers is not None:
        info_projet += f"Nombre total de fichiers connu : {total_fichiers}\n"

    prompt = (
        "Tu es un auditeur technique expert en qualité logicielle.\n"
        "À partir des résultats d'analyse et des explications ci-dessous, "
        "crée un rapport professionnel complet en français.\n\n"
        f"{info_projet}\n"
        "Le rapport doit impérativement contenir les 9 éléments suivants :\n"
        "1. Le nom du projet analysé (clé JSON : nom_projet)\n"
        "2. Le nombre total de fichiers analysés (clé JSON : total_fichiers)\n"
        "3. Le nombre de bugs trouvés (clé JSON : nombre_bugs)\n"
        "4. Le nombre d'avertissements (clé JSON : nombre_avertissements)\n"
        "5. Le nombre d'améliorations proposées (clé JSON : nombre_ameliorations)\n"
        "6. La note de qualité du code sur 100 (clé JSON : note_qualite, entier entre 0 et 100)\n"
        "7. Les points forts du projet (clé JSON : points_forts, liste de chaînes)\n"
        "8. Les points faibles du projet (clé JSON : points_faibles, liste de chaînes)\n"
        "9. La liste de toutes les recommandations finales (clé JSON : recommandations, liste de chaînes)\n"
        "Ajoute aussi une clé JSON 'rapport_texte' contenant un résumé professionnel rédigé en français.\n\n"
        "Réponds UNIQUEMENT avec un objet JSON valide respectant exactement ces clés.\n\n"
        f"=== RÉSULTAT DE L'ANALYSE ===\n{analyse_str}\n\n"
        f"=== RÉSULTAT DES EXPLICATIONS ===\n{explication_str}"
    )

    client = _creer_client_groq()
    reponse_ia = client.chat.completions.create(
        model=MODELE_GROQ,
        messages=[
            {
                "role": "system",
                "content": (
                    "Tu es un expert en audit de code qui rédige des rapports professionnels "
                    "structurés en JSON valide."
                ),
            },
            {"role": "user", "content": prompt},
        ],
        response_format={"type": "json_object"},
        temperature=0.2,
    )

    texte_brut = (reponse_ia.choices[0].message.content or "").strip()
    donnees_json = _extraire_json(texte_brut)
    return _normaliser_rapport(donnees_json, texte_brut, nom_projet, total_fichiers)
