import { FileText, FileCode } from "lucide-react";
import type { Fichier } from "../types";

type Props = {
  fichiers: Fichier[];
};

function ListeFichiers({ fichiers }: Props) {
  // Aucun fichier : on n'affiche rien
  if (fichiers.length === 0) {
    return null;
  }

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <FileText size={22} className="text-violet-600" /> Fichiers importés ({fichiers.length})
      </h2>

      <ul className="mt-3 divide-y divide-slate-100">
        {fichiers.map((f) => (
          <li key={f.chemin} className="flex items-center gap-3 py-2.5">
            <FileCode size={22} className="text-sky-500" />
            <div>
              <div className="font-semibold">{f.nom}</div>
              <div className="text-xs text-slate-500">{f.chemin}</div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default ListeFichiers;