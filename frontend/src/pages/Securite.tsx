import { ShieldCheck, Search } from "lucide-react";
import type { Probleme } from "../types";
import ResultatAnalyse from "../components/ResultatAnalyse";

type Props = {
  problemes: Probleme[] | null;
  corrigees: Probleme[];
  onAppliquer: (probleme: Probleme) => boolean;
  onChangePage: (page: string) => void;
};

// Enlève les accents et met en minuscules : "Sécurité" devient "securite"
function simplifier(texte: string) {
  return texte.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function Securite({ problemes, corrigees, onAppliquer, onChangePage }: Props) {
  // Pas encore d'analyse
  if (problemes === null) {
    return (
      <div className="rounded-2xl bg-white dark:bg-slate-800 p-6 text-center shadow-sm">
        <ShieldCheck size={40} className="mx-auto text-teal-500" />
        <p className="mt-3 text-slate-600 dark:text-slate-300">
          Lance d'abord l'analyse pour voir les problèmes de sécurité de ton projet.
        </p>
        <button
          onClick={() => onChangePage("analyse")}
          className="mx-auto mt-3 flex items-center gap-2 rounded-full bg-linear-to-r from-violet-600 to-sky-500 px-5 py-2.5 font-semibold text-white"
        >
          <Search size={18} /> Aller à l'analyse
        </button>
      </div>
    );
  }

  // On garde seulement les problèmes de type "Sécurité"
  const problemesSecurite = problemes.filter((p) => simplifier(p.type).includes("securite"));

  return (
    <div className="flex flex-col gap-4">
      <section className="flex items-center gap-3 rounded-2xl bg-linear-to-br from-teal-100 dark:from-teal-900/40 to-white dark:to-slate-800 p-5 shadow-sm">
        <ShieldCheck size={36} className="text-teal-500" />
        <div>
          <h2 className="text-lg font-bold">Sécurité de ton projet</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {problemesSecurite.length} problème(s) de sécurité sur {problemes.length} problème(s) au total.
          </p>
        </div>
      </section>

      <ResultatAnalyse problemes={problemesSecurite} corrigees={corrigees} onAppliquer={onAppliquer} />
    </div>
  );
}

export default Securite;