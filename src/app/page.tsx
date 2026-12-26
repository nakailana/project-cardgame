"use client"
import { useState, useEffect } from "react";
import { getDecks, createDeck, deleteDeck, getMe, logout, setUnauthorizedHandler } from "../api/api";
import { Deck, User } from "../types";
import AuthForm from "../components/AuthForm";
import DeckList from "../components/DeckList";
import DeckView from "../components/DeckView";

export default function App() {
  // undefined = still checking, null = logged out
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [decksLoading, setDecksLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  // store only the id; the deck itself is looked up in `decks`, so there's one copy of it
  const [activeDeckId, setActiveDeckId] = useState<string | null>(null);
  const activeDeck = decks.find((d) => d.id === activeDeckId) ?? null;

  // clear everything a logged-in user had on screen
  const resetToLoggedOut = () => {
    setUser(null);
    setDecks([]);
    setActiveDeckId(null);
  };

  // called once we know who is logged in (from the session check or the login form):
  // remember the user and load their decks
  const startSession = (loggedIn: User | null) => {
    setUser(loggedIn);
    if (!loggedIn) return;
    setDecksLoading(true);
    setLoadError("");
    getDecks()
      .then(setDecks)
      .catch(() => setLoadError("Couldn't load your decks. Try refreshing the page."))
      .finally(() => setDecksLoading(false));
  };

  useEffect(() => {
    // if any request comes back 401, the session has expired: go back to the login screen
    setUnauthorizedHandler(() => {
      setUser(null);
      setDecks([]);
      setActiveDeckId(null);
    });
    // on first load, ask the backend whether we already have a logged-in session.
    // If the backend can't be reached, show the login form (which will show the error).
    getMe().then(startSession).catch(() => setUser(null));
  }, []); // [] = run once, when the page first loads

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      resetToLoggedOut();
    }
  };

  // these throw on failure, so DeckList can show an error message.
  // `prev =>` updates use the latest list, even if two requests finish close together
  const handleCreateDeck = async (name: string) => {
    const newDeck = await createDeck(name);
    setDecks((prev) => [...prev, newDeck]);
  };

  const handleDeleteDeck = async (id: string) => {
    await deleteDeck(id);
    setDecks((prev) => prev.filter((d) => d.id !== id));
    if (activeDeckId === id) setActiveDeckId(null);
  };

  // DeckView passes a function that turns the old deck into the new one
  const handleUpdateDeck = (update: (deck: Deck) => Deck) => {
    setDecks((prev) => prev.map((d) => (d.id === activeDeckId ? update(d) : d)));
  };

  if (user === undefined) {
    // the free backend host sleeps when idle, so the first visit can take up to a minute
    return <p className="text-center mt-32 text-[#7a77c8] text-lg">Loading… (the server may take a minute to wake up)</p>;
  }

  if (user === null) {
    return (
      <div className="min-h-screen font-sans p-6">
        <AuthForm onLogin={startSession} />
      </div>
    );
  }

  return (
    <div className="min-h-screen font-sans p-6">
      <div className="flex justify-end items-center gap-4 text-[#7a77c8]">
        <span>Logged in as <span className="font-semibold text-[#2a2d4a]">{user.username}</span></span>
        <button onClick={handleLogout} className="font-semibold hover:text-[#2a2d4a] transition-colors">
          Log out
        </button>
      </div>
      {loadError && <p className="text-center mt-8 text-[#D9789E] font-semibold">{loadError}</p>}
      {activeDeck ? (
        <DeckView deck={activeDeck} onUpdate={handleUpdateDeck} onBack={() => setActiveDeckId(null)} />
      ) : (
        <DeckList
          decks={decks}
          loading={decksLoading}
          onSelect={(deck) => setActiveDeckId(deck.id)}
          onCreate={handleCreateDeck}
          onDelete={handleDeleteDeck}
        />
      )}
    </div>
  );
}
