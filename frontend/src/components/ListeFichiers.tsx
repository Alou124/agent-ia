import { useRef, useState } from "react";
import { FileText, FileCode, Folder, ChevronUp, ChevronDown, ChevronRight, Search } from "lucide-react";
import type { Projet } from "../types";

type Props = {
  projets: Projet[]; // du plus récent au plus ancien
};

function ListeFichiers({ projets }: Props) {
  const listeRef = useRef<HTMLDivElement>(null);
  const [ouverts, setOuverts] = useState<string[]>([]); // les projets dont on voit les fichiers (aucun au départ)

  const [recherche, setRecherche] = useState("");

  // Aucun projet : on n'affiche rien
  if (projets.length === 0) {
    return null;
  }

  // Nombre total de fichiers, tous projets confondus
  const total = projets.reduce((somme, p) => somme + p.fichiers.length, 0);

  // Les projets dont le nom contient le texte cherché
  const trouves = projets.filter((p) => p.nom.toLowerCase().includes(recherche.trim().toLowerCase()));

  // Nombre de fichiers actuellement affichés (pour les boutons de défilement)
  const visibles = trouves.reduce((somme, p) => somme + (ouverts.includes(p.nom) ? p.fichiers.length : 0), 0);

  // Affiche ou masque les fichiers d'un projet
  function basculer(nom: string) {
    setOuverts((noms) => (noms.includes(nom) ? noms.filter((n) => n !== nom) : [...noms, nom]));
  }

  // Fait défiler la liste vers le haut (-1) ou vers le bas (1)
  function defiler(direction: number) {
    listeRef.current?.scrollBy({ top: direction * 250, behavior: "smooth" });
  }

  return (
    <section className="rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <FileText size={22} className="text-violet-600" /> Fichiers importés ({total})
        </h2>

        {/* Petits boutons pour faire défiler la liste */}
        {visibles > 6 && (
          <div className="flex gap-1.5">
            <button
              onClick={() => defiler(-1)}
              title="Monter"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-slate-700"
            >
              <ChevronUp size={18} />
            </button>
            <button
              onClick={() => defiler(1)}
              title="Descendre"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-slate-700"
            >
              <ChevronDown size={18} />
            </button>
          </div>
        )}
      </div>

      {/* Barre de recherche */}
      <label className="mt-3 flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 py-2 focus-within:border-violet-400">
        <Search size={16} className="text-slate-500" />
        <input
          type="search"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
          placeholder="Rechercher un projet..."
          aria-label="Rechercher un projet"
          className="w-full bg-transparent text-sm outline-none"
        />
      </label>
      {trouves.length === 0 && <p className="mt-3 text-sm text-slate-500">Aucun projet trouvé.</p>}

      {/* La liste défile quand elle est longue */}
      <div ref={listeRef} className="mt-3 max-h-96 overflow-y-auto pr-1">
        {trouves.map((projet) => (
          <div key={projet.nom}>
            {/* Titre du projet (reste collé en haut pendant qu'on défile) */}
            <button
              type="button"
              onClick={() => basculer(projet.nom)}
              aria-expanded={ouverts.includes(projet.nom)}
              title={ouverts.includes(projet.nom) ? "Masquer les fichiers" : "Afficher les fichiers"}
              className="sticky top-0 z-10 flex w-full items-center gap-2 bg-white dark:bg-slate-800 py-2 text-left text-sm font-semibold text-violet-700 dark:text-violet-300"
            >
              {ouverts.includes(projet.nom) ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              <Folder size={16} />
              {projet.nom}
              <span className="font-normal text-slate-500">({projet.fichiers.length} fichiers)</span>
              {projet.nom === projets[0].nom && (
                <span className="rounded-full bg-violet-100 dark:bg-violet-900/50 px-2 py-0.5 text-[10px] font-semibold text-violet-700 dark:text-violet-300">
                  Dernier importé
                </span>
              )}
            </button>

            {ouverts.includes(projet.nom) && (
              <ul className="divide-y divide-slate-100 dark:divide-slate-700">
                {projet.fichiers.map((f) => (
                  <li key={f.chemin} className="flex items-center gap-3 py-2.5">
                    <FileCode size={22} className="shrink-0 text-sky-500" />
                    <div className="min-w-0">
                      <div className="font-semibold">{f.nom}</div>
                      <div className="truncate text-xs text-slate-500">{f.chemin}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

export default ListeFichiers;