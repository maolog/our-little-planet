import type { NavMessages } from "./nav.zh-CN";

/** Top nav + lock screen + demo badge (English) */
export const en: Record<keyof NavMessages, string> = {
  // Tabs
  "nav.tab.home": "Home",
  "nav.tab.journal": "Journal",
  "nav.tab.album": "Album",
  "nav.tab.quotes": "Quotes",
  "nav.tab.letters": "Letters",
  "nav.tab.timeline": "Milestones",
  "nav.tab.screenings": "Screenings",
  "nav.more": "More",
  "nav.writeCta": "Write",
  "nav.backToWrite": "Back to the writing desk",
  "nav.lockAria": "{name}'s private entrance",
  "nav.prev": "Previous",
  "nav.next": "Next",
  "nav.lockTitle": "{name}'s private journal: enter the password",

  // Palette / theme toggles
  "nav.palette.label": "Switch color theme",
  "nav.palette.rose": "Rose Cream",
  "nav.palette.sakura": "Sakura",
  "nav.palette.lavender": "Lavender",
  "nav.palette.peach": "Peach",
  "nav.theme.toLight": "Switch to light mode",
  "nav.theme.toDark": "Switch to dark mode",

  // Lock form
  "lock.title.opened": "The clasp popped open!",
  "lock.title.closed": "The clasp is still shut",
  "lock.sub.opened": "Opening the cover…",
  "lock.sub.closed":
    "Most of this journal needs a sign-in — enter your username and password to come in",
  "lock.placeholder": "Hmm… which day was it again",
  "lock.username": "Username",
  "lock.username.aria": "Username",
  "lock.aria": "Unlock password",
  "lock.error.wrong": "That doesn't look right — try again?",
  "lock.error.network": "The network took a nap — try again?",
  "lock.cta.opened": "Opening!",
  "lock.cta.busy": "Unlocking…",
  "lock.cta.closed": "Undo the clasp",
  "lock.guest": "Just looking around (guest mode)",
  "lock.psst": "psst. if you forgot, ask the other one",
  "lock.demoHint": "Demo site: Marshall / 1121 · Evelyn / 0428 (you'll be asked to change the password after login)",
  "lock.close": "Close the book",
  "lock.closing": "Closing…",
  "lock.guest.title": "“{section}” is just for the two of you",
  "lock.guest.sub": "These memories are just for the two of us. If you have an account, come on in",
  "lock.guest.cta": "Sign in",
  "lock.book.title": "Our story",
  "lock.book.openMsg": "Opened — it's all here",
  "lock.book.closeMsg": "Close the book, write again tomorrow",
  "lock.book.coverUs": "Our",
  "lock.book.coverJournal": "shared journal",

  // Hidden writing desk form (/desk)
  "desk.title": "This door leads to the writing desk",
  "desk.sub": "Enter your username and password to open the door",
  "desk.username": "Username",
  "desk.placeholder": "Hmm… that secret phrase",
  "desk.aria": "Password",
  "desk.remember": "This device is mine (no need to type it for 30 days)",
  "desk.cta": "That's me — open up",
  "desk.busy": "Opening the door…",
  "desk.error.wrong": "That doesn't look right — try again?",
  "desk.error.network": "The network took a nap — try again?",
  "desk.psst": "psst. two keys, one for each",
  "desk.demoHint": "Demo site: Marshall / 1121 · Evelyn / 0428 (you'll be asked to change the password after login)",

  // Demo badge
  "demo.title": "This is a public demo 🌱",
  "demo.body1":
    "Everything in this journal is sample content. Whatever you write or upload is just a demo: content resets every {n} minutes, and uploaded photos / videos / voice notes are swapped with built-in samples — nothing is really saved.",
  "demo.body2": "Feel free to play: unlock, write, stamp, reply, crack the easter eggs.",
  "demo.acctAdmin": "Admin (him)",
  "demo.acctMember": "Member (her)",
  "demo.pillOpen": "Demo · collapse",
  "demo.pillClosed": "Demo · logins here",
};
