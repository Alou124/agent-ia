import { useEffect, useState } from "react";
import type { Conversation, Message } from "../types";

// Relit les discussions enregistrées dans le navigateur (ou en crée une vide)
function lireConversations(): Conversation[] {
  try {
    const liste = JSON.parse(localStorage.getItem("conversations") ?? "[]");
    if (Array.isArray(liste) && liste.length > 0) return liste;
  } catch {
    // enregistrement illisible : on repart avec une discussion vide
  }
  return [{ id: Date.now(), messages: [] }];
}

export function useConversations() {
  const [conversations, setConversations] = useState<Conversation[]>(lireConversations); // la plus récente en premier
  const [idActif, setIdActif] = useState(() => conversations[0].id);

  useEffect(() => {
    try {
      localStorage.setItem("conversations", JSON.stringify(conversations));
    } catch {
      // stockage plein ou bloqué : les discussions restent seulement en mémoire
    }
  }, [conversations]);

  const active = conversations.find((c) => c.id === idActif) ?? conversations[0];

  // Nouvelle discussion (les anciennes sont gardées)
  function creer() {
    const vide = conversations.find((c) => c.messages.length === 0);
    if (vide !== undefined) {
      setIdActif(vide.id);
      return;
    }
    const nouvelle: Conversation = { id: Date.now(), messages: [] };
    setConversations([nouvelle, ...conversations]);
    setIdActif(nouvelle.id);
  }

  // Ajoute un message dans la bonne discussion
  function ajouterMessage(id: number, message: Message) {
    setConversations((anciennes) =>
      anciennes.map((c) => (c.id === id ? { ...c, messages: [...c.messages, message] } : c))
    );
  }

  return { conversations, active, creer, choisir: setIdActif, ajouterMessage };
}