import axios from "axios";
import type { Fichier, Probleme, Rapport } from "../types";

// Mets false quand le backend d'Abdou tourne sur le port 5000
const MODE_DEMO = true;

// L'adresse du backend d'Abdou
const api = axios.create({ baseURL: "http://localhost:5000" });

// Fait semblant d'attendre (pour le mode démo)
const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));

// 1) Importer le projet : on envoie les fichiers lus dans le navigateur
export async function importerProjet(nomProjet: string, fichiers: Fichier[]): Promise<Fichier[]> {
  if (MODE_DEMO) {
    await attendre(600);
    return fichiers;
  }
  await api.post("/importer", { nom_projet: nomProjet, fichiers: fichiers });
  return fichiers;
}

// 2) Lancer l'analyse
export async function lancerAnalyse(fichiers: Fichier[]): Promise<Probleme[]> {
  if (MODE_DEMO) {
    await attendre(1200);
    return [
      {
        fichier: "app.py",
        localisation: "ligne 12",
        type: "Sécurité",
        gravite: "Grave",
        explication: "Le mot de passe est écrit directement dans le code.",
        pourquoi: "Si quelqu'un voit ton code, il voit ton mot de passe.",
        avant: 'password = "123456"',
        apres: 'password = os.getenv("MOT_DE_PASSE")',
      },
      {
        fichier: "index.html",
        localisation: "ligne 1",
        type: "Code mal écrit",
        gravite: "Moyen",
        explication: "La page n'a pas de structure HTML complète.",
        pourquoi: "Les navigateurs peuvent l'afficher de façon imprévisible.",
        avant: "<h1>Hello</h1>",
        apres: "<!doctype html>\n<html>\n  <body>\n    <h1>Hello</h1>\n  </body>\n</html>",
      },
      {
        fichier: "style.css",
        localisation: "ligne 1",
        type: "Style",
        gravite: "Faible",
        explication: "La couleur est écrite avec un nom au lieu d'un code.",
        pourquoi: "C'est moins précis et plus difficile à modifier.",
        avant: "h1 { color: red; }",
        apres: "h1 { color: #ff0000; }",
      },
    ];
  }
  const reponse = await api.post("/analyser", { fichiers });
  return reponse.data.problemes;
}

// 3) Envoyer un message au chat
export async function envoyerMessage(question: string): Promise<string> {
  if (MODE_DEMO) {
    await attendre(800);
    return "Réponse de démonstration : ton projet est petit et simple.";
  }
  const reponse = await api.post("/chat", { question });
  return reponse.data.reponse;
}

// 4) Récupérer le rapport
export async function recupererRapport(
  nomProjet: string,
  nombreFichiers: number,
  problemes: Probleme[]
): Promise<Rapport> {
  if (MODE_DEMO) {
    await attendre(1000);
    return {
      nom_projet: nomProjet,
      nombre_fichiers: nombreFichiers,
      bugs: 1,
      avertissements: 1,
      ameliorations: 2,
      note: 72,
      points_forts: ["Projet bien organisé", "Code assez lisible"],
      points_faibles: ["Mot de passe dans le code", "Peu de commentaires"],
      recommandations: ["Utiliser des variables d'environnement", "Ajouter des commentaires"],
    };
  }
  const reponse = await api.post("/rapport", {
    nom_projet: nomProjet,
    nombre_fichiers: nombreFichiers,
    problemes: problemes,
  });
  return reponse.data.rapport;
}