import { useState } from "react";
import {
  MessageCircleMore,
  Search,
  CodeXml,
  Bug,
  ShieldCheck,
  ChartColumn,
  ChevronRight,
  Rocket,
  Play,
  BookOpen,
  ArrowRight,
  Sparkles,
  Plus,
  SendHorizontal,
  Mic,
  Paperclip,
  CloudUpload,
  Folder,
  FolderOpen,
  Atom,
  FileCode,
  Triangle,
  ClipboardList,
  Loader,
} from "lucide-react";
import type { Fichier, Probleme, Message, Rapport } from "../types";
import { importerProjet, lancerAnalyse, envoyerMessage, recupererRapport } from "../services/api";
import ImportProjet from "../components/ImportProjet";
import ListeFichiers from "../components/ListeFichiers";
import ResultatAnalyse from "../components/ResultatAnalyse";
import ChatBox from "../components/ChatBox";
import RapportFinal from "../components/RapportFinal";
import Securite from "./Securite";
import Parametres from "./Parametres";
import Aide from "./Aide";

type Props = {
  page: string;
  onChangePage: (page: string) => void;
};

// Les 6 cartes colorées
const cartes = [
  { page: "assistant", icone: MessageCircleMore, titre: "Chat", texte: "Discuter avec l'IA", fond: "from-sky-100 dark:from-sky-900/40", couleur: "text-sky-500" },
  { page: "analyse", icone: Search, titre: "Analyse", texte: "Détecter les problèmes", fond: "from-violet-100 dark:from-violet-900/40", couleur: "text-violet-500" },
  { page: "projets", icone: CodeXml, titre: "Code", texte: "Comprendre le code", fond: "from-emerald-100 dark:from-emerald-900/40", couleur: "text-emerald-500" },
  { page: "analyse", icone: Bug, titre: "Bugs", texte: "Corriger les erreurs", fond: "from-orange-100 dark:from-orange-900/40", couleur: "text-orange-500" },
  { page: "securite", icone: ShieldCheck, titre: "Sécurité", texte: "Protéger votre projet", fond: "from-teal-100 dark:from-teal-900/40", couleur: "text-teal-500" },
  { page: "rapports", icone: ChartColumn, titre: "Rapports", texte: "Voir les résultats", fond: "from-fuchsia-100 dark:from-fuchsia-900/40", couleur: "text-fuchsia-500" },
];

// Les projets récents (exemples)
const projets = [
  { nom: "Mon application React", techno: "React • Tailwind CSS", icone: Atom, couleur: "text-sky-500", connecte: true, fichiers: 24 },
  { nom: "API Python", techno: "Python • FastAPI", icone: FileCode, couleur: "text-yellow-500", connecte: false, fichiers: 18 },
  { nom: "Portfolio Next.js", techno: "Next.js • TypeScript", icone: Triangle, couleur: "text-slate-900 dark:text-slate-100", connecte: true, fichiers: 12 },
];

function Accueil({ page, onChangePage }: Props) {
  // ---------- La mémoire de la page (toujours au début) ----------
  const [nomProjet, setNomProjet] = useState("");
  const [fichiers, setFichiers] = useState<Fichier[]>([]);
  const [problemes, setProblemes] = useState<Probleme[] | null>(null);
  const [rapport, setRapport] = useState<Rapport | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [attente, setAttente] = useState(false);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState("");

  // ---------- Importer le projet ----------
  async function gererImport(nom: string, liste: Fichier[]) {
    setChargement(true);
    setErreur("");
    setProblemes(null); // nouveau projet : on efface l'ancienne analyse
    setRapport(null); // l'ancien rapport
    setMessages([]); // et l'ancienne discussion
    try {
      const resultat = await importerProjet(nom, liste);
      setFichiers(resultat);
      setNomProjet(nom);
    } catch {
      setErreur("Impossible d'importer le projet. Le serveur est-il lancé ?");
    }
    setChargement(false);
  }

  // ---------- Lancer l'analyse ----------
  async function gererAnalyse() {
    setChargement(true);
    setErreur("");
    setRapport(null); // une nouvelle analyse rend l'ancien rapport faux
    try {
      const liste = await lancerAnalyse(fichiers);
      setProblemes(liste);
    } catch {
      setErreur("Erreur pendant l'analyse.");
    }
    setChargement(false);
  }

  // ---------- Générer le rapport ----------
  async function gererRapport() {
    if (problemes === null) return;
    setChargement(true);
    setErreur("");
    try {
      const resultat = await recupererRapport(nomProjet, fichiers.length, problemes);
      setRapport(resultat);
    } catch {
      setErreur("Erreur pendant la création du rapport.");
    }
    setChargement(false);
  }

  // ---------- Envoyer un message au chat ----------
  async function gererMessage(question: string) {
    setMessages((anciens) => [...anciens, { auteur: "utilisateur", texte: question }]);
    setAttente(true);
    try {
      const texte = await envoyerMessage(question);
      setMessages((anciens) => [...anciens, { auteur: "ia", texte: texte }]);
    } catch {
      setMessages((anciens) => [
        ...anciens,
        { auteur: "ia", texte: "Erreur : impossible de contacter l'IA." },
      ]);
    }
    setAttente(false);
  }

  // ---------- Page : Mes projets ----------
  if (page === "projets") {
    return (
      <div className="flex flex-col gap-4">
        <ImportProjet onImporter={gererImport} chargement={chargement} />
        {erreur !== "" && (
          <p className="rounded-xl bg-red-100 dark:bg-red-950/60 p-3 text-red-700 dark:text-red-300">{erreur}</p>
        )}
        <ListeFichiers fichiers={fichiers} />

        {fichiers.length > 0 && (
          <button
            onClick={() => onChangePage("analyse")}
            className="flex items-center justify-center gap-2 rounded-full bg-linear-to-r from-violet-600 to-sky-500 py-3 font-semibold text-white shadow-md hover:opacity-90"
          >
            <Search size={18} /> Passer à l'analyse <ArrowRight size={18} />
          </button>
        )}
      </div>
    );
  }

  // ---------- Page : Analyse IA ----------
  if (page === "analyse") {
    // Pas encore de projet importé
    if (fichiers.length === 0) {
      return (
        <div className="rounded-2xl bg-white dark:bg-slate-800 p-6 text-center shadow-sm">
          <p className="text-slate-600 dark:text-slate-300">Importe d'abord un projet pour pouvoir l'analyser.</p>
          <button
            onClick={() => onChangePage("projets")}
            className="mx-auto mt-3 flex items-center gap-2 rounded-full bg-linear-to-r from-violet-600 to-sky-500 px-5 py-2.5 font-semibold text-white"
          >
            <FolderOpen size={18} /> Importer un projet
          </button>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-4">
        <button
          onClick={gererAnalyse}
          disabled={chargement}
          className="flex items-center justify-center gap-2 rounded-full bg-linear-to-r from-violet-600 to-sky-500 py-3 font-semibold text-white shadow-md hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {chargement ? (
            <>
              <Loader size={18} className="animate-spin" /> Analyse en cours...
            </>
          ) : (
            <>
              <Search size={18} /> Lancer l'analyse ({fichiers.length} fichiers)
            </>
          )}
        </button>

        {erreur !== "" && (
          <p className="rounded-xl bg-red-100 dark:bg-red-950/60 p-3 text-red-700 dark:text-red-300">{erreur}</p>
        )}

        {problemes !== null && <ResultatAnalyse problemes={problemes} />}

        {problemes !== null && (
          <button
            onClick={() => onChangePage("rapports")}
            className="flex items-center justify-center gap-2 rounded-full border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-800 py-3 font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-slate-700"
          >
            <ClipboardList size={18} /> Voir le rapport final <ArrowRight size={18} />
          </button>
        )}
      </div>
    );
  }

  // ---------- Page : Assistant IA (le chat) ----------
  if (page === "assistant") {
    // Pas encore de projet importé
    if (fichiers.length === 0) {
      return (
        <div className="rounded-2xl bg-white dark:bg-slate-800 p-6 text-center shadow-sm">
          <p className="text-slate-600 dark:text-slate-300">
            Importe d'abord un projet pour que l'IA connaisse ton code.
          </p>
          <button
            onClick={() => onChangePage("projets")}
            className="mx-auto mt-3 flex items-center gap-2 rounded-full bg-linear-to-r from-violet-600 to-sky-500 px-5 py-2.5 font-semibold text-white"
          >
            <FolderOpen size={18} /> Importer un projet
          </button>
        </div>
      );
    }

    return <ChatBox messages={messages} attente={attente} onEnvoyer={gererMessage} />;
  }

  // ---------- Page : Rapports ----------
  if (page === "rapports") {
    // Pas encore de projet importé
    if (fichiers.length === 0) {
      return (
        <div className="rounded-2xl bg-white dark:bg-slate-800 p-6 text-center shadow-sm">
          <p className="text-slate-600 dark:text-slate-300">Importe d'abord un projet pour obtenir un rapport.</p>
          <button
            onClick={() => onChangePage("projets")}
            className="mx-auto mt-3 flex items-center gap-2 rounded-full bg-linear-to-r from-violet-600 to-sky-500 px-5 py-2.5 font-semibold text-white"
          >
            <FolderOpen size={18} /> Importer un projet
          </button>
        </div>
      );
    }

    // Projet importé mais pas encore analysé
    if (problemes === null) {
      return (
        <div className="rounded-2xl bg-white dark:bg-slate-800 p-6 text-center shadow-sm">
          <p className="text-slate-600 dark:text-slate-300">Lance d'abord l'analyse : le rapport en a besoin.</p>
          <button
            onClick={() => onChangePage("analyse")}
            className="mx-auto mt-3 flex items-center gap-2 rounded-full bg-linear-to-r from-violet-600 to-sky-500 px-5 py-2.5 font-semibold text-white"
          >
            <Search size={18} /> Aller à l'analyse
          </button>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-4">
        <button
          onClick={gererRapport}
          disabled={chargement}
          className="flex items-center justify-center gap-2 rounded-full bg-linear-to-r from-violet-600 to-sky-500 py-3 font-semibold text-white shadow-md hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {chargement ? (
            <>
              <Loader size={18} className="animate-spin" /> Création du rapport...
            </>
          ) : (
            <>
              <ClipboardList size={18} /> Générer le rapport final
            </>
          )}
        </button>

        {erreur !== "" && (
          <p className="rounded-xl bg-red-100 dark:bg-red-950/60 p-3 text-red-700 dark:text-red-300">{erreur}</p>
        )}

        {rapport !== null && <RapportFinal rapport={rapport} />}
      </div>
    );
  }

  // ---------- Page : Sécurité ----------
  if (page === "securite") {
    return <Securite problemes={problemes} onChangePage={onChangePage} />;
  }

  // ---------- Page : Paramètres ----------
  if (page === "parametres") {
    return <Parametres />;
  }

  // ---------- Page : Aide ----------
  if (page === "aide") {
    return <Aide />;
  }

  // ---------- Page inconnue (sécurité) ----------
  if (page !== "accueil") {
    return <h2 className="text-xl font-semibold">Page affichée : {page}</h2>;
  }

  // ---------- Page : Accueil ----------
  return (
    <div className="flex flex-col gap-6">
      {/* Bienvenue */}
      <section className="flex items-center justify-between gap-6">
        <div className="max-w-md">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 dark:bg-indigo-900/60 px-3 py-1 text-xs text-indigo-700 dark:text-indigo-300">
            <Rocket size={14} /> Votre assistant IA de développement
          </span>
          <h1 className="mt-4 text-5xl font-extrabold leading-tight">
            Bienvenue sur{" "}
            <span className="bg-linear-to-r from-indigo-900 dark:from-indigo-300 to-sky-500 bg-clip-text text-transparent">
              DevFlow
            </span>{" "}
            <span className="text-violet-600">!</span>
          </h1>
          <p className="mt-3 text-slate-600 dark:text-slate-300">
            Analysez, comprenez et améliorez votre code avec la puissance de l'IA.
          </p>

          <div className="mt-5 flex gap-3">
            <button
              onClick={() => onChangePage("analyse")}
              className="flex items-center gap-2 rounded-full bg-linear-to-r from-violet-600 to-sky-500 px-5 py-2.5 font-semibold text-white shadow-md hover:opacity-90"
            >
              <Play size={16} fill="currentColor" /> Lancer une analyse <ArrowRight size={16} />
            </button>
            <button
              onClick={() => onChangePage("aide")}
              className="flex items-center gap-2 rounded-full border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-800 px-5 py-2.5 font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-slate-700"
            >
              <BookOpen size={18} /> Voir la démo
            </button>
          </div>
        </div>

        {/* Grand logo à droite */}
        <div className="hidden flex-col items-center text-center lg:flex">
          <CodeXml size={130} strokeWidth={2.5} className="text-violet-600" />
          <div className="text-4xl font-extrabold text-indigo-900 dark:text-indigo-200">DevFlow</div>
          <div className="mt-1 text-xs tracking-[0.3em] text-slate-500">CODE • ANALYSE • INNOVE</div>
        </div>
      </section>

      {/* 6 cartes */}
      <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {cartes.map((carte) => {
          const Icone = carte.icone;
          return (
            <button
              key={carte.titre}
              onClick={() => onChangePage(carte.page)}
              className={
                "relative rounded-2xl border border-white dark:border-slate-700 bg-linear-to-br to-white dark:to-slate-800 p-3 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-md " +
                carte.fond
              }
            >
              <ChevronRight size={16} className="absolute right-3 top-3 text-slate-500" />
              <Icone size={30} className={carte.couleur} />
              <div className="mt-2 font-bold">{carte.titre}</div>
              <div className="text-xs text-slate-500">{carte.texte}</div>
            </button>
          );
        })}
      </section>

      {/* Barre de l'assistant */}
      <section className="rounded-2xl bg-white dark:bg-slate-800 p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <strong className="flex items-center gap-2 text-indigo-900 dark:text-indigo-200">
            <Sparkles size={18} className="text-violet-600" /> DevFlow Assistant
          </strong>
          <span className="text-sm text-green-600">● En ligne</span>
        </div>

        <div className="flex items-center gap-3">
          <button className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
            <Plus size={20} />
          </button>
          <input
            type="text"
            placeholder="Pose une question sur ton projet ou demande une analyse..."
            className="flex-1 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 py-2.5 text-sm outline-none focus:border-violet-400"
          />
          <button className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
            <Mic size={20} />
          </button>
          <button
            onClick={() => onChangePage("assistant")}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-linear-to-r from-violet-600 to-sky-500 text-white"
          >
            <SendHorizontal size={20} />
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            onClick={() => onChangePage("projets")}
            className="flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-sm hover:bg-indigo-50 dark:hover:bg-slate-700"
          >
            <CloudUpload size={16} className="text-sky-500" /> Importer un projet
          </button>
          <button className="flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-sm hover:bg-indigo-50 dark:hover:bg-slate-700">
            <Mic size={16} className="text-violet-600" /> Mode vocal
          </button>
          <button className="flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-sm hover:bg-indigo-50 dark:hover:bg-slate-700">
            <Paperclip size={16} className="text-blue-600" /> Joindre un fichier
          </button>
        </div>
      </section>

      {/* Projets récents */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Folder size={22} className="fill-blue-500 text-blue-500" /> Mes projets récents
          </h2>
          <button
            onClick={() => onChangePage("projets")}
            className="flex items-center gap-1 text-sm text-indigo-600"
          >
            Voir tout <ArrowRight size={16} />
          </button>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {projets.map((projet) => {
            const Icone = projet.icone;
            return (
              <div key={projet.nom} className="rounded-2xl bg-white dark:bg-slate-800 p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <Icone size={34} className={projet.couleur} />
                  <div className="flex-1">
                    <div className="font-semibold">{projet.nom}</div>
                    <div className="text-xs text-slate-500">{projet.techno}</div>
                  </div>
                  <ChevronRight size={18} className="text-slate-400" />
                </div>
                <div className="mt-3 flex justify-between text-sm">
                  <span className={projet.connecte ? "text-green-600" : "text-orange-500"}>
                    ● {projet.connecte ? "Connecté" : "En attente"}
                  </span>
                  <span className="text-slate-500">{projet.fichiers} fichiers</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export default Accueil;