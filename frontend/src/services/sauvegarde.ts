// Garde les projets dans le navigateur (IndexedDB) pour les retrouver après une actualisation
import type { Probleme, Projet, Rapport } from "../types";

export type Sauvegarde = {
  projets: Projet[];
  problemes: Probleme[] | null;
  corrigees: Probleme[];
  rapport: Rapport | null;
};

function ouvrir(): Promise<IDBDatabase> {
  return new Promise((ok, echec) => {
    const demande = indexedDB.open("devflow", 1);
    demande.onupgradeneeded = () => demande.result.createObjectStore("etat");
    demande.onsuccess = () => ok(demande.result);
    demande.onerror = () => echec(demande.error);
  });
}

export async function lireSauvegarde(): Promise<Sauvegarde | undefined> {
  const base = await ouvrir();
  return new Promise((ok, echec) => {
    const demande = base.transaction("etat").objectStore("etat").get("travail");
    demande.onsuccess = () => ok(demande.result);
    demande.onerror = () => echec(demande.error);
  });
}

export async function enregistrer(etat: Sauvegarde): Promise<void> {
  const base = await ouvrir();
  return new Promise((ok, echec) => {
    const transaction = base.transaction("etat", "readwrite");
    transaction.objectStore("etat").put(etat, "travail");
    transaction.oncomplete = () => ok();
    transaction.onabort = () => echec(transaction.error);
  });
}