import { Search, CircleCheck, MessageCircle, CircleX } from "lucide-react";
import type { Probleme } from "../types";
import AvantApres from "./AvantApres";

type Props = {
  problemes: Probleme[];
  corrigees: Probleme[]; // les problèmes dont la correction est déjà appliquée
  onAppliquer: (probleme: Probleme) => boolean;
};

// Une couleur par niveau de gravité (écrites en entier pour Tailwind)
const couleurs = {
  Faible: "bg-yellow-500",
  Moyen: "bg-orange-500",
  Grave: "bg-red-600",
};

function ResultatAnalyse({ problemes, corrigees, onAppliquer }: Props) {
  if (problemes.length === 0) {
    return (
      <section className="rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Search size={22} className="text-violet-600" /> Résultat de l'analyse
        </h2>
        <p className="mt-2 flex items-center gap-2 text-green-600">
          <CircleCheck size={18} /> Aucun problème trouvé. Bravo !
        </p>
      </section>
    );
  }

  const nombreCorrigees = problemes.filter((p) => corrigees.includes(p)).length;

  return (
    <section className="rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Search size={22} className="text-violet-600" />
        Résultat de l'analyse ({problemes.length} problèmes)
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        {nombreCorrigees} / {problemes.length} correction(s) appliquée(s)
      </p>

      <div className="mt-4 flex flex-col gap-4">
        {problemes.map((p, index) => (
          <div key={index} className="rounded-xl border border-slate-200 dark:border-slate-700 p-4">
            {/* Ligne du haut : fichier, endroit, gravité, type */}
            <div className="flex flex-wrap items-center gap-2">
              <strong>{p.fichier}</strong>
              <span className="text-sm text-slate-500">{p.localisation}</span>
              <span
                className={"rounded-full px-3 py-0.5 text-xs font-semibold text-white " + couleurs[p.gravite]}
              >
                {p.gravite}
              </span>
              <span className="rounded-full bg-slate-500 px-3 py-0.5 text-xs text-white">
                {p.type}
              </span>
            </div>

            <p className="mt-3 flex items-start gap-2 text-sm">
              <MessageCircle size={16} className="mt-0.5 shrink-0 text-sky-500" />
              {p.explication}
            </p>
            <p className="mt-1 flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300">
              <CircleX size={16} className="mt-0.5 shrink-0 text-red-500" />
              {p.pourquoi}
            </p>

            {/* Le code avant / après, avec les boutons Appliquer et Copier */}
            <AvantApres
              avant={p.avant}
              apres={p.apres}
              applique={corrigees.includes(p)}
              onAppliquer={() => onAppliquer(p)}
            />
          </div>
        ))}
      </div>
    </section>
  );
}

export default ResultatAnalyse;