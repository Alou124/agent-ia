import JSZip from "jszip";
import type { Fichier, Probleme, Projet, Rapport } from "../types";

// ---------- 1) Appliquer une correction ----------
// Remplace le "code avant" par le "code après" dans le bon fichier.
// Retourne la nouvelle liste de fichiers, ou null si on ne retrouve pas le code d'origine.
export function appliquerCorrection(fichiers: Fichier[], probleme: Probleme): Fichier[] | null {
  // On retrouve le fichier concerné (par son chemin complet ou par son nom)
  const cible = fichiers.find(
    (f) =>
      f.chemin === probleme.fichier ||
      f.chemin.endsWith("/" + probleme.fichier) ||
      f.nom === probleme.fichier
  );
  if (cible === undefined) return null;

  // On retrouve le code d'origine dans ce fichier (d'abord tel quel, puis sans les espaces autour)
  let ancien = probleme.avant;
  let nouveau = probleme.apres;
  if (!cible.contenu.replace(/\r\n/g, "\n").includes(ancien.replace(/\r\n/g, "\n"))) {
    ancien = ancien.trim();
    nouveau = nouveau.trim();
  }
  // Fichiers Windows : les lignes finissent par \r\n, on adapte le code cherché et le code ajouté
  if (cible.contenu.includes("\r\n")) {
    ancien = ancien.replace(/\r?\n/g, "\r\n");
    nouveau = nouveau.replace(/\r?\n/g, "\r\n");
  }
  if (ancien === "" || !cible.contenu.includes(ancien)) return null;

  // On remplace (avec une fonction, pour que les symboles comme $ restent intacts)
  const contenu = cible.contenu.replace(ancien, () => nouveau);
  return fichiers.map((f) => (f === cible ? { ...f, contenu: contenu } : f));
}

// ---------- 2) Écrire le rapport (en Markdown) ----------
export function construireRapport(rapport: Rapport, problemes: Probleme[], corrigees: Probleme[]): string {
  const lignes: string[] = [];
  lignes.push("# Rapport DevFlow : " + rapport.nom_projet);
  lignes.push("");
  lignes.push("Généré le " + new Date().toLocaleDateString("fr-FR"));
  lignes.push("");
  lignes.push("**Note : " + rapport.note + " / 100**");
  lignes.push("");
  lignes.push("- Fichiers analysés : " + rapport.nombre_fichiers);
  lignes.push("- Bugs : " + rapport.bugs);
  lignes.push("- Avertissements : " + rapport.avertissements);
  lignes.push("- Améliorations : " + rapport.ameliorations);

  lignes.push("");
  lignes.push("## Points forts");
  for (const p of rapport.points_forts) lignes.push("- " + p);

  lignes.push("");
  lignes.push("## Points faibles");
  for (const p of rapport.points_faibles) lignes.push("- " + p);

  lignes.push("");
  lignes.push("## Recommandations");
  for (const r of rapport.recommandations) lignes.push("- " + r);

  lignes.push("");
  lignes.push("## Corrections appliquées dans ce projet (" + corrigees.length + ")");
  if (corrigees.length === 0) {
    lignes.push("Aucune : le code est identique à l'original.");
  }
  for (const p of corrigees) {
    lignes.push("- " + p.fichier + " (" + p.localisation + ") : " + p.explication);
  }

  const restantes = problemes.filter((p) => !corrigees.includes(p));
  lignes.push("");
  lignes.push("## Problèmes restants (" + restantes.length + ")");
  if (restantes.length === 0) {
    lignes.push("Aucun.");
  }
  for (const p of restantes) {
    lignes.push("- [" + p.gravite + "] " + p.fichier + " (" + p.localisation + ") : " + p.explication);
  }

  return lignes.join("\n") + "\n";
}

// ---------- 3) Fabriquer le .zip du projet complet corrigé ----------
export async function construireZip(projet: Projet, texteRapport: string): Promise<Blob> {
  const zip = new JSZip();

  // Les fichiers analysés : on prend leur contenu actuel (avec les corrections appliquées)
  const dejaAjoutes = new Set<string>();
  for (const f of projet.fichiers) {
    zip.file(f.chemin, f.contenu);
    dejaAjoutes.add(f.chemin);
  }

  // Tous les autres fichiers du dossier (images, etc.) : on les copie tels quels
  for (const f of projet.toutes) {
    if (!dejaAjoutes.has(f.chemin)) {
      zip.file(f.chemin, await f.fichier.arrayBuffer());
    }
  }

  // Le rapport, à côté du dossier du projet
  zip.file("RAPPORT_DEVFLOW.md", texteRapport);

  return zip.generateAsync({ type: "blob" });
}

// ---------- 4) Lancer le téléchargement dans le navigateur ----------
export function telecharger(blob: Blob, nomFichier: string) {
  const url = URL.createObjectURL(blob);
  const lien = document.createElement("a");
  lien.href = url;
  lien.download = nomFichier;
  lien.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}