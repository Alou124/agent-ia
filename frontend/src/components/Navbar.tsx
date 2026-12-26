import {
  House,
  Folder,
  FolderOpen,
  Search,
  MessageCircle,
  ChartColumn,
  Shield,
  Settings,
  CircleHelp,
  Plus,
  Bell,
  Moon,
  Sun,
  CodeXml,
  ChevronDown,
} from "lucide-react";

type Props = {
  page: string;
  onChangePage: (page: string) => void;
  sombre: boolean;
  onBasculer: () => void;
};

const menu = [
  { id: "accueil", icone: House, nom: "Accueil" },
  { id: "projets", icone: Folder, nom: "Mes projets" },
  { id: "analyse", icone: Search, nom: "Analyse IA" },
  { id: "assistant", icone: MessageCircle, nom: "Assistant IA" },
  { id: "rapports", icone: ChartColumn, nom: "Rapports" },
  { id: "securite", icone: Shield, nom: "Sécurité" },
  { id: "parametres", icone: Settings, nom: "Paramètres" },
  { id: "aide", icone: CircleHelp, nom: "Aide" },
];

function Navbar({ page, onChangePage, sombre, onBasculer }: Props) {
  return (
    <>
      {/* ---- Menu de gauche ---- */}
      <aside className="col-start-1 row-span-2 flex flex-col gap-4 rounded-3xl bg-white/80 dark:bg-slate-900/80 p-4 shadow-lg shadow-indigo-200/50">
        <div className="flex items-center gap-2.5">
          <CodeXml size={38} strokeWidth={2.5} className="text-violet-600" />
          <div>
            <h2 className="text-xl font-bold">DevFlow</h2>
            <small className="text-[11px] text-slate-500">AI Developer Assistant</small>
          </div>
        </div>

        <div className="flex gap-2.5">
          <button
            onClick={() => onChangePage("projets")}
            className="flex flex-1 flex-col items-center gap-1 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 py-3 text-sm hover:bg-indigo-50 dark:hover:bg-slate-700"
          >
            <FolderOpen size={22} className="text-blue-500" />
            Explorer
          </button>
          <button
            onClick={() => onChangePage("projets")}
            className="flex flex-1 flex-col items-center gap-1 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 py-3 text-sm hover:bg-indigo-50 dark:hover:bg-slate-700"
          >
            <Plus size={22} className="text-violet-600" />
            Créer projet
          </button>
        </div>

        <nav className="flex flex-col gap-1">
          {menu.map((element) => {
            const Icone = element.icone;
            return (
              <button
                key={element.id}
                onClick={() => onChangePage(element.id)}
                className={
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[15px] " +
                  (page === element.id
                    ? "bg-linear-to-r from-violet-600 to-sky-400 font-semibold text-white"
                    : "text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-700")
                }
              >
                <Icone size={20} />
                {element.nom}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* ---- Barre du haut ---- */}
      <header className="col-start-2 row-start-1 flex items-center gap-3 rounded-t-3xl bg-white/60 dark:bg-slate-900/60 px-5 pt-5">
        <div className="flex flex-1 items-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5">
          <Search size={20} className="text-slate-600 dark:text-slate-300" />
          <input
            type="text"
            placeholder="Rechercher un projet, un fichier..."
            className="flex-1 bg-transparent text-sm outline-none"
          />
          <kbd className="rounded-md bg-indigo-50 dark:bg-slate-700 px-2 py-0.5 text-xs text-slate-500">Ctrl + K</kbd>
        </div>

        <button className="relative flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200">
          <Bell size={20} />
          <span className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-red-500" />
        </button>
        <button
          onClick={onBasculer}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
        >
          {sombre ? <Sun size={20} /> : <Moon size={20} />}
        </button>

        <div className="flex items-center gap-2.5 rounded-full bg-linear-to-r from-blue-900 to-indigo-700 py-1 pl-1 pr-4 text-white">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-linear-to-r from-violet-600 to-sky-400 font-bold">
            MD
          </div>
          <div className="leading-tight">
            <strong className="block text-sm">Mohamed Demba SY</strong>
            <small className="text-[11px] opacity-80">Développeur</small>
          </div>
          <ChevronDown size={16} />
        </div>
      </header>
    </>
  );
}

export default Navbar;