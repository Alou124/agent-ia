import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { FolderOpen, CloudUpload, Loader } from "lucide-react";
import type { Fichier } from "../types";

type Props = {
  onImporter: (nomProjet: string, fichiers: Fichier[], toutes: File[]) => void;
  chargement: boolean;
};

// Les types de fichiers qu'on analyse
const EXTENSIONS = [".py", ".html", ".css", ".js", ".java", ".php", ".c", ".cpp"];
// Les dossiers qu'on ignore
const IGNORES = ["__pycache__", "node_modules", ".git", ".vscode"];
// Taille maximale d'un fichier analysé (200 Ko) pour ne pas surcharger l'IA
const TAILLE_MAX = 200 * 1024;

function ImportProjet({ onImporter, chargement }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [lecture, setLecture] = useState(false);
  const [message, setMessage] = useState("");

  // Ouvre la fenêtre de choix de dossier
  function ouvrirDossier() {
    const input = inputRef.current;
    if (input === null) return;
    input.webkitdirectory = true; // "je veux choisir un dossier"
    input.click();
  }

  // Appelée quand l'utilisateur a choisi un dossier
  async function gererChoix(e: ChangeEvent<HTMLInputElement>) {
    const liste = e.target.files;
    if (liste === null || liste.length === 0) return;

    const tous = Array.from(liste);
    // Le chemin d'un fichier ressemble à "mon-site/src/app.py" : le 1er morceau est le nom du dossier
    const nomProjet = tous[0].webkitRelativePath.split("/")[0];

    // Tous les fichiers du projet, sauf ceux des dossiers ignorés (on les garde pour le téléchargement)
    const toutes = tous.filter((f) => !f.webkitRelativePath.split("/").some((m) => IGNORES.includes(m)));

    // Parmi eux, ceux qu'on envoie à l'analyse
    const gardes = toutes.filter((f) => {
      const bonneExtension = EXTENSIONS.some((ext) => f.name.toLowerCase().endsWith(ext));
      return bonneExtension && f.size <= TAILLE_MAX;
    });

    e.target.value = ""; // permet de rechoisir le même dossier plus tard

    if (gardes.length === 0) {
      setMessage("Aucun fichier .py, .html, .css, .js, .java, .php, .c ou .cpp trouvé dans ce dossier.");
      return;
    }

    setMessage("");
    setLecture(true);
    const fichiers: Fichier[] = [];
    for (const f of gardes) {
      fichiers.push({ nom: f.name, chemin: f.webkitRelativePath, contenu: await f.text() });
    }
    setLecture(false);

    onImporter(nomProjet, fichiers, toutes);
  }

  const occupe = chargement || lecture;

  return (
    <section className="rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <FolderOpen size={22} className="text-blue-500" /> Importer un projet
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        Clique ci-dessous et choisis le dossier de ton projet dans la fenêtre qui s'ouvre.
      </p>

      <button
        onClick={ouvrirDossier}
        disabled={occupe}
        className="mt-4 flex w-full items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-violet-300 dark:border-violet-700 bg-violet-50 dark:bg-violet-950/40 py-8 font-semibold text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/40 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {occupe ? (
          <>
            <Loader size={26} className="animate-spin" /> Lecture du projet...
          </>
        ) : (
          <>
            <CloudUpload size={26} /> Importer un projet
          </>
        )}
      </button>

      {message !== "" && <p className="mt-3 text-sm text-red-600">{message}</p>}

      {/* Champ caché : c'est lui qui ouvre la fenêtre de choix */}
      <input ref={inputRef} type="file" multiple className="hidden" onChange={gererChoix} />
    </section>
  );
}

export default ImportProjet;