/* The Walk: every word the puzzle shows. No code reads wording from anywhere else.
   Rules: straight quotes, no exclamation points, no long dashes, about 90 characters
   at most per line so each fits the note strip on a phone.
   Slots: {PLACE} a place name ("the park bench"), {N} a number, {USED} {BUDGET} {LEFT} leash counts. */
(function (root) {
  var C = {
    strip: { left: "THE WALK", right: "1 of 3" },
    // Words the game's shell uses around the three puzzles (start screen rows, title bar,
    // paper copies). Used when the book's content file does not carry its own.
    shell: {
      caseTab: "CASE FILE C-884",
      kicker: "CANINE UNITS",
      title: "The Incident File",
      subtitle: "Paperwork about living with a dog. The Bureau calls it the Unit.",
      welcome: "Three incidents await processing. The Unit has already processed one.",
      band: { walk: "THE WALK", misfiled: "SORT THE EVIDENCE", memo: "THE SEALED MEMO", tray: "BUREAU OF HUMAN MAINTENANCE", closing: "BUREAU OF HUMAN MAINTENANCE" },
      bandSub: { walk: "1 of 3", misfiled: "2 of 3", memo: "3 of 3", tray: "", closing: "" },
      copy: { walk: "FORM C-611 \u00b7 WHITE COPY", misfiled: "FORM C-101 \u00b7 CANARY COPY", memo: "MEMO 3-C \u00b7 PINK COPY" },
      rows: {
        walk: { title: "The Walk", line: "You planned a route. The Unit has reviewed it." },
        misfiled: { title: "Sort the Evidence", line: "Sixteen items. The Unit did four things to them." },
        memo: { title: "The Sealed Memo", line: "The Bureau requires seven items. It will not say why." }
      },
      sortRemark: "Evidence logged. The Unit was present for all of it and has no comment.",
      open: "OPEN",
      filed: "FILED",
      footer: "From the field manual Field Operations for Canine Units, by Paul Lohr.",
      cardCta: "Draft your own memo. Three small puzzles. Free.",
      posterLine: "A free game. Three small puzzles about your dog.",
      posterSub: "Paperwork about living with a dog.",
      posterButton: "TAP HERE TO PLAY",
      cardHead: "BUREAU OF HUMAN MAINTENANCE",
      cardBook: "Canine Units",
      cardCopy: "White copy"
    },
    folderTab: "CASE FILE C-884",
    formLine: "LEASH LEFT {LEFT} OF {BUDGET}",
    stripLeash: "LEASH {LEFT}/{BUDGET}",
    instruction: "Read all five places and get home before the leash runs out. The leash cannot cross itself.",
    solvedInstruction: "Walk executed. Leash used: {USED} of {BUDGET}. Places read: 5 of 5. Filed in triplicate.",
    caption: "FIGURE 11: The walk, in progress.",
    solvedCaption: "FIG. 11: Planned (dots). Executed.",
    routeHead: "TODAY'S ROUTE",
    labels: { home: "HOME", stamp: "EXECUTED", bark: "BARK", zone: "Squirrel: 3 leash a square", hint: "HINT" },

    // The eight places. Each walk deals five of them, by the seed.
    // name: shown in the route list; the: used inside sentences; img: assets/walk/<img>.png
    places: [
      { id: "hydrant", name: "Fire hydrant", the: "the fire hydrant", img: "place_hydrant", headlines: [
        "Labrador was here. Also here. The comments section is mostly him.",
        "Letters: The Labrador writes in again about this hydrant. Same complaint.",
        "Correction: yesterday's Labrador was a different Labrador. The Bureau regrets it.",
        "Late edition: Two Units met here at 7:14 AM. Both left a statement."] },
      { id: "mailbox", name: "Mailbox", the: "the mailbox", img: "place_mailbox", headlines: [
        "Front page: The mail carrier came. The mail carrier left. The record holds.",
        "Mail carrier sighted at 11:02. Threat level: severe. He left. Win recorded.",
        "Notices: A catalog was delivered here. The Unit has reviewed it. Not for us.",
        "Opinion: The mailbox is the carrier's base of operations. Surveillance continues."] },
      { id: "lamp", name: "Lamp post", the: "the lamp post", img: "place_lamp", headlines: [
        "Society page: A poodle was seen here in a sweater. The street is discussing it.",
        "Night edition: Something passed this lamp post at 2 AM. Details withheld.",
        "Local: A new Unit has moved in two doors down. Full story at the next post.",
        "Lost and found: One tennis ball, last seen here. The Unit knows more than it says."] },
      { id: "fence", name: "Picket fence", the: "the picket fence", img: "place_fence", headlines: [
        "Arts: A cat sat on this fence for an hour. Reviews are mixed.",
        "Exclusive: The squirrel ran along this fence at speed. The Unit has the details.",
        "Real estate: The yard behind this fence gets the 2 PM sunbeam. No vacancies.",
        "Public notice: The dog behind this fence has opinions. All of them are loud."] },
      { id: "bench", name: "Park bench", the: "the park bench", img: "place_bench", headlines: [
        "Food section: A sandwich was eaten here in March. The Unit is still investigating.",
        "Business: The cheese market is up. The carrot market has not opened.",
        "Health: A jogger rested here. The Unit has read the full report. Twice.",
        "Events: Dog park at 4 PM. Response time will grow with your need to leave."] },
      { id: "busstop", name: "Bus stop", the: "the bus stop", img: "place_busstop", headlines: [
        "Travel: The car went somewhere without the Unit. An inquiry is under way.",
        "Timetable: Several Units waited here today. None of them took the bus.",
        "Commuters report a dropped muffin at 8:05. The Unit has opened a file.",
        "Arrivals: one bus, two pigeons, one small dog. The bus was not of interest."] },
      { id: "trashcan", name: "Trash can", the: "the trash can", img: "place_trashcan", headlines: [
        "Food section: Something was eaten near here. The Unit asks whether there is more.",
        "Breaking: Pizza crust, Tuesday. Officials are not commenting. The Unit is.",
        "Investigation: The lid was open for nine seconds. Nine seconds is enough.",
        "Recycling: The Unit has sorted the evidence by smell. Findings to follow."] },
      { id: "puddle", name: "Puddle", the: "the puddle", img: "place_puddle", headlines: [
        "Weather: Rain fell overnight. The Unit has looked outside and is fine with it.",
        "Weekend: More rain expected. The Unit has no plans to change its plans.",
        "Arts: A leaf has been floating here since Monday. The leaf has been warned.",
        "Puzzles: The Unit has been at this puddle for eleven minutes. Bring a coat."] }
    ],
    // obstacle pictures, picked per square by the seed. max = most per board.
    // The hedge (overflowIndex) fills any squares left once the caps are used up.
    obstacles: [
      { img: "prop_hedge", name: "a hedge", weight: 3, max: 2 },
      { img: "prop_flowers", name: "a flower bed", weight: 3, max: 2 },
      { img: "prop_car", name: "a parked car", weight: 2, max: 1 },
      { img: "prop_shed", name: "a shed", weight: 2, max: 2 },
      { img: "prop_gnome", name: "a garden gnome", weight: 2, max: 1 }
    ],
    obstacleOverflow: 0,

    buttons: {
      file: "The file", hint: "Hint", back: "Step back", fix: "Step back to fix", yes: "Yes", keep: "Keep walking",
      startOver: "Start over", again: "Walk again", next: "Next item"
    },
    // spoken names for the four move buttons and the board
    aria: {
      walk: "Walk {DIR}", dirs: { up: "up", right: "right", down: "down", left: "left" },
      toPlace: ", to {PLACE}", toHome: ", home", ring: ", squirrel ring, costs 3 leash", hint: ", the hint",
      board: "Map of the walk. The Unit is {WHERE}. {READ} of 5 places read. {LEFT} leash left.",
      atHome: "at home", atPlace: "at {PLACE}", onWalk: "out on the walk",
      dog: "The Unit", carrier: "The mail carrier", tree: "The squirrel tree", home: "Home",
      read: "read", unread: "not read yet", route: "Today's route"
    },

    notes: {
      startHead: "HOW THE WALK WORKS",
      start: "Tap a yellow square to walk. Each square costs 1 leash; squirrel squares cost 3.",
      startShortHead: "THE WALK",
      // the mail carrier's real rule (walk-rules.js): he walks his dotted line back and
      // forth, one square per move; the Unit may not step onto his square or the one he steps to
      firstHead: "THE MAIL CARRIER",
      first: "He walks his dotted line, a square per move. Never step where he is or is going.",
      hintedHead: "UNDER WAY",
      hinted: "Hint followed. Tap Hint again for the next square.",
      deadHead: "THE BUREAU DOUBTS THIS ROUTE",
      fixedHead: "STEPPED BACK TO FIX",
      fixed: "Stepped back {N} squares. The walk can be finished from here.",
      fixedOne: "Stepped back 1 square. The walk can be finished from here.",
      askHead: "START OVER?",
      ask: "Start this walk over?",
      refuseHead: "NOT THAT WAY",
      refuse: {
        blocked: "{THING} is in the way. The Unit has checked.",
        tree: "That is the squirrel's tree. The Unit may only look at it.",
        carrier: "The mail carrier is there, or about to be. Try another square.",
        leash: "The leash is already there. It cannot cross itself.",
        home: "Home stays closed until all five places are read.",
        short: "Not enough leash for that square. Squirrel squares cost 3.",
        far: "The Unit walks one square at a time. Tap a yellow square next to it.",
        here: "The Unit is already here. It is reading."
      },
      placeHead: "{NAME} · THE NEWS",
      ringHead: "RECALL NOTICE RC-001 · 3 LEASH",
      barkHead: "FORM C-303 · THREAT ASSESSED",
      outHead: "OUT OF LEASH · TAP STEP BACK",
      boxedHead: "NO WAY ON · TAP STEP BACK",
      backHead: "STEPPED BACK",
      back: "One square returned to the Bureau. The mail carrier stepped back too.",
      backHome: "The Unit is at home. There is nothing to step back from.",
      fileHead: "THE FILE",
      file: "The file is not in this test.",
      nextHead: "NEXT ITEM",
      next: "The next item is not in this test.",
      startOverHead: "NEW FORM",
      startOver: "The walk has been started over. The Unit was ready before you were.",
      solvedHead: "CASE FILE C-884 · FILED",
      hintHead: "HINT",
      // {DIR} is up, down, left or right (aria.dirs); the square is also marked HINT on the map
      hintPlace: "Walk {DIR}, to the square marked HINT. It heads for {PLACE}.",
      hintPlaceRing: "Walk {DIR}: a squirrel square, 3 leash. It heads for {PLACE}.",
      hintHome: "Walk {DIR}, to the square marked HINT. All five are read. This way is home.",
      hintHomeRing: "Walk {DIR}: a squirrel square, 3 leash. All five are read. This way is home.",
      hintBack: "This route cannot be finished from here. The walk still can. Tap Step back to fix.",
      solvedNoHint: "The walk is filed. No hint is needed."
    },

    // shown the moment a walk can no longer be finished (never called a failure)
    deadEnd: [
      "This route cannot be finished from here. The walk itself can be done. Step back to fix.",
      "The Bureau has run the numbers. This route will not close. Another will. Step back to fix.",
      "The leash and the map disagree here. The map wins. Step back to fix and try another way.",
      "This route does not reach home with all five read. Another route does. Step back to fix."
    ],

    squirrel: [
      "Squirrel detected. Recall functions suspended. The Unit has come back on its own.",
      "The Unit went to see the squirrel. The squirrel went up. The Unit came back.",
      "Was the squirrel apprehended? No. This field has always been pre-filled.",
      "Sighting report filed. Location of squirrel: the tree. It is always the tree.",
      "The Bureau does not expect to beat squirrels. It expects to outlast them.",
      "The Unit and the squirrel have exchanged views. Nothing was settled."
    ],

    bark: [
      "Threat level: severe. The mail carrier kept walking. Win recorded.",
      "The Unit barked. The mail carrier left. The procedure has never failed.",
      "Record: 1,305 wins, 0 losses. The mail carrier has not been told there is a score.",
      "Perimeter alert filed. The mail carrier was just passing. He always is.",
      "Bark logged. The Unit knows it is the mail carrier. That is the problem.",
      "Threat assessed as severe, severe and severe. He waved anyway."
    ],

    outOfLeash: [
      "The leash has run out. The Unit has sat down to wait for the paperwork.",
      "Leash exhausted. The Unit has sat down and is reading the nearest blade of grass.",
      "No leash left. The Bureau will issue more for every step you take back.",
      "The walk has reached the end of the leash. The Unit is fine with sitting here.",
      "Leash used up. The Unit is rereading the last place while you decide."
    ],

    boxedIn: [
      "The leash has wrapped around the Unit's plans. There is no way on from here.",
      "The Unit has walked into a corner and is reading it. Nothing else is open.",
      "LEASH: a line connecting two parties who disagree about direction. Both are stuck.",
      "Every way on is hedge, leash or mail carrier. The Unit has sat down about it."
    ],

    solved: [
      "The walk was planned as a straight line. It was executed as the news.",
      "All five places read, comments included. The dotted line has been reported missing.",
      "Exercise achieved: some. News achieved: all of it. The Unit considers this a success.",
      "The Unit is home and fully informed. It has brought the paper in.",
      "Walk complete. The Unit would like to discuss a second walk."
    ]
  };
  root.WALK_CONTENT = C;
  if (typeof module !== "undefined" && module.exports) module.exports = C;
})(typeof window !== "undefined" ? window : globalThis);
