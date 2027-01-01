import type { Localized } from "@/types/domain";
import type { Line, StoryNode, Who } from "./story";

const l = (who: Who, en: string, uz: string): Line => ({ who, en, uz });
const t = (en: string, uz: string): Localized => ({ en, uz });

/** Chapter 2 (around A2). Original story; Uzbek strings are drafts pending native-speaker review. */
export const CHAPTER_2: Record<string, StoryNode> = {
  ticket: {
    place: "station",
    lines: [
      l("narrator", "The next morning, Aziz is at the station again.", "Ertasi tongda Aziz yana bekatda."),
      l("woman", "I am Malika. We must travel to Samarkand today.", "Men Malikaman. Bugun Samarqandga borishimiz kerak."),
      l("woman", "I have no money. Can you buy the tickets?", "Pulim yo'q. Chiptalarni sotib ola olasanmi?"),
    ],
    words: ["travel", "ticket"],
    ask: t("Ask for the tickets.", "Chipta so'rang."),
    build: { target: "Two tickets to Samarkand, please.", next: "price" },
  },
  price: {
    place: "station",
    lines: [l("man", "The fast train is too expensive for you. The slow train is cheap, but it has a long delay.", "Tez poyezd siz uchun juda qimmat. Sekin poyezd arzon, lekin u ancha kechikadi.")],
    hidden: true,
    words: ["expensive", "cheap", "delay"],
    tests: "delay",
    ask: t("Listen. What is the problem with the cheap train?", "Tinglang. Arzon poyezdning muammosi nima?"),
    options: [
      { label: "It is late", next: "choice" },
      { label: "It is very expensive", next: "choice", wrong: true },
    ],
  },
  choice: {
    place: "station",
    lines: [l("woman", "Someone is following us. We must decide now.", "Kimdir bizni kuzatyapti. Hozir qaror qilishimiz kerak.")],
    words: ["decide"],
    ask: t("Which train?", "Qaysi poyezd?"),
    options: [
      { label: "Borrow money and take the fast train", next: "fast" },
      { label: "Take the cheap, slow train", next: "slow" },
    ],
  },
  fast: {
    place: "train",
    lines: [l("narrator", "Aziz borrows money from a friend. The fast train leaves at once.", "Aziz do'stidan qarz oladi. Tez poyezd darhol jo'naydi."), l("man", "Excuse me. I think you have my notebook.", "Kechirasiz. Menimcha, daftarim sizda.")],
    words: ["borrow", "friend"],
    ask: t("You do not know this man. What do you say?", "Bu odamni tanimaysiz. Nima deysiz?"),
    options: [
      { label: "Sorry, I don't have a notebook.", next: "city" },
      { label: "Yes, here it is. Take it.", next: "robbed" },
    ],
  },
  slow: {
    place: "train",
    lines: [
      l("narrator", "The train is slow and quiet. Malika opens an old notebook.", "Poyezd sekin va tinch. Malika eski daftarni ochadi."),
      l("woman", "My father wrote: the answer is under the blue door, near the old school.", "Otam yozgan: javob eski maktab yonidagi ko'k eshik ostida."),
    ],
    words: ["quiet", "school"],
    ask: t("Where is the answer?", "Javob qayerda?"),
    options: [
      { label: "Under the blue door, near the school", next: "city" },
      { label: "Inside the red house, near the market", next: "city", wrong: true },
    ],
  },
  city: {
    place: "registan",
    lines: [l("narrator", "Samarkand is beautiful. Aziz remembers these blue walls.", "Samarqand go'zal. Aziz bu ko'k devorlarni eslaydi."), l("man", "You look lost. Can I help you?", "Adashganga o'xshaysiz. Yordam beraymi?")],
    words: ["remember", "help"],
    ask: t("Ask him the way.", "Undan yo'l so'rang."),
    build: { target: "Where is the old school?", next: "directions" },
  },
  directions: {
    place: "registan",
    lines: [l("man", "Go past the market and turn left. The school is closed, so use the back door.", "Bozordan o'tib, chapga buriling. Maktab yopiq, shuning uchun orqa eshikdan kiring.")],
    hidden: true,
    tests: "market",
    ask: t("Listen. How do you get in?", "Tinglang. Ichkariga qanday kirasiz?"),
    options: [
      { label: "Through the back door", next: "cellar" },
      { label: "Through the front door", next: "caught", wrong: true },
    ],
  },
  caught: {
    place: "door",
    lines: [l("man", "Stop! The school is closed. Why are you here?", "To'xtang! Maktab yopiq. Nega bu yerdasiz?"), l("narrator", "Malika smiles and explains. The guard lets them in.", "Malika jilmayib tushuntiradi. Qorovul ularni kiritadi.")],
    ask: t("Go on.", "Davom eting."),
    options: [{ label: "Go inside", next: "cellar" }],
  },
  cellar: {
    place: "library",
    lines: [l("narrator", "Under the floor there is a box full of letters.", "Pol ostida xatlarga to'la quti bor."), l("woman", "We can read them here, or we can run. I hear steps.", "Ularni shu yerda o'qishimiz yoki qochishimiz mumkin. Qadam tovushi eshityapman.")],
    ask: t("What now?", "Endi nima?"),
    options: [
      { label: "Take the letters and run", next: "escape" },
      { label: "Give the box to the museum", next: "museum" },
    ],
  },
  escape: {
    place: "registan",
    lines: [l("narrator", "They run into the night with the letters. One letter has a map.", "Ular xatlar bilan tunga qochadi. Bir xatda xarita bor."), l("woman", "My father's last story is not here. It is in his library.", "Otamning so'nggi hikoyasi bu yerda emas. U uning kutubxonasida.")],
    ending: { id: "c2-map", title: t("The map", "Xarita") },
  },
  museum: {
    place: "library",
    lines: [l("man", "These letters are very important. The museum will keep them safe.", "Bu xatlar juda muhim. Muzey ularni asraydi."), l("woman", "You were right. But I still want to find his last story.", "To'g'ri qilding. Lekin men baribir so'nggi hikoyasini topmoqchiman.")],
    ending: { id: "c2-museum", title: t("Safe in the museum", "Muzeyda omonat") },
  },
  robbed: {
    place: "train",
    lines: [l("narrator", "The man takes the notebook and leaves at the next stop.", "Odam daftarni olib, keyingi bekatda tushib qoladi."), l("woman", "Why did you give it to him?", "Nega unga berding?")],
    ending: { id: "c2-robbed", title: t("The notebook is gone", "Daftar ketdi") },
  },
};

/** Chapter 3 (around B1). */
export const CHAPTER_3: Record<string, StoryNode> = {
  library: {
    place: "library",
    lines: [
      l("narrator", "The library is dusty. Nobody has opened it for years.", "Kutubxonani chang bosgan. Uni yillar davomida hech kim ochmagan."),
      l("woman", "Although my father was a teacher, he always wanted to be a writer.", "Otam o'qituvchi bo'lsa ham, doim yozuvchi bo'lishni xohlagan."),
    ],
    words: ["although", "book"],
    tests: "although",
    ask: t("What did her father want?", "Uning otasi nimani xohlagan?"),
    options: [
      { label: "To be a writer", next: "clue" },
      { label: "To stop teaching children", next: "clue", wrong: true },
    ],
  },
  clue: {
    place: "library",
    lines: [l("woman", "He wrote: if you want the last page, ask the person who taught you to read.", "U yozgan: so'nggi sahifani xohlasang, senga o'qishni o'rgatgan odamdan so'ra.")],
    hidden: true,
    words: ["remember"],
    tests: "remember",
    ask: t("Listen. Who has the last page?", "Tinglang. So'nggi sahifa kimda?"),
    options: [
      { label: "The person who taught her to read", next: "teacher" },
      { label: "The person who sold him books", next: "teacher", wrong: true },
    ],
  },
  teacher: {
    place: "door",
    lines: [l("narrator", "An old woman opens the door. She was Malika's first teacher.", "Keksa ayol eshikni ochadi. U Malikaning birinchi o'qituvchisi."), l("woman", "I have been waiting for you for ten years.", "Seni o'n yildan beri kutyapman.")],
    words: ["look-forward-to"],
    ask: t("Ask politely.", "Muloyimlik bilan so'rang."),
    build: { target: "Could you help us, please?", next: "test" },
  },
  test: {
    place: "room",
    lines: [l("woman", "I will give you the page. However, first tell me why you want it.", "Sahifani beraman. Biroq avval nega kerakligini aytinglar.")],
    words: ["however"],
    tests: "however",
    ask: t("Answer honestly.", "Rostini ayting."),
    options: [
      { label: "Because his story should be finished.", next: "page" },
      { label: "Because it can make us rich.", next: "refused" },
    ],
  },
  page: {
    place: "box",
    lines: [l("narrator", "The page is empty. There is only one sentence at the top.", "Sahifa bo'sh. Faqat tepasida bitta gap bor."), l("man", "The end of my story depends on the person who reads it.", "Hikoyamning oxiri uni o'qiyotgan odamga bog'liq.")],
    words: ["depend-on"],
    tests: "depend-on",
    ask: t("What does it mean?", "Bu nimani anglatadi?"),
    options: [
      { label: "The reader must finish the story", next: "write" },
      { label: "The story was stolen", next: "write", wrong: true },
    ],
  },
  write: {
    place: "room",
    lines: [l("woman", "You found it. Now you write the first line.", "Sen topding. Endi birinchi qatorni sen yoz.")],
    ask: t("Write the first line.", "Birinchi qatorni yozing."),
    build: { target: "One night, I found a phone on the bus.", next: "decide" },
  },
  decide: {
    place: "registan",
    lines: [l("woman", "A company wants to buy the story. What should we do?", "Bir kompaniya hikoyani sotib olmoqchi. Nima qilamiz?")],
    words: ["decide"],
    ask: t("Decide the ending.", "Yakunni tanlang."),
    options: [
      { label: "Share it free, so every child can read it", next: "shared" },
      { label: "Sell it and open a small school", next: "school" },
    ],
  },
  shared: {
    place: "registan",
    lines: [l("narrator", "Children all over the country read the story. Some of them start writing their own.", "Butun mamlakat bolalari hikoyani o'qiydi. Ba'zilari o'z hikoyasini yoza boshlaydi.")],
    ending: { id: "c3-shared", title: t("A story for everyone", "Hamma uchun hikoya") },
  },
  school: {
    place: "library",
    lines: [l("woman", "The school opens in spring. Your first lesson is on Monday.", "Maktab bahorda ochiladi. Birinchi darsing dushanba kuni."), l("aziz", "I am looking forward to it.", "Intiqlik bilan kutyapman.")],
    words: ["look-forward-to"],
    ending: { id: "c3-school", title: t("The little school", "Kichik maktab") },
  },
  refused: {
    place: "door",
    lines: [l("woman", "Then you have not understood him. Come back when you do.", "Unda sen uni tushunmabsan. Tushunganingda qayt.")],
    ending: { id: "c3-refused", title: t("Not yet", "Hali emas") },
  },
};
