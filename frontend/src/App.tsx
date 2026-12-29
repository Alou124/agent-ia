import { useEffect, useState } from "react";
import Navbar from "./components/Navbar";
import Accueil from "./pages/Accueil";
import { useConversations } from "./services/conversations";

function App() {
  const [page, setPage] = useState("accueil");
  const [sombre, setSombre] = useState(localStorage.getItem("theme") === "sombre");
  const [replie, setReplie] = useState(false);
  const discussions = useConversations();

  // À chaque changement : on ajoute ou retire la classe "dark" sur la page, et on retient le choix
  useEffect(() => {
    document.documentElement.classList.toggle("dark", sombre);
    localStorage.setItem("theme", sombre ? "sombre" : "clair");
  }, [sombre]);

  return (
    <div
      className={
        "grid min-h-screen grid-rows-[auto_1fr] gap-x-4 bg-linear-to-br from-indigo-50 dark:from-slate-950 via-sky-100 dark:via-slate-900 to-violet-100 dark:to-indigo-950 p-4 font-sans text-slate-900 dark:text-slate-100 transition-[grid-template-columns] duration-300 " +
        (replie ? "grid-cols-[72px_1fr]" : "grid-cols-[250px_1fr]")
      }
    >
      <Navbar
        page={page}
        onChangePage={setPage}
        sombre={sombre}
        onBasculer={() => setSombre(!sombre)}
        replie={replie}
        onPlier={() => setReplie(!replie)}
        conversations={discussions.conversations}
        idActif={discussions.active.id}
        onCreer={() => {
          discussions.creer();
          setPage("assistant");
        }}
        onChoisir={(id) => {
          discussions.choisir(id);
          setPage("assistant");
        }}
      />
      <main className="col-start-2 row-start-2 flex min-w-0 flex-col rounded-b-3xl bg-white/60 dark:bg-slate-900/60 p-5 shadow-lg shadow-indigo-200/50">
        <Accueil page={page} onChangePage={setPage} discussions={discussions} />
      </main>
    </div>
  );
}

export default App;