import type { Localized } from "@/types/domain";

export type Place = "bus" | "room" | "door" | "market" | "station" | "box";
export type Who = "narrator" | "phone" | "woman" | "man" | "aziz";

export const VOICE_OF: Record<Who, "female" | "male"> = { narrator: "female", phone: "female", woman: "female", man: "male", aziz: "male" };

export interface Line extends Localized {
  who: Who;
}

export interface Option {
  label: string;
  next: string;
  /** a comprehension mistake costs one lamp */
  wrong?: boolean;
  item?: string;
}

export interface StoryNode {
  place: Place;
  lines: Line[];
  /** listening challenge: text stays hidden until the learner has answered */
  hidden?: boolean;
  /** vocabulary item ids met in this scene */
  words?: string[];
  /** vocabulary item retrieved by answering correctly */
  tests?: string;
  ask?: Localized;
  options?: Option[];
  /** say it yourself: tap the tiles in order */
  build?: { target: string; next: string };
  ending?: { id: "truth" | "safe" | "lost"; title: Localized };
}

const l = (who: Who, en: string, uz: string): Line => ({ who, en, uz });
const t = (en: string, uz: string): Localized => ({ en, uz });

export const ITEMS: Record<string, { icon: string; name: Localized }> = {
  phone: { icon: "📱", name: t("Phone", "Telefon") },
  apple: { icon: "🍎", name: t("Apple", "Olma") },
  key: { icon: "🗝️", name: t("Key", "Kalit") },
  photo: { icon: "🖼️", name: t("Photo", "Surat") },
};

export const START = "bus";
export const LIVES = 3;

/** Original story. Uzbek strings are drafts pending native-speaker review. */
export const STORY_NODES: Record<string, StoryNode> = {
  bus: {
    place: "bus",
    lines: [
      l("narrator", "It is late. Aziz is on the last bus.", "Kech. Aziz oxirgi avtobusda."),
      l("narrator", "There is a phone on the seat.", "O'rindiqda telefon yotibdi."),
      l("phone", "Do not call the police.", "Politsiyaga qo'ng'iroq qilma."),
    ],
    words: ["late"],
    ask: t("What do you do?", "Nima qilasiz?"),
    options: [
      { label: "Take the phone", next: "message", item: "phone" },
      { label: "Leave it and go home", next: "door" },
    ],
  },
  door: {
    place: "door",
    lines: [
      l("narrator", "Aziz goes home. At midnight, someone knocks.", "Aziz uyga qaytadi. Yarim tunda kimdir eshik qoqadi."),
      l("man", "You saw the phone. Where is it?", "Sen telefonni ko'rding. U qayerda?"),
    ],
    ask: t("What do you say?", "Nima deysiz?"),
    options: [
      { label: "I don't know you.", next: "lost" },
      { label: "It is on the bus. I can help.", next: "message", item: "phone" },
    ],
  },
  message: {
    place: "room",
    lines: [
      l("narrator", "A new message comes.", "Yangi xabar keladi."),
      l("phone", "I lost my phone. Please help me. Come to the market.", "Telefonimni yo'qotdim. Iltimos, yordam ber. Bozorga kel."),
    ],
    words: ["lose", "help", "market"],
    tests: "help",
    ask: t("What does the owner want?", "Telefon egasi nima xohlayapti?"),
    options: [
      { label: "Help, at the market", next: "call" },
      { label: "Money, at the police station", next: "call", wrong: true },
    ],
  },
  call: {
    place: "room",
    lines: [l("narrator", "The phone rings.", "Telefon jiringlaydi."), l("woman", "Hello? Do you have my phone?", "Allo? Telefonim sizdami?")],
    ask: t("Answer her.", "Javob bering."),
    build: { target: "Yes, I have it.", next: "meet" },
  },
  meet: {
    place: "room",
    lines: [l("woman", "Meet me at the market at six. Come alone.", "Soat oltida bozorda uchrash. Yolg'iz kel.")],
    hidden: true,
    words: ["market"],
    tests: "market",
    ask: t("Listen. Where and when?", "Tinglang. Qayerda va qachon?"),
    options: [
      { label: "At the market, at six", next: "market" },
      { label: "At the station, at ten", next: "market", wrong: true },
      { label: "At home, at six", next: "market", wrong: true },
    ],
  },
  market: {
    place: "market",
    lines: [
      l("narrator", "The market is busy, but the woman is not there.", "Bozor gavjum, lekin ayol yo'q."),
      l("man", "Buy an apple, and I will help you.", "Olma sotib ol, keyin yordam beraman."),
    ],
    words: ["buy", "help"],
    ask: t("Ask the price.", "Narxini so'rang."),
    build: { target: "How much is it?", next: "key" },
  },
  key: {
    place: "market",
    lines: [
      l("man", "One dollar. And this key is free.", "Bir dollar. Bu kalit esa tekin."),
      l("man", "Go to the station. Find the quiet room. Do not take the bus.", "Bekatga bor. Tinch xonani top. Avtobusga chiqma."),
    ],
    hidden: true,
    words: ["quiet"],
    tests: "quiet",
    ask: t("Listen carefully. Where do you go?", "Diqqat bilan tinglang. Qayerga borasiz?"),
    options: [
      { label: "To the quiet room at the station", next: "station", item: "key" },
      { label: "On the bus to the station", next: "trap", wrong: true, item: "key" },
    ],
  },
  trap: {
    place: "bus",
    lines: [
      l("narrator", "The bus doors close. It is the wrong bus!", "Avtobus eshiklari yopiladi. Bu boshqa avtobus!"),
      l("narrator", "Aziz runs back to the station. He is very late.", "Aziz bekatga yugurib qaytadi. U juda kechikdi."),
    ],
    words: ["late"],
    ask: t("Go on.", "Davom eting."),
    options: [{ label: "Find the quiet room", next: "station" }],
  },
  station: {
    place: "station",
    lines: [l("narrator", "The key opens a small box.", "Kalit kichik qutini ochadi."), l("narrator", "Inside there is a photo. It is a photo of Aziz!", "Ichida surat bor. Bu Azizning surati!")],
    ask: t("On the back: \"Do you remember me?\"", "Orqasida: \"Meni eslaysanmi?\""),
    options: [
      { label: "Open the letter", next: "truth", item: "photo" },
      { label: "Call the police", next: "safe" },
    ],
  },
  truth: {
    place: "box",
    lines: [
      l("woman", "You were five. You helped my father in Samarkand.", "Sen besh yoshda eding. Samarqandda otamga yordam berganding."),
      l("woman", "He left something for you. But someone else wants it too.", "U senga nimadir qoldirgan. Lekin uni boshqa birov ham xohlayapti."),
    ],
    ending: { id: "truth", title: t("The secret begins", "Sir boshlandi") },
  },
  safe: {
    place: "station",
    lines: [l("narrator", "The police come. The photo is not in the box now.", "Politsiya keladi. Surat endi qutida yo'q."), l("phone", "I told you. Do not call the police.", "Aytgandim. Politsiyaga qo'ng'iroq qilma.")],
    ending: { id: "safe", title: t("Safe, but the photo is gone", "Xavfsiz, lekin surat yo'qoldi") },
  },
  lost: {
    place: "door",
    lines: [l("man", "Then you will never know.", "Unda hech qachon bilmaysan."), l("narrator", "The man walks away into the night.", "Qariya tun qo'yniga kirib ketadi.")],
    ending: { id: "lost", title: t("The door stays closed", "Eshik yopiq qoldi") },
  },
};
