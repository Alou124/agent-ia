from flask import Flask, request, jsonify
from flask_cors import CORS

from import_project import importer_projet
# from analyse_ia import analyser_code               # AYTA, à décommenter quand le fichier existe
# from explication import expliquer_problemes        # AYTA
# from chat import enregistrer_projet, chat_utilisateur  # ALASSANE
# from rapport import generer_rapport                # ALASSANE

app = Flask(__name__)
CORS(app)  # autorise le frontend React à appeler ce serveur


@app.route("/importer", methods=["POST"])
def importer():
    chemin = request.json["chemin"]
    fichiers = importer_projet(chemin)
    return jsonify(fichiers)


@app.route("/analyser", methods=["POST"])
def analyser():
    # TODO : appeler analyser_code avec les fichiers reçus
    return jsonify({"message": "pas encore branché"})


@app.route("/chat", methods=["POST"])
def chat():
    # TODO : appeler chat_utilisateur avec la question reçue
    return jsonify({"message": "pas encore branché"})


@app.route("/rapport", methods=["POST"])
def rapport():
    # TODO : appeler generer_rapport
    return jsonify({"message": "pas encore branché"})


if __name__ == "__main__":
    app.run(port=5000, debug=True)
