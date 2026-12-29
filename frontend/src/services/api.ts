import axios from "axios";
import type { Fichier, Probleme, Rapport } from "../types";

// Mets false quand le backend d'Abdou tourne sur le port 5000
const MODE_DEMO = true;

// L'adresse du backend d'Abdou
const api = axios.create({ baseURL: "http://localhost:5000" });

// Fait semblant d'attendre (pour le mode démo)
const attente = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Mode démo : le petit commentaire ajouté pour simuler une correction
function marqueur(nom: string) {
  if (nom.endsWith(".py")) return "# corrigé par DevFlow";
  if (nom.endsWith(".html")) return "<!-- corrigé par DevFlow -->";
  if (nom.endsWith(".css")) return "/* corrigé par DevFlow */";
  return "// corrigé par DevFlow";
}

// 1) Importer le projet : on envoie les fichiers lus dans le navigateur
export async function importerProjet(nomProjet: string, fichiers: Fichier[]): Promise<Fichier[]> {
  if (MODE_DEMO) {
    await attente(600);
    return fichiers;
  }
  await api.post("/importer", { nom_projet: nomProjet, fichiers: fichiers });
  return fichiers;
}

// 2) Lancer l'analyse
export async function lancerAnalyse(fichiers: Fichier[]): Promise<Probleme[]> {
  if (MODE_DEMO) {
    await attente(1200);
    // Démo : on invente 3 problèmes au maximum à partir de la 1re ligne de tes vrais fichiers,
    // pour que "Appliquer la correction" modifie vraiment ton projet.
    const gravites: Probleme["gravite"][] = ["Grave", "Moyen", "Faible"];
    const types = ["Sécurité", "Code mal écrit", "Style"];
    const problemes: Probleme[] = [];
    for (const f of fichiers) {
      if (problemes.length === 3) break;
      const lignes = f.contenu.split(/\r?\n/);
      const numero = lignes.findIndex((l) => l.trim() !== "");
      if (numero === -1) continue;
      const i = problemes.length;
      problemes.push({
        fichier: f.chemin,
        localisation: "ligne " + (numero + 1),
        type: types[i],
        gravite: gravites[i],
        explication: "Exemple du mode démo : cette ligne sert à tester le bouton « Appliquer la correction ».",
        pourquoi: "Ce problème est inventé à partir de ton vrai fichier, en attendant l'IA de l'équipe.",
        avant: lignes[numero],
        apres: lignes[numero] + "  " + marqueur(f.nom),
      });
    }
    return problemes;
  }
  const reponse = await api.post("/analyser", { fichiers });
  return reponse.data.problemes;
}

// 3) Envoyer un message au chat
export async function envoyerMessage(question: string): Promise<string> {
  if (MODE_DEMO) {
    await attente(800);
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
    await attente(1000);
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