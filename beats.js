// ===== IDBIGGBOY STUDIO SETTINGS: this is the file you edit =====

// ---------- MY SONGS: one line per song, keep the comma at the end ----------
const MY_SONGS = [
  {
    title: "Dhabi",
    genre: "Amapiano",
    bpm: 113,
    key: "C min",
    mood: "Hype",
    file: "audio/Dhabi.mp3",
  },

  {
    title: "Fakestep",
    genre: "Hiphop",
    bpm: 147,
    key: "C min",
    mood: "Hype",
    file: "audio/Fakestep.mp3",
  },

  {
    title: "iHolo",
    genre: "Gqom",
    bpm: 120,
    key: "C min",
    mood: "Hype",
    file: "audio/iHolo.mp3",
  },

  {
    title: "Jepa",
    genre: "Amapiano",
    bpm: 113,
    key: "C min",
    mood: "Hype",
    file: "audio/Jepa.mp3",
  },

  {
    title: "Racic",
    genre: "Hiphop",
    bpm: 147,
    key: "C min",
    mood: "Hype",
    file: "audio/Racic.mp3",
  },

  {
    title: "Amabala",
    genre: "Amapiano",
    bpm: 112,
    key: "C min",
    mood: "Hype",
    file: "audio/Amabala.mp3",
  },

  {
    title: "Artery",
    genre: "Hiphop",
    bpm: 147,
    key: "C min",
    mood: "Hype",
    file: "audio/Artery.mp3",
  },

  {
    title: "Blood",
    genre: "Hiphop",
    bpm: 138,
    key: "C min",
    mood: "Hype",
    file: "audio/Blood.mp3",
  },

  {
    title: "Enemy",
    genre: "Hiphop",
    bpm: 147,
    key: "C min",
    mood: "Hype",
    file: "audio/Enemy.mp3",
  },

  {
    title: "RareShxt",
    genre: "Amapiano",
    bpm: 112,
    key: "C min",
    mood: "Hype",
    file: "audio/RareShxt.mp3",
  },

  {
    title: "Macala",
    genre: "Amapiano",
    bpm: 112,
    key: "C min",
    mood: "Hype",
    file: "audio/Macala.mp3",
  },
];
// ----------------------------------------------------------------------------
const STORE = {
  whatsapp: "27657290480", // your number with country code, digits only, e.g. "27XXXXXXXXX"
  email: "idbiggboy@gmail.com", // your email address
  currency: "R",
  dealEvery3: true, // buy 3 beats, the cheapest one is free
  previewSeconds: 90,
};
const LICENSES = {
  lease: {
    name: "MP3 lease",
    price: 200,
    files: "MP3",
    streams: "Up to 50 000 streams",
    videos: "1 music video",
    own: "Non-exclusive",
  },
  premium: {
    name: "WAV + stems",
    price: 300,
    files: "MP3, WAV, stems",
    streams: "Up to 500 000 streams",
    videos: "3 music videos",
    own: "Non-exclusive",
  },
  exclusive: {
    name: "Exclusive",
    price: 2000,
    files: "MP3, WAV, stems",
    streams: "Unlimited",
    videos: "Unlimited",
    own: "Only yours. Beat is removed from the store",
  },
};
const GENRES = {
  hiphop: {
    name: "Hip hop",
    color: "#9d5cff",
    line: "Dusty drums, warm keys and room for bars.",
  },
  drill: {
    name: "Drill",
    color: "#3d8bff",
    line: "Sliding 808s, skippy hats, cold melodies.",
  },
  trap: {
    name: "Trap",
    color: "#ff4fb8",
    line: "Heavy 808s, hat rolls and half-time bounce.",
  },
  amapiano: {
    name: "Amapiano",
    color: "#c77dff",
    line: "Log drum, shakers and jazzy chords from Mzansi.",
  },
  gqom: {
    name: "Gqom",
    color: "#ff77c8",
    line: "Dark, broken Durban kicks built for the floor.",
  },
};
// Each beat: title, genre, bpm, key, mood, seed (changes the demo sound).
// Demo beats. Your songs above replace the demos in their genre.
const BEATS = [];
(function () {
  const keys = ["C min", "D min", "E min", "F min", "G min", "A min"];
  const set = {
    hiphop: [
      ["Corner Stories", 90, "Soulful"],
      ["Golden Era", 86, "Chill"],
      ["Kasi Poetry", 94, "Soulful"],
      ["Night Shift", 88, "Dark"],
      ["Crown Talk", 96, "Hype"],
      ["Rain Check", 84, "Chill"],
    ],
    drill: [
      ["Ice Road", 142, "Dark"],
      ["No Sleep", 144, "Hype"],
      ["Grey Skies", 140, "Soulful"],
      ["Block Signal", 143, "Hype"],
      ["Cold Front", 141, "Dark"],
      ["Last Train", 138, "Chill"],
    ],
    trap: [
      ["Purple Smoke", 140, "Chill"],
      ["Big Moves", 146, "Hype"],
      ["Vault", 132, "Dark"],
      ["Moonwalker", 150, "Hype"],
      ["Lonely Wins", 136, "Soulful"],
      ["Midnight Run", 142, "Dark"],
    ],
    amapiano: [
      ["Sunday Chisa", 112, "Chill"],
      ["Log Drum Lover", 113, "Hype"],
      ["Jozi Lights", 111, "Soulful"],
      ["Yanos Forever", 115, "Hype"],
      ["Soft Life", 110, "Chill"],
      ["Late Groove", 112, "Dark"],
    ],
    gqom: [
      ["Durban Night", 126, "Dark"],
      ["Bhenga", 128, "Hype"],
      ["Taxi Rank", 124, "Hype"],
      ["Shaya", 127, "Dark"],
      ["Umlazi Bounce", 125, "Hype"],
      ["After Tears", 122, "Soulful"],
    ],
  };
  let n = 1;
  for (const g in set)
    set[g].forEach((b, i) => {
      BEATS.push({
        id: g + "-" + (i + 1),
        genre: g,
        title: b[0],
        bpm: b[1],
        mood: b[2],
        key: keys[(n * 7 + Math.floor(n / 4)) % 6],
        seed: n++ * 977,
      });
    });
})();

// adds your songs to the store (no need to change this part)
(function () {
  const clean = MY_SONGS.map((s, i) =>
    Object.assign({ bpm: 112, key: "C min", mood: "Hype", seed: i + 1 }, s, {
      id: "my-" + (i + 1),
      genre: String(s.genre)
        .toLowerCase()
        .replace(/[^a-z]/g, ""),
    }),
  ).filter((s) => {
    if (GENRES[s.genre]) return true;
    console.warn("Unknown genre for " + s.title);
    return false;
  });
  const mine = new Set(clean.map((s) => s.genre));
  const demos = BEATS.filter((b) => !mine.has(b.genre));
  BEATS.length = 0;
  BEATS.push(...clean, ...demos);
})();
