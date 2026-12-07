/* ==========================================================================
   CONTENT FOR GAME TWO: Field Operations for Canine Units ("The Incident File")
   DRAFT. Same shape as js/content-book1.js, with these differences:
   - no "fieldcopy" part (puzzle one is The Walk; its words are in
     js/content-walk.js)
   - tray.rows / tray.rowNo use the key "walk" in place of "fieldcopy"
   - "dd1" keeps its key name, but the lines are now Bureau remarks about
     what the Unit is doing while the player works
   - two new keys the code does not read yet: memo.enter ("Enter it", from
     the MemoPick design) and memo.filedLine (from the MemoReveal design)
   - ITEM icons "leash", "keys", "stick" are not drawn yet; until they are,
     the card falls back to the rock picture

   HOW TO EDIT (plain rules)
   - Keep the straight quote marks " and ' (not curly ones).
   - No exclamation points. No long dashes. Hyphens inside words are fine.
   - Words in {CURLY CAPS} are slots: {ITEM} {NUMBER} {PLACE} {FOOD}
     {ANIMAL} {REASON}. The game puts the player's pick there.
   - POOLS: only ADD new entries at the END of a list. Do not reorder or
     delete, because shared links store each pick as its position.
   - Sort the Evidence: each group has a plain "name" shown from the start
     and a short joke "label" stamped on when filed. No item has an "alt":
     every item is written to fit one group only.
   - After any change, run the checkers:
       node tools/check_content.js <this file>
       node tools/memo_matrix.js <this file>   (then skim tools/out/memo_matrix.txt)
       node tools/check_drawers.js <this file>
   ========================================================================== */
window.BUREAU_CONTENT = {

  /* ---------------------------------------------------------------- book */
  book: {
    id: "canine",
    title: "Field Operations for Canine Units",
    author: "Paul Lohr",
    webAddress: "paultlohr.github.io/bureau-in-tray/canine",   // printed form
    siteUrl: "https://paultlohr.github.io/bureau-in-tray/canine/",   // the game's public address (beside game one)
    storeUrl: "https://www.amazon.com/dp/B0HSP52SBV",   // the book's Amazon page
    cover: "assets/cover-canine.jpg",
    promo: "From the field manual Field Operations for Canine Units, by Paul Lohr. The Unit has read it. Mostly the corners.",
    cardFooter: "From Field Operations for Canine Units, by Paul Lohr",
    satire: "Satire. Not affiliated with any government agency."
  },

  /* ---------------------------------------------------- the file (start) */
  tray: {
    kicker: "CANINE UNITS",
    title: "The Incident File",
    subtitle: "Paperwork about living with a dog. The Bureau calls it the Unit.",
    welcome: "Three incidents await processing. The Unit has already processed one.",
    // the same line, by how many of the three are filed (0, 1, 2, 3)
    welcomeByCount: [
      "Three incidents await processing. The Unit has already processed one.",
      "One incident is filed. Two await processing. The Unit has processed a sock.",
      "Two incidents are filed. One awaits processing. The Unit is sitting on the filed ones.",
      "All three incidents are filed. The Unit has processed a nap."
    ],
    suggest: "Suggested order: top to bottom. The Unit suggests the kitchen.",
    startTop: "Open the file",
    soundOn: "Sound: On",
    soundOff: "Sound: Off",
    open: "Open",
    filed: "Filed",
    rows: {
      walk:     { title: "The Walk", line: "You planned a route. The Unit has reviewed it." },
      misfiled: { title: "Sort the Evidence", line: "Sixteen items. The Unit did four things to them." },
      memo:     { title: "The Sealed Memo", line: "The Bureau requires seven items. It will not say why." }
    },
    allFiledLine: "All three incidents are filed. The Unit has eaten one copy of each. This is policy.",
    rowNo: { walk: "Form C-611 · White copy", misfiled: "Form C-101 · Canary copy", memo: "Memo 3-C · Pink copy" },
    newBatchNote: "Process another batch: a new walk, new evidence, a new memo.",
    readClosing: "Read the memo",
    newBatch: "Process another batch",
    batchLabel: "Case no.",
    /* the still pictures (tools/make_pictures.js) */
    previewLine1: "Three incidents await processing.",
    previewLine2: "The Bureau requires seven (7) items.",
    previewLine3: "It will not say why.",
    promoScan: "Point a phone camera at the square, or type the address below.",
    promoFree: "Free. No sign-up. No typing."
  },

  /* ------------------------------------------------------ shared buttons */
  ui: {
    inTray: "The file",
    undo: "Undo",
    hint: "Hint",
    hintAgain: "Tap again for a hint",
    nothingToUndo: "Nothing to undo. The Unit has not touched anything. Yet.",
    next: "Next item",
    backToTray: "Back to the file",
    dd1Name: "The Unit, on duty",
    fieldManual: "See the manual"
  },

  /* ------------------------------------------------- the Unit, on duty */
  /* Key kept as "dd1" for the code. Typed Bureau remarks about what the
     Unit is doing while the player works. Same count as game one (10). */
  dd1: [
    "The Unit is asleep on the form. The form is now pending.",
    "The Unit has brought a sock, as a retainer.",
    "The Unit has heard the cheese drawer. Nobody opened the cheese drawer.",
    "The Unit has rested its chin on your knee. Processing has slowed.",
    "The Unit is reading the leg of the desk. It has gotten through the headlines.",
    "The Unit has turned in a circle twice and lain down on your feet.",
    "The Unit is watching the pen. The pen has not been approved for eating.",
    "The Unit has sighed as if it worked a double shift. It has been asleep since 9:00 AM.",
    "The Unit heard a car three streets away. It has gone to the window to file a report.",
    "The Unit's tail is going at mid-height. The Bureau reads this as friendly."
  ],

  /* ===================================================================
     PUZZLE: SORT THE EVIDENCE (key "misfiled"; in code a group is a "drawer")
     Eight groups, six items each. Per play four groups and four items from
     each are dealt. The four slots show each group's plain "name" from the
     start; filing a right four stamps the "label" onto its slot, and the
     "line" goes in the message strip. No item carries an "alt": each one is
     written so it fits its own group only, so no board has a red herring.
     =================================================================== */
  misfiled: {
    title: "Sort the Evidence",
    instruction: "Sixteen items. Tap four items the Unit did the same thing to. Then File.",
    fourAlready: "Four are already chosen. Tap one again to put it back.",
    occasionsLabel: "What the Unit did",
    solvedMsg: "All four incidents are filed.",
    solvedLabel: "Evidence, sorted",
    fileButton: "File",
    stamp: "FILED",
    /* Hint, step 1 (names a group), then step 2 (one item that fits only that group) */
    hintOccasion: "Start with {OCC}. Four items on this desk belong to it.",
    hint: "The Bureau suggests {TILE}. It fits only {OCC}.",
    /* first visit only, until the first set is filed */
    slotOpen: "{OCC}: four items on this desk belong to it. Not filed yet.",
    showOne: "Show me one",
    showOneMsg: "The Bureau has started one: {OCC}. Find the fourth.",
    threeRight: [
      "Three of these match. The fourth is under review.",
      "Three of these share an incident. The fourth has been referred elsewhere.",
      "Three of these were done the same way. The fourth was only visiting."
    ],
    wrong: [
      "The Unit did not do the same thing to these four. Try four that match.",
      "A reasonable grouping. Not the Unit's, though. Try four that match.",
      "These four have never met. The Unit has met all of them. Try four that match.",
      "The Bureau sees what you mean. The Unit does not. Try four that match."
    ],
    endings: [
      "Sixteen items filed. The Unit has sniffed the drawer.",
      "Sixteen items filed. One of them is still a little damp.",
      "All four incidents are filed. The Unit is already working on a fifth."
    ],
    /* no group needs keeping apart: every item fits one group only */
    exclusive: [],
    /* small words that never make two items look alike */
    ignoreWords: ["a", "an", "the", "in", "of", "is", "it", "we", "i", "to", "on", "at", "and", "for", "that", "this", "what", "are", "can", "one", "two", "three", "more", "other", "after", "your", "its", "as", "with", "from", "by", "no", "too", "all", "s"],
    drawers: [
      { id: "eaten", name: "Eaten", label: "Unit property", line: "The Unit has been asked about these. The Unit asked whether there is more.",
        items: [ { t: "The pink copy" }, { t: "Section 12" }, { t: "The return label" }, { t: "A birthday card" }, { t: "The grocery list" }, { t: "The receipt" } ] },
      { id: "barked", name: "Barked at", label: "Threat repelled", line: "Every threat has left the area. The Unit considers this proof.",
        items: [ { t: "The mail carrier" }, { t: "The recycling truck" }, { t: "A doorbell on TV" }, { t: "The vacuum" }, { t: "A leaf, moving" }, { t: "The night itself" } ] },
      { id: "slept", name: "Slept on", label: "Annexed", line: "Each site has been annexed. The Bureau has no jurisdiction.",
        items: [ { t: "Your pillow" }, { t: "The 2 PM sunbeam" }, { t: "Your spot, still warm" }, { t: "The open suitcase" }, { t: "The vet's scale" }, { t: "The middle of the bed" } ] },
      { id: "rolled", name: "Rolled in", label: "Under review", line: "Added to the Under Review drawer. The Bureau will review it from across the room.",
        items: [ { t: "Fresh mud" }, { t: "The compost heap" }, { t: "Whatever that was" }, { t: "A very old fish" }, { t: "The rug, after a bath" }, { t: "Low tide" } ] },
      { id: "brought", name: "Brought to you", label: "Delivered, wet", line: "Each item was delivered to the Operator, slightly out of reach.",
        items: [ { t: "Your car keys, wet" }, { t: "The leash" }, { t: "A sock, as a retainer" }, { t: "The ball, almost" }, { t: "A stick, too big" }, { t: "A pine cone, proudly" } ] },
      { id: "stared", name: "Stared at", label: "Awaiting a bite", line: "The Unit has been staring for some time. It is not asking. It is waiting.",
        items: [ { t: "Your turkey club" }, { t: "The cheese drawer" }, { t: "You, eating" }, { t: "The toaster" }, { t: "The treat cabinet" }, { t: "The kitchen counter" } ] },
      { id: "sniffed", name: "Sniffed", label: "Read in full", line: "Every article has been read, including the comments. The comments are mostly the same Labrador.",
        items: [ { t: "The hydrant" }, { t: "Every fence post" }, { t: "The doorway, in full" }, { t: "Your shopping bags" }, { t: "The Labrador's notes" }, { t: "The neighbor's tires" } ] },
      { id: "licked", name: "Licked", label: "Initialed", line: "Each item has been initialed by the Unit. The ink is still wet.",
        items: [ { t: "A guest's chin" }, { t: "Your face, at 6 AM" }, { t: "The yogurt lid" }, { t: "Your ear, at length" }, { t: "The air, for no reason" }, { t: "Your shin, after a run" } ] }
    ]
  },

  /* ===================================================================
     PUZZLE: THE SEALED MEMO (blind)
     The player picks seven items without seeing the memo. All three memos
     use the same six pools, so the requests never give the memo away.
     The seventh pick ("How this ends") chooses one of six endings.
     =================================================================== */
  memo: {
    title: "The Sealed Memo",
    introTitle: "The Bureau requires seven (7) items.",
    introLines: [
      "It will not say why.",
      "Pick one item from each list. There is no right answer: every item is accepted. You will not see the memo until it is finished.",
      "Better with two. One reads the requests aloud. The other picks. The Unit supervises."
    ],
    begin: "Begin",
    itemOf: "Item {N} of {T}",
    showOthers: "More choices",
    enter: "Enter it",
    back: "Back",
    revealKicker: "Memo, unsealed",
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
    bookLine: "This memo comes from Field Operations for Canine Units.",
    filedLine: "Filed in triplicate. The Unit has eaten the other two.",
    hollisFrom: "FROM: The Bureau",
    hollisAfter: [
      "The Bureau has entered \"{REASON}\" into the permanent record. The Unit has sniffed it.",
      "The Bureau has kept a copy. It has filed {ITEM} under Evidence. The Unit has asked about visiting hours.",
      "Noted: \"{REASON}.\" The Bureau has heard this one before, from the same Labrador."
    ],
    draftAnother: "Draft another",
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
    savedDownload: "The card has been filed in your downloads.",
    savedShared: "The card has been handed to your phone. Where it goes next is up to you.",
    savedShown: "The card was shown for saving. If it was saved, it is in your photos. The Bureau has not checked.",
    openInBrowser: "If saving does not work, open this page in your phone's browser from the ... menu.",
    close: "Close",
    shareKicker: "A memo from another Field Office",
    draftOwn: "Draft your own",
    seeTray: "See the file",
    cardReason: "The Unit's stated reason",

    /* The seven requests, in order. "key" matches a pool below. */
    requests: [
      { key: "ITEM",   label: "Something a dog carries around", note: "The Bureau will not say where." },
      { key: "NUMBER", label: "A number", note: "Large numbers are expected. The Unit has seen larger." },
      { key: "PLACE",  label: "A spot in the house", note: "Indoors. The Unit has checked them all." },
      { key: "FOOD",   label: "A bite from your plate", note: "Small. The Unit is not fussy." },
      { key: "ANIMAL", label: "An animal", note: "The Bureau has no preference. The Unit does." },
      { key: "REASON", label: "A reason a dog would give", note: "It will be accepted. That is the problem." },
      { key: "ENDING", label: "How this ends", note: "Pick one. You will find out what it means." }
    ],

    /* ---------- POOLS (add new entries at the END only) ---------- */
    pools: {
      /* something the Unit carries; own small word in front; lower case;
         no commas (it sits mid-sentence). icon = the small picture on the card. */
      ITEM: [
        { t: "the left shoe", icon: "shoe" },
        { t: "the more expensive shoe", icon: "shoe" },
        { t: "one slipper", icon: "shoe" },
        { t: "your running shoe", icon: "shoe" },
        { t: "a boot from the hall", icon: "shoe" },
        { t: "one sock", icon: "sock" },
        { t: "the other sock", icon: "sock" },
        { t: "a sock nobody can match", icon: "sock" },
        { t: "a glove from last winter", icon: "sock" },
        { t: "the oven mitt", icon: "sock" },
        { t: "the tennis ball", icon: "ball" },
        { t: "three tennis balls", icon: "ball" },
        { t: "the blue ball", icon: "ball" },
        { t: "a ball that is mostly drool", icon: "ball" },
        { t: "the ball from next door", icon: "ball" },
        { t: "the squeaky hedgehog", icon: "bear" },
        { t: "a stuffed duck with no stuffing", icon: "bear" },
        { t: "a toy with one squeak left", icon: "bear" },
        { t: "the stuffed squirrel", icon: "bear" },
        { t: "the rope toy", icon: "bear" },
        { t: "your good blanket", icon: "blanket" },
        { t: "the towel from the bath", icon: "blanket" },
        { t: "the guest towel", icon: "blanket" },
        { t: "a couch cushion", icon: "blanket" },
        { t: "a sweater that smells like you", icon: "blanket" },
        { t: "the field manual", icon: "book" },
        { t: "the pink copy", icon: "book" },
        { t: "this morning's mail", icon: "book" },
        { t: "a catalog nobody ordered", icon: "book" },
        { t: "the empty food bowl", icon: "cup" },
        { t: "the water bowl", icon: "cup" },
        { t: "the leash", icon: "leash" },
        { t: "your car keys", icon: "keys" },
        { t: "a very good stick", icon: "stick" },
        { t: "a stick too big for the door", icon: "stick" },
        { t: "a pine cone", icon: "stick" },
        { t: "the gym bag you never use", icon: "backpack" },
        { t: "the empty backpack", icon: "backpack" },
        { t: "a dinosaur from the toy bin", icon: "dinosaur" },
        { t: "a paper crown from a party", icon: "crown" }
      ],
      /* always more than one; the word, then the figure in brackets.
         Several are the book's form and error numbers. */
      NUMBER: [
        { t: "forty-one (41)", n: 41 }, { t: "eighty-seven (87)", n: 87 }, { t: "one hundred four (104)", n: 104 }, { t: "one thousand one (1,001)", n: 1001 },
        { t: "three hundred twelve (312)", n: 312 }, { t: "forty-three (43)", n: 43 }, { t: "four hundred seventeen (417)", n: 417 }, { t: "nine hundred ninety-nine (999)", n: 999 },
        { t: "seventy-seven (77)", n: 77 }, { t: "eleven (11)", n: 11 }, { t: "thirteen (13)", n: 13 }, { t: "nineteen (19)", n: 19 },
        { t: "twenty-two (22)", n: 22 }, { t: "twenty-six (26)", n: 26 }, { t: "thirty-one (31)", n: 31 }, { t: "thirty-three (33)", n: 33 },
        { t: "thirty-eight (38)", n: 38 }, { t: "forty-four (44)", n: 44 }, { t: "fifty-two (52)", n: 52 }, { t: "fifty-nine (59)", n: 59 },
        { t: "sixty-one (61)", n: 61 }, { t: "sixty-six (66)", n: 66 }, { t: "seventy-three (73)", n: 73 }, { t: "eighty-one (81)", n: 81 },
        { t: "ninety-nine (99)", n: 99 }, { t: "one hundred eleven (111)", n: 111 }, { t: "one hundred forty-one (141)", n: 141 }, { t: "two hundred two (202)", n: 202 },
        { t: "two hundred thirty-one (231)", n: 231 }, { t: "three hundred three (303)", n: 303 }, { t: "four hundred four (404)", n: 404 }, { t: "five hundred three (503)", n: 503 },
        { t: "four hundred eighteen (418)", n: 418 }, { t: "three hundred two (302)", n: 302 }, { t: "six hundred twelve (612)", n: 612 }, { t: "eight hundred eight (808)", n: 808 },
        { t: "nine hundred nine (909)", n: 909 }, { t: "one thousand (1,000)", n: 1000 }, { t: "fourteen (14)", n: 14 }, { t: "seventeen (17)", n: 17 }
      ],
      /* a spot inside the home, starting with a small word like "under" */
      PLACE: [
        { t: "on the back of the couch" }, { t: "under the dining table" }, { t: "behind the couch" }, { t: "in the 2 PM sunbeam" },
        { t: "in the laundry basket" }, { t: "on the clean laundry" }, { t: "under the kitchen table" }, { t: "behind the laundry hamper" },
        { t: "on the rug by the front door" }, { t: "in the front hall" }, { t: "at the front window" }, { t: "under your desk" },
        { t: "in the hall closet" }, { t: "under the bed" }, { t: "at the foot of the stairs" }, { t: "in the open crate" },
        { t: "in the resting bunker" }, { t: "on a visitor's coat" }, { t: "in a cardboard box" }, { t: "on the bath mat" },
        { t: "in the kitchen doorway" }, { t: "under the coffee table" }, { t: "behind the big chair" }, { t: "in the big armchair" },
        { t: "in the middle of the hallway" }, { t: "on the cool kitchen floor" }, { t: "behind the curtains" }, { t: "under the blankets" },
        { t: "in a pile of pillows" }, { t: "in the laundry room" }, { t: "in the mudroom" }, { t: "on the doormat" },
        { t: "in the spare room" }, { t: "on the window seat" }, { t: "behind the bedroom door" }, { t: "in the bedroom doorway" },
        { t: "on the beanbag" }, { t: "under a pile of coats" }, { t: "inside a blanket fort" }, { t: "at the far end of the couch" }
      ],
      /* a small bite from the Operator's plate, with its own small word in
         front. Dog-safe only: nothing from Appendix F, nothing seasoned with
         onion or garlic, no bones, no sugar-free anything, no wrappers. */
      FOOD: [
        { t: "the last bite of a turkey club" }, { t: "one green bean" }, { t: "a cheese rind" }, { t: "a cube of cheddar" },
        { t: "the corner of a pancake" }, { t: "a crust of toast" }, { t: "a slice of apple" }, { t: "one blueberry" },
        { t: "a piece of plain chicken" }, { t: "a spoonful of plain rice" }, { t: "a baby carrot" }, { t: "a slice of cucumber" },
        { t: "a bite of banana" }, { t: "a cube of watermelon" }, { t: "half a strawberry" }, { t: "a spoonful of plain yogurt" },
        { t: "a bit of scrambled egg" }, { t: "the corner of a waffle" }, { t: "a plain cracker" }, { t: "the end of a baguette" },
        { t: "a spoonful of plain pumpkin" }, { t: "a bite of sweet potato" }, { t: "three peas" }, { t: "a strip of plain turkey" },
        { t: "a flake of salmon" }, { t: "a piece of plain popcorn" }, { t: "an ice cube" }, { t: "the crust of a sandwich" },
        { t: "a spoonful of oatmeal" }, { t: "a cube of cantaloupe" }, { t: "a shred of lettuce" }, { t: "a plain noodle" },
        { t: "a sliver of cheese" }, { t: "a pea from the floor" }, { t: "the heel of the bread" }, { t: "the corner of a grilled cheese" },
        { t: "a bite of plain burger" }, { t: "one emergency cheese" }, { t: "a slice of pear" }, { t: "the last green bean" }
      ],
      /* one animal, with "a" or "an" in front; never harmed, never chased down */
      ANIMAL: [
        { t: "a squirrel" }, { t: "a familiar Labrador" }, { t: "an older cat" }, { t: "a very calm squirrel" }, { t: "a pigeon" },
        { t: "a goose" }, { t: "a duck" }, { t: "a rabbit" }, { t: "a chipmunk" }, { t: "a raccoon" },
        { t: "an opossum" }, { t: "a skunk" }, { t: "a deer" }, { t: "a fox" }, { t: "a frog" },
        { t: "a turtle" }, { t: "a robin" }, { t: "a crow" }, { t: "a hedgehog" }, { t: "a goldfish" },
        { t: "a hamster" }, { t: "a parrot" }, { t: "a guinea pig" }, { t: "a sheep" }, { t: "a cow" },
        { t: "a horse" }, { t: "an alpaca" }, { t: "a Border Collie" }, { t: "a Corgi" }, { t: "a Pug" },
        { t: "a Beagle" }, { t: "a Dachshund" }, { t: "a Greyhound" }, { t: "a Great Dane" }, { t: "a Chihuahua" },
        { t: "a Husky" }, { t: "a sweatered poodle" }, { t: "a Basset Hound" }, { t: "a Pomeranian" }, { t: "a bulldog" }
      ],
      /* what the Unit would say; starts with a capital, no full stop */
      REASON: [
        { t: "I heard the cheese drawer" }, { t: "The leaf started it" }, { t: "I was already in the bed" }, { t: "I have not finished reading" },
        { t: "It was in my mouth already" }, { t: "The couch was empty" }, { t: "I smell like me now" }, { t: "Someone spelled W-A-L-K" },
        { t: "I am being very good" }, { t: "My legs are asleep" }, { t: "The sunbeam moved" }, { t: "I have a job to do" },
        { t: "I am on a break" }, { t: "I can hear the mail carrier" }, { t: "There might be more" }, { t: "Nobody said no in time" },
        { t: "The floor was just mopped" }, { t: "It is past my dinner" }, { t: "I am a good dog" }, { t: "I live here" },
        { t: "I was here first" }, { t: "That is my spot" }, { t: "I was guarding it" }, { t: "I thought you were leaving" },
        { t: "You looked at me" }, { t: "My tail did that" }, { t: "The squirrel knows what it did" }, { t: "I have already been clean once" },
        { t: "I have rolled in nothing today" }, { t: "The vacuum is still in there" }, { t: "I am waiting for the last bite" }, { t: "I need to lean on someone" },
        { t: "Your shoe smells like you" }, { t: "I was asleep for most of it" }, { t: "It is my day off" }, { t: "I am a lap dog in my heart" },
        { t: "The Labrador did it first" }, { t: "I already sat" }, { t: "I am still processing" }, { t: "It sounded like cheese" }
      ]
    },

    /* "How this ends": six kinds of ending. Each memo writes its own text
       for each kind. The player sees one vague label per kind; "More
       choices" swaps to a different label for the same six kinds. */
    endingLabels: [
      ["By the book", "As requested", "In the Unit's favor"],
      ["With an appeal", "In a hearing", "Pending review"],
      ["In agreement", "By example", "With a second signature"],
      ["Ahead of schedule", "Suddenly", "At speed"],
      ["With a deal", "For a fee", "On generous terms"],
      ["Quietly", "Gently", "At home"]
    ],

    /* ---------- THE THREE MEMOS ---------- */
    memos: [
      {
        id: "mail",
        no: "FORM C-303",
        re: "RE: Today's approach by the mail carrier",
        lines: [
          "At 11:02 AM the mail carrier approached the premises. Threat level assigned by the Unit: severe.",
          "The Unit met the threat {PLACE}, holding {ITEM}.",
          "The Unit issued {NUMBER} barks and one sneeze.",
          "A witness, {ANIMAL}, observed the incident from the fence.",
          "The mail carrier left. The record now stands at 1,305 wins and 0 losses.",
          "The Unit requests {FOOD} for services rendered.",
          "The Unit's stated reason: \"{REASON}.\""
        ],
        endings: [
          { stamp: "SEVERE",
            text: "The Bureau has reviewed the footage and confirms a win. Payment issued: {FOOD}. Threat level for tomorrow: severe. The mail carrier has not been told there is a scoreboard.",
            card: ["Win confirmed.", "Payment issued: {FOOD}.", "Threat level for tomorrow: severe."] },
          { stamp: "UNDER APPEAL",
            text: "The mail carrier has filed an appeal, in the form of a catalog. The appeal will be heard tomorrow at 11:02 AM. The Unit will be {PLACE}, ready.",
            card: ["The mail carrier has filed an appeal.", "The hearing is tomorrow at 11:02 AM.", "The Unit will be {PLACE}, ready."] },
          { stamp: "SECONDED",
            text: "The Operator went to the window to check, and barked once. The Bureau has counted it. The record shows {NUMBER} barks and one Operator.",
            card: ["The Operator went to the window to check.", "The Operator barked once.", "It has been counted."] },
          { stamp: "PRE-EMPTED",
            text: "At 11:01 AM the Unit was already barking. The mail carrier was still across town. The Unit has asked that this be counted as {NUMBER} wins.",
            card: ["At 11:01 AM the Unit was already barking.", "The mail carrier was still across town.", "Win recorded in advance."] },
          { stamp: "SETTLED",
            text: "Settlement reached. The Unit will issue {NUMBER} barks a day, not one more, in exchange for {FOOD}. The Unit has already barked one more.",
            card: ["Settlement reached.", "Terms: {NUMBER} barks, for {FOOD}.", "The Unit has already barked one more."] },
          { stamp: "UNDEFEATED",
            text: "The next day the Unit was asleep {PLACE} at 11:02 AM. The mail carrier stopped at the gate, waited, and left {FOOD} on the step. The Unit has logged it as a surrender.",
            card: ["The next day the Unit slept through 11:02 AM.", "The mail carrier left {FOOD} on the step.", "Logged as a surrender."] }
        ]
      },
      {
        id: "bath",
        no: "INCIDENT 10-D",
        re: "RE: Bath night",
        lines: [
          "Bath night was set for 7:00 PM. The word was spelled out. The Unit has learned the spelling.",
          "At 7:01 PM the Unit was located {PLACE}, pretending to be furniture.",
          "The Unit entered the tub after {NUMBER} minutes of negotiation, holding {ITEM}.",
          "The Unit has advised that it is {ANIMAL} tonight, and that {ANIMAL} does not take baths.",
          "Payment for the rinse: {FOOD}.",
          "The wet dog shake is expected in under one second. The Operator is standing too close.",
          "The Unit's stated reason: \"{REASON}.\""
        ],
        endings: [
          { stamp: "CLEAN",
            text: "Bath completed as scheduled. The Unit is clean. It insisted that {ITEM} be washed too. Both will smell like the yard in eleven minutes.",
            card: ["Bath completed as scheduled.", "The Unit insisted that {ITEM} be washed too.", "Eleven minutes remain."] },
          { stamp: "UNDER APPEAL",
            text: "The Unit has denied the bath. The Operator has appealed. The appeal will be heard {PLACE}, where the Unit is still pretending to be furniture.",
            card: ["The Unit has denied the bath.", "The Operator has appealed.", "It will be heard {PLACE}."] },
          { stamp: "BOTH BATHED",
            text: "The Unit shook {NUMBER} times in one second. The Operator moved once. The Operator has been entered as bathed. The Unit is using the towel.",
            card: ["The Unit shook {NUMBER} times in one second.", "The Operator has been entered as bathed.", "The Unit is using the towel."] },
          { stamp: "ZOOMIES",
            text: "At 7:19 PM the Unit left the tub at speed and completed four laps of the clean floor. It took {ITEM} along. The Bureau has logged a Frenetic Random Activity Period.",
            card: ["At 7:19 PM the Unit left the tub at speed.", "Four laps of the clean floor.", "It took {ITEM} along."] },
          { stamp: "BARGAINED",
            text: "The Bureau has accepted {FOOD} as payment for a shorter bath. The bath lasted four minutes. The roll on the carpet afterward lasted eleven.",
            card: ["Payment accepted: {FOOD}.", "The bath lasted four minutes.", "The roll on the carpet lasted eleven."] },
          { stamp: "CLEAN, MOSTLY",
            text: "The Unit is asleep {PLACE}, clean and slightly damp. It has kept the towel. It smells like shampoo, for now. The Bureau has turned off the light.",
            card: ["The Unit is asleep {PLACE}, slightly damp.", "It has kept the towel.", "It smells like shampoo, for now."] }
        ]
      },
      {
        id: "bed",
        no: "FORM C-202",
        re: "RE: Request for bed access",
        lines: [
          "Requesting party: the Unit. Portion of bed requested: all.",
          "The Unit has circled Approved in advance. Space is also requested for {ITEM}.",
          "Before lying down, the Unit turned in a circle {NUMBER} times. The bed has no grass. The Unit continues.",
          "As a compromise, the Operator has been offered a spot {PLACE}.",
          "The foot of the bed has been promised to {ANIMAL}.",
          "The Operator has offered {FOOD} for the pillow. The offer is under review.",
          "The Unit's stated reason: \"{REASON}.\""
        ],
        endings: [
          { stamp: "APPROVED",
            text: "Approved, as circled in advance. The Unit will start at the foot of the bed and reach the pillow by an amount too small to notice. Estimated arrival: {NUMBER} nights.",
            card: ["Approved, as circled in advance.", "The Unit will start at the foot of the bed.", "Arrival at the pillow: {NUMBER} nights."] },
          { stamp: "UNDER APPEAL",
            text: "The Operator filed an appeal at 10:01 PM. Appeals close at 10:00 PM, when the Unit is already in the bed. The Operator may sleep {PLACE} and try again tomorrow.",
            card: ["An appeal was filed at 10:01 PM.", "Appeals close at 10:00 PM.", "The Operator may sleep {PLACE}."] },
          { stamp: "BOTH APPROVED",
            text: "The Operator has filed the same request, with the same reason: \"{REASON}.\" Both requests have been approved. The bed has not gotten any bigger.",
            card: ["The Operator filed the same request.", "Both requests have been approved.", "The bed has not gotten any bigger."] },
          { stamp: "ALREADY IN",
            text: "At 9:58 PM the Unit was found already in the bed, with {ITEM}. Its back end is four inches from the Operator's pillow. The Bureau records this as a compliment.",
            card: ["At 9:58 PM the Unit was already in the bed.", "Its back end faces the Operator's pillow.", "The Bureau records this as a compliment."] },
          { stamp: "SIX INCHES",
            text: "The Bureau has accepted {FOOD} in exchange for six inches of mattress. By morning the six inches had moved {NUMBER} times. They are now under the Unit.",
            card: ["Payment accepted: {FOOD}.", "The Operator was granted six inches.", "By morning they were under the Unit."] },
          { stamp: "GOODNIGHT",
            text: "The Unit is asleep across the middle of the bed, with {ITEM}. The Operator has the edge and a corner of one blanket. Nobody has asked to move.",
            card: ["The Unit is asleep across the middle of the bed.", "The Operator has the edge.", "Nobody has asked to move."] }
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
    from: "FROM: The Bureau",
    re: "RE: Today's incidents",
    stamp: "PROCESSED",
    sign: "The Bureau",
    signTitle: "Field Office",
    hollisAlt: "Agent Hollis, stamping the batch",
    memos: [
      [
        "All three incidents have been processed. The walk was executed as the news. The evidence has been sorted. The memo has been filed, as ruled. The Unit has eaten one copy of each, as is policy.",
        "The Unit is asleep in the good spot on the couch. The Bureau has taken the edge. The Bureau has reviewed the arrangement and finds it correct."
      ],
      [
        "All three incidents have been processed. Nothing was misplaced except one shoe, which has been located, in the Unit's bed.",
        "The Unit stopped chewing it years ago. It just likes knowing where you are. The Bureau has left the shoe where it is. There is no form for that."
      ],
      [
        "Your incidents have been processed and placed on file. The Bureau will not ask to see them again.",
        "Someone is waiting by the door with a leash in its mouth. The paperwork will keep. Let it have the good spot on the couch when you get back."
      ]
    ]
  }
};
