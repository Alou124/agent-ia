import { useState } from "react";
import { CircleX, CircleCheck, WandSparkles, Copy, Check } from "lucide-react";

type Props = {
  avant: string;
  apres: string;
  applique: boolean; // la correction est-elle déjà appliquée ?
  onAppliquer: () => boolean; // renvoie true si la correction a pu être appliquée
};

function AvantApres({ avant, apres, applique, onAppliquer }: Props) {
  const [copie, setCopie] = useState(false);
  const [echec, setEchec] = useState(false);

  // Copie le code corrigé dans le presse-papiers
  async function copier() {
    try {
      await navigator.clipboard.writeText(apres);
      setCopie(true);
      setTimeout(() => setCopie(false), 2000);
    } catch {
      // le navigateur a refusé la copie : on ne fait rien
    }
  }

  function appliquer() {
    const reussi = onAppliquer();
    setEchec(!reussi);
  }

  return (
    <div className="mt-3 grid gap-3 md:grid-cols-2">
      <div>
        <h4 className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-red-600">
          <CircleX size={16} /> Code AVANT
        </h4>
        <pre className="overflow-x-auto rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 p-3 text-xs text-red-900 dark:text-red-200">
          {avant}
        </pre>
      </div>

      <div>
        <h4 className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-green-600">
          <CircleCheck size={16} /> Code APRÈS
        </h4>
        <pre className="overflow-x-auto rounded-xl border border-green-200 dark:border-green-900 bg-green-50 dark:bg-green-950/50 p-3 text-xs text-green-900 dark:text-green-200">
          {apres}
        </pre>

        {/* Les boutons, sous le code après */}
        <div className="mt-3 flex flex-wrap gap-2">
          {applique ? (
            <span className="flex items-center gap-2 rounded-full bg-emerald-100 dark:bg-emerald-900/40 px-4 py-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
              <Check size={16} /> Correction appliquée
            </span>
          ) : (
            <button
              onClick={appliquer}
              className="flex items-center gap-2 rounded-full bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600"
            >
              <WandSparkles size={16} /> Appliquer la correction
            </button>
          )}

          <button
            onClick={copier}
            className="flex items-center gap-2 rounded-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2 text-sm hover:bg-indigo-50 dark:hover:bg-slate-700"
          >
            {copie ? (
              <>
                <Check size={16} className="text-emerald-600" /> Copié !
              </>
            ) : (
              <>
                <Copy size={16} /> Copier
              </>
            )}
          </button>
        </div>

        {echec && (
          <p className="mt-2 text-xs text-red-600 dark:text-red-400">
            Impossible d'appliquer : le code d'origine est introuvable dans le fichier.
          </p>
        )}
      </div>
    </div>
  );
}

export default AvantApres;