// Un fichier du projet importé
export type Fichier = {
  nom: string;
  chemin: string;
  contenu: string;
};

// Un problème trouvé par l'IA
export type Probleme = {
  fichier: string;
  localisation: string;
  type: string;
  gravite: "Faible" | "Moyen" | "Grave";
  explication: string;
  pourquoi: string;
  avant: string;
  apres: string;
};

// Le rapport final
export type Rapport = {
  nom_projet: string;
  nombre_fichiers: number;
  bugs: number;
  avertissements: number;
  ameliorations: number;
  note: number;
  points_forts: string[];
  points_faibles: string[];
  recommandations: string[];
};

// Un message du chat
export type Message = {
  auteur: "utilisateur" | "ia";
  texte: string;
};

// Une discussion avec l'IA
export type Conversation = {
  id: number;
  messages: Message[];
};

// Un projet importé
export type Projet = {
  nom: string;
  fichiers: Fichier[]; // les fichiers analysés (avec leur contenu, modifié quand on applique une correction)
  toutes: { chemin: string; fichier: File }[]; // tous les fichiers du dossier (images comprises), pour pouvoir télécharger le projet complet
};