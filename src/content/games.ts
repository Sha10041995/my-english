import type { Level, Localized } from "@/types/domain";

/** One "which sounds right?" pair. The rule is never shown before the learner has answered. */
export interface PatternPair {
  good: string;
  bad: string;
  uz: string;
}

export interface GrammarPattern {
  /** matches an ERROR_RULES id when the learner's own mistakes should bring this pattern back */
  id: string;
  level: Level;
  /** revealed only after the learner has played the pairs */
  insight: Localized;
  pairs: PatternPair[];
}

const p = (good: string, bad: string, uz: string): PatternPair => ({ good, bad, uz });

/** Original content. Uzbek strings are drafts pending native-speaker review. */
export const PATTERNS: GrammarPattern[] = [
  {
    id: "to-be",
    level: "A0",
    insight: { en: "I am, he/she is, you/we/they are.", uz: "I bilan am, he/she bilan is, you/we/they bilan are keladi." },
    pairs: [p("I am happy.", "I is happy.", "Men xursandman."), p("She is a doctor.", "She are a doctor.", "U shifokor."), p("They are at home.", "They is at home.", "Ular uyda."), p("We are friends.", "We am friends.", "Biz do'stmiz.")],
  },
  {
    id: "third-person-s",
    level: "A1",
    insight: { en: "With he / she / it, the verb gets an -s.", uz: "he / she / it bo'lsa, fe'lga -s qo'shiladi." },
    pairs: [p("She goes to school.", "She go to school.", "U maktabga boradi."), p("He likes tea.", "He like tea.", "U choyni yoqtiradi."), p("My father works here.", "My father work here.", "Otam shu yerda ishlaydi."), p("It costs two dollars.", "It cost two dollars every day.", "Bu ikki dollar turadi.")],
  },
  {
    id: "article-a-an-vowel",
    level: "A1",
    insight: { en: "Before a vowel sound say \"an\", otherwise \"a\".", uz: "Unli tovush oldidan \"an\", boshqa holda \"a\"." },
    pairs: [p("I eat an apple.", "I eat a apple.", "Men olma yeyapman."), p("She has a book.", "She has an book.", "Unda kitob bor."), p("It is an old house.", "It is a old house.", "Bu eski uy."), p("He is a teacher.", "He is an teacher.", "U o'qituvchi.")],
  },
  {
    id: "have-years",
    level: "A1",
    insight: { en: "Age uses \"be\": I am 20 years old.", uz: "Yosh \"be\" bilan aytiladi: I am 20 years old." },
    pairs: [p("I am 20 years old.", "I have 20 years old.", "Men 20 yoshdaman."), p("My sister is ten.", "My sister has ten years.", "Singlim o'nda."), p("How old are you?", "How many years have you?", "Yoshingiz nechada?")],
  },
  {
    id: "did-past",
    level: "A2",
    insight: { en: "After did / didn't the verb stays in its base form.", uz: "did / didn't dan keyin fe'l asl holida qoladi." },
    pairs: [p("I didn't go yesterday.", "I didn't went yesterday.", "Kecha bormadim."), p("Did you see it?", "Did you saw it?", "Uni ko'rdingizmi?"), p("She didn't have time.", "She didn't had time.", "Uning vaqti yo'q edi."), p("We went home early.", "We goed home early.", "Uyga erta ketdik.")],
  },
  {
    id: "double-comparative",
    level: "A2",
    insight: { en: "\"-er\" already means \"more\": cheaper, not more cheaper.", uz: "\"-er\" ning o'zi \"more\" degani: cheaper, more cheaper emas." },
    pairs: [p("This bag is cheaper.", "This bag is more cheaper.", "Bu sumka arzonroq."), p("Today is better.", "Today is more better.", "Bugun yaxshiroq."), p("This book is more interesting.", "This book is interestinger.", "Bu kitob qiziqroq.")],
  },
  {
    id: "very-like",
    level: "A2",
    insight: { en: "\"very\" does not go before a verb: I really like it.", uz: "\"very\" fe'ldan oldin kelmaydi: I really like it." },
    pairs: [p("I really like music.", "I very like music.", "Musiqani juda yoqtiraman."), p("I like it very much.", "I very much like very it.", "Buni juda yoqtiraman."), p("She really wants to go.", "She very wants to go.", "U juda borishni xohlaydi.")],
  },
  {
    id: "depend-of",
    level: "B1",
    insight: { en: "Some verbs keep their own partner: depend on, listen to, wait for.", uz: "Ba'zi fe'llarning o'z \"jufti\" bor: depend on, listen to, wait for." },
    pairs: [p("It depends on the weather.", "It depends of the weather.", "Bu ob-havoga bog'liq."), p("I listen to music.", "I listen music.", "Musiqa tinglayman."), p("Please wait for me.", "Please wait me.", "Iltimos, meni kuting.")],
  },
  {
    id: "present-perfect",
    level: "B1",
    insight: { en: "Something that started before and is still true: have + V3, with since / for.", uz: "Oldin boshlanib hozir ham davom etsa: have + V3, since / for bilan." },
    pairs: [p("I have lived here for five years.", "I live here for five years.", "Bu yerda besh yildan beri yashayman."), p("She has known him since 2020.", "She knows him since 2020.", "U uni 2020-yildan beri biladi."), p("We have been friends for ages.", "We are friends for ages.", "Biz anchadan beri do'stmiz.")],
  },
  {
    id: "second-conditional",
    level: "B2",
    insight: { en: "Imagining: if + past, would + verb.", uz: "Xayoliy holat: if + o'tgan zamon, would + fe'l." },
    pairs: [p("If I had time, I would travel.", "If I would have time, I travel.", "Vaqtim bo'lsa, sayohat qilardim."), p("If she knew, she would tell us.", "If she would know, she will tell us.", "Bilganida aytardi."), p("I would buy it if it were cheaper.", "I will buy it if it was being cheaper.", "Arzonroq bo'lsa, olardim.")],
  },
];

/** A running story: one line is unlocked after every finished round, ending on a small cliffhanger. */
export const STORY: Localized[] = [
  { en: "Aziz finds a phone on the bus. The screen says: \"Don't call the police.\"", uz: "Aziz avtobusda telefon topib oladi. Ekranda: \"Politsiyaga qo'ng'iroq qilma\"." },
  { en: "The phone rings. A woman asks, \"Do you still have it?\"", uz: "Telefon jiringlaydi. Bir ayol so'raydi: \"U hali ham sendami?\"" },
  { en: "\"Meet me at the market at six,\" she says. \"Come alone.\"", uz: "\"Soat oltida bozorda uchrash, yolg'iz kel,\" deydi u." },
  { en: "At the market, an old man gives Aziz a key and walks away.", uz: "Bozorda bir qariya Azizga kalit berib, ketib qoladi." },
  { en: "The key opens a small box at the station. Inside is a photo of Aziz.", uz: "Kalit bekatdagi qutichani ochadi. Ichida Azizning surati." },
  { en: "On the back of the photo: \"You were here before. Remember?\"", uz: "Surat orqasida: \"Sen bu yerda bo'lgansan. Eslaysanmi?\"" },
  { en: "Aziz remembers a summer in Samarkand, and a promise he forgot.", uz: "Aziz Samarqanddagi yozni va unutgan va'dasini eslaydi." },
  { en: "The woman calls again. \"Your grandfather left something for you,\" she says.", uz: "Ayol yana qo'ng'iroq qiladi: \"Bobong senga nimadir qoldirgan\"." },
  { en: "It is not money. It is a notebook full of stories in English.", uz: "Bu pul emas. Bu inglizcha hikoyalar yozilgan daftar." },
  { en: "The last page is empty. \"Now you write it,\" says the note. To be continued…", uz: "Oxirgi sahifa bo'sh. \"Endi o'zing yoz\" deyilgan. Davomi bor…" },
];
