/** Shapes shared by the /biz API and its client. */

export type SignId =
  | "koc" | "boga" | "ikizler" | "yengec" | "aslan" | "basak"
  | "terazi" | "akrep" | "yay" | "oglak" | "kova" | "balik";

export type Profile = {
  name: string;
  emoji: string;
  color: string;
  sign?: SignId;
  birthday?: string; // YYYY-MM-DD
  bio?: string;
  /** Small facts the other should know: coffee order, ring size, … */
  facts?: { label: string; value: string }[];
  onboarded?: boolean;
};

export type Couple = { since?: string; title?: string };

export type Plan = {
  id: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:MM
  title: string;
  emoji: string;
  place?: string;
  note?: string;
  by: string;
  status: "proposed" | "confirmed";
  ref?: string; // idea or place this came from
  at: number;
};

export type Message = { id: string; by: string; text: string; at: number; kind: "text" | "ping" };

export type Idea = {
  id: string;
  kind: "event" | "place";
  title: string;
  cat?: string;
  area?: string;
  date?: string; // ISO for events
  url?: string;
  image?: string;
  note?: string;
  source?: "etkinlik.io" | "link" | "manual";
  by: string;
  at: number;
};

export type Comment = { id: string; target: string; by: string; text: string; at: number };

export type Vote = "love" | "ok" | "hate";

export type TasteItem = { id: string; cat: TasteCat; label: string; emoji?: string; by?: string };
export type TasteCat = "yemek" | "film" | "dizi" | "aktivite" | "muzik";

export type BucketItem = { id: string; text: string; by: string; done?: boolean; doneAt?: number; at: number };

export type FeedEvent = {
  id: string; // "ev:<etkinlik.io id>"
  title: string;
  date: string; // ISO
  url: string;
  image?: string;
  cats: string[];
  summary?: string;
  /** How many sessions of the same show the feed lists. */
  sessions?: number;
};

export type PublicUser = { id: string; name: string };

export type State = {
  rev: number;
  me: string;
  users: PublicUser[];
  profiles: Record<string, Profile>;
  couple: Couple;
  plans: Plan[];
  free: Record<string, string[]>;
  msgs: Message[];
  seen: Record<string, number>;
  ideas: Idea[];
  likes: Record<string, Record<string, number>>;
  comments: Comment[];
  taste: Record<string, Record<string, Vote>>;
  tasteCustom: TasteItem[];
  bucket: BucketItem[];
  /** Daily question answers keyed "YYYY-MM-DD:uid". Partner's hidden until you answer. */
  answers: Record<string, string>;
};
