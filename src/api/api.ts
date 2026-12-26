import { Card, Deck, User } from "../types";

// same-origin path; next.config.ts forwards it to the backend
const BASE_URL = "/api";

// An error from the backend, carrying the HTTP status so callers can react to it
// (e.g. 409 = duplicate card). fetch() itself only rejects on network failures,
// so request() below turns 4xx/5xx responses into one of these.
export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// App registers a function here to run when the session has expired (any 401)
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (handler: () => void) => {
  onUnauthorized = handler;
};

// fetch wrapper: throws ApiError on any non-2xx response
const request = async (path: string, init?: RequestInit): Promise<Response> => {
  const res = await fetch(`${BASE_URL}${path}`, init);
  if (res.status === 401) onUnauthorized();
  if (!res.ok) {
    const text = await res.text();
    throw new ApiError(res.status, text || `Request failed (${res.status})`);
  }
  return res;
};

// options for a request with a JSON body
const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

// --- auth ---
// these use fetch directly: a 401 here means "wrong password" or "not logged in yet",
// not an expired session

// returns the logged-in user, or null if nobody is logged in
export const getMe = async (): Promise<User | null> => {
  const res = await fetch(`${BASE_URL}/auth/me`);
  if (!res.ok) return null;
  return res.json();
};

// logs in (or registers, then logs in); throws with the server's message on failure
const sendCredentials = async (path: string, username: string, password: string): Promise<User> => {
  const res = await fetch(`${BASE_URL}/auth/${path}`, json("POST", { username, password }));
  if (!res.ok) throw new ApiError(res.status, (await res.text()) || "Something went wrong");
  return res.json();
};

export const login = (username: string, password: string) => sendCredentials("login", username, password);

export const register = (username: string, password: string) => sendCredentials("register", username, password);

export const logout = async (): Promise<void> => {
  await fetch(`${BASE_URL}/auth/logout`, { method: "POST" });
};

// --- decks and cards ---

export const getDecks = async (): Promise<Deck[]> => {
  const res = await request("/decks");
  return res.json();
};

export const createDeck = async (name: string): Promise<Deck> => {
  const res = await request("/decks", json("POST", { name }));
  return res.json();
};

export const deleteDeck = async (id: string): Promise<void> => {
  await request(`/decks/${id}`, { method: "DELETE" });
};

export const addCard = async (deckId: string, card: Omit<Card, "id">): Promise<Card> => {
  const res = await request(`/decks/${deckId}/cards`, json("POST", card));
  return res.json();
};

export const deleteCard = async (deckId: string, cardId: string): Promise<void> => {
  await request(`/decks/${deckId}/cards/${cardId}`, { method: "DELETE" });
};

// returns null when no card matches (404); other errors are thrown
export const drawCard = async (deckId: string, outdoor: boolean | null = null): Promise<Card | null> => {
  const query = outdoor !== null ? `?outdoor=${outdoor}` : "";
  try {
    const res = await request(`/decks/${deckId}/draw${query}`);
    return res.json();
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
};
