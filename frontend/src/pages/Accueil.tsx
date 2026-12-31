import { useEffect, useState } from "react";
import { lireSauvegarde, enregistrer } from "../services/sauvegarde";
import type { useConversations } from "../services/conversations";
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
  Plus,
  SendHorizontal,
  Mic,
  Paperclip,
  CloudUpload,
  FolderOpen,
  ClipboardList,
  Loader,
  Download,
} from "lucide-react";
import type { Fichier, Probleme, Rapport, Projet } from "../types";
import { importerProjet, lancerAnalyse, envoyerMessage, recupererRapport } from "../services/api";
import { appliquerCorrection, construireRapport, construireZip, telecharger } from "../services/projet";
import ImportProjet from "../components/ImportProjet";
import ListeFichiers from "../components/ListeFichiers";
import ResultatAnalyse from "../components/ResultatAnalyse";
import ChatBox from "../components/ChatBox";
import RapportFinal from "../components/RapportFinal";
import BotAnime from "../components/BotAnime";
import Securite from "./Securite";
import Aide from "./Aide";

type Props = {
  page: string;
  onChangePage: (page: string) => void;
  discussions: ReturnType<typeof useConversations>;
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

function Accueil({ page, onChangePage, discussions }: Props) {
  const { active, ajouterMessage } = discussions;
  // ---------- La mémoire de la page (toujours au début) ----------
  const [projets, setProjets] = useState<Projet[]>([]); // du plus récent au plus ancien
  const [problemes, setProblemes] = useState<Probleme[] | null>(null);
  const [rapport, setRapport] = useState<Rapport | null>(null);
  const [enAttente, setEnAttente] = useState<number[]>([]); // les discussions qui attendent une réponse
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState("");
  const [corrigees, setCorrigees] = useState<Probleme[]>([]); // les problèmes dont la correction est appliquée
  const [telechargement, setTelechargement] = useState(false);

  // ---------- Sauvegarde : on relit au démarrage, puis on enregistre à chaque changement ----------
  const [pret, setPret] = useState<boolean | null>(null); // null : lecture en cours, false : lecture ratée

  useEffect(() => {
    lireSauvegarde()
      .then((s) => {
        if (s !== undefined) {
          setProjets(s.projets);
          setProblemes(s.problemes);
          setCorrigees(s.corrigees);
          setRapport(s.rapport);
        }
        setPret(true);
      })
      .catch(() => {
        setErreur("La sauvegarde est illisible : les projets seront perdus à l'actualisation.");
        setPret(false);
      });
  }, []);

  useEffect(() => {
    if (pret !== true) return; // ne pas écraser la sauvegarde avant de l'avoir relue
    enregistrer({ projets, problemes, corrigees, rapport }).catch(() =>
      setErreur("Impossible d'enregistrer : les projets seront perdus à l'actualisation.")
    );
  }, [pret, projets, problemes, corrigees, rapport]);

  // Le projet "actif" (analysé, discuté avec le chat, résumé dans le rapport) = le plus récent
  const projetActif = projets.length > 0 ? projets[0] : null;
  const fichiers = projetActif !== null ? projetActif.fichiers : [];
  const nomProjet = projetActif !== null ? projetActif.nom : "";

  // ---------- Importer le projet ----------
  async function gererImport(nom: string, liste: Fichier[], toutes: File[]) {
    setChargement(true);
    setErreur("");
    setProblemes(null); // nouveau projet : on efface l'ancienne analyse
    setRapport(null); // l'ancien rapport (les discussions, elles, sont gardées)
    setCorrigees([]); // et les anciennes corrections
    try {
      const resultat = await importerProjet(nom, liste);
      // Le nouveau projet passe en premier. Si le même dossier est réimporté, on remplace son ancienne version.
      setProjets((anciens) => [{ nom: nom, fichiers: resultat, toutes: toutes.map((f) => ({ chemin: f.webkitRelativePath, fichier: f })) }, ...anciens.filter((p) => p.nom !== nom)]);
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
    setCorrigees([]); // et on repart de zéro pour les corrections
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

  // ---------- Appliquer une correction dans le projet ----------
  // Renvoie true si le code d'origine a été retrouvé et remplacé
  function gererCorrection(probleme: Probleme): boolean {
    if (projetActif === null) return false;
    const nouveaux = appliquerCorrection(projetActif.fichiers, probleme);
    if (nouveaux === null) return false;
    setProjets((anciens) => anciens.map((p, i) => (i === 0 ? { ...p, fichiers: nouveaux } : p)));
    setCorrigees((anciennes) => [...anciennes, probleme]);
    return true;
  }

  // ---------- Télécharger le projet corrigé + le rapport ----------
  async function gererTelechargement() {
    if (projetActif === null || rapport === null || problemes === null) return;
    setTelechargement(true);
    setErreur("");
    try {
      const texte = construireRapport(rapport, problemes, corrigees);
      const zip = await construireZip(projetActif, texte);
      telecharger(zip, projetActif.nom + "-corrige.zip");
    } catch {
      setErreur("Impossible de préparer le téléchargement.");
    }
    setTelechargement(false);
  }

  // ---------- Télécharger le rapport seul ----------
  function gererTelechargementRapport() {
    if (rapport === null || problemes === null) return;
    const texte = construireRapport(rapport, problemes, corrigees);
    telecharger(new Blob([texte], { type: "text/markdown;charset=utf-8" }), "RAPPORT_DEVFLOW.md");
  }

  // ---------- Envoyer un message au chat ----------
  async function gererMessage(question: string) {
    const id = active.id; // la réponse ira ici, même si on change de discussion entre-temps
    ajouterMessage(id, { auteur: "utilisateur", texte: question });
    setEnAttente((ids) => [...ids, id]);
    try {
      const texte = await envoyerMessage(question);
      ajouterMessage(id, { auteur: "ia", texte: texte });
    } catch {
      ajouterMessage(id, { auteur: "ia", texte: "Erreur : impossible de contacter l'IA." });
    }
    setEnAttente((ids) => ids.filter((x) => x !== id));
  }

  // ---------- Page : Mes projets ----------
  if (page === "projets") {
    return (
      <div className="flex flex-col gap-4">
        <ImportProjet onImporter={gererImport} chargement={chargement || pret === null} />
        {erreur !== "" && (
          <p className="rounded-xl bg-red-100 dark:bg-red-950/60 p-3 text-red-700 dark:text-red-300">{erreur}</p>
        )}
        <ListeFichiers projets={projets} />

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
        <p className="text-sm text-slate-500">
          Projet analysé : <strong>{nomProjet}</strong> (le dernier importé)
        </p>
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

        {problemes !== null && (
          <ResultatAnalyse problemes={problemes} corrigees={corrigees} onAppliquer={gererCorrection} />
        )}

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
    return (
      <ChatBox
        key={active.id}
        messages={active.messages}
        attente={enAttente.includes(active.id)}
        onEnvoyer={gererMessage}
      />
    );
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

        {rapport !== null && (
          <>
            <RapportFinal rapport={rapport} />
            <button
              onClick={gererTelechargementRapport}
              className="flex items-center justify-center gap-2 rounded-full border border-emerald-700 py-3 font-semibold text-emerald-800 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-slate-700"
            >
              <Download size={18} /> Télécharger le rapport (.md)
            </button>
            <button
              onClick={gererTelechargement}
              disabled={telechargement}
              className="flex items-center justify-center gap-2 rounded-full bg-emerald-700 py-3 font-semibold text-white shadow-md hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {telechargement ? (
                <>
                  <Loader size={18} className="animate-spin" /> Préparation du fichier...
                </>
              ) : (
                <>
                  <Download size={18} /> Télécharger le projet corrigé et le rapport (.zip)
                </>
              )}
            </button>
            <p className="text-center text-xs text-slate-500">
              Le .zip contient tout ton projet ({corrigees.length} correction(s) appliquée(s)) et le fichier
              RAPPORT_DEVFLOW.md.
            </p>
          </>
        )}
      </div>
    );
  }

  // ---------- Page : Sécurité ----------
  if (page === "securite") {
    return (
      <Securite
        problemes={problemes}
        corrigees={corrigees}
        onAppliquer={gererCorrection}
        onChangePage={onChangePage}
      />
    );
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
    <div className="flex flex-1 flex-col gap-6">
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

        {/* Le bot animé à droite */}
        <div className="hidden flex-col items-center text-center lg:flex">
          <BotAnime taille={190} />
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
      <section className="mt-auto rounded-2xl bg-white dark:bg-slate-800 p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <strong className="flex items-center gap-2 text-indigo-900 dark:text-indigo-200">
            <BotAnime taille={30} /> DevFlow Assistant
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
    </div>
  );
}

export default Accueil;