import { useState } from "react";
import { MessageCircle, SendHorizontal, Sparkles, Loader } from "lucide-react";
import type { Message } from "../types";

type Props = {
  messages: Message[];
  attente: boolean;
  onEnvoyer: (question: string) => void;
};

function ChatBox({ messages, attente, onEnvoyer }: Props) {
  const [question, setQuestion] = useState("");

  function envoyer() {
    if (question.trim() === "") return;
    onEnvoyer(question);
    setQuestion("");
  }

  return (
    <section className="rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <MessageCircle size={22} className="text-sky-500" /> Discuter avec l'IA
        </h2>
        <span className="text-sm text-green-600">● En ligne</span>
      </div>

      {/* Zone des messages */}
      <div className="flex h-80 flex-col gap-2 overflow-y-auto rounded-xl bg-slate-50 dark:bg-slate-900 p-3">
        {messages.length === 0 && (
          <p className="text-sm text-slate-400">
            Pose une question sur ton projet. Par exemple : « Explique-moi ce fichier ».
          </p>
        )}

        {messages.map((m, index) => (
          <div
            key={index}
            className={
              "max-w-[75%] rounded-2xl px-4 py-2 text-sm " +
              (m.auteur === "utilisateur"
                ? "self-end bg-linear-to-r from-violet-600 to-sky-500 text-white"
                : "self-start bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 shadow-sm")
            }
          >
            {m.texte}
          </div>
        ))}

        {attente && (
          <div className="flex items-center gap-2 self-start rounded-2xl bg-white dark:bg-slate-800 px-4 py-2 text-sm text-slate-500 shadow-sm">
            <Sparkles size={14} className="text-violet-500" />
            L'IA réfléchit
            <Loader size={14} className="animate-spin" />
          </div>
        )}
      </div>

      {/* Zone d'écriture */}
      <div className="mt-3 flex gap-2">
        <input
          type="text"
          placeholder="Pose une question sur ton projet..."
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && envoyer()}
          className="flex-1 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 py-2.5 text-sm outline-none focus:border-violet-400"
        />
        <button
          onClick={envoyer}
          disabled={attente}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-linear-to-r from-violet-600 to-sky-500 text-white disabled:opacity-50"
        >
          <SendHorizontal size={20} />
        </button>
      </div>
    </section>
  );
}

export default ChatBox;