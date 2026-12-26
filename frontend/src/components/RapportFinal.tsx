import {
  ClipboardList,
  Star,
  FileText,
  CircleX,
  TriangleAlert,
  Lightbulb,
  CircleCheck,
} from "lucide-react";
import type { Rapport } from "../types";

type Props = {
  rapport: Rapport;
};

function couleurNote(note: number) {
  if (note >= 80) return "text-green-600";
  if (note >= 50) return "text-orange-500";
  return "text-red-600";
}

function RapportFinal({ rapport }: Props) {
  return (
    <section className="rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <ClipboardList size={22} className="text-violet-600" />
        Rapport final : {rapport.nom_projet}
      </h2>
      <div className="mt-4 text-center">
        <div className={"text-6xl font-extrabold " + couleurNote(rapport.note)}>
          {rapport.note}
          <span className="text-2xl text-slate-400"> / 100</span>
        </div>
        <div className="mt-1 flex items-center justify-center gap-1.5 text-sm text-slate-500">
          <Star size={16} className="fill-yellow-400 text-yellow-400" />
          Note de qualité du code
        </div>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-3 text-center">
          <FileText size={22} className="mx-auto text-slate-500" />
          <div className="mt-1 text-2xl font-bold">{rapport.nombre_fichiers}</div>
          <div className="text-xs text-slate-500">Fichiers analysés</div>
        </div>
        <div className="rounded-xl bg-red-50 dark:bg-red-950/50 p-3 text-center">
          <CircleX size={22} className="mx-auto text-red-600" />
          <div className="mt-1 text-2xl font-bold text-red-600">{rapport.bugs}</div>
          <div className="text-xs text-slate-500">Bugs</div>
        </div>
        <div className="rounded-xl bg-orange-50 dark:bg-orange-950/50 p-3 text-center">
          <TriangleAlert size={22} className="mx-auto text-orange-500" />
          <div className="mt-1 text-2xl font-bold text-orange-500">{rapport.avertissements}</div>
          <div className="text-xs text-slate-500">Avertissements</div>
        </div>
        <div className="rounded-xl bg-sky-50 dark:bg-sky-950/50 p-3 text-center">
          <Lightbulb size={22} className="mx-auto text-sky-600" />
          <div className="mt-1 text-2xl font-bold text-sky-600">{rapport.ameliorations}</div>
          <div className="text-xs text-slate-500">Améliorations</div>
        </div>
      </div>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div>
          <h3 className="mb-2 flex items-center gap-2 font-semibold text-green-600">
            <CircleCheck size={18} /> Points forts
          </h3>
          <ul className="list-disc pl-5 text-sm">
            {rapport.points_forts.map((p, i) => (<li key={i}>{p}</li>))}
          </ul>
        </div>
        <div>
          <h3 className="mb-2 flex items-center gap-2 font-semibold text-red-600">
            <CircleX size={18} /> Points faibles
          </h3>
          <ul className="list-disc pl-5 text-sm">
            {rapport.points_faibles.map((p, i) => (<li key={i}>{p}</li>))}
          </ul>
        </div>
      </div>
      <div className="mt-5">
        <h3 className="mb-2 flex items-center gap-2 font-semibold text-indigo-700 dark:text-indigo-300">
          <ClipboardList size={18} /> Recommandations
        </h3>
        <ul className="list-disc pl-5 text-sm">
          {rapport.recommandations.map((r, i) => (<li key={i}>{r}</li>))}
        </ul>
      </div>
    </section>
  );
}

export default RapportFinal;