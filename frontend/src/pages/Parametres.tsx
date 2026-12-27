import { useState } from "react";
import { User, Bell, Server } from "lucide-react";

function Parametres() {
  const [nom, setNom] = useState("Mohamed Demba SY");
  const [role, setRole] = useState("Développeur");
  const [notifications, setNotifications] = useState(true);

  return (
    <div className="flex flex-col gap-4">
      {/* Profil */}
      <section className="rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <User size={22} className="text-violet-600" /> Profil
        </h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="text-sm">
            <span className="mb-1 block text-slate-500">Nom</span>
            <input
              type="text"
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              className="w-full rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 py-2.5 outline-none focus:border-violet-400"
            />
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-slate-500">Rôle</span>
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 py-2.5 outline-none focus:border-violet-400"
            />
          </label>
        </div>
      </section>

      {/* Notifications */}
      <section className="flex items-center justify-between rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Bell size={22} className="text-orange-500" /> Notifications
          </h2>
          <p className="text-sm text-slate-500">Être prévenu quand une analyse est terminée.</p>
        </div>
        <button
          onClick={() => setNotifications(!notifications)}
          className={
            "relative h-7 w-12 rounded-full transition " +
            (notifications ? "bg-violet-600" : "bg-slate-300 dark:bg-slate-600")
          }
        >
          <span
            className={
              "absolute top-1 h-5 w-5 rounded-full bg-white dark:bg-slate-800 transition-all " +
              (notifications ? "left-6" : "left-1")
            }
          />
        </button>
      </section>

      {/* Serveur */}
      <section className="rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Server size={22} className="text-sky-500" /> Serveur
        </h2>
        <p className="mt-1 text-sm text-slate-500">Adresse du backend Python :</p>
        <code className="mt-2 inline-block rounded-lg bg-slate-100 dark:bg-slate-700 px-3 py-1.5 text-sm">
          http://localhost:5000
        </code>
      </section>

      <p className="text-center text-xs text-slate-400">
        Ces réglages ne sont pas encore enregistrés : ils reviennent à zéro quand tu recharges la page.
      </p>
    </div>
  );
}

export default Parametres;