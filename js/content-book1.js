/* ==========================================================================
   CONTENT FOR BOOK 1: Field Operations for Sub-Adult Units
   ==========================================================================
   Every word the player reads lives in this file. The game code never holds
   wording. To change a line, change it here, save, and reload the page.

   HOW TO EDIT (plain rules)
   - Keep the straight quote marks " and ' (not curly ones).
   - No exclamation points. No long dashes. Hyphens inside words are fine.
   - Words in {CURLY CAPS} are slots: {ITEM} {NUMBER} {PLACE} {FOOD}
     {ANIMAL} {REASON}. The game puts the player's pick there.
   - POOLS (the lists the player picks from): only ADD new entries at the END
     of a list. Do not reorder or delete, because shared links store each pick
     as its position in the list. If an entry must go, replace its words with
     a different entry instead of deleting it.
   - Misfiled Items is shown as "occasions": each drawer has a plain "name"
     shown from the start and a funny "label" stamped on when filed. The
     dealing rules (one of "exclusive" per board, no shared key words) are
     set in the misfiled section below.
   - Field Copy opens on Copy 1; going back costs a short wait and one of
     the "backComments" (keep at least eight; they rotate).
   - After any change, run the checkers (see README.md):
       node tools/check_content.js
       node tools/memo_matrix.js     (then skim tools/out/memo_matrix.txt)
       node tools/check_drawers.js

   A second book is added by copying this file to content-book2.js, changing
   the words, and pointing index.html at the new file. No code changes.
   ========================================================================== */
window.BUREAU_CONTENT = {

  /* ---------------------------------------------------------------- book */
  book: {
    id: "book1",
    title: "Field Operations for Sub-Adult Units",
    author: "Paul Lohr",
    webAddress: "paultlohr.github.io/bureau-in-tray",            // as printed (card, In Tray, pictures)
    siteUrl: "https://paultlohr.github.io/bureau-in-tray/",      // the game's public address (links, previews)
    storeUrl: "https://www.amazon.com/dp/B0HQFKRFWG",            // the book's store page (plain link, opened by a tap)
    cover: "assets/cover-book1.jpg",
    promo: "These forms accompany the field manual Field Operations for Sub-Adult Units, by Paul Lohr.",
    cardFooter: "From Field Operations for Sub-Adult Units, by Paul Lohr",
    satire: "Satire. Not affiliated with any government agency."
  },

  /* ------------------------------------------------------------- in tray */
  tray: {
    kicker: "Sub-Adult Units",
    title: "The In Tray",
    subtitle: "Paperwork about raising small children. The Bureau calls them Units.",
    welcome: "Three items await processing. Start at the top. The Bureau will not check.",
    suggest: "Suggested order: top to bottom. Any order is accepted.",
    startTop: "Start at the top",
    soundOn: "Sound: On",
    soundOff: "Sound: Off",
    open: "Open",
    filed: "Filed",
    rows: {
      fieldcopy: { title: "Inspection of Field Copy", line: "Two copies of one form. They matched when issued." },
      misfiled:  { title: "Misfiled Items", line: "Sixteen items from four occasions. Nobody wrote down which." },
      memo:      { title: "The Memo", line: "The Bureau requires seven (7) items. It will not say why." }
    },
    allFiledLine: "All three items are filed. A memo has arrived.",
    rowNo: { misfiled: "Occasion audit", memo: "Sealed memo" },
    newBatchNote: "Process another batch: new forms, new occasions, a new memo.",
    readClosing: "Read the memo",
    newBatch: "Process another batch",
    batchLabel: "Batch no.",
    /* the still pictures (tools/make_pictures.js) */
    previewLine1: "Three forms await processing.",
    previewLine2: "The Bureau requires seven (7) items.",
    previewLine3: "It will not say why.",
    promoScan: "Point a phone camera at the square, or type the address below.",
    promoFree: "Free. No sign-up. No typing."
  },

  /* ------------------------------------------------------ shared buttons */
  ui: {
    inTray: "In Tray",
    undo: "Undo",
    hint: "Hint",
    hintAgain: "Tap again for a hint",
    nothingToUndo: "Nothing to undo. The Bureau keeps a clean desk.",
    next: "Next item",
    backToTray: "Back to the In Tray",
    dd1Name: "DD-1, the office cat",
    fieldManual: "See the field manual"
  },

  /* ---------------------------------------------------- DD-1 reactions */
  /* DD-1 never speaks. These describe what it does. */
  dd1: [
    "DD-1 blinks, slowly. This is a review.",
    "DD-1 has turned to face the wall.",
    "DD-1 pushes a paper clip one inch toward the edge of the desk.",
    "DD-1 grooms one ear. It is unrelated.",
    "DD-1's eyes dim to half. It is listening to the printer.",
    "DD-1 looks at you, then at the stamp, then at you.",
    "DD-1 has decided this is its chair.",
    "DD-1 does not have a comment. DD-1 never has a comment.",
    "DD-1's ears click twice. Something has been noted.",
    "DD-1 sits on the form. The form is now pending."
  ],

  /* ===================================================================
     PUZZLE: INSPECTION OF FIELD COPY
     Each form has nine fields. Every field has an original value (Copy 1)
     and a field value (Copy 2) with its joke. Per play the game picks five
     fields to differ and two more to match, so seven lines are shown.
     =================================================================== */
  fieldcopy: {
    title: "Inspection of Field Copy",
    /* The form opens on Copy 1 (the original). Nothing on it can be tapped.
       "Inspect Copy 2" goes to the field copy at once. Going back to Copy 1
       is a request to Records: a short wait (3 s, then 4 s, then 5 s), three
       small stamps and one of the backComments below. */
    copy1Msg: "This is the original, as issued. Read it. Then inspect the field copy.",
    copy1Again: "Copy 1, as issued. It has not changed. Inspect Copy 2 when ready.",
    instruction: "Tap each line that changed. Five lines do not match Copy 1.",
    flipLabel: "Which copy is showing",
    copy1Tab: "Copy 1",
    copy1Sub: "Original",
    copy1Request: "Request it",
    copy1RequestLabel: "Request Copy 1",
    copy2Tab: "Copy 2",
    inspect: "Inspect Copy 2",
    copy1Head: "Copy 1 · Original",
    copy1Note: "As issued. Nothing to mark here.",
    copy2Head: "Copy 2 · Field copy",
    copy2Note: "Tap each line that changed.",
    nowCopy2: "Now showing Copy 2, the field copy. Tap each line that changed.",
    counter: "{N} of {T} found",
    foundSr: "Marked as changed.",
    was: "Was:",
    solvedMsg: "Inspection complete. The form has been stamped.",
    copy1Said: "Copy 1 said:",
    stamp: "INSPECTED",
    hint: "The Bureau suggests looking at the {LABEL} line. Closely.",
    /* the wait for Copy 1 */
    waitTitle: "Requisition filed",
    waitLine: "Retrieving Copy 1 from Records.",
    waitSr: "Copy 1 requested. Records will have it shortly.",
    waitDone: "Copy 1 is showing.",
    waitStamps: ["RECEIVED", "APPROVED", "RELEASED"],
    neverMind: "Never mind",
    cancelled: "Request withdrawn. Copy 2 stays on the desk.",
    /* one per request; they rotate and the same one never shows twice in a row */
    backComments: [
      "Copy 1 has been requested. Records is walking it over.",
      "Copy 1 is being retrieved. Records would like to know why.",
      "Records has located Copy 1. It was under Copy 2.",
      "Your request has been stamped, initialed and stamped again.",
      "Copy 1 is on its way. It is taking the stairs.",
      "Records reports Copy 1 was just here. It is being brought back.",
      "The request has been noted. The Bureau is not keeping count. It is keeping count.",
      "Copy 1 is coming. DD-1 is sitting on it. Negotiations are under way.",
      "Records asks that Copy 1 be returned in the condition it was issued.",
      "Copy 1 has been signed out. Please initial here, and here."
    ],
    matchLines: [
      "This line matches. The Bureau is relieved, briefly.",
      "This line matches Copy 1. The Bureau is as surprised as anyone.",
      "No change here. This line was filled in carefully, by someone.",
      "This line matches. It may be the only one.",
      "Same as Copy 1. The Bureau has initialed it."
    ],
    forms: [
      {
        id: "leaving",
        no: "FORM 31-D",
        title: "Leaving the house",
        ending: "Five discrepancies found. All five are accurate. Copy 1 has been withdrawn for being unrealistic.",
        fields: [
          { label: "Destination", orig: "Grocery store", field: "The park, by request", joke: "The destination was amended at the front door." },
          { label: "Departure", orig: "8:00 AM", field: "8:47 AM", joke: "Departure occurred. Eventually." },
          { label: "Units", orig: "2", field: "2, and a dinosaur", joke: "The dinosaur has been counted. It insisted." },
          { label: "Shoes on", orig: "4", field: "3, and one in hand", joke: "One shoe is being carried, for later." },
          { label: "Jacket", orig: "Worn", field: "Carried by Operator", joke: "The jacket is going on the trip. It is not going on the Unit." },
          { label: "Bathroom", orig: "Visited", field: "Declined, for now", joke: "The Bureau has noted the words 'for now'." },
          { label: "Snacks packed", orig: "2", field: "2, eaten in the driveway", joke: "The snacks have left. The car has not." },
          { label: "Hair", orig: "Brushed", field: "Brushed on one side", joke: "The other side has been scheduled." },
          { label: "Signed", orig: "Citizen-Parent", field: "A drawing of a horse", joke: "The signature has been accepted. It is a good horse." }
        ]
      },
      {
        id: "bedtime",
        no: "FORM 19-N",
        title: "Bedtime checklist",
        ending: "Five discrepancies found. Copy 1 was accurate until 7:29 PM. It has been kept for reference.",
        fields: [
          { label: "Lights out", orig: "7:30 PM", field: "7:30, 8:10 and 8:45 PM", joke: "Lights out occurred three times. Each one was final." },
          { label: "Teeth", orig: "Brushed", field: "The front ones", joke: "The back teeth have been informed." },
          { label: "Pajamas", orig: "On", field: "On, inside out", joke: "The Unit reports that the inside was worn out." },
          { label: "Stories read", orig: "1", field: "1, four times", joke: "One story was read. It was read four times. The count stands." },
          { label: "Water", orig: "1 glass", field: "1 glass, 2 refills", joke: "The glass is full again. Nobody saw it happen." },
          { label: "Stuffed animals", orig: "1", field: "14, in a set order", joke: "The order was checked. It was wrong. It has been corrected." },
          { label: "Night-light", orig: "On", field: "On, plus the hall light", joke: "Two lights are on. The Unit can see everything it needs to." },
          { label: "Door", orig: "Closed", field: "Open a little. No, more.", joke: "The door has been adjusted to the Unit's specification." },
          { label: "Unit status", orig: "Asleep", field: "Asking about owls", joke: "The question has been answered. A second question has been filed." }
        ]
      },
      {
        id: "lunch",
        no: "FORM 22-L",
        title: "Lunch inspection",
        ending: "Five discrepancies found. Copy 2 is the lunch that happened. Copy 1 has been sent back to the kitchen.",
        fields: [
          { label: "Sandwich", orig: "Whole", field: "One bite, from the middle", joke: "The bite was taken from the center. The Bureau does not know how." },
          { label: "Crusts", orig: "Removed", field: "Returned, separately", joke: "The crusts have come home. They have been everywhere." },
          { label: "Apple slices", orig: "6", field: "6, slightly browner", joke: "They have seen the cafeteria." },
          { label: "Juice box", orig: "Full", field: "Full, straw missing", joke: "The straw has been reported. It is somewhere in the building." },
          { label: "Cookie", orig: "1", field: "0, and some crumbs", joke: "The crumbs are being held as evidence." },
          { label: "Napkin note", orig: "Have a good day", field: "Read aloud to the table", joke: "The note was shared with the table. The table also had a good day." },
          { label: "Carrot sticks", orig: "5", field: "5, and 1 from a friend", joke: "A trade has occurred. The terms are sealed." },
          { label: "Lunchbox", orig: "Empty", field: "Contains a rock", joke: "The rock was not packed. The rock is now in the system." },
          { label: "Ice pack", orig: "Cold", field: "Warm, and somehow sticky", joke: "The ice pack did its best." }
        ]
      }
    ]
  },

  /* ===================================================================
     PUZZLE: MISFILED ITEMS (shown to the player as "occasions")
     Eight occasions, six candidate items each. Per play four occasions and
     four items from each are dealt. The four slots at the top show each
     occasion's plain "name" from the start; filing a right four stamps the
     full "label" onto its slot, and the "line" goes in the message strip.
     (Inside the code an occasion is still called a drawer; ids stay.)
     "alt" lists OTHER occasions an item could plausibly belong to (the red
     herrings). Dealing rules (js/engine.js): at most one occasion from
     "exclusive" per board; no two tiles from different occasions share a
     key word (worked out from the items, ignoring "ignoreWords"); exactly
     one grouping; every occasion has a tile that fits nowhere else, which
     is the only kind of tile the Hint and "Show me one" ever point at.
     tools/check_drawers.js proves all of it for every seed and prints the
     key-word list.
     =================================================================== */
  misfiled: {
    title: "Misfiled Items",
    instruction: "Sixteen items, four occasions. Tap the four that belong to one occasion. Then File.",
    fourAlready: "Four are already chosen. Tap one again to put it back.",
    occasionsLabel: "The four occasions",
    solvedMsg: "All four occasions are filed.",
    solvedLabel: "Occasion audit, complete",
    fileButton: "File",
    stamp: "FILED",
    /* Hint, step 1 (names an occasion), then step 2 (one item that fits only that occasion) */
    hintOccasion: "Start with {OCC}. Four items on this desk belong to it.",
    hint: "The Bureau suggests {TILE}. It fits only {OCC}.",
    /* first visit only, until the first set is filed: never a blocking tutorial */
    slotOpen: "{OCC}: four items on this desk belong to it. Not filed yet.",
    showOne: "Show me one",
    showOneMsg: "The Bureau has started one: {OCC}. Find the fourth.",
    threeRight: [
      "Three of these belong to one occasion. The fourth is under review.",
      "Three of these share an occasion. The fourth has been referred elsewhere.",
      "Three of these were on the same occasion. The fourth was only visiting."
    ],
    wrong: [
      "These four were never on the same occasion. Try four from one.",
      "A reasonable grouping. Not one occasion, though. Try four from one.",
      "These four have never met. Try four from one occasion.",
      "The Bureau sees what you mean. The occasions do not. Try four from one."
    ],
    endings: [
      "Sixteen items filed. One drawer will not close all the way.",
      "Sixteen items filed. The Bureau has labeled the labels.",
      "All four occasions are filed. Something is still in a pocket somewhere."
    ],
    /* at most one of these per board (each can hold a leaf, a rock, a stick) */
    exclusive: ["pocket", "hand", "park"],
    /* small words that never make two items look alike */
    ignoreWords: ["a", "an", "the", "in", "of", "is", "it", "we", "i", "to", "on", "at", "and", "for", "that", "this", "what", "are", "can", "one", "two", "three", "more", "other", "after"],
    drawers: [
      { id: "pocket", name: "Laundry day", label: "Found in a pocket, after the wash", line: "The load has been inspected. It was mostly pocket.",
        items: [ { t: "A rock", alt: ["park"] }, { t: "Crayon" }, { t: "Two stickers" }, { t: "Tissue, in pieces" }, { t: "An acorn", alt: ["park"] }, { t: "Bottle cap" } ] },
      { id: "lights", name: "Bedtime", label: "Requested after lights out", line: "Each request is reasonable. There will be a fifth.",
        items: [ { t: "I need water", alt: ["car"] }, { t: "One more hug" }, { t: "Shark questions", alt: ["car"] }, { t: "Bathroom", alt: ["car"] }, { t: "The hall light" }, { t: "The other pillow" } ] },
      { id: "threat", name: "Known hazards", label: "Classified by the Unit as a threat", line: "Each threat has been reviewed. The Bureau has moved its chair back.",
        items: [ { t: "The bath drain" }, { t: "Haircut" }, { t: "A sock seam", alt: ["outfit"] }, { t: "Shirt tag" }, { t: "The vacuum" }, { t: "The blender" } ] },
      { id: "dinner", name: "Dinner", label: "Accepted by the Unit as dinner", line: "Dinner has been served. Most of it was beige.",
        items: [ { t: "Plain noodles" }, { t: "A grape, in quarters", alt: ["pocket"] }, { t: "Half a cracker", alt: ["pocket", "hand"] }, { t: "Toast, in triangles" }, { t: "Three peas" }, { t: "The bread part" } ] },
      { id: "car", name: "The car", label: "Said in the car, at minute one", line: "All four were said before the end of the driveway.",
        items: [ { t: "Are we there yet" }, { t: "I need the bathroom", alt: ["lights"] }, { t: "Hungry", alt: ["lights"] }, { t: "Is this the way" }, { t: "What is that cow doing" }, { t: "Can we go home" } ] },
      { id: "outfit", name: "Getting dressed", label: "Worn to breakfast, on purpose", line: "The outfit was approved by the Unit. The Bureau was not consulted.",
        items: [ { t: "Rain boots" }, { t: "A cape" }, { t: "Swim goggles" }, { t: "A paper crown" }, { t: "One sock", alt: ["pocket", "hand"] }, { t: "Shirt, inside out" } ] },
      { id: "hand", name: "Errands", label: "Handed to the Operator, to hold", line: "The Operator is holding all of it. Nobody asked the Operator.",
        items: [ { t: "A wet leaf", alt: ["park"] }, { t: "Banana peel" }, { t: "Half a sandwich", alt: ["dinner"] }, { t: "A used straw" }, { t: "One shoe", alt: ["outfit"] }, { t: "Tiny rock", alt: ["pocket", "park"] } ] },
      { id: "park", name: "The park", label: "Carried home from the park", line: "The park has been notified. The park does not want any of it back.",
        items: [ { t: "Stick", alt: ["hand"] }, { t: "A pine cone" }, { t: "Feather", alt: ["hand", "pocket"] }, { t: "Sand, in a shoe", alt: ["outfit"] }, { t: "A dandelion", alt: ["hand"] }, { t: "A bigger stick" } ] }
    ]
  },

  /* ===================================================================
     PUZZLE: THE MEMO (blind)
     The player picks seven items without seeing the memo. All three memos
     use the same six pools, so the questions never give the memo away.
     The seventh pick ("How this ends") chooses one of six endings.
     =================================================================== */
  memo: {
    title: "The Memo",
    introTitle: "The Bureau requires seven (7) items.",
    introLines: [
      "It will not say why.",
      "Pick one item from each list. There is no right answer: every item is accepted. You will not see the memo until it is finished.",
      "Better with two. One reads the requests aloud. The other picks."
    ],
    begin: "Begin",
    itemOf: "Item {N} of {T}",
    showOthers: "Show me others",
    back: "Back",
    revealKicker: "Memo, as drafted",
    rulingLabel: "Ruling",
    tapToContinue: "Show the rest",
    seeCard: "See the card",
    redraft: "Redraft this memo, now that you have seen it",
    saveCard: "Save the card",
    share: "Share...",
    postFacebook: "Post to Facebook",
    more: "More",
    copyLink: "Copy link",
    cardHeading: "The card",
    cardBlind: "Words in red were chosen without seeing the memo.",
    cardIssued: "Blank memos issued at",
    bookLine: "This memo comes from Field Operations for Sub-Adult Units.",
    hollisFrom: "FROM: Agent Hollis",
    hollisAfter: [
      "The Bureau has entered \"{REASON}\" into the permanent record. It has been underlined twice.",
      "The Bureau has kept a copy. It has filed {ITEM} under Evidence.",
      "Noted: \"{REASON}.\" The Bureau has heard this one before, at this desk."
    ],
    draftAnother: "Draft another memo",
    landingTop: "The words in red were picked without seeing the memo. The Bureau did the rest.",
    landingNote: "The Field Office chose the words in red without seeing the memo. A blank one has been issued to you. Seven (7) items. No typing.",
    hollisPaperAlt: "Agent Hollis, handing over a memo",
    previewBlind: "Seven words, picked without seeing the memo.",
    /* the small pages that give a posted link its own preview (tools/build_share_pages.js) */
    sharePage: {
      title: "\"{REASON}\" · {RE}",
      description: "Ruling: {STAMP}. A Field Office picked seven words without seeing the memo. The Bureau did the rest. Blank memos are issued free.",
      imageAlt: "A Bureau memo card. The Unit's stated reason: {REASON}. Stamped {STAMP}.",
      opening: "The memo is being retrieved.",
      openLink: "Open it"
    },
    linkCopied: "Link copied. It opens on this exact memo.",
    linkManual: "Press and hold the link to copy it.",
    pressHold: "Press and hold the picture to save it.",
    /* the one confirmation after Save the card / Share (shown under the buttons) */
    savedDownload: "The card has been filed in your downloads.",
    savedShared: "The card has been handed to your phone. Where it goes next is up to you.",
    savedShown: "The card was shown for saving. If it was saved, it is in your photos. The Bureau has not checked.",
    openInBrowser: "If saving does not work, open this page in your phone's browser from the ... menu.",
    close: "Close",
    shareKicker: "A memo from another Field Office",
    draftOwn: "Draft your own",
    seeTray: "See the In Tray",
    cardReason: "The Unit's stated reason",

    /* The seven requests, in order. "key" matches a pool below. */
    requests: [
      { key: "ITEM",   label: "What a child must bring", note: "The Bureau will not say where." },
      { key: "NUMBER", label: "A number", note: "Large numbers are expected." },
      { key: "PLACE",  label: "A place to hide", note: "Indoors. The Bureau has checked." },
      { key: "FOOD",   label: "A small food", note: "Partly eaten is acceptable." },
      { key: "ANIMAL", label: "An animal", note: "The Bureau has no preference." },
      { key: "REASON", label: "A reason a child gives", note: "It will be accepted. That is the problem." },
      { key: "ENDING", label: "How this ends", note: "Pick one. You will find out what it means." }
    ],

    /* ---------- POOLS (add new entries at the END only) ---------- */
    pools: {
      /* noun phrase with its own small word in front; lower case.
         icon = the small picture used on the card. */
      ITEM: [
        { t: "both shoes", icon: "shoe" },
        { t: "the rain boots", icon: "shoe" },
        { t: "the left shoe", icon: "shoe" },
        { t: "the shoes that light up", icon: "shoe" },
        { t: "the blue cup", icon: "cup" },
        { t: "the cup with the lid", icon: "cup" },
        { t: "a cup of water, for later", icon: "cup" },
        { t: "the blanket", icon: "blanket" },
        { t: "the small blanket", icon: "blanket" },
        { t: "the blanket with the satin corner", icon: "blanket" },
        { t: "a blanket for the bear", icon: "blanket" },
        { t: "a dinosaur", icon: "dinosaur" },
        { t: "the green dinosaur", icon: "dinosaur" },
        { t: "two dinosaurs, who are married", icon: "dinosaur" },
        { t: "the dinosaur that roars", icon: "dinosaur" },
        { t: "a rock from yesterday", icon: "rock" },
        { t: "the smooth rock", icon: "rock" },
        { t: "a rock that looks like a potato", icon: "rock" },
        { t: "three rocks of equal importance", icon: "rock" },
        { t: "the library book", icon: "book" },
        { t: "the book about trucks", icon: "book" },
        { t: "a book with no cover", icon: "book" },
        { t: "the bear", icon: "bear" },
        { t: "a bear named Pancakes", icon: "bear" },
        { t: "the tiny bear", icon: "bear" },
        { t: "the bear's smaller bear", icon: "bear" },
        { t: "a paper crown", icon: "crown" },
        { t: "the birthday crown", icon: "crown" },
        { t: "the gold crown", icon: "crown" },
        { t: "the backpack", icon: "backpack" },
        { t: "the backpack with nothing in it", icon: "backpack" },
        { t: "the empty lunchbox", icon: "backpack" },
        { t: "the ball", icon: "ball" },
        { t: "the bouncy ball", icon: "ball" },
        { t: "a ball that does not bounce", icon: "ball" },
        { t: "the purple crayon", icon: "crayon" },
        { t: "a drawing for the mail carrier", icon: "crayon" },
        { t: "every crayon", icon: "crayon" },
        { t: "one sock", icon: "sock" },
        { t: "the sock puppet", icon: "sock" }
      ],
      /* always more than one; the word, then the figure in brackets */
      NUMBER: [
        { t: "forty-one (41)", n: 41 }, { t: "one thousand one (1,001)", n: 1001 }, { t: "eighty-seven (87)", n: 87 }, { t: "one hundred forty-one (141)", n: 141 },
        { t: "two hundred thirty-one (231)", n: 231 }, { t: "forty-three (43)", n: 43 }, { t: "three hundred twelve (312)", n: 312 }, { t: "four hundred seventeen (417)", n: 417 },
        { t: "eleven (11)", n: 11 }, { t: "twelve (12)", n: 12 }, { t: "thirteen (13)", n: 13 }, { t: "fourteen (14)", n: 14 },
        { t: "fifteen (15)", n: 15 }, { t: "seventeen (17)", n: 17 }, { t: "twenty-two (22)", n: 22 }, { t: "twenty-six (26)", n: 26 },
        { t: "thirty (30)", n: 30 }, { t: "thirty-one (31)", n: 31 }, { t: "forty (40)", n: 40 }, { t: "forty-four (44)", n: 44 },
        { t: "fifty (50)", n: 50 }, { t: "sixty (60)", n: 60 }, { t: "seventy-five (75)", n: 75 }, { t: "ninety-nine (99)", n: 99 },
        { t: "one hundred (100)", n: 100 }, { t: "one hundred six (106)", n: 106 }, { t: "one hundred twelve (112)", n: 112 },
        { t: "two hundred (200)", n: 200 }, { t: "three hundred (300)", n: 300 }, { t: "four hundred (400)", n: 400 },
        { t: "five hundred (500)", n: 500 }, { t: "six hundred twelve (612)", n: 612 }, { t: "eight hundred (800)", n: 800 },
        { t: "one thousand (1,000)", n: 1000 },
        { t: "nine hundred ninety-nine (999)", n: 999 }, { t: "sixteen (16)", n: 16 }, { t: "eighteen (18)", n: 18 }, { t: "seventy-seven (77)", n: 77 },
        { t: "thirty-three (33)", n: 33 }, { t: "seventy (70)", n: 70 }
      ],
      /* a place inside the home, starting with a small word like "under" */
      PLACE: [
        { t: "under the kitchen table" }, { t: "behind the curtain" }, { t: "inside a blanket fort" },
        { t: "in the basket of clean laundry" }, { t: "on the bottom stair" }, { t: "under the coats by the door" },
        { t: "between the couch cushions" }, { t: "behind the big chair" }, { t: "under a towel" },
        { t: "inside a cardboard box" }, { t: "in the dog's bed" }, { t: "in the cat's spot by the window" },
        { t: "beside a pile of stuffed animals" }, { t: "in a nest of pillows" }, { t: "under the covers" },
        { t: "behind the laundry hamper" }, { t: "in the reading corner" }, { t: "under the stairs" },
        { t: "in the big armchair" }, { t: "at the foot of the bed" }, { t: "in the middle of the hallway" },
        { t: "in the tent in the living room" }, { t: "inside a sleeping bag" }, { t: "on the kitchen floor" },
        { t: "under the desk" }, { t: "in the pantry" }, { t: "behind the couch" },
        { t: "on the rug in the hall" }, { t: "behind the tall plant" }, { t: "under the dining table" },
        { t: "on the big cushion" }, { t: "behind the bedroom door" }, { t: "in the bedroom doorway" },
        { t: "in the toy corner" }, { t: "on the beanbag" }, { t: "under the bed" },
        { t: "next to the dog" }, { t: "in a fort made of chairs" }, { t: "under the coffee table" },
        { t: "in the laundry room" }
      ],
      /* a small amount of food, with its own small word in front */
      FOOD: [
        { t: "a quartered grape" }, { t: "half a cracker" }, { t: "the crusts" }, { t: "three peas" },
        { t: "a single noodle" }, { t: "a squashed blueberry" }, { t: "a slightly bitten apple" }, { t: "half a banana" },
        { t: "a peeled cheese stick" }, { t: "the last cracker" }, { t: "a cooked carrot" }, { t: "a spoonful of mashed potato" },
        { t: "a spoonful of yogurt" }, { t: "a cracker shaped like a fish" }, { t: "a broken cookie" }, { t: "the end of the bread" },
        { t: "one licked pretzel" }, { t: "a piece of dry cereal" }, { t: "a frozen pea" }, { t: "an orange slice" },
        { t: "a chicken nugget" }, { t: "a pickle" }, { t: "half a waffle" }, { t: "a cold pancake" },
        { t: "a tangerine segment" }, { t: "a strawberry top" }, { t: "three crumbs" }, { t: "a bite of toast" },
        { t: "a cucumber slice" }, { t: "a melon cube" }, { t: "a noodle with sauce on it" }, { t: "a fry from the car" },
        { t: "an empty wrapper" }, { t: "a bit of muffin" }, { t: "a spoonful of applesauce" }, { t: "half a meatball" },
        { t: "a green bean" }, { t: "the cheese from a sandwich" }, { t: "a partly eaten snack" }, { t: "a spoonful of rice" }
      ],
      /* one animal, with "a" or "an" in front */
      ANIMAL: [
        { t: "a cat" }, { t: "an owl" }, { t: "a penguin" }, { t: "a dinosaur" }, { t: "a sleepy bear" },
        { t: "a puppy" }, { t: "a bunny" }, { t: "a frog" }, { t: "a horse" }, { t: "a duck" },
        { t: "a turtle" }, { t: "an octopus" }, { t: "a giraffe" }, { t: "a koala" }, { t: "a hedgehog" },
        { t: "an otter" }, { t: "a lion" }, { t: "a baby elephant" }, { t: "a very small horse" }, { t: "a dragon" },
        { t: "a unicorn" }, { t: "a shark" }, { t: "a goldfish" }, { t: "a kangaroo" }, { t: "a squirrel" },
        { t: "a raccoon" }, { t: "a polar bear" }, { t: "a seal" }, { t: "a lobster" }, { t: "a fox" },
        { t: "a hamster" }, { t: "a flamingo" }, { t: "a tyrannosaurus" }, { t: "a crab" }, { t: "a whale" },
        { t: "a moth" }, { t: "an alpaca" }, { t: "a beaver" }, { t: "a panda" }, { t: "a walrus" }
      ],
      /* what a child says; starts with a capital, no full stop */
      REASON: [
        { t: "My socks are loud" }, { t: "I am a cat today" }, { t: "I was already ready" }, { t: "My legs forgot how" },
        { t: "I have to say bye to the couch" }, { t: "It is not a shoe day" }, { t: "The floor is lava" }, { t: "I am still chewing" },
        { t: "My hair is not ready" }, { t: "I have to tell you one thing" }, { t: "I am being a statue" }, { t: "The bear is not ready" },
        { t: "My arms are tired from yesterday" }, { t: "I need to finish this drawing" }, { t: "I can hear my sleeves" }, { t: "My eyes are too awake" },
        { t: "I already did that in my head" }, { t: "I did not know it was today" }, { t: "I just got comfortable" }, { t: "I need one more minute" },
        { t: "My shirt is looking at me" }, { t: "I am too small for this" }, { t: "I am too big for this" }, { t: "The dinosaur said no" },
        { t: "It is still today" }, { t: "I am in charge of the rock" }, { t: "I forgot what I was doing" }, { t: "My feet are on a break" },
        { t: "I have to count to one hundred first" }, { t: "I am listening with my eyes closed" }, { t: "I live here now" }, { t: "I am practicing being asleep" },
        { t: "Someone looked at me" }, { t: "The cat needs me" }, { t: "I am almost done being upset" }, { t: "I have a question first" },
        { t: "I have not finished looking at it" }, { t: "My shoes are tired" }, { t: "I was born at night" }, { t: "Today is a backwards day" }
      ]
    },

    /* "How this ends": six kinds of ending. Each memo writes its own text
       for each kind. The player sees one vague label per kind; "Show me
       others" swaps to a different label for the same six kinds. */
    endingLabels: [
      ["By the book", "As requested", "In the Unit's favor"],
      ["With an appeal", "In a hearing", "Pending review"],
      ["In agreement", "By example", "With a second signature"],
      ["Ahead of schedule", "Suddenly", "Backwards"],
      ["With a deal", "For a fee", "On generous terms"],
      ["Quietly", "Gently", "At home"]
    ],

    /* ---------- THE THREE MEMOS ---------- */
    memos: [
      {
        id: "leaving",
        no: "DIRECTIVE 3-B",
        re: "RE: Leaving the house",
        lines: [
          "Departure was scheduled for 8:00 AM.",
          "No Unit may leave the house without {ITEM}.",
          "The Unit has been informed of this {NUMBER} times.",
          "The Unit is currently {PLACE}, reviewing the directive.",
          "The Unit has advised that it is {ANIMAL} this morning, and that {ANIMAL} does not wear shoes.",
          "The Unit has offered {FOOD} in exchange for five more minutes.",
          "The Unit's stated reason: \"{REASON}.\""
        ],
        endings: [
          { stamp: "ACCEPTED",
            text: "The reason has been reviewed and accepted. Departure is moved to 8:00 AM tomorrow. The Operator will carry {ITEM}. The Unit will be informed {NUMBER} times, starting now.",
            card: ["The reason has been accepted.", "Departure is moved to tomorrow.", "The Operator will carry {ITEM}."] },
          { stamp: "UNDER APPEAL",
            text: "The reason has been denied. The Unit has filed an appeal. The appeal is being heard {PLACE}. The Bureau has been offered {FOOD} and is considering it.",
            card: ["The reason has been denied.", "The appeal is being heard {PLACE}.", "The Bureau is considering {FOOD}."] },
          { stamp: "ADOPTED",
            text: "The Operator has reviewed the reason and filed the same one: \"{REASON}.\" Both reasons have been accepted. Nobody is going anywhere.",
            card: ["The Operator has filed the same reason.", "Both reasons have been accepted.", "Nobody is going anywhere."] },
          { stamp: "OVERTAKEN",
            text: "At 8:01 AM the Unit was found at the door, holding {ITEM}. The Unit has asked {NUMBER} times whether the Operator is ready. The Operator is not ready.",
            card: ["At 8:01 AM the Unit was at the door, holding {ITEM}.", "The Operator is not ready."] },
          { stamp: "SETTLED",
            text: "The Bureau has accepted {FOOD} as payment. Five more minutes have been granted. It is now 9:40 AM. The five minutes are going well.",
            card: ["Payment accepted: {FOOD}.", "Five more minutes granted.", "It is now 9:40 AM."] },
          { stamp: "CANCELLED",
            text: "Departure has been cancelled. The errand will keep until tomorrow. The Operator has joined the Unit {PLACE}, as {ANIMAL}. The directive will not be reviewed further.",
            card: ["Departure has been cancelled.", "The Operator has joined the Unit {PLACE}, as {ANIMAL}."] }
        ]
      },
      {
        id: "bedtime",
        no: "DIRECTIVE 7-L",
        re: "RE: Bedtime, as scheduled",
        lines: [
          "Bedtime is 7:30 PM. It has been 7:30 PM for some time.",
          "No Unit may go to sleep without {ITEM}.",
          "The Unit has requested one more story {NUMBER} times.",
          "The Unit has relocated. It is now {PLACE} and describes this as bed.",
          "The Unit has advised that it is {ANIMAL}. The Bureau has no bedtime on file for {ANIMAL}.",
          "A request for {FOOD} was filed after lights out.",
          "The Unit's stated reason: \"{REASON}.\""
        ],
        endings: [
          { stamp: "GRANTED",
            text: "The reason has been reviewed and accepted. Bedtime is moved to 7:30 PM tomorrow. The Operator will read the story {NUMBER} more times, starting now.",
            card: ["The reason has been accepted.", "Bedtime is moved to tomorrow.", "The story will be read {NUMBER} more times."] },
          { stamp: "UNDER APPEAL",
            text: "The reason has been denied. The Unit has filed an appeal, in a whisper. The appeal will be heard in the morning, over {FOOD}. The Unit has asked to stay up for it.",
            card: ["The reason has been denied.", "The appeal will be heard in the morning, over {FOOD}.", "The Unit has asked to stay up for it."] },
          { stamp: "ADOPTED",
            text: "At 8:15 PM the Operator was found asleep {PLACE}. The Operator gave a reason in its sleep: \"{REASON}.\" The reason has been accepted. The Unit has tucked the Operator in.",
            card: ["At 8:15 PM the Operator was found asleep {PLACE}.", "The same reason was given.", "The Unit has tucked the Operator in."] },
          { stamp: "OVERTAKEN",
            text: "At 7:31 PM the Unit fell asleep mid-sentence, holding {ITEM}. The other {NUMBER} stories have been filed for tomorrow.",
            card: ["At 7:31 PM the Unit fell asleep mid-sentence.", "It was holding {ITEM}.", "The other {NUMBER} stories are filed for tomorrow."] },
          { stamp: "SETTLED",
            text: "The Bureau has accepted {FOOD} as payment for one more story. The story is now in its fourth chapter. The Operator is doing the voices. Nobody is asleep.",
            card: ["Payment accepted: {FOOD}.", "One more story granted.", "It is now in its fourth chapter."] },
          { stamp: "LIGHTS OUT",
            text: "The Unit is asleep {PLACE}, as {ANIMAL}. It will be carried to bed later, and so will {ITEM}. The Bureau has turned the lamp down.",
            card: ["The Unit is asleep {PLACE}.", "It will be carried to bed later, and so will {ITEM}."] }
        ]
      },
      {
        id: "car",
        no: "DIRECTIVE 4-C",
        re: "RE: The car ride",
        lines: [
          "The destination is twenty (20) minutes away. The first question about it was asked in the driveway.",
          "No Unit may enter the vehicle without {ITEM}.",
          "The question \"are we there yet\" has been filed {NUMBER} times.",
          "The Unit has asked to go back home and be {PLACE}.",
          "The Unit has announced that it is {ANIMAL} and requires the window.",
          "The Unit has offered {FOOD} in exchange for a different song.",
          "The Unit's stated reason: \"{REASON}.\""
        ],
        endings: [
          { stamp: "NOTED",
            text: "The reason has been reviewed and accepted. The song will be played again. It will be played {NUMBER} more times. The Operator knows all the words now.",
            card: ["The reason has been accepted.", "The song will be played {NUMBER} more times.", "The Operator knows all the words now."] },
          { stamp: "UNDER APPEAL",
            text: "The reason has been denied. The Unit has filed an appeal from the back seat. The appeal will be heard at the next stop, over {FOOD}. The Unit has asked how far away the next stop is.",
            card: ["The reason has been denied.", "An appeal was filed from the back seat.", "It will be heard over {FOOD}."] },
          { stamp: "ADOPTED",
            text: "At minute twenty (20) the vehicle arrived. The Operator was asked to get out. The Operator's stated reason: \"{REASON}.\" Both reasons have been accepted. Nobody is getting out.",
            card: ["The vehicle has arrived.", "The Operator gave the same reason.", "Nobody is getting out."] },
          { stamp: "ARRIVED",
            text: "At minute nineteen (19) the Unit fell asleep holding {ITEM}. The vehicle has arrived. The Operator has decided to sit very still for a while.",
            card: ["At minute nineteen (19) the Unit fell asleep holding {ITEM}.", "The Operator is sitting very still."] },
          { stamp: "SETTLED",
            text: "The Bureau has accepted {FOOD} as payment for one more song. The song has now been played {NUMBER} times. It is still the Unit's favorite.",
            card: ["Payment accepted: {FOOD}.", "The song has been played {NUMBER} times.", "It is still the favorite."] },
          { stamp: "RETURNED",
            text: "The errand has been postponed. The vehicle has returned home. The Operator has joined the Unit {PLACE}, as requested. The Unit has described it as a good trip.",
            card: ["The vehicle has returned home.", "The Operator has joined the Unit {PLACE}.", "It was a good trip."] }
        ]
      }
    ]
  },

  /* ===================================================================
     CLOSING MEMO from Agent Hollis (shown when all three are filed).
     One is picked per batch. Paragraphs are separate strings.
     =================================================================== */
  closing: {
    kicker: "Memorandum",
    to: "TO: Field Office",
    from: "FROM: Agent Hollis",
    re: "RE: Today's batch",
    stamp: "PROCESSED",
    sign: "Agent Hollis",
    signTitle: "Inspector, Field Office",
    hollisAlt: "Agent Hollis, stamping the batch",
    memos: [
      [
        "All three items have been processed. The drawers are closed. One of them will not close all the way. Copy 2 has been accepted as the true account. The memo has been filed, as ruled.",
        "The Unit is asleep. The Bureau has left the hall light on and the door open a little. The Unit prefers the door open a little. So, it turns out, does the Bureau."
      ],
      [
        "All three items have been processed. Nothing was misplaced except the second shoe, which has been located, in the freezer.",
        "The house is quiet. The Bureau turned off the hall light, then turned it back on, because that is how it is done here. The door has been left open a little."
      ],
      [
        "Your batch has been processed and placed on file. The Bureau will not ask to see it again.",
        "It is late. Somewhere a Unit is asleep with one sock on. The Bureau has decided to leave it on."
      ]
    ]
  }
};
