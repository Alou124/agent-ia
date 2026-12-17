import os

EXTENSIONS_AUTORISEES = [".py", ".html", ".css", ".js", ".java", ".php", ".c", ".cpp"]
DOSSIERS_IGNORES = ["__pycache__", "node_modules", ".git", ".vscode"]
def importer_projet(chemin_du_projet):
    fichiers = []

    for dossier_courant, sous_dossiers, noms_fichiers in os.walk(chemin_du_projet):
        # 1. retirer les dossiers à ignorer
        sous_dossiers[:] = [d for d in sous_dossiers if d not in DOSSIERS_IGNORES]

        for nom in noms_fichiers:
            # 2. vérifier l'extension
            extension = os.path.splitext(nom)[1]
            if extension not in EXTENSIONS_AUTORISEES:
                continue

            # 3. construire le chemin complet
            chemin = os.path.join(dossier_courant, nom)

            # 4. lire le contenu
            with open(chemin, "r", encoding="utf-8") as f:
                contenu = f.read()

            # 5. ajouter le fichier à la liste
            fichiers.append({"nom": nom, "chemin": chemin, "contenu": contenu})

    return fichiers
#je voulais tester si tout fonctionnais d'ou la ligne qui suit.
#print(importer_projet("/Users/7maksacodpc/Documents/projet hackaton /dossier sans titre/agent-ia/dossier_test"))
