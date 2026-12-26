"use client";
import { useState } from "react";
import { Deck, Card } from "../types";
import { addCard, deleteCard, drawCard, ApiError } from "../api/api";
import CardView from "./CardView";
import LocationBadge from "./LocationBadge";

interface Props {
  deck: Deck;
  // takes a function from the old deck to the new one, so App applies it to the latest data
  onUpdate: (update: (deck: Deck) => Deck) => void;
  onBack: () => void;
}

type ModalType = "draw" | "add" | null;

export default function DeckView({ deck, onUpdate, onBack }: Props) {
  const [activeModal, setActiveModal] = useState<ModalType>(null);
  const [noCardFound, setNoCardFound] = useState(false);
  const [newActivity, setNewActivity] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newOutdoor, setNewOutdoor] = useState(false);
  const [cardToDelete, setCardToDelete] = useState<Card | null>(null);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  // message shown in whichever modal is open
  const [error, setError] = useState("");
  // true while a request is in flight, so buttons can't be clicked twice
  const [busy, setBusy] = useState(false);

  const handleDraw = async (outdoor: boolean | null = null) => {
    if (busy) return;
    setError("");
    setNoCardFound(false);
    setBusy(true);
    try {
      const result = await drawCard(deck.id, outdoor);
      if (result == null) {
        setNoCardFound(true);
        return;
      }
      closeModal();            // close the draw modal
      setSelectedCard(result); // open the drawn card's detail view
    } catch {
      setError("Couldn't draw a card. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleAddCard = async () => {
    if (newActivity.trim() === "" || busy) return;
    setError("");
    setBusy(true);
    try {
      const newCard = await addCard(deck.id, { activity: newActivity, outdoor: newOutdoor, description: newDescription });
      onUpdate((d) => ({ ...d, cards: [...d.cards, newCard] }));
      setNewActivity("");
      setNewDescription("");
      setNewOutdoor(false);
    } catch (err) {
      setError(err instanceof ApiError && err.status === 409
        ? "That card is already in this deck."
        : "Couldn't add that card. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!cardToDelete || busy) return;
    const cardId = cardToDelete.id;
    setError("");
    setBusy(true);
    try {
      await deleteCard(deck.id, cardId);
      onUpdate((d) => ({ ...d, cards: d.cards.filter((c) => c.id !== cardId) }));
      setCardToDelete(null);
    } catch {
      setError("Couldn't delete that card. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const requestDelete = (card: Card) => {
    setSelectedCard(null);   // close the detail view
    setCardToDelete(card);   // open the existing "are you sure?" modal
  };

  const closeModal = () => {
    setActiveModal(null);
    setNoCardFound(false);
    setError("");
  };

  const closeDeleteModal = () => {
    setCardToDelete(null);
    setError("");
  };

  const errorMessage = error && <p className="text-[#D9789E] font-semibold mt-4">{error}</p>;

  return (
    <div className="max-w-2xl mx-auto mt-16 px-4">
      <button onClick={onBack} className="text-[#7a77c8] hover:text-[#2a2d4a] mb-4 font-semibold transition-colors">
        ← Back
      </button>
      <h1 className="text-4xl font-bold mb-8 text-[#2a2d4a]">{deck.name}</h1>

      {/* Action buttons */}
      <div className="flex gap-4 mb-10">
        <button
          onClick={() => setActiveModal("draw")}
          className="flex-1 bg-[#7a77c8] text-[#e9e6ff] font-bold py-3 rounded-xl hover:bg-[#b6b3f2] hover:text-[#2a2d4a] transition-all">
          ꩜ Draw a card
        </button>
        <button
          onClick={() => setActiveModal("add")}
          className="flex-1 bg-[#7a77c8] text-[#e9e6ff] font-bold py-3 rounded-xl hover:bg-[#b6b3f2] hover:text-[#2a2d4a]  transition-all">
          + Add a card
        </button>
      </div>

      {/* Draw / Add modal — click backdrop to close, click inside stays open */}
      {activeModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4" onClick={closeModal}>
          <div className="bg-[#e9e6ff] rounded-2xl p-6 w-full max-w-md shadow-xl relative" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={closeModal}
              className="absolute top-3 right-4 text-[#7a77c8] hover:text-[#2a2d4a] text-xl font-bold">
              ✕
            </button>

            {activeModal === "draw" && (
              <div>
                <h2 className="text-2xl font-bold text-[#2a2d4a] mb-4">Draw a Card</h2>
                {noCardFound ? (
                <p className="text-[#D9789E] font-semibold mb-4">No cards match that mode — try another!</p>
                ) : (
                <p className="text-[#7a77c8] mb-4">Choose your mode!</p>
                )}
                <div className="flex gap-3 flex-wrap">
                  <button onClick={() => handleDraw(null)}
                    className="bg-[#7a77c8] text-[#e9e6ff] font-bold px-5 py-2 rounded-xl hover:bg-[#b6b3f2] hover:text-[#2a2d4a] transition-all">
                    Any
                  </button>
                  <button onClick={() => handleDraw(true)}
                    className="bg-[#7a77c8] text-[#e9e6ff] font-bold px-5 py-2 rounded-xl hover:bg-[#b6b3f2] hover:text-[#2a2d4a] transition-all">
                    Outdoor
                  </button>
                  <button onClick={() => handleDraw(false)}
                    className="bg-[#7a77c8] text-[#e9e6ff] font-bold px-5 py-2 rounded-xl hover:bg-[#b6b3f2] hover:text-[#2a2d4a] transition-all">
                    Indoor
                  </button>
                </div>
                {errorMessage}
              </div>
            )}

            {activeModal === "add" && (
              <div>
                <h2 className="text-2xl font-bold text-[#2a2d4a] mb-4">Add a Card</h2>
                <div className="flex flex-col gap-3">
                  <input
                    type="text"
                    placeholder="New card activity..."
                    value={newActivity}
                    onChange={(e) => setNewActivity(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddCard()}
                    className="rounded-xl px-4 py-3 bg-white text-[#2a2d4a] placeholder-[#7a77c8] outline-none focus:ring-2 focus:ring-[#7a77c8]"
                  />
                  <input
                    type="text"
                    placeholder="Add a description..."
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddCard()}
                    className="rounded-xl px-4 py-3 bg-white text-[#2a2d4a] placeholder-[#7a77c8] outline-none focus:ring-2 focus:ring-[#7a77c8]"
                  />
                  <label className="flex items-center gap-2 text-[#2a2d4a]">
                    <input type="checkbox" checked={newOutdoor} onChange={(e) => setNewOutdoor(e.target.checked)} />
                    Outdoor activity?
                  </label>
                  <button onClick={handleAddCard}
                    disabled={busy}
                    className="bg-[#7a77c8] text-[#e9e6ff] font-bold px-6 py-3 rounded-xl hover:bg-[#b6b3f2] hover:text-[#2a2d4a] transition-all self-start disabled:opacity-50">
                    + Create
                  </button>
                </div>
                {errorMessage}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Delete confirmation modal */}
      {cardToDelete && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4" onClick={closeDeleteModal}>
          <div className="bg-[#e9e6ff] rounded-2xl p-6 w-full max-w-sm shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold text-[#2a2d4a] mb-2">Delete card?</h2>
            <p className="text-[#7a77c8] mb-1">
              &ldquo;{cardToDelete.activity}&rdquo; will be permanently removed.
            </p>
            <p className="text-[#D9789E] text-sm font-semibold mb-6">Warning: this cannot be undone.</p>
            {error && <p className="text-[#D9789E] font-semibold mb-4">{error}</p>}
            <div className="flex gap-3 justify-end">
              <button onClick={closeDeleteModal}
                className="px-5 py-2 rounded-xl font-semibold text-[#2a2d4a] hover:bg-[#c7d6ff] transition-all">
                Cancel
              </button>
              <button onClick={confirmDelete}
                disabled={busy}
                className="bg-[#D9789E] text-white font-bold px-5 py-2 rounded-xl hover:bg-[#C15D85] transition-all disabled:opacity-50">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <CardView
        card={selectedCard}
        onClose={() => setSelectedCard(null)}
        onDelete={requestDelete}
      />

      {/* Card list */}
      <section className="flex flex-col gap-3">
        {deck.cards.length === 0 ? (
          <p className="text-[#7a77c8] text-center">no cards yet...</p>
        ) : (
          deck.cards.map((card) => (
            <div key={card.id}
                onClick={() => setSelectedCard(card)}
                className="flex items-center justify-between bg-[#2a2d4a] hover:bg-[#353853] border border-[#7a77c8] rounded-xl px-5 py-3 shadow-sm cursor-pointer">
                <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                    <p className="font-semibold text-[#e9e6ff]">{card.activity}</p>
                    <LocationBadge outdoor={card.outdoor} />
                </div>
                <p className="text-sm text-[#b6b3f2]">{card.description}</p>
                </div>
                <button
                onClick={(e) => { e.stopPropagation(); setCardToDelete(card); }}
                className="text-[#7a77c8] hover:text-[#D9789E] transition-colors text-xl px-2">
                ✕
                </button>
            </div>
            ))
        )}
      </section>
    </div>
  );
}