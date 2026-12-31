import {
  House,
  Folder,
  FolderOpen,
  Search,
  MessageCircle,
  ChartColumn,
  Shield,
  CircleHelp,
  Moon,
  Sun,
  CodeXml,
  PanelLeft,
  Plus,
} from "lucide-react";

import type { Conversation } from "../types";

type Props = {
  conversations: Conversation[];
  idActif: number;
  onCreer: () => void;
  onChoisir: (id: number) => void;
  page: string;
  onChangePage: (page: string) => void;
  sombre: boolean;
  onBasculer: () => void;
  replie: boolean;
  onPlier: () => void;
};

const menu = [
  { id: "accueil", icone: House, nom: "Accueil" },
  { id: "projets", icone: Folder, nom: "Mes projets" },
  { id: "analyse", icone: Search, nom: "Analyse IA" },
  { id: "assistant", icone: MessageCircle, nom: "Assistant IA" },
  { id: "rapports", icone: ChartColumn, nom: "Rapports" },
  { id: "securite", icone: Shield, nom: "Sécurité" },
  { id: "aide", icone: CircleHelp, nom: "Aide" },
];

function Navbar({ page, onChangePage, sombre, onBasculer, replie, onPlier, conversations, idActif, onCreer, onChoisir }: Props) {
  return (
    <>
      {/* ---- Menu de gauche ---- */}
      <aside
        className={
          "col-start-1 row-span-2 flex flex-col gap-4 overflow-hidden rounded-3xl bg-white/80 dark:bg-slate-900/80 p-4 shadow-lg shadow-indigo-200/50 " +
          (replie ? "items-center" : "")
        }
      >
        {/* Logo + bouton pour plier / déplier */}
        <div className={replie ? "flex" : "flex items-center justify-between"}>
          {!replie && (
            <div className="flex items-center gap-2.5">
              <CodeXml size={38} strokeWidth={2.5} className="text-violet-600" />
              <div>
                <h2 className="text-xl font-bold">DevFlow</h2>
                <small className="text-[11px] text-slate-500">AI Developer Assistant</small>
              </div>
            </div>
          )}
          <button
            onClick={onPlier}
            title={replie ? "Déplier le menu" : "Plier le menu"}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-indigo-50 dark:hover:bg-slate-700"
          >
            <PanelLeft size={20} />
          </button>
        </div>

        {/* Nouvelle discussion */}
        <button
          onClick={onCreer}
          title="Créer une nouvelle discussion"
          className={
            "flex shrink-0 items-center rounded-xl bg-slate-100 dark:bg-slate-800 text-[15px] font-medium hover:bg-indigo-50 dark:hover:bg-slate-700 " +
            (replie ? "h-10 w-10 justify-center" : "w-full gap-3 px-3.5 py-2.5 text-left")
          }
        >
          <Plus size={20} />
          {!replie && "Créer"}
        </button>

        {/* Explorer */}
        <button
          onClick={() => onChangePage("projets")}
          title="Explorer"
          className={
            "flex items-center justify-center rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm hover:bg-indigo-50 dark:hover:bg-slate-700 " +
            (replie ? "h-10 w-10" : "w-full flex-col gap-1 py-3")
          }
        >
          <FolderOpen size={22} className="text-blue-500" />
          {!replie && "Explorer"}
        </button>

        {/* Barre de recherche */}
        {replie ? (
          <button
            onClick={onPlier}
            title="Rechercher"
            className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-slate-700"
          >
            <Search size={20} />
          </button>
        ) : (
          <div className="flex items-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5">
            <Search size={18} className="shrink-0 text-slate-600 dark:text-slate-300" />
            <input
              type="text"
              placeholder="Rechercher..."
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
            <kbd className="shrink-0 rounded-md bg-indigo-50 dark:bg-slate-700 px-1.5 py-0.5 text-[10px] text-slate-500">
              Ctrl + K
            </kbd>
          </div>
        )}

        {/* Menu */}
        <nav className={"flex flex-col gap-1 " + (replie ? "items-center" : "")}>
          {menu.map((element) => {
            const Icone = element.icone;
            return (
              <button
                key={element.id}
                onClick={() => onChangePage(element.id)}
                title={element.nom}
                className={
                  "flex items-center rounded-xl text-[15px] " +
                  (replie ? "h-10 w-10 justify-center " : "gap-3 px-3.5 py-2.5 text-left ") +
                  (page === element.id
                    ? "bg-linear-to-r from-violet-600 to-sky-400 font-semibold text-white"
                    : "text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-700")
                }
              >
                <Icone size={20} />
                {!replie && element.nom}
              </button>
            );
          })}
        </nav>

        {/* Les discussions (cachées quand le menu est plié) */}
        {!replie && (
          <div>
            <h3 className="mb-1 px-3.5 text-xs text-slate-500">Discussions</h3>
            <ul className="max-h-60 overflow-y-auto">
              {conversations.map((c) => (
                <li key={c.id}>
                  <button
                    onClick={() => onChoisir(c.id)}
                    aria-current={c.id === idActif}
                    className={
                      "block w-full truncate rounded-lg px-3.5 py-1.5 text-left text-sm " +
                      (c.id === idActif
                        ? "bg-violet-100 dark:bg-violet-900/50 font-semibold"
                        : "hover:bg-indigo-50 dark:hover:bg-slate-700")
                    }
                  >
                    {c.messages[0]?.texte ?? "Nouvelle discussion"}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>

      {/* ---- Barre du haut ---- */}
      <header className="col-start-2 row-start-1 flex items-center justify-end gap-3 rounded-t-3xl bg-white/60 dark:bg-slate-900/60 px-5 pt-5">
        <button
          onClick={onBasculer}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
        >
          {sombre ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      </header>
    </>
  );
}

export default Navbar;