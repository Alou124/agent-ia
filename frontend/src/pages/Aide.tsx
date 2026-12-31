import { FolderOpen, Search, MessageCircle, ClipboardList, CircleHelp, ChevronDown } from "lucide-react";

const etapes = [
  { icone: FolderOpen, titre: "Importer", texte: "Dans « Mes projets », clique sur « Importer un projet » et choisis le dossier." },
  { icone: Search, titre: "Analyser", texte: "Lance l'analyse : l'IA cherche les bugs, les failles et les erreurs." },
  { icone: MessageCircle, titre: "Discuter", texte: "Pose tes questions à l'assistant sur ton code." },
  { icone: ClipboardList, titre: "Rapport", texte: "Génère le rapport final avec la note sur 100." },
];

const questions = [
  {
    question: "Quels fichiers sont analysés ?",
    reponse:
      "Les fichiers .py, .html, .css, .js, .java, .php, .c et .cpp. Les dossiers __pycache__, node_modules, .git et .vscode sont ignorés.",
  },
  {
    question: "Que veulent dire les niveaux de gravité ?",
    reponse:
      "Faible : à améliorer quand tu peux. Moyen : à corriger bientôt. Grave : à corriger en priorité.",
  },
  {
    question: "Pourquoi le rapport demande-t-il d'abord une analyse ?",
    reponse: "Le rapport est construit à partir des problèmes trouvés. Sans analyse, il n'y a rien à résumer.",
  },
  {
    question: "Mon code est-il envoyé quelque part ?",
    reponse:
      "Oui : le code est envoyé à notre serveur Python, puis à l'IA (Groq) pour l'analyse et pour répondre à tes questions.",
  },
];

function Aide() {
  return (
    <div className="flex flex-col gap-4">
      {/* Comment ça marche */}
      <section className="rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <CircleHelp size={22} className="text-violet-600" /> Comment ça marche ?
        </h2>

        <div className="mt-4 grid gap-3 md:grid-cols-4">
          {etapes.map((etape, index) => {
            const Icone = etape.icone;
            return (
              <div key={etape.titre} className="rounded-xl bg-slate-50 dark:bg-slate-900 p-4">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-600 text-xs font-bold text-white">
                    {index + 1}
                  </span>
                  <Icone size={20} className="text-sky-500" />
                </div>
                <div className="mt-2 font-semibold">{etape.titre}</div>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{etape.texte}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Questions fréquentes */}
      <section className="rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm">
        <h2 className="text-lg font-bold">Questions fréquentes</h2>

        <div className="mt-3 flex flex-col gap-2">
          {questions.map((q) => (
            <details key={q.question} className="group rounded-xl border border-slate-200 dark:border-slate-700 p-3">
              <summary className="flex cursor-pointer items-center justify-between font-medium">
                {q.question}
                <ChevronDown size={18} className="transition group-open:rotate-180" />
              </summary>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{q.reponse}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}

export default Aide;