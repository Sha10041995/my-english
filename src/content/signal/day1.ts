import type { Localized } from "@/types/domain";

export type SceneId = "room" | "cafe" | "night";
export type ThingId = "bed" | "door" | "window" | "table" | "water" | "bread" | "key" | "book" | "phone" | "coffee";

export interface Thing {
  en: string;
  uz: string;
  icon: string;
  /** vocabulary item id */
  word: string;
}

export const THINGS: Record<ThingId, Thing> = {
  bed: { en: "bed", uz: "karavot", icon: "🛏️", word: "bed" },
  door: { en: "door", uz: "eshik", icon: "🚪", word: "door" },
  window: { en: "window", uz: "deraza", icon: "🪟", word: "window" },
  table: { en: "table", uz: "stol", icon: "🪵", word: "table" },
  water: { en: "water", uz: "suv", icon: "💧", word: "water" },
  bread: { en: "bread", uz: "non", icon: "🍞", word: "bread" },
  key: { en: "key", uz: "kalit", icon: "🔑", word: "key" },
  book: { en: "book", uz: "kitob", icon: "📕", word: "book" },
  phone: { en: "phone", uz: "telefon", icon: "📱", word: "phone" },
  coffee: { en: "coffee", uz: "qahva", icon: "☕", word: "coffee" },
};

export const NUMBERS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

export type Speaker = "bee" | "woman" | "man";

export type Step =
  | { kind: "talk"; scene: SceneId; who: Speaker; en: string; uz: string }
  | { kind: "name"; scene: SceneId }
  | { kind: "explore"; scene: SceneId; ask: Localized; ids: ThingId[] }
  | { kind: "find"; scene: SceneId; ask: Localized; targets: ThingId[] }
  | { kind: "build"; scene: SceneId; ask: Localized; target: string; uz: string }
  | { kind: "count"; scene: SceneId; ask: Localized }
  | { kind: "code"; scene: SceneId; ask: Localized; digits: number[] }
  | { kind: "shop"; scene: SceneId; ask: Localized; thing: ThingId; price: number }
  | { kind: "choice"; scene: SceneId; ask: Localized; options: { label: string; reply: string; uz: string }[] }
  | { kind: "write"; scene: SceneId; ask: Localized; starter: string }
  | { kind: "rest"; scene: SceneId }
  | { kind: "end"; scene: SceneId };

const t = (en: string, uz: string): Localized => ({ en, uz });
const say = (scene: SceneId, en: string, uz: string, who: Speaker = "bee"): Step => ({ kind: "talk", scene, who, en, uz });

/** Day 1: wake up, learn the room, get out, buy food, find the note. Uzbek strings are drafts pending review. */
export const DAY_1: Step[] = [
  // Act 1 – waking up
  say("room", "Hello.", "Salom."),
  say("room", "I am Bee.", "Men Beeman."),
  say("room", "You are in Lumen City.", "Sen Lumen shahridasan."),
  { kind: "build", scene: "room", ask: t("Greet Bee.", "Bee bilan salomlashing."), target: "Hello, Bee.", uz: "Salom, Bee." },
  say("room", "What is your name?", "Isming nima?"),
  { kind: "name", scene: "room" },
  say("room", "Good. Look. This is your room.", "Yaxshi. Qara. Bu sening xonang."),

  // Act 2 – the room
  { kind: "explore", scene: "room", ask: t("Look around. Tap everything.", "Atrofga qarang. Hamma narsani bosing."), ids: ["bed", "table", "window", "door"] },
  { kind: "find", scene: "room", ask: t("Listen and tap.", "Tinglang va bosing."), targets: ["door", "bed", "window", "table"] },
  { kind: "explore", scene: "room", ask: t("What is on the table?", "Stolda nima bor?"), ids: ["water", "bread", "book", "phone", "key"] },
  { kind: "find", scene: "room", ask: t("Bee needs things. Listen and tap.", "Beega narsalar kerak. Tinglang va bosing."), targets: ["book", "water", "key", "phone", "bread"] },
  say("room", "Are you thirsty? Say: I want water.", "Chanqadingmi? Ayt: Menga suv kerak."),
  { kind: "build", scene: "room", ask: t("Ask for water.", "Suv so'rang."), target: "I want water.", uz: "Men suv xohlayman." },
  { kind: "build", scene: "room", ask: t("You are hungry too.", "Qorningiz ham och."), target: "I want bread.", uz: "Men non xohlayman." },
  { kind: "find", scene: "room", ask: t("Quick! Listen and tap.", "Tez! Tinglang va bosing."), targets: ["window", "key", "bed", "bread", "door", "book"] },
  { kind: "rest", scene: "room" },

  // Act 3 – numbers and the locked door
  say("room", "The door is closed. We need a number.", "Eshik yopiq. Bizga raqam kerak."),
  { kind: "count", scene: "room", ask: t("Tap the lamps and count with Bee.", "Chiroqlarni bosib, Bee bilan sanang.") },
  { kind: "code", scene: "room", ask: t("Listen. Enter the code.", "Tinglang. Kodni kiriting."), digits: [3, 1, 7] },
  say("room", "Wait. There is a second lock.", "To'xta. Ikkinchi qulf bor."),
  { kind: "code", scene: "room", ask: t("Listen again.", "Yana tinglang."), digits: [9, 4, 6, 2] },
  { kind: "build", scene: "room", ask: t("Tell Bee what you do.", "Nima qilayotganingizni ayting."), target: "I open the door.", uz: "Men eshikni ochaman." },

  // Act 4 – the café
  say("cafe", "Hello! Welcome to my cafe.", "Salom! Qahvaxonamga xush kelibsiz.", "woman"),
  say("cafe", "What is your name?", "Ismingiz nima?", "woman"),
  { kind: "build", scene: "cafe", ask: t("Introduce yourself.", "O'zingizni tanishtiring."), target: "Hello, I am new here.", uz: "Salom, men bu yerda yangiman." },
  { kind: "explore", scene: "cafe", ask: t("Look at the counter.", "Peshtaxtaga qarang."), ids: ["coffee", "bread", "water"] },
  say("cafe", "What do you want?", "Nima xohlaysiz?", "woman"),
  { kind: "build", scene: "cafe", ask: t("Order politely.", "Muloyim buyurtma bering."), target: "Coffee and bread, please.", uz: "Qahva va non, iltimos." },
  { kind: "build", scene: "cafe", ask: t("Ask the price.", "Narxini so'rang."), target: "How much is it?", uz: "Bu qancha turadi?" },
  { kind: "shop", scene: "cafe", ask: t("Listen to the price. Pay.", "Narxni tinglang. To'lang."), thing: "coffee", price: 3 },
  { kind: "shop", scene: "cafe", ask: t("Now the bread.", "Endi non."), thing: "bread", price: 2 },
  { kind: "shop", scene: "cafe", ask: t("And water.", "Va suv."), thing: "water", price: 1 },
  { kind: "build", scene: "cafe", ask: t("Be polite.", "Minnatdorchilik bildiring."), target: "Thank you very much.", uz: "Katta rahmat." },
  { kind: "rest", scene: "cafe" },

  // Act 5 – the stranger
  say("cafe", "Excuse me. I know you.", "Kechirasiz. Men sizni taniyman.", "man"),
  say("cafe", "Is your name Sam?", "Ismingiz Sammi?", "man"),
  {
    kind: "choice",
    scene: "cafe",
    ask: t("What do you say?", "Nima deysiz?"),
    options: [
      { label: "No. I am not Sam.", reply: "Then why do you have his key?", uz: "Unda nega uning kaliti senda?" },
      { label: "Yes, I am Sam.", reply: "Good. Sam has my key. Give it back tomorrow.", uz: "Yaxshi. Samda mening kalitim bor. Ertaga qaytar." },
      { label: "I don't know.", reply: "You don't know your name? Be careful.", uz: "Ismingni bilmaysanmi? Ehtiyot bo'l." },
    ],
  },
  say("cafe", "Come. We go home. Now.", "Yur. Uyga ketamiz. Hozir."),

  // Act 6 – night recall and the note
  say("night", "It is night. Find your things.", "Tun bo'ldi. Narsalaringni top."),
  { kind: "find", scene: "night", ask: t("No help now. Listen and tap.", "Endi yordamsiz. Tinglang va bosing."), targets: ["bed", "key", "water", "window", "book", "bread", "table", "phone", "door"] },
  { kind: "code", scene: "night", ask: t("The phone asks for a code.", "Telefon kod so'rayapti."), digits: [5, 8, 10, 2] },
  { kind: "write", scene: "night", ask: t("Write in your diary: what do you want?", "Kundalikka yozing: nima xohlaysiz?"), starter: "I want " },
  say("night", "Good night. Sleep now.", "Xayrli tun. Endi uxla."),
  { kind: "end", scene: "night" },
];

/** The note found under the pillow – the day's final hook. */
export const NOTE = { en: "Do not trust Bee.", uz: "Beega ishonma.", sign: "This is your handwriting." };
