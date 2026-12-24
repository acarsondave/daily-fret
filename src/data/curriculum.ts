// The JustinGuitar course outline: titles, codes, grades, order and links, read from the public site.
// No lesson text. This file was generated, so change the data rather than its layout.

/** Where a lesson lives on the course site. */
export const LESSON_BASE = 'https://www.justinguitar.com/guitar-lessons/';

export interface CurriculumLesson {
  slug: string;
  /** Course code this lesson belongs to, e.g. 'bg1'. */
  track: string;
  /** The site's own lesson code, e.g. 'b1-403'. Authoritative for ordering. */
  code: string;
  /** Null when the lesson sits in a companion series rather than a numbered module. */
  module: number | null;
  position: number;
  title: string;
  /** YouTube id of the lesson video, where the course names one. */
  videoId?: string;
}

export const lessonUrl = (lesson: CurriculumLesson): string => LESSON_BASE + lesson.slug;

export interface CurriculumModule {
  /** Null for a companion series the course names rather than numbers. */
  number: number | null;
  /** Runs alongside the taught path rather than being part of it. */
  companion: boolean;
  /** The course's own module code, e.g. 'BG04'. */
  reference: string;
  title: string;
  /** Null only where a module genuinely spans more than one grade. */
  grade: number | null;
  /** Every lesson in the module, including any we cannot read. */
  lessonCount: number;
  /** How many of those are paid, and so absent from `lessons` below. */
  paidNotListed: number;
  lessons: string[];
}

export interface CurriculumTrack {
  code: string;
  /** Distinguishing name. The site titles all three beginner grades alike. */
  title: string;
  /** Exactly what the site calls it. */
  siteTitle: string;
  /** A course can span grades; the classic beginner course spans three. */
  grades: number[];
  order: number | null;
  legacy: boolean;
  modules: CurriculumModule[];
}

export interface Curriculum {
  source: { site: string; note: string; builtAt: string };
  counts: { tracks: number; modules: number; lessons: number; paidNotListed: number };
  tracks: CurriculumTrack[];
  lessons: CurriculumLesson[];
}

// Not `as const`: it would mint thousands of literal types for no gain and
// make every consumer fight the checker to pass a plain string.
export const CURRICULUM: Curriculum = {
  "source": {
    "site": "https://www.justinguitar.com",
    "note": "Each lesson page publishes its own content as JSON; this is the site's own module membership, taught order and grade, not inferred from lesson codes.",
    "builtAt": "2026-08-09"
  },
  "counts": {
    "tracks": 23,
    "modules": 142,
    "lessons": 1276,
    "paidNotListed": 126
  },
  "tracks": [
    {
      "code": "blim2",
      "title": "Blues Immersion",
      "siteTitle": "Blues Immersion",
      "grades": [
        0
      ],
      "order": 0,
      "legacy": false,
      "modules": [
        {
          "number": 2,
          "companion": false,
          "reference": "BLIM-U2-2",
          "title": "The Chicago Masters",
          "grade": 0,
          "lessonCount": 26,
          "paidNotListed": 25,
          "lessons": [
            "corrected-lick-transcription-exercise-1-blim-u1-24-ce3"
          ]
        },
        {
          "number": 6,
          "companion": false,
          "reference": "BLIM-U6-2",
          "title": "The Blues Today",
          "grade": 0,
          "lessonCount": 24,
          "paidNotListed": 23,
          "lessons": [
            "corrected-lick-transcription-exercise-5-blim-u5-24-ce3"
          ]
        }
      ]
    },
    {
      "code": "ear",
      "title": "Ear Training",
      "siteTitle": "Ear Training",
      "grades": [
        0,
        1,
        2,
        3
      ],
      "order": 0,
      "legacy": false,
      "modules": [
        {
          "number": null,
          "companion": true,
          "reference": "EAR0",
          "title": "Ear Training - Introduction",
          "grade": 0,
          "lessonCount": 3,
          "paidNotListed": 0,
          "lessons": [
            "the-7-amazing-benefits-of-ear-training-et-001",
            "play-what-you-hear-exercise-et-002",
            "learning-to-sing-for-ear-training-et-003"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "EARR",
          "title": "Ear Training - Reference",
          "grade": 0,
          "lessonCount": 2,
          "paidNotListed": 0,
          "lessons": [
            "song-references-for-interval-ear-training-et-099",
            "intervals-on-the-guitar-neck-et-098"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "EAR1",
          "title": "Ear Training Grade 1",
          "grade": 1,
          "lessonCount": 6,
          "paidNotListed": 0,
          "lessons": [
            "the-perfect-5th-interval-et-101",
            "the-perfect-4th-interval-et-102",
            "the-perfect-octave-interval-et-103",
            "how-to-test-your-ears-et-104",
            "grade-1-ear-training-test-et-105",
            "grade-1-test-answers-et-106"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "EAR2",
          "title": "Ear Training Grade 2",
          "grade": 2,
          "lessonCount": 5,
          "paidNotListed": 0,
          "lessons": [
            "the-major-2nd-interval-et-201",
            "the-major-3rd-interval-et-202",
            "super-helpful-vocal-exercise-et-203",
            "grade-2-ear-training-test-et-204",
            "grade-2-test-answers-et-205"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "EAR3",
          "title": "Ear Training Grade 3",
          "grade": 3,
          "lessonCount": 7,
          "paidNotListed": 0,
          "lessons": [
            "the-major-6th-interval-et-301",
            "the-major-7th-interval-et-302",
            "the-mental-fretboard-development-et-303",
            "grade-3-ear-training-test-et-304",
            "grade-3-test-answers-et-305",
            "grade-3-quickfire-test-et-306",
            "grade-3-quickfire-answers-et-307"
          ]
        }
      ]
    },
    {
      "code": "fun",
      "title": "Playground",
      "siteTitle": "Playground",
      "grades": [
        0,
        1,
        4
      ],
      "order": 0,
      "legacy": false,
      "modules": [
        {
          "number": null,
          "companion": true,
          "reference": "BITES",
          "title": "Quick Lessons",
          "grade": 0,
          "lessonCount": 3,
          "paidNotListed": 0,
          "lessons": [
            "why-your-chords-always-buzz-fix-this-yt-2026-02",
            "broad-vs-focused-practice-which-works-best-yt-2026-01",
            "major-7-to-major-6-chord-change-plus-latin-groove-bites-001"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "FOOD",
          "title": "Food For Thought",
          "grade": 0,
          "lessonCount": 45,
          "paidNotListed": 27,
          "lessons": [
            "profiling-me-gt-293",
            "beauty-in-dissonance-gt-287",
            "manipulation-vs-memorization-gt-284",
            "making-the-blues-changes-gt-283",
            "making-music-history-maps-gt-281",
            "altered-tuning-fun-part-2-gt-277",
            "altered-tuning-fun-part-1-gt-276",
            "shaking-off-the-nerves-gt-272",
            "play-piano-in-15-minutes-gt-267",
            "mindful-listening-gt-263",
            "5-minute-miracles-gt-262",
            "unlock-neck-with-step-up-on-the-b-gt-261",
            "playing-what-you-hear-gt-260",
            "what-you-can-t-do-gt-258",
            "the-holistic-practice-routine-gt-257",
            "how-to-overcome-stage-anxiety-cm-001",
            "how-to-rekindle-the-love-for-guitar-aw-003",
            "is-reading-notation-worth-the-effort-aw-008"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "GEAR",
          "title": "Gear Reviews",
          "grade": 0,
          "lessonCount": 8,
          "paidNotListed": 0,
          "lessons": [
            "tonewoodamp-2-acoustic-guitar-effects-with-mike-dawes-and-justin-gr-102",
            "review-boss-katana-gen-3-guitar-amplifier-gr-101",
            "justin-s-at-andertons-buying-your-first-guitar-and-001",
            "the-pedal-board-that-grows-d-addario-xpnd-aw-010",
            "coated-or-plain-acoustic-strings-d-addario-xt-xs-and-phosphor-bronze-gr-100",
            "review-waza-air-headphone-amplifier-all-in-one-gr-000",
            "all-about-travel-guitars-aw-006",
            "boss-katana-mk-ii-review-ka-101"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "IWTM",
          "title": "Interviews",
          "grade": 0,
          "lessonCount": 32,
          "paidNotListed": 0,
          "lessons": [
            "matt-schofield-groove-chords-blues-language-pd-0002",
            "chris-buck-makes-rhythm-guitar-sound-easy-pd-0003",
            "how-philip-sayce-finds-his-blues-voice-pd-0001",
            "bjj-guitar-justin-visits-the-gracie-university-bjj-001",
            "jens-larsen-teaches-justin-jazz-guitar-lesson-jl-001",
            "justin-reacts-mike-dawes-jump-van-halen-cover-md-001",
            "ariel-posen-music-philosophy-sk-005",
            "simon-mcbride-rock-sk-004",
            "tim-pierce-layering-parts-sk-003",
            "jim-campilongo-misty-chord-melody-sk-002",
            "josh-smith-killer-blues-chords-sk-001",
            "chris-buck-articulations-cb-001",
            "chat-play-cb-000",
            "playing-behind-the-slide-ap-002",
            "how-long-fine-tuning-ap-050",
            "getting-into-slide-guitar-ap-001",
            "ant-law-interview-with-a-jazz-monster-in-102",
            "violining-technique-with-special-guest-quist-in-101",
            "the-history-of-guitar-techniques-magazine-in-100",
            "gordon-giltrap-interview-2012-ma-012",
            "mike-dawes-interview-2012-ma-010",
            "michael-fix-interview-2012-ma-011",
            "martin-taylor-interview-2015-ma-009",
            "pierre-bensusan-interview-2015-ma-008",
            "jim-campilongo-interview-2010-ma-007",
            "martin-taylor-interview-2010-ma-006",
            "stevie-vai-interview-2010-ma-005",
            "pat-martino-interview-1-2-ma-003",
            "pat-martino-interview-2-2-ma-004",
            "larry-carlton-interview-2008-ma-002",
            "tommy-emmanuel-interview-ma-001",
            "joe-robinson-on-fingerstyle-techniques-cla-022"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "JUSG",
          "title": "Justin's Guitars",
          "grade": 0,
          "lessonCount": 8,
          "paidNotListed": 0,
          "lessons": [
            "justin-s-main-acoustic-froggy-bottom-jg-004",
            "gray-guitar-custom-build-jg-003",
            "gretsch-malcolm-young-model-jg-002",
            "fender-strat-plus-deluxe-jg-001",
            "maton-court-jester-custom-shop-gg-103",
            "maton-messiah-gg-102",
            "maton-mini-gg-101",
            "justin-s-guitars-list-and-info-gg-001"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "LEG",
          "title": "Legacy Lessons",
          "grade": 0,
          "lessonCount": 9,
          "paidNotListed": 0,
          "lessons": [
            "brown-eyed-girl-legacy-lesson-leg-001",
            "house-of-the-rising-sun-legacy-lesson-leg-002",
            "fast-car-legacy-lesson-leg-003",
            "dreams-legacy-lesson-leg-004",
            "wonderwall-legacy-lesson-leg-005",
            "everybody-hurts-legacy-lesson-leg-006",
            "blackbird-legacy-lesson-leg-007",
            "heart-of-gold-legacy-lesson-leg-008",
            "all-i-want-is-you-legacy-lesson-leg-2017"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "LINK",
          "title": "Justin Recommends",
          "grade": 0,
          "lessonCount": 6,
          "paidNotListed": 3,
          "lessons": [
            "justin-s-guitar-gift-guide-2025-jrec-0025",
            "youtube-setup-a-tour-of-justin-s-studio-jr-002",
            "10-life-changing-hacks-jr-001"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "LIVE",
          "title": "Live Streams",
          "grade": 0,
          "lessonCount": 24,
          "paidNotListed": 0,
          "lessons": [
            "justinguitar-community-live-stream-3-lv-216",
            "live-discovering-grant-green-jazz-guitar-transcribing-lv-215",
            "2018-jun-12-exploring-boss-dm-2w-lv-214",
            "2018-jun-05-practice-and-q-and-a-lv-213",
            "2018-may-16-justin-and-the-captain-live-chat-lv-212",
            "2018-feb-21-mike-dawes-justin-explore-the-tonewood-amp-lv-211",
            "2018-feb-28-testing-line-6-helix-verb-and-delays-on-acoustic-lv-210",
            "2018-feb-27-arranging-jazz-standard-alice-in-wonderland-lv-209",
            "2018-feb-19-live-blues-jamming-practice-lv-208",
            "2018-feb-17-mike-dawes-is-hanging-out-lv-207",
            "live-test-driving-my-acoustic-froggy-bottom-m-lv-203",
            "2016-apr-02-live-stream-lv-107",
            "2016-mar-05-modes-special-lv-106",
            "2016-feb-27-live-stream-lv-105",
            "2016-feb-06-open-q-a-lv-104b",
            "2016-feb-06-beginner-q-a-lv-104",
            "2016-jan-30-open-q-a-lv-103b",
            "2016-jan-30-beginner-q-a-lv-103",
            "2016-jan-23-open-q-a-lv-102b",
            "2016-jan-23-beginner-q-a-lv-102",
            "2016-jan-16-open-q-a-lv-101b",
            "2016-jan-16-beginner-hour-lv-101",
            "2016-jan-09-open-q-a-lv-100b",
            "2016-jan-09-beginner-hour-lv-100"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "NEWS",
          "title": "Newsletter Archive",
          "grade": 0,
          "lessonCount": 28,
          "paidNotListed": 0,
          "lessons": [
            "newsletter-archives-will-no-longer-be-updated-nws-029",
            "news-the-most-special-newsletter-of-the-year-nws-028",
            "news-your-shot-at-a-unique-guitar-nws-027",
            "news-free-tool-strumming-machine-nws-026",
            "news-win-my-suhr-alt-t-electric-guitar-nws-025",
            "news-how-are-you-doing-nws-024",
            "news-a-special-thank-you-to-metallica-nws-023",
            "news-an-important-clarification-nws-022",
            "news-add-a-pro-touch-to-your-rhythm-guitar-nws-021",
            "news-strumming-sos-more-nws-020",
            "news-i-want-to-see-you-play-nws-019",
            "news-knockin-on-more-nws-018",
            "loads-of-life-stuff-giveaway-new-ebooks-nws-017",
            "news-hey-from-tasmania-nws-015",
            "a-special-lesson-for-older-learners-over-25-nws-014",
            "come-together-much-more-nws-013",
            "chord-library-win-an-ipad-nws-012",
            "songbook-tabs-auto-scroll-and-more-nws-011",
            "you-ve-got-a-friend-in-me-nws-010",
            "the-chain-by-fleetwood-mac-more-nws-009",
            "beginner-grade-3-available-now-nws-008",
            "deals-sneak-peek-at-grade-3-nws-007",
            "a-brand-new-experience-at-justinguitar-nws-006",
            "here-comes-the-sun-nws-005",
            "win-a-free-subscription-to-my-app-nws-004",
            "what-songs-should-you-practice-on-guitar-nws-003",
            "easy-triads-tons-of-new-songs-and-news-nws-002",
            "the-ultimate-guide-to-barre-chords-is-here-nws-001"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "NEWZ",
          "title": "JustinGuitar News ",
          "grade": 0,
          "lessonCount": 24,
          "paidNotListed": 6,
          "lessons": [
            "join-the-wish-you-were-here-at-50-intro-challenge-wuwh-00",
            "how-to-win-4-private-classes-with-an-approved-teacher-camp-0001",
            "world-string-change-day-giveaway-new-video-series-launch-news-0012",
            "playin-it-forward-we-re-crossing-new-borders-pif-0001",
            "get-a-stunning-prs-custom-guitar-for-only-5-raf-003",
            "free-download-12-days-of-christmas-songs-booklet-nws-10",
            "justinguitar-is-playin-it-forward-free-guitars-for-those-in-need-nws-035",
            "justinguitar-lessons-songs-app-gift-cards-are-now-available-news-115",
            "20-years-ago-nws-12",
            "black-friday-sale-2022-boost-your-guitar-journey-nws-11",
            "what-s-the-justinguitar-grade-system-all-about-nws-9",
            "understanding-the-donation-system-phy-001",
            "grade-3-new-lessons-available-feedback-newz-8",
            "101-children-s-easy-timeless-songs-you-can-play-on-the-guitar-or-the-ukulele-newz-5",
            "justinguitar-teachers-book-with-jim-campilongo-mike-dawes-nws-016",
            "justinguitar-is-ad-free-newz-4",
            "scam-alert-newz-2",
            "planning-to-learn-guitar-this-summer-newz-1"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "QUIK",
          "title": "Quick Tips",
          "grade": 0,
          "lessonCount": 33,
          "paidNotListed": 1,
          "lessons": [
            "secure-your-cable-qt-001",
            "your-heartbeat-guides-the-tempo-qt-002",
            "always-use-strap-locks-qt-003",
            "how-to-roll-up-your-cables-qt-004",
            "always-ask-why-demand-proof-qt-006",
            "set-your-strap-for-optimum-performance-qt-007",
            "it-s-all-about-rhythm-qt-008",
            "explore-your-gear-qt-010",
            "practice-breaking-strings-qt-011",
            "express-your-feelings-qt-012",
            "use-volume-to-clean-up-the-dirt-qt-013",
            "what-the-listener-hears-qt-014",
            "learn-basic-piano-skills-qt-015",
            "don-t-play-over-the-singer-qt-016",
            "eyebrow-finger-lube-qt-017",
            "record-yourself-qt-018",
            "use-someone-else-s-ears-qt-019",
            "how-to-fix-a-loose-strap-pin-qt-020",
            "protect-your-hearing-qt-021",
            "sock-neck-mute-qt-022",
            "take-care-of-your-posture-qt-023",
            "why-is-strumming-so-hard-aw-001",
            "fingerstyle-vs-strumming-aw-002",
            "should-you-buy-a-guitar-online-aw-004",
            "beginner-day-1-guitar-quick-start-aw-007",
            "classic-e-blues-shuffle-59-001",
            "d-chord-using-a-c-shape-59-002",
            "the-i-to-iv-blues-climb-59-003",
            "luke-s-rosanna-bend-59-004",
            "rapid-natural-harmonic-trick-59-005",
            "uber-fast-trill-tapping-59-006",
            "capo-the-chords-to-best-suit-your-voice-ch-701"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "RUTB",
          "title": "Rut Busters",
          "grade": 0,
          "lessonCount": 21,
          "paidNotListed": 0,
          "lessons": [
            "rut-busters-ep-1-the-language-of-music-rb-001",
            "rut-busters-ep-2-groovin-on-the-6-rb-002",
            "rut-busters-ep-3-chord-specific-licks-rb-003",
            "rut-busters-ep-4-how-to-practice-rb-004",
            "rut-busters-ep-5-chords-in-keys-rb-005",
            "rut-busters-ep-6-what-key-am-i-in-rb-006",
            "rut-busters-ep-7-sussing-out-rb-007",
            "rut-busters-ep-8-unlocking-the-caged-rb-008",
            "rut-buster-ep-9-exploring-chord-extension-rb-009",
            "rut-buster-ep-10-hendrix-fills-rb-010",
            "lee-s-private-lesson-1-cp-001",
            "lee-s-private-lesson-2-cp-002",
            "lee-s-private-lesson-3-cp-003",
            "lee-s-private-lesson-4-cp-004",
            "lee-s-private-lesson-5-cp-005",
            "lee-s-private-lesson-6-cp-006",
            "lee-s-private-lesson-7-cp-007",
            "lee-s-private-lesson-8-cp-008",
            "lee-s-private-lesson-9-cp-009",
            "lee-s-private-lesson-10-cp-010",
            "lee-s-private-lesson-11-cp-011"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "SOFA",
          "title": "Justin's Sofa Showcase",
          "grade": 0,
          "lessonCount": 5,
          "paidNotListed": 0,
          "lessons": [
            "student-highlight-small-town-sci-fi-sof-1",
            "sofa-showcase-wolf-moon-ss-004",
            "sofa-showcase-samuel-jack-ss-003",
            "sofa-showcase-klara-ss-002",
            "sofa-showcase-davy-denke-ss-001"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "TAPL",
          "title": "Tracks And Playlists",
          "grade": 0,
          "lessonCount": 10,
          "paidNotListed": 5,
          "lessons": [
            "10-sing-along-songs-you-should-know-on-guitar-tp-02",
            "neil-young-song-lessons-my-favorites-tp-01",
            "easy-advanced-christmas-songs-to-play-on-guitar-bb-003",
            "8-halloween-songs-to-play-on-the-guitar-bl-104",
            "justinguitar-s-top-10-blues-albums-re-666"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "GIVE",
          "title": "Giveaways",
          "grade": 1,
          "lessonCount": 8,
          "paidNotListed": 0,
          "lessons": [
            "win-a-prs-se-ce24-with-the-justinguitar-song-challenge-comp-001",
            "12-days-of-guitar-giveaway-nws-037",
            "giveaway-d-addario-practical-music-theory-and-more-gw-3",
            "raffle-win-a-unique-gray-guitar-rf-002",
            "raffle-my-suhr-alt-t-guitar-can-be-yours-for-3-rf-001",
            "download-share-win-gw-2",
            "700-songs-giveaway-katana-amp-guitar-pro-more-gw-1",
            "win-an-ipad-the-big-guitar-survey-sv-01"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "TAMD",
          "title": "Justin Teaches Tammy",
          "grade": 4,
          "lessonCount": 12,
          "paidNotListed": 0,
          "lessons": [
            "tammy-lesson-1-td-001",
            "tammy-lesson-2-td-002",
            "tammy-lesson-3-td-003",
            "tammy-lesson-4-td-004",
            "tammy-lesson-5-td-005",
            "tammy-lesson-6-td-006",
            "tammy-lesson-7-td-007",
            "tammy-lesson-8-td-008",
            "tammy-lesson-9-td-009",
            "tammy-lesson-10-td-010",
            "tammy-lesson-11-td-011",
            "tammy-lesson-12-td-012"
          ]
        }
      ]
    },
    {
      "code": "gtr",
      "title": "Guitars, Amps & Effects",
      "siteTitle": "Guitars, Amps & Effects",
      "grades": [
        0,
        1
      ],
      "order": 0,
      "legacy": false,
      "modules": [
        {
          "number": null,
          "companion": true,
          "reference": "GACS",
          "title": "Guitar Accessories",
          "grade": 0,
          "lessonCount": 7,
          "paidNotListed": 0,
          "lessons": [
            "the-hoolahan-slide-gg-401",
            "gruv-gear-fret-wrap-review-gg-402",
            "line6-relay-g10-wireless-system-gg-403",
            "sissel-sitfit-back-saver-gg-405",
            "acoustic-string-shoot-out-gg-013",
            "d-addario-cinch-fit-strap-lock-gg-406",
            "50-guitar-pick-can-you-hear-it-gg-324"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "GAMP",
          "title": "All About Guitar Amplifiers",
          "grade": 0,
          "lessonCount": 4,
          "paidNotListed": 0,
          "lessons": [
            "getting-great-guitar-tone-gg-010",
            "speaker-cabinets-and-ohms-gg-011",
            "justin-s-amps-gg-002",
            "justin-s-amp-rig-2007-gg-009"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "GFXA",
          "title": "All About Guitar Effects",
          "grade": 0,
          "lessonCount": 9,
          "paidNotListed": 0,
          "lessons": [
            "effect-pedal-order-fx-151",
            "reverb-what-how-history-fx-201",
            "reverb-examples-to-hear-fx-202",
            "echo-tape-delay-analog-delay-and-digital-delay-fx-301",
            "delay-examples-to-hear-fx-302",
            "delay-parameters-to-adjust-fx-303",
            "delay-settings-to-start-exploring-fx-304",
            "delay-pedal-mini-reviews-fx-305",
            "how-to-use-a-looper-pedal-fx-402"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "GSCC",
          "title": "Set Up Your Electric Guitar",
          "grade": 0,
          "lessonCount": 7,
          "paidNotListed": 0,
          "lessons": [
            "condition-report-assessment-cc-101",
            "truss-rod-adjustments-cc-102",
            "guitar-action-string-heights-cc-103",
            "adjusting-saddle-height-cc-104",
            "adjusting-the-nut-cc-105",
            "adjusting-the-intonation-cc-106",
            "recap-output-jack-problems-cc-107"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "HCGS",
          "title": "Change Strings with Justin",
          "grade": 0,
          "lessonCount": 5,
          "paidNotListed": 0,
          "lessons": [
            "how-often-should-you-really-change-guitar-strings-hts-0001",
            "how-to-change-electric-guitar-strings-prs-guitars-hts-0002",
            "how-to-change-acoustic-guitar-strings-hts-0003",
            "how-to-change-strings-on-a-les-paul-guitar-hts-0004",
            "what-string-gauge-should-we-use-hts-0005"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "KATA",
          "title": "Boss Katana",
          "grade": 0,
          "lessonCount": 31,
          "paidNotListed": 3,
          "lessons": [
            "boss-katana-50-unboxing-exploring-ka-001",
            "installing-the-boss-tone-studio-ka-002",
            "importing-patches-into-tone-studio-ka-005",
            "boss-tone-studio-software-overview-ka-110",
            "effect-slot-overview-ka-120",
            "katana-effect-chain-ka-130",
            "booster-parameters-overview-ka-200",
            "katana-boost-effect-types-ka-201",
            "t-wah-effect-patch-ka-321",
            "all-about-reverb-ka-501",
            "tone-tips-with-juca-nery-ka-900",
            "about-the-katana-patches-kp-000",
            "katana-patch-kleen-start-ka-700",
            "sweet-home-alabama-tsl-kp-001",
            "highway-to-hell-tsl-kp-002",
            "smells-like-teen-spirit-tsl-kp-003",
            "slow-dancing-in-a-burning-room-tsl-kp-004",
            "mary-had-a-little-lamb-tsl-kp-005",
            "killing-in-the-name-tsl-kp-006",
            "little-wing-tsl-kp-007",
            "sultans-of-swing-tsl-kp-008",
            "under-the-bridge-tsl-kp-009",
            "folsom-prison-blues-tsl-kp-010",
            "gravity-john-mayer-tsl-kp-101",
            "get-lucky-daft-punk-tsl-kp-102",
            "alive-pearl-jam-tsl-ka-103",
            "dirty-deed-ac-dc-tsl-ka-104",
            "basket-case-green-day-tsl-ka-105"
          ]
        },
        {
          "number": 2026,
          "companion": false,
          "reference": "GTQ",
          "title": "Guitar Tone Quest",
          "grade": 0,
          "lessonCount": 1,
          "paidNotListed": 0,
          "lessons": [
            "guitar-amp-pedal-tone-controls-finally-explained-gtq-0001"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "GG00",
          "title": "Beginner Guitar Buying Guides",
          "grade": 1,
          "lessonCount": 9,
          "paidNotListed": 0,
          "lessons": [
            "guitar-anatomy-b0-010",
            "what-s-the-best-guitar-for-beginners-b0-020",
            "top-10-tips-for-buying-a-guitar-b0-030",
            "beginner-electric-guitar-buyers-guide-b0-035",
            "beginner-guitar-amp-buyers-guide-b0-037",
            "what-guitar-accessories-do-you-need-b0-040",
            "beginner-guide-to-effects-pedals-b0-050",
            "62-electric-guitar-vs-my-custom-fender-b0-060",
            "cheapest-acoustic-guitar-on-amazon-vs-7500-froggy-bottom-b0-070"
          ]
        }
      ]
    },
    {
      "code": "kno",
      "title": "Knowledge Base",
      "siteTitle": "Knowledge Base",
      "grades": [
        0
      ],
      "order": 0,
      "legacy": false,
      "modules": [
        {
          "number": null,
          "companion": true,
          "reference": "ALTU",
          "title": "Altered Tunings",
          "grade": 0,
          "lessonCount": 9,
          "paidNotListed": 0,
          "lessons": [
            "drop-d-tuning-es-021",
            "double-drop-d-tuning-es-022",
            "dadgad-tuning-es-023",
            "open-g-tuning-es-031",
            "open-d-tuning-es-032",
            "open-e-tuning-es-033",
            "tuning-in-4ths-p4-es-041",
            "nashville-tuning-es-034",
            "kinda-nashville-tuning-es-036"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "GTM1",
          "title": "Guitar Maintenance 1",
          "grade": 0,
          "lessonCount": 13,
          "paidNotListed": 6,
          "lessons": [
            "all-about-guitar-strings-gm-102",
            "handy-string-change-tools-gm-103",
            "how-to-change-strings-on-an-electric-guitar-1-2-gm-104",
            "how-to-change-strings-on-an-electric-guitar-2-2-gm-104b",
            "how-to-change-strings-on-an-acoustic-guitar-gm-105",
            "tips-for-flying-with-a-guitar-gm-111",
            "wobbly-whammy-bar-fix-gg-012"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "PRNT",
          "title": "Print Blank TAB & Manuscript",
          "grade": 0,
          "lessonCount": 6,
          "paidNotListed": 0,
          "lessons": [
            "blank-necks-diagrams-chord-boxes-bp-100",
            "blank-tab-paper-bp-200",
            "blank-manuscript-paper-bp-300",
            "blank-tab-manuscript-bp-400",
            "blank-chord-finding-method-bp-500",
            "blank-practice-routines-bp-600"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "TUNE",
          "title": "Tune Your Guitar",
          "grade": 0,
          "lessonCount": 6,
          "paidNotListed": 0,
          "lessons": [
            "tune-your-guitar-using-a-tuner-tu-001",
            "tune-up-with-reference-pitches-tu-002",
            "no-tuner-learn-how-to-tune-your-guitar-by-ear-using-harmonics-bites-0001",
            "5th-fret-tuning-technique-tu-003",
            "tune-your-guitar-using-harmonics-tu-004",
            "e-tuning-tu-010"
          ]
        }
      ]
    },
    {
      "code": "old",
      "title": "Old Playground Modules",
      "siteTitle": "Old Playground Modules",
      "grades": [
        0,
        1,
        2,
        3,
        6
      ],
      "order": 0,
      "legacy": true,
      "modules": [
        {
          "number": null,
          "companion": true,
          "reference": "BLOG",
          "title": "Justin's Blog",
          "grade": 0,
          "lessonCount": 4,
          "paidNotListed": 0,
          "lessons": [
            "dog-walks-guitar-talks-an-idea-bl-001",
            "justin-s-guitar-journey-early-years-bl-002",
            "sneak-peak-at-justin-s-studio-bl-003",
            "top-tips-for-overcoming-performance-anxiety-stage-fright-and-red-light-fever-bl-004"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "GR8S",
          "title": "The Guitar Greats",
          "grade": 0,
          "lessonCount": 8,
          "paidNotListed": 2,
          "lessons": [
            "b-b-king-gr-001",
            "albert-king-gr-002",
            "freddie-king-gr-003",
            "eric-clapton-gr-004",
            "peter-green-gr-005",
            "jeff-beck-gr-006"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "BCPC",
          "title": "Master Rock Power Chords",
          "grade": null,
          "lessonCount": 14,
          "paidNotListed": 0,
          "lessons": [
            "mrpc-1-we-rock-rp-001",
            "mrpc-2-in-the-bar-rp-002",
            "mrpc-3-country-rocks-rp-003",
            "mrpc-4-space-eights-rp-004",
            "mrpc-5-watchtower-rp-005",
            "mrpc-6-i-told-you-no-rp-006",
            "mrpc-7-chuggin-rp-007",
            "mrpc-8-metal-maiden-rp-008",
            "mrpc-9-high-five-rp-009",
            "mrpc-10-tom-s-thumb-rp-010",
            "mrpc-11-drive-rp-011",
            "mrpc-12-going-down-rp-012",
            "mrpc-13-rough-morning-rp-013",
            "mrpc-14-mr-skunk-rp-014"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "CEXP",
          "title": "Chord Shape Explorer",
          "grade": 3,
          "lessonCount": 6,
          "paidNotListed": 0,
          "lessons": [
            "caged-shape-explorers-d-shape-cs-100",
            "caged-shape-explorers-c-shape-ce-200",
            "caged-shape-explorers-g-shape-ce-300",
            "caged-shape-explorers-a-shape-ce-400",
            "caged-shape-explorers-e-shape-ce-500",
            "play-the-same-chords-using-different-grips-ch-702"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "PRAC",
          "title": "Effective Practice",
          "grade": 3,
          "lessonCount": 14,
          "paidNotListed": 0,
          "lessons": [
            "set-your-guitar-goals-pc-101",
            "decide-what-to-practice-pc-102",
            "keep-a-practice-schedule-pc-103",
            "use-a-timer-pc-104",
            "practice-makes-permanent-pc-105",
            "always-start-slow-pc-106",
            "observe-your-mistakes-pc-107",
            "use-visualisation-pc-108",
            "practice-without-an-instrument-pc-109",
            "beginners-practice-routine-pc-501",
            "intermediate-practice-routine-pc-502",
            "my-thoughts-on-learning-pc-801",
            "5-tips-to-make-this-year-your-best-guitar-year-pc-901",
            "pick-n-mix-practice-pc-850"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "LKAW",
          "title": "Awesome Licks",
          "grade": 6,
          "lessonCount": 24,
          "paidNotListed": 0,
          "lessons": [
            "chromatic-6th-s-lk-001",
            "half-diminished-slidey-lk-002",
            "bent-3rd-chromatic-lk-003",
            "hammer-6-s-lk-004",
            "static-root-blues-lk-005",
            "becks-bendy-trick-lk-006",
            "return-of-the-bend-lk-007",
            "slide-to-the-same-lk-008",
            "jazzy-7th-rolls-lk-009",
            "reverse-3-in-a-line-lk-010",
            "rock-sliding-octaves-lk-011",
            "tapping-bends-lk-012",
            "string-skippin-blues-lk-013",
            "diad-bends-lk-014",
            "falling-legato-lk-015",
            "wes-style-8ve-7th-lk-016",
            "chromixo-lk-017",
            "pass-major-9-lk-018",
            "minor-9-lk-019",
            "triangles-lk-020",
            "angus-s-repeater-lk-021",
            "chuck-s-thirds-lk-022",
            "stevie-s-wrong-un-lk-023",
            "robben-s-poorly-lk-024"
          ]
        }
      ]
    },
    {
      "code": "prd",
      "title": "Production",
      "siteTitle": "Production",
      "grades": [
        0
      ],
      "order": 0,
      "legacy": false,
      "modules": [
        {
          "number": null,
          "companion": true,
          "reference": "GARB",
          "title": "Getting Into Garage Band",
          "grade": 0,
          "lessonCount": 3,
          "paidNotListed": 0,
          "lessons": [
            "garage-band-introduction-rt-201",
            "garage-band-using-loops-to-make-a-backing-track-rt-202",
            "garage-band-recording-electric-guitar-rt-203"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "PRBC",
          "title": "Production Basics with Adam G",
          "grade": 0,
          "lessonCount": 12,
          "paidNotListed": 0,
          "lessons": [
            "music-production-introduction-pb-001",
            "what-is-a-daw-logic-pro-x-basics-pb-002",
            "take-your-chords-to-the-next-level-pb-003",
            "make-midi-drums-sound-better-pb-004",
            "make-electric-guitars-sound-great-pb-005",
            "how-to-record-acoustic-guitar-pb-006",
            "recording-clean-vocals-super-fast-pb-007",
            "live-percussion-is-the-secret-pb-008",
            "how-to-use-compression-like-a-pro-pb-009",
            "eq-tips-to-fix-your-mix-pb-010",
            "using-reverb-delay-the-right-way-pb-011",
            "what-next-pb-012"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "REC1",
          "title": "Recording Techniques 1",
          "grade": 0,
          "lessonCount": 6,
          "paidNotListed": 0,
          "lessons": [
            "home-recording-guide-introduction-rt-101",
            "home-recording-set-up-rt-102",
            "home-recording-jargon-buster-rt-103",
            "microphone-guide-rt-131",
            "recording-acoustic-guitars-rt-601",
            "recording-electric-guitars-rt-602"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "SONG",
          "title": "Songwriting",
          "grade": 0,
          "lessonCount": 5,
          "paidNotListed": 0,
          "lessons": [
            "so-you-want-to-be-a-writer-by-charles-bukowski-so-010",
            "pete-cunnah-on-bukowski-so-011",
            "songs-you-love-so-012",
            "starting-writing-songs-so-013",
            "music-business-quotes-so-111"
          ]
        }
      ]
    },
    {
      "code": "sca",
      "title": "Scales & Modes",
      "siteTitle": "Scales & Modes",
      "grades": [
        0,
        3,
        5
      ],
      "order": 0,
      "legacy": false,
      "modules": [
        {
          "number": null,
          "companion": true,
          "reference": "SCMS",
          "title": "Melodic Sequences For Scales",
          "grade": 0,
          "lessonCount": 8,
          "paidNotListed": 0,
          "lessons": [
            "sequence-in-3rds-major-p1-ms-101",
            "sequence-in-3rds-major-p2-p3-ms-102",
            "sequence-in-3rds-major-p4-p5-ms-103",
            "sequence-in-4ths-min-pent-p1-ms-201",
            "sequence-in-4ths-min-pent-p2-p3-ms-202",
            "sequence-in-4ths-min-pent-p4-p5-ms-203",
            "sequence-3-in-a-line-min-pent-legato-ms-251",
            "sequence-rev-3-in-a-line-min-pent-legato-ms-252"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "SHMI",
          "title": "Harmonic Minor Scale",
          "grade": 0,
          "lessonCount": 2,
          "paidNotListed": 0,
          "lessons": [
            "harmonic-minor-essential-information-sc-701",
            "harmonic-minor-the-five-patterns-sc-704"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "SMAJ",
          "title": "Major Scale",
          "grade": 0,
          "lessonCount": 8,
          "paidNotListed": 0,
          "lessons": [
            "major-scale-essential-information-sc-201",
            "the-major-scale-why-and-how-sc-202",
            "major-scale-improvising-jamming-sc-203",
            "the-major-scale-pattern-1-sc-251",
            "the-major-scale-pattern-2-sc-252",
            "the-major-scale-pattern-3-sc-253",
            "the-major-scale-pattern-4-sc-254",
            "the-major-scale-pattern-5-sc-255"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "SMAP",
          "title": "Major Pentatonic Scale",
          "grade": 0,
          "lessonCount": 2,
          "paidNotListed": 0,
          "lessons": [
            "major-pentatonic-essential-information-sc-401",
            "major-pentatonic-the-five-patterns-sc-404"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "SMIP",
          "title": "Minor Pentatonic Scale",
          "grade": 0,
          "lessonCount": 4,
          "paidNotListed": 0,
          "lessons": [
            "minor-pentatonic-essential-information-sc-301",
            "minor-pentatonic-how-why-sc-302",
            "minor-pentatonic-the-5-patterns-sc-304",
            "minor-pentatonic-legato-sequences-sc-305"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "SMJ3",
          "title": "Major Scale 3NPS",
          "grade": 0,
          "lessonCount": 7,
          "paidNotListed": 0,
          "lessons": [
            "3nps-major-scale-pattern-1-sc-271",
            "3nps-major-scale-pattern-2-sc-272",
            "3nps-major-scale-pattern-3-sc-273",
            "3nps-major-scale-pattern-4-sc-274",
            "3nps-major-scale-pattern-5-sc-275",
            "3nps-major-scale-pattern-6-sc-276",
            "3nps-major-scale-pattern-7-sc-277"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "SMMI",
          "title": "Melodic Minor Scale",
          "grade": 0,
          "lessonCount": 7,
          "paidNotListed": 0,
          "lessons": [
            "melodic-minor-essential-information-sc-600",
            "melodic-minor-pattern-1-sc-601",
            "melodic-minor-pattern-2-sc-602",
            "melodic-minor-pattern-3-sc-603",
            "melodic-minor-pattern-4-sc-604",
            "melodic-minor-pattern-5-sc-605",
            "melodic-minor-the-five-patterns-sc-610"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "SMMM",
          "title": "Melodic Minor Scale Modes",
          "grade": 0,
          "lessonCount": 7,
          "paidNotListed": 0,
          "lessons": [
            "jazz-minor-scale-sc-651",
            "dorian-2-sc-652",
            "lydian-augmented-sc-653",
            "lydian-dominant-sc-654",
            "mixolydian-6-sc-655",
            "locrian-2-sc-656",
            "super-locrian-altered-scale-sc-657"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "SYMS",
          "title": "Symmetrical Scales",
          "grade": 0,
          "lessonCount": 3,
          "paidNotListed": 0,
          "lessons": [
            "whole-tone-scale-essential-info-sc-750",
            "diminished-half-whole-essential-info-sc-700",
            "diminished-whole-half-essential-info-sc-725"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "SIFB",
          "title": "Scale Info For Beginners",
          "grade": 3,
          "lessonCount": 3,
          "paidNotListed": 0,
          "lessons": [
            "beginners-scale-faq-sc-101",
            "how-to-practice-scales-sc-102",
            "when-not-to-learn-scales-sc-104"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "SIFI",
          "title": "Scale Info for Intermediates",
          "grade": 5,
          "lessonCount": 6,
          "paidNotListed": 0,
          "lessons": [
            "scale-comparison-chart-sc-150",
            "notes-chord-relationships-sc-160",
            "applied-melodic-sequences-sc-120",
            "caged-vs-3-notes-per-string-3nps-scale-systems-sc-987",
            "demystify-the-minor-scales-1-2-sc-130",
            "demystify-the-minor-scales-2-2-sc-130b"
          ]
        }
      ]
    },
    {
      "code": "tec",
      "title": "Technique Study",
      "siteTitle": "Technique Study",
      "grades": [
        0,
        6
      ],
      "order": 0,
      "legacy": false,
      "modules": [
        {
          "number": null,
          "companion": true,
          "reference": "SING",
          "title": "Singing Lessons",
          "grade": 0,
          "lessonCount": 2,
          "paidNotListed": 0,
          "lessons": [
            "3-awesome-rock-vocal-tricks-sg-333",
            "how-to-sing-in-tune-sg-334"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "THAR",
          "title": "Harmonics",
          "grade": 0,
          "lessonCount": 6,
          "paidNotListed": 0,
          "lessons": [
            "how-harmonics-work-te-501",
            "natural-harmonic-series-te-502",
            "pinch-harmonics-squealies-te-012",
            "tapped-harmonics-te-504",
            "classical-harmonics-te-505",
            "harp-harmonics-intro-te-506"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "TQFH",
          "title": "Technique: Fretting Hand",
          "grade": 0,
          "lessonCount": 10,
          "paidNotListed": 0,
          "lessons": [
            "finger-stretching-exercise-te-101",
            "minimum-movement-exercise-te-102",
            "finger-rolling-te-108",
            "finger-gym-te-110",
            "correct-thumb-placement-on-the-neck-te-109",
            "vibrato-hand-style-te-103",
            "vibrato-whole-arm-style-te-104",
            "neck-bending-vibrato-te-303",
            "string-bending-technique-te-106",
            "string-bending-vibrato-te-107"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "TQFI",
          "title": "Technique: Fingerstyle",
          "grade": 0,
          "lessonCount": 6,
          "paidNotListed": 0,
          "lessons": [
            "fake-fingernails-for-guitar-players-te-701",
            "melodic-percussive-fingerstyle-backbeat-te-751",
            "rolling-chords-te-705",
            "mark-knopfler-style-fast-arpeggio-technique-te-800",
            "folk-fingerstyle-patterns-te-702",
            "folk-fingerstyle-patterns-te-703"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "TQGN",
          "title": "Technique: General",
          "grade": 0,
          "lessonCount": 5,
          "paidNotListed": 0,
          "lessons": [
            "why-technique-practice-is-often-overdone-te-001",
            "five-golden-rules-of-technique-practice-te-002",
            "quality-control-exercise-te-302",
            "how-and-why-to-practice-scales-te-301",
            "essential-slide-guitar-techniques-te-801"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "TQPK",
          "title": "Technique: Picking",
          "grade": 0,
          "lessonCount": 1,
          "paidNotListed": 0,
          "lessons": [
            "the-spider-te-201"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "TQTF",
          "title": "Technique: Time Feel",
          "grade": 0,
          "lessonCount": 2,
          "paidNotListed": 0,
          "lessons": [
            "the-disappearing-metronome-trick-te-403",
            "fartlek-subdivisions-te-401"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "TROK",
          "title": "Rock Techniques",
          "grade": 0,
          "lessonCount": 11,
          "paidNotListed": 0,
          "lessons": [
            "finger-tapping-basics-ro-001",
            "more-finger-tapping-ro-002",
            "fast-rock-licks-for-beginners-ro-003",
            "mini-sweep-picking-arpeggios-ro-004",
            "fast-legato-ro-011",
            "fast-legato-rock-technique-2-ro-012",
            "fast-legato-rock-technique-3-ro-013",
            "fast-legato-rock-technique-4-ro-014",
            "fast-legato-rock-technique-5-ro-015",
            "fast-legato-rock-technique-6-ro-016",
            "angus-young-ac-dc-style-licks-ro-101"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "LEGP",
          "title": "Legato Primer",
          "grade": 6,
          "lessonCount": 4,
          "paidNotListed": 0,
          "lessons": [
            "legato-1-hammer-ons-lp-001",
            "legato-2-flick-offs-lp-002",
            "legato-3-16th-notes-lp-003",
            "legato-4-the-cycle-lp-004"
          ]
        }
      ]
    },
    {
      "code": "tra",
      "title": "Transcribing",
      "siteTitle": "Transcribing",
      "grades": [
        0,
        5
      ],
      "order": 0,
      "legacy": false,
      "modules": [
        {
          "number": null,
          "companion": true,
          "reference": "TRA2",
          "title": "Transcribing 2",
          "grade": 0,
          "lessonCount": 6,
          "paidNotListed": 0,
          "lessons": [
            "why-transcribing-is-so-important-tr-001",
            "listening-to-the-bass-note-tr-201",
            "12-bar-blues-in-every-key-tr-202",
            "creating-lyric-and-chord-sheets-tr-301",
            "basic-chord-chart-writing-tr-302",
            "song-tips-1-pop-and-rock-tr-501"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "TRLV",
          "title": "Transcribing Live Sessions",
          "grade": 0,
          "lessonCount": 8,
          "paidNotListed": 0,
          "lessons": [
            "transcribing-moonlight-shadow-tr-601",
            "transcribing-the-chain-tr-603",
            "transcribing-this-charming-man-tr-604",
            "transcribing-gravity-tr-605",
            "transcribing-couldn-t-stand-the-weather-tr-606",
            "transcribing-while-my-guitar-gently-weeps-tr-607",
            "live-chat-somebody-that-i-used-to-know-gotye-experiments-tr-609",
            "transcribing-neil-young-s-don-t-let-it-bring-you-down-tr-610"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "TRA1",
          "title": "Transcribing 1",
          "grade": 5,
          "lessonCount": 8,
          "paidNotListed": 0,
          "lessons": [
            "the-process-of-transcribing-tr-101",
            "writing-down-melody-in-tab-tr-102",
            "software-advantages-tr-103",
            "the-pause-tr-104",
            "pentatonic-beginnings-tr-105",
            "trust-your-ears-tr-106",
            "more-pentatonics-tr-107",
            "major-step-forward-tr-108"
          ]
        }
      ]
    },
    {
      "code": "uke",
      "title": "Ukulele",
      "siteTitle": "Ukulele",
      "grades": [
        0,
        1
      ],
      "order": 0,
      "legacy": false,
      "modules": [
        {
          "number": null,
          "companion": true,
          "reference": "UKES",
          "title": "Ukulele Songs",
          "grade": 0,
          "lessonCount": 10,
          "paidNotListed": 0,
          "lessons": [
            "dream-a-little-dream-of-me-ukulele-us-201",
            "let-it-be-ukulele-us-202",
            "happy-ukulele-us-203",
            "i-m-yours-ukulele-us-204",
            "the-rainbow-connection-ukulele-us-205",
            "when-i-m-64-ukulele-us-207",
            "what-a-wonderful-world-ukulele-us-208",
            "get-lucky-ukulele-us-209",
            "stand-by-me-ukulele-us-210",
            "10-very-easy-songs-to-play-on-the-ukulele-uk-300"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "UKID",
          "title": "Ukulele For Mums & Dads",
          "grade": 0,
          "lessonCount": 17,
          "paidNotListed": 0,
          "lessons": [
            "ukulele-quick-start-for-mums-dads-ku-000",
            "2020-ukulele-buyers-guide-uk-667",
            "the-wheels-on-the-bus-ku-001",
            "hush-little-baby-ku-009",
            "mary-had-a-little-lamb-ku-004",
            "row-row-row-your-boat-ku-006",
            "apples-and-bananas-ku-015",
            "incy-wincy-spider-ku-003",
            "if-you-re-happy-and-you-know-it-ku-002",
            "a-sailor-went-to-sea-ku-007",
            "i-m-a-little-teapot-ku-008",
            "humpty-dumpty-ku-010",
            "happy-birthday-ku-011",
            "five-little-speckled-frogs-ku-012",
            "the-finger-family-ku-013",
            "baa-baa-black-sheep-ku-014",
            "one-two-three-four-five-ku-005"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "UKE1",
          "title": "Ukulele Beginner Course",
          "grade": 1,
          "lessonCount": 8,
          "paidNotListed": 0,
          "lessons": [
            "ukulele-quick-easy-4-chords-many-songs-uk-001",
            "ukulele-open-chords-part-1-uk-002",
            "ukulele-open-chords-part-2-uk-003",
            "ukulele-shuffle-strum-get-your-groove-on-uk-004",
            "backbeat-groove-2-4-hit-strums-uk-005",
            "notes-on-the-ukulele-fretboard-uk-010",
            "ukulele-movable-chords-shape-1-uk-011",
            "how-to-tune-a-ukulele-uk-000"
          ]
        }
      ]
    },
    {
      "code": "beg",
      "title": "Beginner Guitar Course [CLASSIC]",
      "siteTitle": "Beginner Guitar Course [CLASSIC]",
      "grades": [
        1,
        2,
        3
      ],
      "order": 1,
      "legacy": true,
      "modules": [
        {
          "number": null,
          "companion": true,
          "reference": "BCS0",
          "title": "Before Your First Guitar Lesson",
          "grade": 1,
          "lessonCount": 11,
          "paidNotListed": 6,
          "lessons": [
            "top-5-tips-for-new-guitar-players-bc-001",
            "what-s-the-best-guitar-for-a-beginner-bc-010",
            "what-to-look-for-when-buying-a-guitar-bc-011",
            "what-guitar-accessories-do-you-need-bc-012",
            "how-to-tune-a-guitar-for-beginners-bc-109"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "BCS1",
          "title": "Beginner 1: First Steps",
          "grade": 1,
          "lessonCount": 14,
          "paidNotListed": 0,
          "lessons": [
            "quick-start-guitar-5-minute-overview-bc-101",
            "the-d-chord-bc-111",
            "the-a-chord-bc-112",
            "fun-play-along-with-a-d-bc-112b",
            "the-e-chord-bc-113",
            "anchor-fingers-for-a-d-and-e-bc-114",
            "stage-1-one-minute-changes-bc-115",
            "all-down-4-to-a-bar-strumming-bc-116",
            "how-to-use-the-beginner-song-course-bc-997",
            "easy-songs-for-stage-1-bc-117",
            "fun-play-along-with-a-d-e-bc-117b",
            "justin-ear-training-exercises-s1-bc-118",
            "top-10-guitar-practice-tips-bc-030",
            "stage-1-practice-schedule-bc-119"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "BCS2",
          "title": "Beginner 2: Getting Minor",
          "grade": 1,
          "lessonCount": 10,
          "paidNotListed": 0,
          "lessons": [
            "the-amin-chord-bc-121",
            "the-emin-chord-bc-122",
            "the-dmin-chord-bc-123",
            "stage-2-one-minute-changes-bc-124",
            "introducing-the-metronome-bc-125",
            "foot-tapping-bc-126",
            "easy-songs-for-stage-2-bc-127",
            "a-girl-like-you-play-along-bc-127b",
            "justin-ear-training-exercises-s2-bc-128",
            "stage-2-practice-schedule-bc-129"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "BCS3",
          "title": "Beginner 3: G, C & Technique",
          "grade": 1,
          "lessonCount": 10,
          "paidNotListed": 0,
          "lessons": [
            "the-g-chord-bc-131",
            "the-c-chord-bc-132",
            "names-of-open-strings-bc-133",
            "one-minute-changes-stage-3-bc-134",
            "basic-finger-workout-bc-135",
            "rhythm-guitar-basics-1-bc-136",
            "country-roads-play-along-bx-137",
            "easy-songs-for-stage-3-bc-137",
            "justin-ear-training-exercises-s3-bc-138",
            "stage-3-practice-schedule-bc-139"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "BCS4",
          "title": "Beginner 4: 7th Chords & Changes",
          "grade": 2,
          "lessonCount": 10,
          "paidNotListed": 0,
          "lessons": [
            "g7-c7-b7-chords-bc-141",
            "the-f-maj7-chord-bc-142",
            "the-a-chord-again-bc-143",
            "one-minute-changes-stage-4-bc-144",
            "forcing-the-changes-bc-145",
            "rhythm-guitar-basics-2-bc-146",
            "easy-songs-for-stage-4-bc-147",
            "using-dynamics-to-improve-your-performances-bc-14x",
            "justin-ear-training-exercises-s4-bc-148",
            "stage-4-practice-schedule-bc-149"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "BCS5",
          "title": "Beginner 5: More 7's & Rhythms",
          "grade": 2,
          "lessonCount": 9,
          "paidNotListed": 0,
          "lessons": [
            "a7-d7-e7-chords-bc-151",
            "the-note-circle-bc-152",
            "air-changes-bc-153",
            "one-minute-changes-stage-5-bc-154",
            "triplet-rhythms-bc-155",
            "rhythm-guitar-basics-3-bc-156",
            "easy-songs-for-stage-5-bc-157",
            "justin-ear-training-exercises-s5-bc-158",
            "stage-5-practice-schedule-bc-159"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "BCS6",
          "title": "Beginner 6: The F Chord",
          "grade": 2,
          "lessonCount": 9,
          "paidNotListed": 0,
          "lessons": [
            "the-dreaded-f-chord-bc-161",
            "one-minute-changes-stage-6-bc-162",
            "using-a-capo-bc-163",
            "action-guitar-set-up-guide-bc-164",
            "rhythm-guitar-basics-4-bc-165",
            "picking-individual-strings-bc-166",
            "easy-songs-for-stage-6-bc-167",
            "stage-6-practice-schedule-bc-169",
            "justin-ear-training-exercises-s6-bc-168"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "BCS7",
          "title": "Beginner 7: Power & Sus Chords",
          "grade": 3,
          "lessonCount": 9,
          "paidNotListed": 0,
          "lessons": [
            "notes-in-the-open-position-bc-171",
            "power-chords-1-bc-172",
            "easy-open-suspended-chords-bc-173",
            "one-minute-changes-stage-7-bc-174",
            "rhythm-guitar-basics-5-bc-175",
            "minor-pentatonic-scale-bc-176",
            "easy-songs-for-stage-7-bc-177",
            "stage-7-practice-schedule-bc-179",
            "justin-ear-training-exercises-s7-bc-178"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "BCS8",
          "title": "Beginner 8: Blues & Fingerstyle",
          "grade": 3,
          "lessonCount": 10,
          "paidNotListed": 0,
          "lessons": [
            "g-chord-variations-bc-181",
            "one-minute-changes-stage-8-bc-182",
            "12-bar-blues-style-bc-183",
            "basic-fingerstyle-exercise-bc-184",
            "minor-pentatonic-picking-exercise-bc-185",
            "power-chords-2-bc-186",
            "that-ll-be-the-day-play-along-bx-187",
            "easy-songs-for-stage-8-bc-187",
            "stage-8-practice-schedule-bc-189",
            "justin-ear-training-exercises-s8-bc-188"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "BCS9",
          "title": "Beginner 9: Last Beginner Steps",
          "grade": 3,
          "lessonCount": 11,
          "paidNotListed": 0,
          "lessons": [
            "easy-slash-chords-bc-191",
            "power-chord-shifts-palm-mutes-bc-192",
            "applied-fingerstyle-patterns-bc-193",
            "12-bar-blues-variations-bc-194",
            "minor-pentatonic-pattern-bc-195",
            "basic-blues-improvisation-bc-196",
            "struggling-with-strumming-bx-170",
            "easy-songs-for-stage-9-bc-197",
            "justin-ear-training-exercises-s9-bc-198",
            "consolidation-test-practice-bc-199",
            "justin-answer-page-bc-998"
          ]
        }
      ]
    },
    {
      "code": "bg1",
      "title": "Beginner Guitar Course: Grade 1",
      "siteTitle": "Beginner Guitar Course",
      "grades": [
        1
      ],
      "order": 1,
      "legacy": false,
      "modules": [
        {
          "number": 0,
          "companion": false,
          "reference": "BG00",
          "title": "Before You Begin: Guitar Basics",
          "grade": 1,
          "lessonCount": 6,
          "paidNotListed": 0,
          "lessons": [
            "how-to-tune-a-guitar-for-beginners-b1-101",
            "how-to-hold-your-guitar-b1-102",
            "positive-finger-placement-b1-103",
            "how-to-read-guitar-chord-boxes-b1-104",
            "how-to-hold-a-guitar-pick-b1-106",
            "how-to-strum-without-a-pick-b1-107"
          ]
        },
        {
          "number": 1,
          "companion": false,
          "reference": "BG01",
          "title": "A & D Chords: Play Your First Song!",
          "grade": 1,
          "lessonCount": 12,
          "paidNotListed": 0,
          "lessons": [
            "how-to-play-the-d-chord-b1-105",
            "how-to-play-the-a-chord-b1-108",
            "how-to-use-anchor-fingers-b1-109",
            "one-minute-changes-exercise-b1-110",
            "bars-strumming-on-1-b1-111",
            "how-to-strum-the-correct-strings-b1-112",
            "how-to-minimize-finger-pain-b1-113",
            "super-easy-2-chord-songs-b1-114",
            "how-to-use-justin-s-song-app-b1-115",
            "module-1-practice-routine-b1-116",
            "using-my-practice-assistant-b1-117",
            "when-to-move-on-from-module-1-b1-118"
          ]
        },
        {
          "number": 2,
          "companion": false,
          "reference": "BG02",
          "title": "Rhythm & Chord Changes + Your First Riff!",
          "grade": 1,
          "lessonCount": 9,
          "paidNotListed": 0,
          "lessons": [
            "how-to-play-the-e-chord-b1-201",
            "e-chord-anchors-tricks-b1-202",
            "tapping-your-foot-b1-203",
            "strumming-mechanics-b1-204",
            "strumming-on-the-beat-b1-205",
            "chord-changes-for-one-b1-206",
            "peter-gunn-theme-b1-207",
            "songs-for-module-2-b1-208",
            "module-2-practice-routine-b1-209"
          ]
        },
        {
          "number": 3,
          "companion": false,
          "reference": "BG03",
          "title": "Capo, Minor Chords & Up Strums",
          "grade": 1,
          "lessonCount": 11,
          "paidNotListed": 0,
          "lessons": [
            "what-are-minor-chords-b1-301",
            "the-e-minor-chord-b1-302",
            "the-a-minor-chord-b1-303",
            "holding-the-guitar-b1-304",
            "counting-ands-b1-305",
            "all-about-up-strums-b1-306",
            "strumming-patterns-with-ups-b1-307",
            "all-about-capos-b1-308",
            "seven-nation-army-b1-309",
            "songs-for-module-3-b1-310",
            "module-3-practice-routine-b1-311"
          ]
        },
        {
          "number": 4,
          "companion": false,
          "reference": "BG04",
          "title": "Metronome, Stretches & THE Pattern",
          "grade": 1,
          "lessonCount": 8,
          "paidNotListed": 0,
          "lessons": [
            "beginner-finger-stretches-b1-401",
            "the-d-minor-chord-b1-402",
            "meet-the-metronome-b1-403",
            "the-strumming-pattern-b1-404",
            "how-to-read-guitar-tab-b1-405",
            "sunshine-of-your-love-b1-406",
            "songs-for-module-4-b1-407",
            "module-4-practice-routine-b1-408"
          ]
        },
        {
          "number": 5,
          "companion": false,
          "reference": "BG05",
          "title": "Basic Theory & Strumming Development",
          "grade": 1,
          "lessonCount": 8,
          "paidNotListed": 0,
          "lessons": [
            "the-c-chord-b1-501",
            "guitar-strumming-tips-b1-502",
            "exploring-strumming-b1-503",
            "understanding-music-notes-b1-504",
            "your-own-songbook-b1-505",
            "riff-come-as-you-are-b1-506",
            "songs-for-module-5-b1-507",
            "module-5-practice-b1-508"
          ]
        },
        {
          "number": 6,
          "companion": false,
          "reference": "BG06",
          "title": "6:8 Time, Fast Changes & Alternate Picking",
          "grade": 1,
          "lessonCount": 8,
          "paidNotListed": 0,
          "lessons": [
            "beginner-alternate-picking-b1-601",
            "the-g-chord-hacked-b1-602",
            "about-time-signatures-b1-603",
            "a-6-8-strumming-pattern-b1-604",
            "open-string-note-names-b1-605",
            "forcing-chord-changes-b1-606",
            "songs-for-module-6-b1-607",
            "module-6-practice-b1-608"
          ]
        },
        {
          "number": 7,
          "companion": false,
          "reference": "BG07",
          "title": "Air Changes, Dynamics & Consolidation!",
          "grade": 1,
          "lessonCount": 13,
          "paidNotListed": 0,
          "lessons": [
            "the-8-essential-beginner-chord-grips-b1-701",
            "best-chord-changes-to-work-on-b1-702",
            "air-changes-aspire-to-this-b1-703",
            "open-strings-between-changes-b1-704",
            "feel-good-strumming-b1-705",
            "dynamic-improvements-b1-706",
            "memorize-easy-songs-b1-707",
            "why-do-ear-training-b1-708",
            "why-study-music-theory-b1-709",
            "how-to-pass-grade-1-b1-710",
            "module-7-practice-b1-711",
            "consolidation-practice-tip-b1-712",
            "grade-1-feedback-please-b1-7ff"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "NJ01",
          "title": "Nitsuj Grade 1 Practice",
          "grade": 1,
          "lessonCount": 38,
          "paidNotListed": 1,
          "lessons": [
            "nitsuj-module-1-practice-1-nj-101",
            "nitsuj-module-1-practice-2-nj-102",
            "nitsuj-module-1-practice-3-nj-103",
            "nitsuj-module-1-practice-4-nj-104",
            "nitsuj-module-2-practice-1-nj-201",
            "nitsuj-module-2-practice-3-nj-203",
            "nitsuj-module-2-practice-4-nj-204",
            "nitsuj-module-2-practice-5-nj-205",
            "nitsuj-module-3-practice-1-nj-301",
            "nitsuj-module-3-practice-2-nj-302",
            "nitsuj-module-3-practice-3-nj-303",
            "nitsuj-module-3-practice-4-nj-304",
            "nitsuj-module-3-practice-5-nj-305",
            "nitsuj-module-4-practice-1-nj-401",
            "nitsuj-module-4-practice-2-nj-402",
            "nitsuj-module-4-practice-3-nj-403",
            "nitsuj-module-4-practice-4-nj-404",
            "nitsuj-module-4-practice-5-nj-405",
            "nitsuj-module-5-practice-1-nj-501",
            "nitsuj-module-5-practice-2-nj-502",
            "nitsuj-module-5-practice-3-nj-503",
            "nitsuj-module-5-practice-4-nj-504",
            "nitsuj-module-5-practice-5-nj-505",
            "nitsuj-module-6-practice-1-nj-601",
            "nitsuj-module-6-practice-2-nj-602",
            "nitsuj-module-6-practice-3-nj-603",
            "nitsuj-module-6-practice-4-nj-604",
            "nitsuj-module-6-practice-5-nj-605",
            "nitsuj-module-7-practice-1-nj-701",
            "nitsuj-module-7-practice-2-nj-702",
            "nitsuj-module-7-practice-3-nj-703",
            "nitsuj-module-7-practice-4-nj-704",
            "nitsuj-module-7-practice-5-nj-705",
            "nitsuj-module-7-practice-6-nj-706",
            "nitsuj-module-7-practice-7-nj-707",
            "nitsuj-module-7-practice-8-nj-708",
            "nitsuj-module-7-practice-10-nj-710"
          ]
        }
      ]
    },
    {
      "code": "bg2",
      "title": "Beginner Guitar Course: Grade 2",
      "siteTitle": "Beginner Guitar Course",
      "grades": [
        1,
        2
      ],
      "order": 1,
      "legacy": false,
      "modules": [
        {
          "number": null,
          "companion": true,
          "reference": "NJ02",
          "title": "Nitsuj Grade 2 Practice",
          "grade": 1,
          "lessonCount": 31,
          "paidNotListed": 0,
          "lessons": [
            "nitsuj-module-8-practice-1-nk-801",
            "nitsuj-module-8-practice-2-nk-802",
            "nitsuj-module-8-practice-3-nk-803",
            "nitsuj-module-8-practice-4-nk-804",
            "nitsuj-module-8-practice-5-nk-805",
            "nitsuj-module-9-practice-1-nk-901",
            "nitsuj-module-9-practice-2-nk-902",
            "nitsuj-module-9-practice-3-nk-903",
            "nitsuj-module-9-practice-3-new-guitar-nk-993",
            "nitsuj-module-9-practice-4-nk-904",
            "nitsuj-module-9-practice-5-nk-905",
            "nitsuj-module-9-practice-6-nk-906",
            "nitsuj-module-10-practice-1-nk-101",
            "nitsuj-module-10-practice-2-nk-102",
            "nitsuj-module-10-practice-3-nk-103",
            "nitsuj-module-10-practice-4-nk-104",
            "nitsuj-module-10-practice-5-nk-105",
            "nitsuj-module-10-practice-6-nk-106",
            "nitsuj-module-10-practice-7-nk-107",
            "nitsuj-module-11-practice-1-nk-111",
            "nitsuj-module-11-practice-2-nk-112",
            "nitsuj-module-11-practice-3-nk-113",
            "nitsuj-module-11-practice-4-nk-114",
            "nitsuj-module-11-practice-5-nk-115",
            "nitsuj-module-12-practice-1-nk-121",
            "nitsuj-module-12-practice-3-nk-123",
            "nitsuj-module-12-practice-4-nk-124",
            "nitsuj-module-13-practice-1-nj-131",
            "nitsuj-module-13-practice-2-nj-132",
            "nitsuj-module-13-practice-3-nj-133",
            "nitsuj-module-13-practice-4-nj-134"
          ]
        },
        {
          "number": 8,
          "companion": false,
          "reference": "BG08",
          "title": "Your First Scale, Pick Tricks & 8th Note Strumming",
          "grade": 2,
          "lessonCount": 11,
          "paidNotListed": 1,
          "lessons": [
            "the-stuck-3-4-chords-b2-801",
            "perfect-fast-changes-b2-802",
            "open-e-minor-pentatonic-scale-b2-803",
            "muting-strings-deliberately-b2-804",
            "all-down-8th-note-strumming-b2-805",
            "pick-manipulation-b2-806",
            "songs-for-module-8-b2-807",
            "wish-you-were-here-riff-for-beginners-b2-808",
            "notes-in-open-position-b2-809",
            "module-8-practice-b2-810"
          ]
        },
        {
          "number": 9,
          "companion": false,
          "reference": "BG09",
          "title": "The F Chord Journey & Pinky Workout",
          "grade": 2,
          "lessonCount": 11,
          "paidNotListed": 0,
          "lessons": [
            "the-f-chord-b2-901",
            "f-chord-cheats-b2-902",
            "all-stop-mute-b2-903",
            "your-chord-book-b2-904",
            "c-major-scale-b2-905",
            "ups-to-the-all-down-16ths-b2-906",
            "pinky-workout-b2-907",
            "californication-riff-b2-908",
            "songs-for-module-9-b2-909",
            "chords-in-keys-b2-910",
            "module-9-practice-schedule-b2-911"
          ]
        },
        {
          "number": 10,
          "companion": false,
          "reference": "BG10",
          "title": "Alternate Picking, Hammer-Ons, and Improvisation!",
          "grade": 2,
          "lessonCount": 12,
          "paidNotListed": 0,
          "lessons": [
            "weak-finger-g-bg-1001",
            "first-finger-a-chord-bg-1002",
            "f-chord-changes-bg-1003",
            "feeling-the-frets-bg-1004",
            "alternate-picking-c-major-bg-1005",
            "major-scale-improvisation-bg-1006",
            "the-rhythm-push-bg-1007",
            "beginner-hammer-ons-bg-1008",
            "la-bamba-riff-bg-1009",
            "5-common-chord-progressions-bg-1011",
            "songs-for-module-10-bg-1010",
            "module-10-practice-schedule-bg-1012"
          ]
        },
        {
          "number": 11,
          "companion": false,
          "reference": "BG11",
          "title": "Fingerstyle & Songwriting First Steps",
          "grade": 2,
          "lessonCount": 9,
          "paidNotListed": 0,
          "lessons": [
            "chord-freedom-bg-1101",
            "beginner-sus-chords-bg-1102",
            "shifting-the-f-bg-1103",
            "re-active-listening-bg-1104",
            "introduction-to-fingerstyle-guitar-bg-1105",
            "happy-birthday-finger-style-bg-1106",
            "songs-for-module-11-bg-1107",
            "introduction-to-dice-songwriting-bg-1108",
            "module-11-practice-bg-1109"
          ]
        },
        {
          "number": 12,
          "companion": false,
          "reference": "BG12",
          "title": "Rock Power Chords & Techniques for Beginners",
          "grade": 2,
          "lessonCount": 8,
          "paidNotListed": 0,
          "lessons": [
            "power-chords-bg-1201",
            "the-a-minor-pentatonic-bg-1202",
            "palm-muting-bg-1203",
            "understanding-distortion-bg-1204",
            "enter-sandman-bg-1205",
            "writing-riffs-bg-1206",
            "awesome-power-chord-songs-bg-1207",
            "module-12-practice-schedule-bg-1208"
          ]
        },
        {
          "number": 13,
          "companion": false,
          "reference": "BG13",
          "title": "Blues Guitar & Easy Improvisation",
          "grade": 2,
          "lessonCount": 9,
          "paidNotListed": 1,
          "lessons": [
            "open-7th-chords-bg-1301",
            "shuffle-grooves-strumming-bg-1302",
            "12-bar-blues-progressions-bg-1303",
            "beginner-blues-solo-bg-1304",
            "easy-blues-improvisation-on-guitar-bg-1305",
            "12-bar-shuffle-riff-bg-1306",
            "blues-songs-for-beginners-bg-1307",
            "module-13-practice-bg-1308"
          ]
        },
        {
          "number": 14,
          "companion": false,
          "reference": "BG14",
          "title": "Beginners: Get a PRO Upgrade!",
          "grade": 2,
          "lessonCount": 11,
          "paidNotListed": 1,
          "lessons": [
            "essential-slash-chords-bg-1401",
            "playing-without-looking-bg-1402",
            "thumb-muting-bg-1403",
            "jamming-for-beginners-bg-1404",
            "the-backbeat-hit-bg-1405",
            "developing-repertoire-bg-1406",
            "stand-up-bg-1407",
            "home-recording-bg-1408",
            "module-14-practice-bg-1410",
            "rut-busting-consolidation-bg-1411"
          ]
        }
      ]
    },
    {
      "code": "cho",
      "title": "Chords",
      "siteTitle": "Chords",
      "grades": [
        1,
        2,
        3,
        5,
        6
      ],
      "order": 1,
      "legacy": false,
      "modules": [
        {
          "number": null,
          "companion": true,
          "reference": "CHBC",
          "title": "Chords For Beginners",
          "grade": null,
          "lessonCount": 6,
          "paidNotListed": 0,
          "lessons": [
            "the-8-essential-beginner-chords-ch-110",
            "open-7th-chords-ch-210",
            "the-f-chord-ch-310",
            "open-suspended-chords-ch-370",
            "power-chords-ch-380",
            "open-slash-chords-ch-390"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "CHAV",
          "title": "Chord Adventures",
          "grade": 5,
          "lessonCount": 2,
          "paidNotListed": 0,
          "lessons": [
            "lush-acoustic-chords-w-drone-strings-1-ca-001",
            "12-awful-stretchy-guitar-chords-ca-002"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "CAGE",
          "title": "CAGED System",
          "grade": 6,
          "lessonCount": 7,
          "paidNotListed": 0,
          "lessons": [
            "caged-logic-ch-900",
            "the-caged-system-introduction-tb-031",
            "the-caged-system-e-shape-tb-032",
            "the-caged-system-d-shape-tb-033",
            "the-caged-system-c-shape-tb-034",
            "the-caged-system-a-shape-tb-035",
            "the-caged-system-g-shape-tb-036"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "CHHX",
          "title": "Chords: Hendrix Style (Thumb Over)",
          "grade": 6,
          "lessonCount": 1,
          "paidNotListed": 0,
          "lessons": [
            "jimi-hendrix-style-how-to-use-your-thumb-to-play-the-bass-notes-of-chords-ch-850"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "CTRI",
          "title": "Triad Chords",
          "grade": 6,
          "lessonCount": 3,
          "paidNotListed": 0,
          "lessons": [
            "triad-chords-1-3-ch-008",
            "triad-chords-2-3-ch-008b",
            "triad-chords-3-3-ch-008c"
          ]
        }
      ]
    },
    {
      "code": "bg3",
      "title": "Beginner Guitar Course: Grade 3",
      "siteTitle": "Beginner Guitar Course",
      "grades": [
        3
      ],
      "order": 3,
      "legacy": false,
      "modules": [
        {
          "number": 15,
          "companion": false,
          "reference": "BG15",
          "title": "Practice Better & Finger Gym Exercise",
          "grade": 3,
          "lessonCount": 9,
          "paidNotListed": 0,
          "lessons": [
            "6-guitar-areas-you-should-practice-bg-1501",
            "d-chord-shape-explorer-bg-1502",
            "play-better-guitar-the-finger-gym-exercise-bg-1503",
            "how-to-link-guitar-chords-using-scales-bg-1504",
            "a-capo-for-two-jamming-for-beginners-bg-1505",
            "mindful-listening-for-guitar-players-bg-1506",
            "great-guitar-tone-starts-here-bg-1507",
            "4-easy-steps-to-transcribing-songs-for-beginners-bg-1508",
            "module-15-practice-routine-bg-1509"
          ]
        },
        {
          "number": 16,
          "companion": false,
          "reference": "BG16",
          "title": "Playing Melodies & Moving Chords Up",
          "grade": 3,
          "lessonCount": 8,
          "paidNotListed": 0,
          "lessons": [
            "supercharge-your-guitar-practice-with-timeboxing-bg-001",
            "how-to-play-easy-chord-shapes-up-the-neck-bg-1602",
            "rolling-chords-to-spice-up-your-fingerstyle-bg-1603",
            "how-to-play-greensleeves-on-the-guitar-bg-1604",
            "how-to-play-a-melody-on-guitar-bg-1605",
            "flexing-time-the-falling-leaf-bg-1606",
            "learn-your-guitar-amp-settings-bg-1607",
            "module-16-practice-routine-bg-1608"
          ]
        },
        {
          "number": 17,
          "companion": false,
          "reference": "BG17",
          "title": "Finger Strums, Triads, & The Musician In You",
          "grade": 3,
          "lessonCount": 9,
          "paidNotListed": 0,
          "lessons": [
            "goals-destinations-bg-1701",
            "c-chord-shape-explorer-bg-1702",
            "how-to-pick-individual-strings-while-strumming-bg-1703",
            "how-to-thumb-finger-strums-bg1704",
            "how-to-use-easy-triads-on-guitar-bg-1705",
            "meet-the-musician-in-you-bg-1706",
            "your-ultimate-guide-to-reverb-bg-1707",
            "transcribing-easy-riffs-bg-1708",
            "module-17-practice-routine-bg-1709"
          ]
        },
        {
          "number": 18,
          "companion": false,
          "reference": "BG18",
          "title": "Blues, Chips & Open Tuning",
          "grade": 3,
          "lessonCount": 9,
          "paidNotListed": 1,
          "lessons": [
            "perfectly-starts-slowly-bg-1801",
            "open-tuning-basics-bg-1802",
            "legato-pentatonics-bg-1803",
            "solo-blues-1-lick-in-riff-bg1804",
            "triad-chips-basics-bg-1805",
            "neuroplasticity-to-learn-guitar-faster-bg-1806",
            "transcribing-open-chords-bg-1808",
            "module-18-practice-routine-bg-1809"
          ]
        },
        {
          "number": 19,
          "companion": false,
          "reference": "BG19",
          "title": "Master Song Practice & Learn to Sing",
          "grade": 3,
          "lessonCount": 9,
          "paidNotListed": 2,
          "lessons": [
            "3-types-of-songs-you-should-practice-pc-001",
            "g-chord-shape-explorer-bg-1902",
            "learning-to-sing-bg-1903",
            "4-4-fingerstyle-patterns-bg-1904",
            "guitar-pro-experiments-bg-1905",
            "transcribing-power-chords-be-a-detective-bg-1908",
            "module-19-practice-routine-bg-1909"
          ]
        },
        {
          "number": 20,
          "companion": false,
          "reference": "BG20",
          "title": "Chords in Keys Made Easy!",
          "grade": 3,
          "lessonCount": 8,
          "paidNotListed": 0,
          "lessons": [
            "the-spacing-effect-bg-2001",
            "the-lifted-barre-trick-bg-2002",
            "singing-playing-at-the-same-time-bg-2003",
            "chords-in-keys-super-easy-bg-2004",
            "how-to-co-write-a-song-bg-2005",
            "record-yourself-production-basics-bg-2010",
            "transcribing-not-so-easy-riffs-bg-2008",
            "module-20-practice-routine-bg-2009"
          ]
        },
        {
          "number": 21,
          "companion": false,
          "reference": "BG21",
          "title": "Double Strumming, Vibrato & Rut Busters!",
          "grade": 3,
          "lessonCount": 7,
          "paidNotListed": 0,
          "lessons": [
            "the-objective-observer-bg-2100",
            "a-chord-shape-explorer-bg-2102",
            "introduction-to-vibrato-techniques-bg-2103",
            "framing-the-double-strumming-technique-bg-2104",
            "feeling-stuck-here-are-my-top-10-rutbusters-bg-2106",
            "transcribing-what-about-the-guitar-capo-bg-2101",
            "module-21-practice-routine-bg-2109"
          ]
        },
        {
          "number": 22,
          "companion": false,
          "reference": "BG22",
          "title": "Beginner Consolidation & Easy Barre Chords",
          "grade": 3,
          "lessonCount": 5,
          "paidNotListed": 0,
          "lessons": [
            "bridging-beginner-to-intermediate-practice-routines-bg-2201",
            "e-chord-shape-explorer-bg-2302",
            "transcribing-difficult-riffs-bg-2307",
            "easy-barre-chords-for-beginners-bg-2303",
            "module-22-practice-routine-bg-2209"
          ]
        }
      ]
    },
    {
      "code": "dwn",
      "title": "Downloads",
      "siteTitle": "Downloads",
      "grades": [
        4
      ],
      "order": 4,
      "legacy": false,
      "modules": [
        {
          "number": null,
          "companion": true,
          "reference": "DMMS",
          "title": "Master Your Major Scales",
          "grade": 4,
          "lessonCount": 11,
          "paidNotListed": 0,
          "lessons": [
            "master-your-major-scales-intro-dm-000",
            "mms-lesson-1-dm-001",
            "mms-lesson-2-dm-002",
            "mms-lesson-3-dm-003",
            "mms-lesson-4-dm-004",
            "mms-lesson-5-dm-005",
            "mms-lesson-6-dm-006",
            "mms-lesson-7-dm-007",
            "mms-lesson-8-dm-008",
            "mms-lesson-9-dm-009",
            "mms-lesson-10-dm-010"
          ]
        }
      ]
    },
    {
      "code": "if4",
      "title": "Intermediate Guitar Course: Grade 4",
      "siteTitle": "Intermediate Guitar Course",
      "grades": [
        4
      ],
      "order": 4,
      "legacy": false,
      "modules": [
        {
          "number": 1,
          "companion": false,
          "reference": "BLG1",
          "title": "Essential Blues Lead Guitar",
          "grade": 4,
          "lessonCount": 13,
          "paidNotListed": 0,
          "lessons": [
            "the-blues-language-bl-401",
            "minor-pentatonic-pattern-1-bl-402",
            "bending-technique-in-blues-bl-403",
            "5-blues-licks-from-pattern-1-bl-404",
            "blues-vibrato-bl-405",
            "using-blues-licks-effectively-bl-406",
            "minor-pentatonic-pattern-2-bl-407",
            "5-blues-licks-from-pattern-2-bl-408",
            "the-blues-curl-on-the-flat-3rd-bl-409",
            "introducing-the-blues-scale-bl-410",
            "five-licks-using-the-blue-note-bl-411",
            "blues-licks-linking-patterns-1-2-bl-412",
            "jam-the-blues-in-every-key-bl-413"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "BGS3",
          "title": "Blues Guitar Studies",
          "grade": 4,
          "lessonCount": 4,
          "paidNotListed": 0,
          "lessons": [
            "vari-shuffle-climb-be-102",
            "blues-study-riff-sidestep-16-bar-blues-be-104",
            "about-that-bass-be-105",
            "that-6th-trick-be-101"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "BLLK",
          "title": "Blues Licks",
          "grade": 4,
          "lessonCount": 56,
          "paidNotListed": 0,
          "lessons": [
            "01-srv-p1-flat-5-slide-bl-501",
            "08-srv-p1-leg-pat-bl-508",
            "15-srv-p1-slo-trill-bl-515",
            "22-srv-p2-maj-3-bend-bl-522",
            "29-srv-p1-classic-p-bl-529",
            "36-srv-p1-rake-it-bl-536",
            "43-srv-p1-b9-hammer-bl-543",
            "50-srv-p1-9th-hammer-bl-550",
            "02-a-king-p1-p2-linker-bl-502",
            "09-a-king-p3-double-flick-bl-509",
            "16-a-king-iv-chord-out-bl-516",
            "23-a-king-p2-call-it-bl-523",
            "30-a-king-p2-st-to-m3-bl-530",
            "37-a-king-p1-the-ak-bl-537",
            "44-a-king-p1-jump-p2-bl-544",
            "51-a-king-p3-up-to-v-bl-551",
            "03-f-king-p2-chro-from-4-bl-503",
            "10-f-king-p2-repeater-flick-bl-510",
            "17-f-king-p1-classic-pk-bl-517",
            "24-f-king-p1-pentrip-bl-524",
            "31-f-king-p1-chro-3rds-bl-531",
            "38-f-king-p1-fk-turns-bl-538",
            "45-f-king-p1-tore-it-bl-545",
            "52-f-king-p2-trip-3-s-bl-552",
            "04-tbw-p1-long-frame-bl-504",
            "11-tbw-p1-chuck-stole-it-bl-511",
            "18-tbw-p1-trip-st-to-b7-bl-518",
            "25-tbw-p1-b7-by-semi-bl-525",
            "32-tbw-jazzy-pent-bl-532",
            "39-tbw-p1-dom-9-bl-539",
            "46-tbw-p1-16s-dom-bl-546",
            "53-tbw-p1-repeat-bend-bl-553",
            "05-clapton-p1-doublestop-bend-bl-505",
            "12-clapton-p1-16-classic-bl-512",
            "19-clapton-p3-country-blue-bl-519",
            "26-clapton-p1-third-play-bl-526",
            "33-clapton-p1-clapturn-bl-533",
            "40-clapton-p3-semidown-bl-540",
            "47-clapton-p2-claptic-bl-547",
            "54-clapton-p3-clap-on-iv-bl-554",
            "06-bb-king-bb-box-1-chord-bl-506",
            "13-bb-king-that-slide-bl-513",
            "20-bb-king-step-to-4-bl-520",
            "27-bb-king-four-over-1-bl-527",
            "34-bb-king-maj6-end-bl-534",
            "41-bb-king-bbs-arp-bl-541",
            "48-bb-king-slide-to-blue-bl-548",
            "55-bb-king-bb-big-bend-bl-555",
            "07-robben-p1-penta-4ths-bl-507",
            "14-robben-p1-fast-trips-bl-514",
            "21-robben-robbend-to-b7-bl-521",
            "28-robben-rob-s-class-bl-528",
            "35-robben-fancy-blue-bl-535",
            "42-robben-slick-16-s-bl-542",
            "49-robben-em-over-a-bl-549",
            "56-robben-poor-lick-bl-556"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "G4EB",
          "title": "E Shape Barre Chords",
          "grade": 4,
          "lessonCount": 5,
          "paidNotListed": 0,
          "lessons": [
            "e-shape-barre-chords-major-4b-001",
            "e-shape-barre-chords-minor-4b-002",
            "e-shape-chords-dominant-7th-4b-003",
            "introduction-to-note-function-4b-004",
            "introduction-to-triads-4b-005"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "MSM1",
          "title": "Major Scale Maestro 1",
          "grade": 4,
          "lessonCount": 10,
          "paidNotListed": 0,
          "lessons": [
            "major-scale-pattern-1-mm-001",
            "chords-in-keys-for-jamming-mm-002",
            "one-finger-solos-mm-003",
            "re-active-listening-mm-004",
            "major-scale-pattern-2-mm-005",
            "moving-between-scale-patterns-mm-006",
            "major-scale-in-3rds-mm-007",
            "motif-development-mm-008",
            "major-scale-pattern-3-mm-009",
            "fretboard-framework-mm-010"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "RYTM",
          "title": "Rhythm Maestro",
          "grade": 4,
          "lessonCount": 3,
          "paidNotListed": 0,
          "lessons": [
            "rhythm-essentials-rm-001",
            "understanding-music-ties-strumming-patterns-rm-002",
            "understanding-rests-rm-003"
          ]
        }
      ]
    },
    {
      "code": "ifc",
      "title": "Intermediate Foundation [Classic]",
      "siteTitle": "Intermediate Foundation [Classic]",
      "grades": [
        4,
        5
      ],
      "order": 4,
      "legacy": true,
      "modules": [
        {
          "number": null,
          "companion": true,
          "reference": "INT1",
          "title": "Intermediate Foundation 1",
          "grade": 4,
          "lessonCount": 9,
          "paidNotListed": 0,
          "lessons": [
            "e-shape-barre-chord-grips-im-111",
            "one-minute-changes-f1-im-112",
            "major-scale-pattern-1-im-113",
            "minimum-movement-exercise-old-im-114",
            "introducing-16th-note-strumming-im-115",
            "using-octaves-to-find-notes-im-116",
            "songs-for-foundation-1-im-117",
            "ear-training-exercises-f1-im-118",
            "foundation-1-practice-schedule-im-119"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "INT2",
          "title": "Intermediate Foundation 2",
          "grade": 4,
          "lessonCount": 9,
          "paidNotListed": 0,
          "lessons": [
            "e-shape-barre-chord-grips-7-min7-im-121",
            "major-scale-basic-improvisation-im-123",
            "playing-scales-with-a-metronome-im-124",
            "intermediate-rhythm-guitar-2-im-125",
            "open-position-note-reading-im-126",
            "songs-for-intermediate-foundation-2-im-127",
            "foundation-2-practice-schedule-im-129",
            "one-minute-changes-f2-im-122",
            "ear-training-exercises-f2-im-128"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "INT3",
          "title": "Intermediate Foundation 3",
          "grade": 5,
          "lessonCount": 9,
          "paidNotListed": 0,
          "lessons": [
            "a-shape-major-barre-chord-grip-im-131",
            "major-scale-one-finger-solos-im-133",
            "string-muting-techniques-im-134",
            "intermediate-rhythm-guitar-3-im-135",
            "building-melodic-patterns-im-136",
            "songs-for-intermediate-foundation-3-im-137",
            "foundation-3-practice-schedule-im-139",
            "one-minute-changes-f3-im-132",
            "ear-training-exercises-f3-im-138"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "INT4",
          "title": "Intermediate Foundation 4",
          "grade": 5,
          "lessonCount": 9,
          "paidNotListed": 0,
          "lessons": [
            "a-shape-dom7-min7-chords-im-141",
            "using-the-blues-hybrid-scale-im-143",
            "technique-bending-strings-im-144",
            "intermediate-rhythm-guitar-4-im-145",
            "12-bar-blues-bass-lines-im-146",
            "songs-for-intermediate-foundation-4-im-147",
            "foundation-4-practice-schedule-im-149",
            "one-minute-changes-f4-im-142",
            "ear-training-exercises-f4-im-148"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "INT5",
          "title": "Intermediate Foundation 5",
          "grade": 5,
          "lessonCount": 10,
          "paidNotListed": 0,
          "lessons": [
            "triad-chord-grips-im-151",
            "major-pentatonic-scale-im-153",
            "technique-legato-scale-playing-im-154",
            "intermediate-rhythm-guitar-5-im-155",
            "picked-fingerstyle-im-156",
            "songs-for-intermediate-foundation-5-im-157",
            "foundation-5-practice-schedule-im-159",
            "intermediate-revision-im-160",
            "one-minute-changes-f5-im-152",
            "ear-training-exercises-f5-im-158"
          ]
        }
      ]
    },
    {
      "code": "if5",
      "title": "Intermediate Guitar Course: Grade 5",
      "siteTitle": "Intermediate Guitar Course",
      "grades": [
        5
      ],
      "order": 5,
      "legacy": false,
      "modules": [
        {
          "number": null,
          "companion": true,
          "reference": "ASH",
          "title": "A Shape Barre Chords",
          "grade": 5,
          "lessonCount": 9,
          "paidNotListed": 1,
          "lessons": [
            "download-your-a-shape-barre-chord-ebook-ebo-a001",
            "a-shape-barre-chords-major-ash-001",
            "a-shape-barre-chords-minor-ash-002",
            "a-shape-barre-chords-dominant-7ths-ash-003",
            "a-shape-barre-chords-minor-7-ash-004",
            "a-shape-barre-chords-sus2-ash-005",
            "a-shape-barre-chords-sus4-ash-006",
            "a-shape-barre-chords-triads-ash-007"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "FOLK",
          "title": "Folk Fingerstyle",
          "grade": 5,
          "lessonCount": 10,
          "paidNotListed": 0,
          "lessons": [
            "folk-fingerstyle-module-intro-fo-100",
            "folk-fingerstyle-patterns-part-1-fo-101",
            "folk-fingerstyle-patterns-part-2-fo-102",
            "creating-fingerstyle-patterns-fo-103",
            "major-chord-scale-relations-fo-104",
            "happy-birthday-chord-melody-fo-105",
            "minor-chord-scale-relations-fo-106",
            "waltzing-matilda-chords-melody-fo-107",
            "basic-travis-picking-fo-108",
            "folk-hammer-ons-flick-offs-fo-109"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "MSM2",
          "title": "Major Scale Maestro 2",
          "grade": 5,
          "lessonCount": 4,
          "paidNotListed": 0,
          "lessons": [
            "major-scale-pattern-4-mm-011",
            "legato-experiments-mm-012",
            "exploring-melodic-sequences-mt-013",
            "introduction-to-string-bending-mm-014"
          ]
        }
      ]
    },
    {
      "code": "inm",
      "title": "Intermediate Guitar Course: Grade 6",
      "siteTitle": "Intermediate Guitar Course",
      "grades": [
        6
      ],
      "order": 6,
      "legacy": false,
      "modules": [
        {
          "number": 1,
          "companion": false,
          "reference": "BRG1",
          "title": "Essential Blues Rhythm",
          "grade": 6,
          "lessonCount": 10,
          "paidNotListed": 0,
          "lessons": [
            "12-bar-blues-in-12-keys-bl-201",
            "12-bar-shuffle-picking-techniques-bl-202",
            "12-bar-chord-sequence-variations-bl-203",
            "12-bar-riff-ideas-approach-chords-bl-204",
            "dominant-7th-chord-grips-bl-205",
            "blues-chord-extensions-bl-206",
            "blues-gospel-slide-chords-bl-207",
            "mini-blues-7th-chord-grips-bl-208",
            "blues-turnarounds-last-2-bars-bl-209",
            "creating-blues-riffs-bl-210"
          ]
        },
        {
          "number": 2,
          "companion": false,
          "reference": "BLG2",
          "title": "Blues Solos All Over",
          "grade": 6,
          "lessonCount": 13,
          "paidNotListed": 0,
          "lessons": [
            "introduction-to-5-pattern-play-bl-601",
            "minor-pentatonic-pattern-3-bl-602",
            "5-blues-licks-from-pattern-3-bl-603",
            "adding-vibrato-to-string-bends-bl-604",
            "minor-pentatonic-pattern-4-bl-605",
            "5-blues-licks-from-pattern-4-bl-606",
            "unison-bend-technique-bl-607",
            "minor-pentatonic-pattern-5-bl-608",
            "5-blues-licks-from-pattern-5-bl-609",
            "one-string-blues-solos-bl-610",
            "linking-patterns-licks-concepts-bl-611",
            "raking-in-the-blues-bl-612",
            "consolidation-putting-it-together-bl-613"
          ]
        },
        {
          "number": 2,
          "companion": false,
          "reference": "BRG2",
          "title": "Blues Rhythm Fun",
          "grade": 6,
          "lessonCount": 3,
          "paidNotListed": 0,
          "lessons": [
            "open-e-blues-rhythm-lick-bl-301",
            "i-to-iv-blues-climb-bl-302",
            "the-blues-full-stop-the-end-bl-303"
          ]
        },
        {
          "number": 3,
          "companion": false,
          "reference": "BLG3",
          "title": "Colouring The Blues",
          "grade": 6,
          "lessonCount": 10,
          "paidNotListed": 9,
          "lessons": [
            "the-major-6-blues-colour-bl-701"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "FUNK",
          "title": "Funk Guitar Course",
          "grade": 6,
          "lessonCount": 10,
          "paidNotListed": 0,
          "lessons": [
            "counting-16th-notes-in-funk-fu-501",
            "strumming-technique-mechanics-fu-502",
            "e9-the-funk-chord-fu-503",
            "put-hits-in-yer-scratches-fu-504",
            "grooves-using-hits-and-scratches-fu-505",
            "funky-minor-chords-fu-506",
            "concepts-space-sustain-staccato-fu-507",
            "side-sliding-fu-508",
            "single-note-lines-fu-509",
            "10-funking-awesome-funk-chords-fu-510"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "JAZ2",
          "title": "Jazz Chord Extensions & Alterations",
          "grade": 6,
          "lessonCount": 7,
          "paidNotListed": 0,
          "lessons": [
            "the-jazz-chords-concept-ja-020",
            "major-type-jazz-chord-extensions-ja-021",
            "minor-type-jazz-chord-extensions-ja-022",
            "dominant-type-chord-extensions-ja-023",
            "functioning-static-dominants-ja-024",
            "altered-harmony-why-and-how-ja-025",
            "altered-chord-grips-ja-026"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "JZIN",
          "title": "Jazz Introduction & Basics",
          "grade": 6,
          "lessonCount": 9,
          "paidNotListed": 0,
          "lessons": [
            "10-basic-jazz-chords-ja-001",
            "basic-jazz-rhythm-guitar-ja-002",
            "the-2-4-jazz-metronome-ja-003",
            "getting-a-real-book-ja-004",
            "jazz-lingo-common-jazz-terms-ja-005",
            "reading-a-jazz-chart-ja-006",
            "how-to-learn-a-jazz-standard-ja-007",
            "basic-bossa-nova-rhythm-pattern-ja-009",
            "jazz-guitar-recommended-listening-ja-101"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "JZST",
          "title": "Jazz Standards",
          "grade": 6,
          "lessonCount": 14,
          "paidNotListed": 0,
          "lessons": [
            "autumn-leaves-introduction-ja-520",
            "autumn-leaves-chords-ja-521",
            "autumn-leaves-melody-ja-522",
            "autumn-leaves-harmonic-analysis-ja-523",
            "autumn-leaves-exploring-ja-524",
            "autumn-leaves-walking-bass-ja-525",
            "misty-introduction-ja-530",
            "misty-chords-ja-531",
            "misty-melody-ja-532",
            "misty-harmonic-analysis-ja-533",
            "blue-bossa-introduction-ja-540",
            "blue-bossa-chords-ja-541",
            "blue-bossa-melody-ja-542",
            "blue-bossa-harmonic-analysis-ja-543"
          ]
        }
      ]
    },
    {
      "code": "adv",
      "title": "Advanced Guitar Course: Grade 7",
      "siteTitle": "Advanced Guitar Course",
      "grades": [
        7
      ],
      "order": 7,
      "legacy": false,
      "modules": [
        {
          "number": 4,
          "companion": false,
          "reference": "BLG4",
          "title": "Making The Blues Changes",
          "grade": 7,
          "lessonCount": 10,
          "paidNotListed": 2,
          "lessons": [
            "major-pentatonic-in-the-blues-bl-801",
            "major-pentatonic-study-lick-1-bl-802",
            "major-pentatonic-study-lick-2-bl-803",
            "mixing-major-minor-pentatonics-bl-804",
            "starting-arpeggios-in-the-blues-bl-805",
            "dominant-7-arpeggio-blues-licks-bl-806",
            "the-iv-chord-arpeggio-bl-807",
            "the-arpeggiator-be-afraid-bl-808"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "JAZ3",
          "title": "Jazz Chord Tricks",
          "grade": 7,
          "lessonCount": 5,
          "paidNotListed": 0,
          "lessons": [
            "ii-v-i-chord-sequences-ja-027",
            "tritone-substitution-ja-028",
            "diminished-as-a-7b9-chord-ja-029",
            "i-vi-ii-v-chord-sequence-substitutions-ja-030",
            "i-vi-ii-v-chord-variation-exercise-ja-031"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "JAZ4",
          "title": "Jazz Harmony & Concepts",
          "grade": 7,
          "lessonCount": 4,
          "paidNotListed": 0,
          "lessons": [
            "secondary-dominants-ja-032",
            "chords-built-in-4ths-ja-033",
            "re-harmonising-melody-notes-ja-034",
            "johnny-smith-chord-grips-ja-035"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "JZL1",
          "title": "Jazz Lead 1",
          "grade": 7,
          "lessonCount": 2,
          "paidNotListed": 0,
          "lessons": [
            "starting-jazz-improv-w-mike-outram-ja-501",
            "minor-pentatonics-over-a-ii-v-i-ja-512"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "JZWK",
          "title": "Jazz Walking Bass",
          "grade": 7,
          "lessonCount": 4,
          "paidNotListed": 0,
          "lessons": [
            "learn-to-walk-the-bass-ja-201",
            "fall-off-trees-ja-202",
            "walking-the-bass-jazz-blues-1-ja-203",
            "walking-the-bass-jazz-blues-2-ja-204"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "JZYB",
          "title": "Jazz Up Your Blues",
          "grade": 7,
          "lessonCount": 6,
          "paidNotListed": 0,
          "lessons": [
            "jazz-up-your-blues-1-ja-010",
            "jazz-up-your-blues-2-ja-011",
            "jazz-up-your-blues-3-ja-012",
            "jazz-up-your-blues-4-ja-013",
            "jazz-up-your-blues-5-ja-014",
            "jazz-blues-with-voice-leading-ja-205"
          ]
        },
        {
          "number": null,
          "companion": true,
          "reference": "RHF1",
          "title": "Rhythm Fills: Mayfield & Hendrix Style",
          "grade": 7,
          "lessonCount": 3,
          "paidNotListed": 0,
          "lessons": [
            "mayfield-hendrix-style-fills-rf-101",
            "rhythm-lick-1-rf-102",
            "rhythm-lick-2-rf-103"
          ]
        }
      ]
    },
    {
      "code": "arp",
      "title": "Arpeggios",
      "siteTitle": "Arpeggios",
      "grades": [
        8
      ],
      "order": 8,
      "legacy": false,
      "modules": [
        {
          "number": null,
          "companion": true,
          "reference": "APAT",
          "title": "Arpeggios & Beyond",
          "grade": 8,
          "lessonCount": 7,
          "paidNotListed": 0,
          "lessons": [
            "arpeggios-why-how-which-when-ar-101",
            "major-7th-arpeggios-ar-001",
            "minor-7th-arpeggios-ar-002",
            "dominant-7th-arpeggios-ar-003",
            "minor-7b5th-arpeggios-ar-004",
            "diminished-7th-arpeggios-ar-005",
            "superimposing-arpeggios-ar-111"
          ]
        }
      ]
    }
  ],
  "lessons": [
    {
      "slug": "corrected-lick-transcription-exercise-1-blim-u1-24-ce3",
      "track": "blim2",
      "code": "blim-u1-24-ce3",
      "module": 2,
      "position": 1,
      "title": "Corrected Lick Transcription Exercise 1 "
    },
    {
      "slug": "corrected-lick-transcription-exercise-5-blim-u5-24-ce3",
      "track": "blim2",
      "code": "blim-u5-24-ce3",
      "module": 6,
      "position": 1,
      "title": "Corrected Lick Transcription Exercise 5"
    },
    {
      "slug": "the-7-amazing-benefits-of-ear-training-et-001",
      "track": "ear",
      "code": "et-001",
      "module": null,
      "position": 1,
      "title": "The 7 Amazing Benefits of Ear Training",
      "videoId": "wMQCdE2Pepc"
    },
    {
      "slug": "play-what-you-hear-exercise-et-002",
      "track": "ear",
      "code": "et-002",
      "module": null,
      "position": 2,
      "title": "Play What You Hear Exercise",
      "videoId": "JshGz3DIscU"
    },
    {
      "slug": "learning-to-sing-for-ear-training-et-003",
      "track": "ear",
      "code": "et-003",
      "module": null,
      "position": 3,
      "title": "Learning To Sing (For Ear Training)",
      "videoId": "Y3c0wbdBjZI"
    },
    {
      "slug": "song-references-for-interval-ear-training-et-099",
      "track": "ear",
      "code": "et-099",
      "module": null,
      "position": 1,
      "title": "Song References For Interval Ear Training"
    },
    {
      "slug": "intervals-on-the-guitar-neck-et-098",
      "track": "ear",
      "code": "et-098",
      "module": null,
      "position": 2,
      "title": "Intervals On The Guitar Neck"
    },
    {
      "slug": "the-perfect-5th-interval-et-101",
      "track": "ear",
      "code": "et-101",
      "module": null,
      "position": 1,
      "title": "The Perfect 5th Interval",
      "videoId": "8_1zZPGKPuI"
    },
    {
      "slug": "the-perfect-4th-interval-et-102",
      "track": "ear",
      "code": "et-102",
      "module": null,
      "position": 2,
      "title": "The Perfect 4th Interval",
      "videoId": "2ks4XIqWRys"
    },
    {
      "slug": "the-perfect-octave-interval-et-103",
      "track": "ear",
      "code": "et-103",
      "module": null,
      "position": 3,
      "title": "The Perfect Octave Interval",
      "videoId": "wVUDiE_tG1E"
    },
    {
      "slug": "how-to-test-your-ears-et-104",
      "track": "ear",
      "code": "et-104",
      "module": null,
      "position": 4,
      "title": "How To Test Your Ears",
      "videoId": "-GBX_bcTPBo"
    },
    {
      "slug": "grade-1-ear-training-test-et-105",
      "track": "ear",
      "code": "et-105",
      "module": null,
      "position": 5,
      "title": "Grade 1 Ear Training Test",
      "videoId": "oFGXN7ZA8WU"
    },
    {
      "slug": "grade-1-test-answers-et-106",
      "track": "ear",
      "code": "et-106",
      "module": null,
      "position": 6,
      "title": "Grade 1 Test ANSWERS"
    },
    {
      "slug": "the-major-2nd-interval-et-201",
      "track": "ear",
      "code": "et-201",
      "module": null,
      "position": 1,
      "title": "The Major 2nd Interval",
      "videoId": "3AYKQyALBIM"
    },
    {
      "slug": "the-major-3rd-interval-et-202",
      "track": "ear",
      "code": "et-202",
      "module": null,
      "position": 2,
      "title": "The Major 3rd Interval",
      "videoId": "CgSzetJEloY"
    },
    {
      "slug": "super-helpful-vocal-exercise-et-203",
      "track": "ear",
      "code": "et-203",
      "module": null,
      "position": 3,
      "title": "Super Helpful Vocal Exercise",
      "videoId": "FfS7i7SAni0"
    },
    {
      "slug": "grade-2-ear-training-test-et-204",
      "track": "ear",
      "code": "et-204",
      "module": null,
      "position": 4,
      "title": "Grade 2 Ear Training Test",
      "videoId": "d-5eeFDdzhI"
    },
    {
      "slug": "grade-2-test-answers-et-205",
      "track": "ear",
      "code": "et-205",
      "module": null,
      "position": 5,
      "title": "Grade 2 Test Answers"
    },
    {
      "slug": "the-major-6th-interval-et-301",
      "track": "ear",
      "code": "et-301",
      "module": null,
      "position": 1,
      "title": "The Major 6th Interval",
      "videoId": "UfLemACbGU4"
    },
    {
      "slug": "the-major-7th-interval-et-302",
      "track": "ear",
      "code": "et-302",
      "module": null,
      "position": 2,
      "title": "The Major 7th Interval",
      "videoId": "_rUQtJDJBAE"
    },
    {
      "slug": "the-mental-fretboard-development-et-303",
      "track": "ear",
      "code": "et-303",
      "module": null,
      "position": 3,
      "title": "The Mental Fretboard Development",
      "videoId": "v9b7bHZmIUM"
    },
    {
      "slug": "grade-3-ear-training-test-et-304",
      "track": "ear",
      "code": "et-304",
      "module": null,
      "position": 4,
      "title": "Grade 3 Ear Training Test",
      "videoId": "uZr_ipsJBmM"
    },
    {
      "slug": "grade-3-test-answers-et-305",
      "track": "ear",
      "code": "et-305",
      "module": null,
      "position": 5,
      "title": "Grade 3 Test ANSWERS"
    },
    {
      "slug": "grade-3-quickfire-test-et-306",
      "track": "ear",
      "code": "et-306",
      "module": null,
      "position": 6,
      "title": "Grade 3 Quickfire Test",
      "videoId": "ijH3TSyUktI"
    },
    {
      "slug": "grade-3-quickfire-answers-et-307",
      "track": "ear",
      "code": "et-307",
      "module": null,
      "position": 7,
      "title": "Grade 3 Quickfire ANSWERS"
    },
    {
      "slug": "why-your-chords-always-buzz-fix-this-yt-2026-02",
      "track": "fun",
      "code": "yt-2026-02",
      "module": null,
      "position": 1,
      "title": "Why Your Chords Always Buzz (Fix This)",
      "videoId": "olnMpmcuQKA"
    },
    {
      "slug": "broad-vs-focused-practice-which-works-best-yt-2026-01",
      "track": "fun",
      "code": "yt-2026-01",
      "module": null,
      "position": 2,
      "title": "Broad vs Focused Practice (Which Works Best?)",
      "videoId": "Gse5EuM_HWU"
    },
    {
      "slug": "major-7-to-major-6-chord-change-plus-latin-groove-bites-001",
      "track": "fun",
      "code": "bites-001",
      "module": null,
      "position": 3,
      "title": "Major 7 to Major 6 Chord Change [plus Latin Groove]",
      "videoId": "FMr4mEu_xdQ"
    },
    {
      "slug": "profiling-me-gt-293",
      "track": "fun",
      "code": "gt-293",
      "module": null,
      "position": 1,
      "title": "Profiling me?"
    },
    {
      "slug": "beauty-in-dissonance-gt-287",
      "track": "fun",
      "code": "gt-287",
      "module": null,
      "position": 2,
      "title": "Beauty In Dissonance"
    },
    {
      "slug": "manipulation-vs-memorization-gt-284",
      "track": "fun",
      "code": "gt-284",
      "module": null,
      "position": 3,
      "title": "Manipulation vs Memorization"
    },
    {
      "slug": "making-the-blues-changes-gt-283",
      "track": "fun",
      "code": "gt-283",
      "module": null,
      "position": 4,
      "title": "Making The Blues Changes"
    },
    {
      "slug": "making-music-history-maps-gt-281",
      "track": "fun",
      "code": "gt-281",
      "module": null,
      "position": 5,
      "title": "Making Music History Maps"
    },
    {
      "slug": "altered-tuning-fun-part-2-gt-277",
      "track": "fun",
      "code": "gt-277",
      "module": null,
      "position": 6,
      "title": "Altered Tuning Fun (Part 2)"
    },
    {
      "slug": "altered-tuning-fun-part-1-gt-276",
      "track": "fun",
      "code": "gt-276",
      "module": null,
      "position": 7,
      "title": "Altered Tuning Fun (Part 1)"
    },
    {
      "slug": "shaking-off-the-nerves-gt-272",
      "track": "fun",
      "code": "gt-272",
      "module": null,
      "position": 8,
      "title": "Shaking Off The Nerves"
    },
    {
      "slug": "play-piano-in-15-minutes-gt-267",
      "track": "fun",
      "code": "gt-267",
      "module": null,
      "position": 9,
      "title": "Play Piano In 15 Minutes"
    },
    {
      "slug": "mindful-listening-gt-263",
      "track": "fun",
      "code": "gt-263",
      "module": null,
      "position": 10,
      "title": "Mindful Listening"
    },
    {
      "slug": "5-minute-miracles-gt-262",
      "track": "fun",
      "code": "gt-262",
      "module": null,
      "position": 11,
      "title": "5 Minute Miracles"
    },
    {
      "slug": "unlock-neck-with-step-up-on-the-b-gt-261",
      "track": "fun",
      "code": "gt-261",
      "module": null,
      "position": 12,
      "title": "Unlock Neck With Step Up On The B"
    },
    {
      "slug": "playing-what-you-hear-gt-260",
      "track": "fun",
      "code": "gt-260",
      "module": null,
      "position": 13,
      "title": "Playing What You Hear"
    },
    {
      "slug": "what-you-can-t-do-gt-258",
      "track": "fun",
      "code": "gt-258",
      "module": null,
      "position": 14,
      "title": "What You Can’t Do?"
    },
    {
      "slug": "the-holistic-practice-routine-gt-257",
      "track": "fun",
      "code": "gt-257",
      "module": null,
      "position": 15,
      "title": "The Holistic Practice Routine"
    },
    {
      "slug": "how-to-overcome-stage-anxiety-cm-001",
      "track": "fun",
      "code": "cm-001",
      "module": null,
      "position": 16,
      "title": "How to Overcome Stage Anxiety",
      "videoId": "rQMhE4Au0RE"
    },
    {
      "slug": "how-to-rekindle-the-love-for-guitar-aw-003",
      "track": "fun",
      "code": "aw-003",
      "module": null,
      "position": 17,
      "title": "How To Rekindle The Love For Guitar?",
      "videoId": "I0zcsc8U404"
    },
    {
      "slug": "is-reading-notation-worth-the-effort-aw-008",
      "track": "fun",
      "code": "aw-008",
      "module": null,
      "position": 18,
      "title": "Is Reading Notation Worth the Effort?",
      "videoId": "oMVu9NoCYxQ"
    },
    {
      "slug": "tonewoodamp-2-acoustic-guitar-effects-with-mike-dawes-and-justin-gr-102",
      "track": "fun",
      "code": "gr-102",
      "module": null,
      "position": 1,
      "title": "ToneWoodAmp 2: Acoustic Guitar Effects with Mike Dawes and Justin",
      "videoId": "IDw7VLaSf7E"
    },
    {
      "slug": "review-boss-katana-gen-3-guitar-amplifier-gr-101",
      "track": "fun",
      "code": "gr-101",
      "module": null,
      "position": 2,
      "title": "Review: Boss Katana Gen 3 Guitar Amplifier",
      "videoId": "07uDF19hkr0"
    },
    {
      "slug": "justin-s-at-andertons-buying-your-first-guitar-and-001",
      "track": "fun",
      "code": "and-001",
      "module": null,
      "position": 3,
      "title": "Justin's at Andertons: Buying Your First Guitar!",
      "videoId": "TPT9vqECuyk"
    },
    {
      "slug": "the-pedal-board-that-grows-d-addario-xpnd-aw-010",
      "track": "fun",
      "code": "aw-010",
      "module": null,
      "position": 4,
      "title": "The pedal board that grows: D'Addario XPND",
      "videoId": "rGTe2_eFc3I"
    },
    {
      "slug": "coated-or-plain-acoustic-strings-d-addario-xt-xs-and-phosphor-bronze-gr-100",
      "track": "fun",
      "code": "gr-100",
      "module": null,
      "position": 5,
      "title": "Coated or Plain Acoustic Strings? D'Addario XT, XS and Phosphor Bronze!",
      "videoId": "97zaO1EhQgo"
    },
    {
      "slug": "review-waza-air-headphone-amplifier-all-in-one-gr-000",
      "track": "fun",
      "code": "gr-000",
      "module": null,
      "position": 6,
      "title": "Review: Waza-Air (headphone & amplifier, all in one!)",
      "videoId": "wqNl9JoR6JY"
    },
    {
      "slug": "all-about-travel-guitars-aw-006",
      "track": "fun",
      "code": "aw-006",
      "module": null,
      "position": 7,
      "title": "All About Travel Guitars",
      "videoId": "OVUxA4ZHZuE"
    },
    {
      "slug": "boss-katana-mk-ii-review-ka-101",
      "track": "fun",
      "code": "ka-101",
      "module": null,
      "position": 8,
      "title": "Boss Katana mk.II REVIEW",
      "videoId": "0hGl1ZeGBQA"
    },
    {
      "slug": "matt-schofield-groove-chords-blues-language-pd-0002",
      "track": "fun",
      "code": "pd-0002",
      "module": null,
      "position": 1,
      "title": "Matt Schofield: Groove, Chords & Blues Language",
      "videoId": "ct-0CTa91HE"
    },
    {
      "slug": "chris-buck-makes-rhythm-guitar-sound-easy-pd-0003",
      "track": "fun",
      "code": "pd-0003",
      "module": null,
      "position": 2,
      "title": "Chris Buck Makes Rhythm Guitar Sound Easy",
      "videoId": "w6SK28KYuhc"
    },
    {
      "slug": "how-philip-sayce-finds-his-blues-voice-pd-0001",
      "track": "fun",
      "code": "pd-0001",
      "module": null,
      "position": 3,
      "title": "How Philip Sayce Finds His Blues Voice",
      "videoId": "I-BhJyHUQ8k"
    },
    {
      "slug": "bjj-guitar-justin-visits-the-gracie-university-bjj-001",
      "track": "fun",
      "code": "bjj-001",
      "module": null,
      "position": 4,
      "title": "BJJ & Guitar? Justin visits the Gracie University",
      "videoId": "FSCL8DwgF_s"
    },
    {
      "slug": "jens-larsen-teaches-justin-jazz-guitar-lesson-jl-001",
      "track": "fun",
      "code": "jl-001",
      "module": null,
      "position": 5,
      "title": "Jens Larsen Teaches Justin: Jazz Guitar Lesson",
      "videoId": "OzqtET92lzg"
    },
    {
      "slug": "justin-reacts-mike-dawes-jump-van-halen-cover-md-001",
      "track": "fun",
      "code": "md-001",
      "module": null,
      "position": 6,
      "title": "Justin Reacts: Mike Dawes \"Jump\" (Van Halen Cover)",
      "videoId": "gD9-Wt1mcIU"
    },
    {
      "slug": "ariel-posen-music-philosophy-sk-005",
      "track": "fun",
      "code": "sk-005",
      "module": null,
      "position": 7,
      "title": "Ariel Posen & Music Philosophy",
      "videoId": "THuP32irD_4"
    },
    {
      "slug": "simon-mcbride-rock-sk-004",
      "track": "fun",
      "code": "sk-004",
      "module": null,
      "position": 8,
      "title": "Simon McBride: Rock",
      "videoId": "Y4sdj9erf6U"
    },
    {
      "slug": "tim-pierce-layering-parts-sk-003",
      "track": "fun",
      "code": "sk-003",
      "module": null,
      "position": 9,
      "title": "Tim Pierce: Layering Parts",
      "videoId": "QwanTNvFZIw"
    },
    {
      "slug": "jim-campilongo-misty-chord-melody-sk-002",
      "track": "fun",
      "code": "sk-002",
      "module": null,
      "position": 10,
      "title": "Jim Campilongo: Misty Chord Melody",
      "videoId": "ED1miGPSkxw"
    },
    {
      "slug": "josh-smith-killer-blues-chords-sk-001",
      "track": "fun",
      "code": "sk-001",
      "module": null,
      "position": 11,
      "title": "Josh Smith: Killer Blues Chords",
      "videoId": "9ME_4HlpYv0"
    },
    {
      "slug": "chris-buck-articulations-cb-001",
      "track": "fun",
      "code": "cb-001",
      "module": null,
      "position": 12,
      "title": "Chris Buck Articulations",
      "videoId": "hGb7ErtD-Us"
    },
    {
      "slug": "chat-play-cb-000",
      "track": "fun",
      "code": "cb-000",
      "module": null,
      "position": 13,
      "title": "Chat & Play",
      "videoId": "-0rnaIHXeYQ"
    },
    {
      "slug": "playing-behind-the-slide-ap-002",
      "track": "fun",
      "code": "ap-002",
      "module": null,
      "position": 14,
      "title": "Playing Behind The Slide",
      "videoId": "RnF-0Wbv8wo"
    },
    {
      "slug": "how-long-fine-tuning-ap-050",
      "track": "fun",
      "code": "ap-050",
      "module": null,
      "position": 15,
      "title": "How Long (Fine Tuning)",
      "videoId": "mc9Z3UcRkBM"
    },
    {
      "slug": "getting-into-slide-guitar-ap-001",
      "track": "fun",
      "code": "ap-001",
      "module": null,
      "position": 16,
      "title": "Getting Into Slide Guitar",
      "videoId": "kSNUj7_pL6A"
    },
    {
      "slug": "ant-law-interview-with-a-jazz-monster-in-102",
      "track": "fun",
      "code": "in-102",
      "module": null,
      "position": 17,
      "title": "Ant Law. Interview with a Jazz Monster",
      "videoId": "YRFWRHhOKxk"
    },
    {
      "slug": "violining-technique-with-special-guest-quist-in-101",
      "track": "fun",
      "code": "in-101",
      "module": null,
      "position": 18,
      "title": "\"Violining\" technique with special guest Quist!",
      "videoId": "eR3EuegDQqM"
    },
    {
      "slug": "the-history-of-guitar-techniques-magazine-in-100",
      "track": "fun",
      "code": "in-100",
      "module": null,
      "position": 19,
      "title": "The History Of Guitar Techniques Magazine",
      "videoId": "ippNICo2m54"
    },
    {
      "slug": "gordon-giltrap-interview-2012-ma-012",
      "track": "fun",
      "code": "ma-012",
      "module": null,
      "position": 20,
      "title": "Gordon Giltrap Interview [2012]",
      "videoId": "ymPu5KdAIAk"
    },
    {
      "slug": "mike-dawes-interview-2012-ma-010",
      "track": "fun",
      "code": "ma-010",
      "module": null,
      "position": 21,
      "title": "Mike Dawes Interview [2012]",
      "videoId": "dG8i0O8XcSA"
    },
    {
      "slug": "michael-fix-interview-2012-ma-011",
      "track": "fun",
      "code": "ma-011",
      "module": null,
      "position": 22,
      "title": "Michael Fix Interview [2012]",
      "videoId": "hzy4PqPS6CU"
    },
    {
      "slug": "martin-taylor-interview-2015-ma-009",
      "track": "fun",
      "code": "ma-009",
      "module": null,
      "position": 23,
      "title": "Martin Taylor Interview [2015]",
      "videoId": "5Q8QRUXkkUg"
    },
    {
      "slug": "pierre-bensusan-interview-2015-ma-008",
      "track": "fun",
      "code": "ma-008",
      "module": null,
      "position": 24,
      "title": "Pierre Bensusan Interview [2015]",
      "videoId": "BA4AxVsXUKc"
    },
    {
      "slug": "jim-campilongo-interview-2010-ma-007",
      "track": "fun",
      "code": "ma-007",
      "module": null,
      "position": 25,
      "title": "Jim Campilongo Interview [2010]",
      "videoId": "OM1cAUuOEo4"
    },
    {
      "slug": "martin-taylor-interview-2010-ma-006",
      "track": "fun",
      "code": "ma-006",
      "module": null,
      "position": 26,
      "title": "Martin Taylor Interview [2010]",
      "videoId": "Bgq4Gv3jfh8"
    },
    {
      "slug": "stevie-vai-interview-2010-ma-005",
      "track": "fun",
      "code": "ma-005",
      "module": null,
      "position": 27,
      "title": "Stevie Vai Interview [2010]",
      "videoId": "T5Pn4LMJ9ZM"
    },
    {
      "slug": "pat-martino-interview-1-2-ma-003",
      "track": "fun",
      "code": "ma-003",
      "module": null,
      "position": 28,
      "title": "Pat Martino Interview [1/2]",
      "videoId": "nhTiXxT2HM4"
    },
    {
      "slug": "pat-martino-interview-2-2-ma-004",
      "track": "fun",
      "code": "ma-004",
      "module": null,
      "position": 29,
      "title": "Pat Martino Interview [2/2]",
      "videoId": "bdEsMeFj0Yk"
    },
    {
      "slug": "larry-carlton-interview-2008-ma-002",
      "track": "fun",
      "code": "ma-002",
      "module": null,
      "position": 30,
      "title": "Larry Carlton Interview [2008]",
      "videoId": "1Tdgw43oIDw"
    },
    {
      "slug": "tommy-emmanuel-interview-ma-001",
      "track": "fun",
      "code": "ma-001",
      "module": null,
      "position": 31,
      "title": "Tommy Emmanuel Interview"
    },
    {
      "slug": "joe-robinson-on-fingerstyle-techniques-cla-022",
      "track": "fun",
      "code": "cla-022",
      "module": null,
      "position": 32,
      "title": "Joe Robinson on Fingerstyle Techniques"
    },
    {
      "slug": "justin-s-main-acoustic-froggy-bottom-jg-004",
      "track": "fun",
      "code": "jg-004",
      "module": null,
      "position": 1,
      "title": "Justin's Main Acoustic: Froggy Bottom"
    },
    {
      "slug": "gray-guitar-custom-build-jg-003",
      "track": "fun",
      "code": "jg-003",
      "module": null,
      "position": 2,
      "title": "Gray Guitar Custom Build",
      "videoId": "2Bsv1r64BK0"
    },
    {
      "slug": "gretsch-malcolm-young-model-jg-002",
      "track": "fun",
      "code": "jg-002",
      "module": null,
      "position": 3,
      "title": "Gretsch Malcolm Young Model",
      "videoId": "I2wghemyn5I"
    },
    {
      "slug": "fender-strat-plus-deluxe-jg-001",
      "track": "fun",
      "code": "jg-001",
      "module": null,
      "position": 4,
      "title": "Fender Strat Plus Deluxe",
      "videoId": "5nOzui097Hs"
    },
    {
      "slug": "maton-court-jester-custom-shop-gg-103",
      "track": "fun",
      "code": "gg-103",
      "module": null,
      "position": 5,
      "title": "Maton Court Jester (Custom Shop)",
      "videoId": "fV2PAH1rzP4"
    },
    {
      "slug": "maton-messiah-gg-102",
      "track": "fun",
      "code": "gg-102",
      "module": null,
      "position": 6,
      "title": "Maton Messiah",
      "videoId": "wC7sIi2CPQs"
    },
    {
      "slug": "maton-mini-gg-101",
      "track": "fun",
      "code": "gg-101",
      "module": null,
      "position": 7,
      "title": "Maton Mini",
      "videoId": "94om0GcoxBo"
    },
    {
      "slug": "justin-s-guitars-list-and-info-gg-001",
      "track": "fun",
      "code": "gg-001",
      "module": null,
      "position": 8,
      "title": "Justin's Guitars - List and info."
    },
    {
      "slug": "brown-eyed-girl-legacy-lesson-leg-001",
      "track": "fun",
      "code": "leg-001",
      "module": null,
      "position": 1,
      "title": "Brown Eyed Girl [Legacy Lesson]",
      "videoId": "abYal4U9B2A"
    },
    {
      "slug": "house-of-the-rising-sun-legacy-lesson-leg-002",
      "track": "fun",
      "code": "leg-002",
      "module": null,
      "position": 2,
      "title": "House Of The Rising Sun [Legacy Lesson]",
      "videoId": "sar9mMi79DE"
    },
    {
      "slug": "fast-car-legacy-lesson-leg-003",
      "track": "fun",
      "code": "leg-003",
      "module": null,
      "position": 3,
      "title": "Fast Car [Legacy Lesson]",
      "videoId": "2pgojx4y0CU"
    },
    {
      "slug": "dreams-legacy-lesson-leg-004",
      "track": "fun",
      "code": "leg-004",
      "module": null,
      "position": 4,
      "title": "Dreams [Legacy Lesson]",
      "videoId": "ZABO8yY8sLw"
    },
    {
      "slug": "wonderwall-legacy-lesson-leg-005",
      "track": "fun",
      "code": "leg-005",
      "module": null,
      "position": 5,
      "title": "Wonderwall [Legacy Lesson]",
      "videoId": "ukjfq1iVOGA"
    },
    {
      "slug": "everybody-hurts-legacy-lesson-leg-006",
      "track": "fun",
      "code": "leg-006",
      "module": null,
      "position": 6,
      "title": "Everybody Hurts [Legacy Lesson]",
      "videoId": "lMPobp_bvsM"
    },
    {
      "slug": "blackbird-legacy-lesson-leg-007",
      "track": "fun",
      "code": "leg-007",
      "module": null,
      "position": 7,
      "title": "Blackbird [Legacy Lesson]",
      "videoId": "mEn2SEwZKNE"
    },
    {
      "slug": "heart-of-gold-legacy-lesson-leg-008",
      "track": "fun",
      "code": "leg-008",
      "module": null,
      "position": 8,
      "title": "Heart of Gold [Legacy Lesson]",
      "videoId": "U0MKyH48OhU&ab_channel=JustinGuitarSongs"
    },
    {
      "slug": "all-i-want-is-you-legacy-lesson-leg-2017",
      "track": "fun",
      "code": "leg-2017",
      "module": null,
      "position": 9,
      "title": "All I Want Is You [Legacy Lesson]",
      "videoId": "GSXqFKB6DWM"
    },
    {
      "slug": "justin-s-guitar-gift-guide-2025-jrec-0025",
      "track": "fun",
      "code": "jrec-0025",
      "module": null,
      "position": 1,
      "title": "Justin's Guitar Gift Guide 2025",
      "videoId": "SxJwjzbuLRk"
    },
    {
      "slug": "youtube-setup-a-tour-of-justin-s-studio-jr-002",
      "track": "fun",
      "code": "jr-002",
      "module": null,
      "position": 2,
      "title": "YouTube Setup - A Tour of Justin's Studio",
      "videoId": "lKAtqtcSdzs"
    },
    {
      "slug": "10-life-changing-hacks-jr-001",
      "track": "fun",
      "code": "jr-001",
      "module": null,
      "position": 3,
      "title": "10 Life-Changing Hacks",
      "videoId": "O2dCRgki4Aw"
    },
    {
      "slug": "justinguitar-community-live-stream-3-lv-216",
      "track": "fun",
      "code": "lv-216",
      "module": null,
      "position": 1,
      "title": "JustinGuitar Community Live Stream #3",
      "videoId": "SpXso04nybE"
    },
    {
      "slug": "live-discovering-grant-green-jazz-guitar-transcribing-lv-215",
      "track": "fun",
      "code": "lv-215",
      "module": null,
      "position": 2,
      "title": "LIVE: Discovering Grant Green - Jazz Guitar Transcribing",
      "videoId": "90p3kpbOhXc"
    },
    {
      "slug": "2018-jun-12-exploring-boss-dm-2w-lv-214",
      "track": "fun",
      "code": "lv-214",
      "module": null,
      "position": 3,
      "title": "2018 Jun 12 - Exploring Boss DM-2W :) ",
      "videoId": "oYtSBlb47Hg"
    },
    {
      "slug": "2018-jun-05-practice-and-q-and-a-lv-213",
      "track": "fun",
      "code": "lv-213",
      "module": null,
      "position": 4,
      "title": "2018 Jun 05 - Practice and Q and A ",
      "videoId": "duJPZdhMXdo"
    },
    {
      "slug": "2018-may-16-justin-and-the-captain-live-chat-lv-212",
      "track": "fun",
      "code": "lv-212",
      "module": null,
      "position": 5,
      "title": "2018 May 16 - Justin and The Captain live chat!",
      "videoId": "m4Pf2ebIdlo"
    },
    {
      "slug": "2018-feb-21-mike-dawes-justin-explore-the-tonewood-amp-lv-211",
      "track": "fun",
      "code": "lv-211",
      "module": null,
      "position": 6,
      "title": "2018 Feb 21 - Mike Dawes & Justin explore The ToneWood Amp",
      "videoId": "WLLGvnyrNH0"
    },
    {
      "slug": "2018-feb-28-testing-line-6-helix-verb-and-delays-on-acoustic-lv-210",
      "track": "fun",
      "code": "lv-210",
      "module": null,
      "position": 7,
      "title": "2018 Feb 28 - Testing Line 6 Helix Verb And Delays On Acoustic",
      "videoId": "16_R0dITiZE"
    },
    {
      "slug": "2018-feb-27-arranging-jazz-standard-alice-in-wonderland-lv-209",
      "track": "fun",
      "code": "lv-209",
      "module": null,
      "position": 8,
      "title": "2018 Feb 27 - Arranging Jazz Standard Alice In Wonderland",
      "videoId": "zInmsoLc_Mk"
    },
    {
      "slug": "2018-feb-19-live-blues-jamming-practice-lv-208",
      "track": "fun",
      "code": "lv-208",
      "module": null,
      "position": 9,
      "title": "2018 Feb 19 - Live Blues Jamming Practice",
      "videoId": "JfeXPF92jO8"
    },
    {
      "slug": "2018-feb-17-mike-dawes-is-hanging-out-lv-207",
      "track": "fun",
      "code": "lv-207",
      "module": null,
      "position": 10,
      "title": "2018 Feb 17 - Mike Dawes Is Hanging Out",
      "videoId": "6P1CN3RGYnY"
    },
    {
      "slug": "live-test-driving-my-acoustic-froggy-bottom-m-lv-203",
      "track": "fun",
      "code": "lv-203",
      "module": null,
      "position": 11,
      "title": "Live: Test Driving my Acoustic Froggy Bottom M",
      "videoId": "7i5y3UExf4I"
    },
    {
      "slug": "2016-apr-02-live-stream-lv-107",
      "track": "fun",
      "code": "lv-107",
      "module": null,
      "position": 12,
      "title": "2016 Apr 02 - Live Stream",
      "videoId": "nPuR-kHppsE"
    },
    {
      "slug": "2016-mar-05-modes-special-lv-106",
      "track": "fun",
      "code": "lv-106",
      "module": null,
      "position": 13,
      "title": "2016 Mar 05 - MODES Special",
      "videoId": "NuWpw9lUuZs"
    },
    {
      "slug": "2016-feb-27-live-stream-lv-105",
      "track": "fun",
      "code": "lv-105",
      "module": null,
      "position": 14,
      "title": "2016 Feb 27 - Live Stream",
      "videoId": "rKUtHcEpG1c"
    },
    {
      "slug": "2016-feb-06-open-q-a-lv-104b",
      "track": "fun",
      "code": "lv-104b",
      "module": null,
      "position": 15,
      "title": "2016 Feb 06 - Open Q&A",
      "videoId": "3tK7IpdkUOg"
    },
    {
      "slug": "2016-feb-06-beginner-q-a-lv-104",
      "track": "fun",
      "code": "lv-104",
      "module": null,
      "position": 16,
      "title": "2016 Feb 06 - Beginner Q&A",
      "videoId": "zSBt7WlSEeY"
    },
    {
      "slug": "2016-jan-30-open-q-a-lv-103b",
      "track": "fun",
      "code": "lv-103b",
      "module": null,
      "position": 17,
      "title": "2016 Jan 30 - Open Q&A",
      "videoId": "YisvP5GH1FM"
    },
    {
      "slug": "2016-jan-30-beginner-q-a-lv-103",
      "track": "fun",
      "code": "lv-103",
      "module": null,
      "position": 18,
      "title": "2016 Jan 30 - Beginner Q&A",
      "videoId": "zyd1W1aZuKk"
    },
    {
      "slug": "2016-jan-23-open-q-a-lv-102b",
      "track": "fun",
      "code": "lv-102b",
      "module": null,
      "position": 19,
      "title": "2016 Jan 23 - Open Q&A",
      "videoId": "KBTVeQH28rE"
    },
    {
      "slug": "2016-jan-23-beginner-q-a-lv-102",
      "track": "fun",
      "code": "lv-102",
      "module": null,
      "position": 20,
      "title": "2016 Jan 23 - Beginner Q&A",
      "videoId": "IGw3JKpD9CA"
    },
    {
      "slug": "2016-jan-16-open-q-a-lv-101b",
      "track": "fun",
      "code": "lv-101b",
      "module": null,
      "position": 21,
      "title": "2016 Jan 16 - Open Q&A",
      "videoId": "ML-36vGh29M"
    },
    {
      "slug": "2016-jan-16-beginner-hour-lv-101",
      "track": "fun",
      "code": "lv-101",
      "module": null,
      "position": 22,
      "title": "2016 Jan 16 - Beginner Hour",
      "videoId": "BU9lUIpjR5Q"
    },
    {
      "slug": "2016-jan-09-open-q-a-lv-100b",
      "track": "fun",
      "code": "lv-100b",
      "module": null,
      "position": 23,
      "title": "2016 Jan 09 - Open Q&A",
      "videoId": "zzPLLZn2MEk"
    },
    {
      "slug": "2016-jan-09-beginner-hour-lv-100",
      "track": "fun",
      "code": "lv-100",
      "module": null,
      "position": 24,
      "title": "2016 Jan 09 - Beginner Hour",
      "videoId": "Z1a2_kQfV6w"
    },
    {
      "slug": "newsletter-archives-will-no-longer-be-updated-nws-029",
      "track": "fun",
      "code": "nws-029",
      "module": null,
      "position": 1,
      "title": "Newsletter Archives Will No Longer Be Updated!"
    },
    {
      "slug": "news-the-most-special-newsletter-of-the-year-nws-028",
      "track": "fun",
      "code": "nws-028",
      "module": null,
      "position": 2,
      "title": "NEWS + The Most Special Newsletter of the Year!"
    },
    {
      "slug": "news-your-shot-at-a-unique-guitar-nws-027",
      "track": "fun",
      "code": "nws-027",
      "module": null,
      "position": 3,
      "title": "NEWS + Your Shot at a Unique Guitar"
    },
    {
      "slug": "news-free-tool-strumming-machine-nws-026",
      "track": "fun",
      "code": "nws-026",
      "module": null,
      "position": 4,
      "title": "NEWS + Free Tool: Strumming Machine"
    },
    {
      "slug": "news-win-my-suhr-alt-t-electric-guitar-nws-025",
      "track": "fun",
      "code": "nws-025",
      "module": null,
      "position": 5,
      "title": "NEWS + Win My Suhr Alt-T Electric Guitar!"
    },
    {
      "slug": "news-how-are-you-doing-nws-024",
      "track": "fun",
      "code": "nws-024",
      "module": null,
      "position": 6,
      "title": "NEWS + How are you doing? :)"
    },
    {
      "slug": "news-a-special-thank-you-to-metallica-nws-023",
      "track": "fun",
      "code": "nws-023",
      "module": null,
      "position": 7,
      "title": "NEWS + A Special Thank You to Metallica"
    },
    {
      "slug": "news-an-important-clarification-nws-022",
      "track": "fun",
      "code": "nws-022",
      "module": null,
      "position": 8,
      "title": "NEWS + An Important Clarification."
    },
    {
      "slug": "news-add-a-pro-touch-to-your-rhythm-guitar-nws-021",
      "track": "fun",
      "code": "nws-021",
      "module": null,
      "position": 9,
      "title": "NEWS + Add a pro touch to your rhythm guitar!"
    },
    {
      "slug": "news-strumming-sos-more-nws-020",
      "track": "fun",
      "code": "nws-020",
      "module": null,
      "position": 10,
      "title": "NEWS + Strumming SOS & More!"
    },
    {
      "slug": "news-i-want-to-see-you-play-nws-019",
      "track": "fun",
      "code": "nws-019",
      "module": null,
      "position": 11,
      "title": "NEWS + I want to see YOU play!"
    },
    {
      "slug": "news-knockin-on-more-nws-018",
      "track": "fun",
      "code": "nws-018",
      "module": null,
      "position": 12,
      "title": "NEWS + Knockin' On... & More!"
    },
    {
      "slug": "loads-of-life-stuff-giveaway-new-ebooks-nws-017",
      "track": "fun",
      "code": "nws-017",
      "module": null,
      "position": 13,
      "title": "Loads of Life Stuff, Giveaway, new eBooks..."
    },
    {
      "slug": "news-hey-from-tasmania-nws-015",
      "track": "fun",
      "code": "nws-015",
      "module": null,
      "position": 14,
      "title": "NEWS + Hey from Tasmania!"
    },
    {
      "slug": "a-special-lesson-for-older-learners-over-25-nws-014",
      "track": "fun",
      "code": "nws-014",
      "module": null,
      "position": 15,
      "title": "A Special Lesson for Older Learners (over 25!)"
    },
    {
      "slug": "come-together-much-more-nws-013",
      "track": "fun",
      "code": "nws-013",
      "module": null,
      "position": 16,
      "title": "Come Together & Much More"
    },
    {
      "slug": "chord-library-win-an-ipad-nws-012",
      "track": "fun",
      "code": "nws-012",
      "module": null,
      "position": 17,
      "title": "Chord Library & Win an iPad!"
    },
    {
      "slug": "songbook-tabs-auto-scroll-and-more-nws-011",
      "track": "fun",
      "code": "nws-011",
      "module": null,
      "position": 18,
      "title": "Songbook, TABS Auto-Scroll and More"
    },
    {
      "slug": "you-ve-got-a-friend-in-me-nws-010",
      "track": "fun",
      "code": "nws-010",
      "module": null,
      "position": 19,
      "title": "You've Got a Friend in Me. :)"
    },
    {
      "slug": "the-chain-by-fleetwood-mac-more-nws-009",
      "track": "fun",
      "code": "nws-009",
      "module": null,
      "position": 20,
      "title": "The Chain by Fleetwood Mac & More!"
    },
    {
      "slug": "beginner-grade-3-available-now-nws-008",
      "track": "fun",
      "code": "nws-008",
      "module": null,
      "position": 21,
      "title": "Beginner Grade 3 Available Now :)"
    },
    {
      "slug": "deals-sneak-peek-at-grade-3-nws-007",
      "track": "fun",
      "code": "nws-007",
      "module": null,
      "position": 22,
      "title": "Deals & Sneak Peek at Grade 3!"
    },
    {
      "slug": "a-brand-new-experience-at-justinguitar-nws-006",
      "track": "fun",
      "code": "nws-006",
      "module": null,
      "position": 23,
      "title": "A Brand New Experience at JustinGuitar!"
    },
    {
      "slug": "here-comes-the-sun-nws-005",
      "track": "fun",
      "code": "nws-005",
      "module": null,
      "position": 24,
      "title": "Here Comes The Sun!"
    },
    {
      "slug": "win-a-free-subscription-to-my-app-nws-004",
      "track": "fun",
      "code": "nws-004",
      "module": null,
      "position": 25,
      "title": "Win a FREE Subscription to My App!"
    },
    {
      "slug": "what-songs-should-you-practice-on-guitar-nws-003",
      "track": "fun",
      "code": "nws-003",
      "module": null,
      "position": 26,
      "title": "What Songs Should You Practice on Guitar?"
    },
    {
      "slug": "easy-triads-tons-of-new-songs-and-news-nws-002",
      "track": "fun",
      "code": "nws-002",
      "module": null,
      "position": 27,
      "title": "Easy Triads, Tons of New Songs and News!"
    },
    {
      "slug": "the-ultimate-guide-to-barre-chords-is-here-nws-001",
      "track": "fun",
      "code": "nws-001",
      "module": null,
      "position": 28,
      "title": "The Ultimate Guide To Barre Chords Is Here!"
    },
    {
      "slug": "join-the-wish-you-were-here-at-50-intro-challenge-wuwh-00",
      "track": "fun",
      "code": "wuwh-00",
      "module": null,
      "position": 1,
      "title": "Join the Wish You Were Here at 50 Intro Challenge",
      "videoId": "cfecSRMM4o0"
    },
    {
      "slug": "how-to-win-4-private-classes-with-an-approved-teacher-camp-0001",
      "track": "fun",
      "code": "camp-0001",
      "module": null,
      "position": 2,
      "title": "How to Win 4 Private Classes with an Approved Teacher!"
    },
    {
      "slug": "world-string-change-day-giveaway-new-video-series-launch-news-0012",
      "track": "fun",
      "code": "news-0012",
      "module": null,
      "position": 3,
      "title": "World String Change Day Giveaway & New Video Series Launch"
    },
    {
      "slug": "playin-it-forward-we-re-crossing-new-borders-pif-0001",
      "track": "fun",
      "code": "pif-0001",
      "module": null,
      "position": 4,
      "title": "Playin' It Forward: We're crossing new borders!"
    },
    {
      "slug": "get-a-stunning-prs-custom-guitar-for-only-5-raf-003",
      "track": "fun",
      "code": "raf-003",
      "module": null,
      "position": 5,
      "title": "Get a stunning PRS Custom guitar for only £5!",
      "videoId": "lRl9z7ASg38"
    },
    {
      "slug": "free-download-12-days-of-christmas-songs-booklet-nws-10",
      "track": "fun",
      "code": "nws-10",
      "module": null,
      "position": 6,
      "title": "FREE DOWNLOAD: 12 Days of Christmas Songs Booklet"
    },
    {
      "slug": "justinguitar-is-playin-it-forward-free-guitars-for-those-in-need-nws-035",
      "track": "fun",
      "code": "nws-035",
      "module": null,
      "position": 7,
      "title": "JustinGuitar is Playin' It Forward - Free guitars for those in need!",
      "videoId": "XWNFzRzYqSU"
    },
    {
      "slug": "justinguitar-lessons-songs-app-gift-cards-are-now-available-news-115",
      "track": "fun",
      "code": "news-115",
      "module": null,
      "position": 8,
      "title": "JustinGuitar Lessons & Songs App Gift Cards are now available!"
    },
    {
      "slug": "20-years-ago-nws-12",
      "track": "fun",
      "code": "nws-12",
      "module": null,
      "position": 9,
      "title": "20 Years Ago...",
      "videoId": "_a8ZeiDJUS8"
    },
    {
      "slug": "black-friday-sale-2022-boost-your-guitar-journey-nws-11",
      "track": "fun",
      "code": "nws-11",
      "module": null,
      "position": 10,
      "title": "Black Friday Sale 2022: Boost Your Guitar Journey!"
    },
    {
      "slug": "what-s-the-justinguitar-grade-system-all-about-nws-9",
      "track": "fun",
      "code": "nws-9",
      "module": null,
      "position": 11,
      "title": "What's the JustinGuitar Grade System All About?"
    },
    {
      "slug": "understanding-the-donation-system-phy-001",
      "track": "fun",
      "code": "phy-001",
      "module": null,
      "position": 12,
      "title": "Understanding the Donation System"
    },
    {
      "slug": "grade-3-new-lessons-available-feedback-newz-8",
      "track": "fun",
      "code": "newz-8",
      "module": null,
      "position": 13,
      "title": "Grade 3: New Lessons Available & Feedback!"
    },
    {
      "slug": "101-children-s-easy-timeless-songs-you-can-play-on-the-guitar-or-the-ukulele-newz-5",
      "track": "fun",
      "code": "newz-5",
      "module": null,
      "position": 14,
      "title": "101 Children's Easy, Timeless Songs You Can Play - on the guitar or the ukulele! :)"
    },
    {
      "slug": "justinguitar-teachers-book-with-jim-campilongo-mike-dawes-nws-016",
      "track": "fun",
      "code": "nws-016",
      "module": null,
      "position": 15,
      "title": "JustinGuitar Teachers: Book with Jim Campilongo & Mike Dawes!"
    },
    {
      "slug": "justinguitar-is-ad-free-newz-4",
      "track": "fun",
      "code": "newz-4",
      "module": null,
      "position": 16,
      "title": "JustinGuitar is ad-free!"
    },
    {
      "slug": "scam-alert-newz-2",
      "track": "fun",
      "code": "newz-2",
      "module": null,
      "position": 17,
      "title": "Scam Alert!"
    },
    {
      "slug": "planning-to-learn-guitar-this-summer-newz-1",
      "track": "fun",
      "code": "newz-1",
      "module": null,
      "position": 18,
      "title": "Planning to Learn Guitar This Summer?"
    },
    {
      "slug": "secure-your-cable-qt-001",
      "track": "fun",
      "code": "qt-001",
      "module": null,
      "position": 1,
      "title": "Secure Your Cable",
      "videoId": "XHlqvbeb-Ks"
    },
    {
      "slug": "your-heartbeat-guides-the-tempo-qt-002",
      "track": "fun",
      "code": "qt-002",
      "module": null,
      "position": 2,
      "title": "Your Heartbeat Guides The Tempo",
      "videoId": "_BpKg7EEBxs"
    },
    {
      "slug": "always-use-strap-locks-qt-003",
      "track": "fun",
      "code": "qt-003",
      "module": null,
      "position": 3,
      "title": "ALWAYS Use Strap Locks",
      "videoId": "UjI3skPlCms"
    },
    {
      "slug": "how-to-roll-up-your-cables-qt-004",
      "track": "fun",
      "code": "qt-004",
      "module": null,
      "position": 4,
      "title": "How To Roll Up Your Cables",
      "videoId": "OuRm5wYEvLs"
    },
    {
      "slug": "always-ask-why-demand-proof-qt-006",
      "track": "fun",
      "code": "qt-006",
      "module": null,
      "position": 5,
      "title": "Always Ask Why? Demand proof!",
      "videoId": "s54MJ31Qk-Y"
    },
    {
      "slug": "set-your-strap-for-optimum-performance-qt-007",
      "track": "fun",
      "code": "qt-007",
      "module": null,
      "position": 6,
      "title": "Set Your Strap For Optimum Performance",
      "videoId": "4wz0XbsqfOE"
    },
    {
      "slug": "it-s-all-about-rhythm-qt-008",
      "track": "fun",
      "code": "qt-008",
      "module": null,
      "position": 7,
      "title": "It's ALL About Rhythm",
      "videoId": "AgR2ppyichs"
    },
    {
      "slug": "explore-your-gear-qt-010",
      "track": "fun",
      "code": "qt-010",
      "module": null,
      "position": 8,
      "title": "Explore Your Gear",
      "videoId": "IqONLs7-c8w"
    },
    {
      "slug": "practice-breaking-strings-qt-011",
      "track": "fun",
      "code": "qt-011",
      "module": null,
      "position": 9,
      "title": "Practice Breaking Strings",
      "videoId": "p8fLzrPRu5Y"
    },
    {
      "slug": "express-your-feelings-qt-012",
      "track": "fun",
      "code": "qt-012",
      "module": null,
      "position": 10,
      "title": "Express Your Feelings",
      "videoId": "iSLCiuRwgzw"
    },
    {
      "slug": "use-volume-to-clean-up-the-dirt-qt-013",
      "track": "fun",
      "code": "qt-013",
      "module": null,
      "position": 11,
      "title": "Use Volume To Clean Up The Dirt",
      "videoId": "30ppGXYHV5k"
    },
    {
      "slug": "what-the-listener-hears-qt-014",
      "track": "fun",
      "code": "qt-014",
      "module": null,
      "position": 12,
      "title": "What The Listener Hears?",
      "videoId": "SOxWcJ_UHx0"
    },
    {
      "slug": "learn-basic-piano-skills-qt-015",
      "track": "fun",
      "code": "qt-015",
      "module": null,
      "position": 13,
      "title": "Learn Basic Piano Skills",
      "videoId": "QDjVAq-aKsY"
    },
    {
      "slug": "don-t-play-over-the-singer-qt-016",
      "track": "fun",
      "code": "qt-016",
      "module": null,
      "position": 14,
      "title": "Don't Play Over The Singer!",
      "videoId": "HI1a8l0GF0c"
    },
    {
      "slug": "eyebrow-finger-lube-qt-017",
      "track": "fun",
      "code": "qt-017",
      "module": null,
      "position": 15,
      "title": "Eyebrow Finger Lube",
      "videoId": "scpajpebmSY"
    },
    {
      "slug": "record-yourself-qt-018",
      "track": "fun",
      "code": "qt-018",
      "module": null,
      "position": 16,
      "title": "Record Yourself",
      "videoId": "NRG-RqNXDm0"
    },
    {
      "slug": "use-someone-else-s-ears-qt-019",
      "track": "fun",
      "code": "qt-019",
      "module": null,
      "position": 17,
      "title": "Use Someone Else's Ears",
      "videoId": "aKcBSVKwfxU"
    },
    {
      "slug": "how-to-fix-a-loose-strap-pin-qt-020",
      "track": "fun",
      "code": "qt-020",
      "module": null,
      "position": 18,
      "title": "How To Fix A Loose Strap Pin",
      "videoId": "o6M7Azv9Pys"
    },
    {
      "slug": "protect-your-hearing-qt-021",
      "track": "fun",
      "code": "qt-021",
      "module": null,
      "position": 19,
      "title": "Protect Your Hearing",
      "videoId": "BGi_3Dl17aI"
    },
    {
      "slug": "sock-neck-mute-qt-022",
      "track": "fun",
      "code": "qt-022",
      "module": null,
      "position": 20,
      "title": "Sock Neck Mute!",
      "videoId": "GBz2y6DduTk"
    },
    {
      "slug": "take-care-of-your-posture-qt-023",
      "track": "fun",
      "code": "qt-023",
      "module": null,
      "position": 21,
      "title": "Take Care Of Your Posture",
      "videoId": "cqEhj5C0gf8"
    },
    {
      "slug": "why-is-strumming-so-hard-aw-001",
      "track": "fun",
      "code": "aw-001",
      "module": null,
      "position": 22,
      "title": "Why Is Strumming So Hard?",
      "videoId": "kmzS-7KiNlw"
    },
    {
      "slug": "fingerstyle-vs-strumming-aw-002",
      "track": "fun",
      "code": "aw-002",
      "module": null,
      "position": 23,
      "title": "Fingerstyle vs Strumming",
      "videoId": "XOn-uC6Gpwc"
    },
    {
      "slug": "should-you-buy-a-guitar-online-aw-004",
      "track": "fun",
      "code": "aw-004",
      "module": null,
      "position": 24,
      "title": "Should You Buy a Guitar Online?",
      "videoId": "LaIYSjDuHOc"
    },
    {
      "slug": "beginner-day-1-guitar-quick-start-aw-007",
      "track": "fun",
      "code": "aw-007",
      "module": null,
      "position": 25,
      "title": "Beginner Day 1: Guitar Quick Start",
      "videoId": "Zo1iaXbILXg"
    },
    {
      "slug": "classic-e-blues-shuffle-59-001",
      "track": "fun",
      "code": "59-001",
      "module": null,
      "position": 26,
      "title": "Classic E Blues Shuffle",
      "videoId": "9YLz56_dvwM"
    },
    {
      "slug": "d-chord-using-a-c-shape-59-002",
      "track": "fun",
      "code": "59-002",
      "module": null,
      "position": 27,
      "title": "D Chord Using A C Shape",
      "videoId": "tWYz-L4F2tI"
    },
    {
      "slug": "the-i-to-iv-blues-climb-59-003",
      "track": "fun",
      "code": "59-003",
      "module": null,
      "position": 28,
      "title": "The I to IV Blues Climb",
      "videoId": "8QK-E9smdS0"
    },
    {
      "slug": "luke-s-rosanna-bend-59-004",
      "track": "fun",
      "code": "59-004",
      "module": null,
      "position": 29,
      "title": "Luke's Rosanna Bend",
      "videoId": "xWYvwfC-AJM"
    },
    {
      "slug": "rapid-natural-harmonic-trick-59-005",
      "track": "fun",
      "code": "59-005",
      "module": null,
      "position": 30,
      "title": "Rapid Natural Harmonic Trick",
      "videoId": "1rlwqrFytb8"
    },
    {
      "slug": "uber-fast-trill-tapping-59-006",
      "track": "fun",
      "code": "59-006",
      "module": null,
      "position": 31,
      "title": "Uber Fast Trill Tapping",
      "videoId": "I8ZAtuxqsGA"
    },
    {
      "slug": "capo-the-chords-to-best-suit-your-voice-ch-701",
      "track": "fun",
      "code": "ch-701",
      "module": null,
      "position": 32,
      "title": "Capo The Chords To Best Suit Your Voice",
      "videoId": "Ky8uOOfI2tY"
    },
    {
      "slug": "rut-busters-ep-1-the-language-of-music-rb-001",
      "track": "fun",
      "code": "rb-001",
      "module": null,
      "position": 1,
      "title": "Rut Busters ep.1 The Language Of Music",
      "videoId": "Mh5bw3BXo94"
    },
    {
      "slug": "rut-busters-ep-2-groovin-on-the-6-rb-002",
      "track": "fun",
      "code": "rb-002",
      "module": null,
      "position": 2,
      "title": "Rut Busters ep.2 Groovin' On The 6",
      "videoId": "qHNpMgwEDGM"
    },
    {
      "slug": "rut-busters-ep-3-chord-specific-licks-rb-003",
      "track": "fun",
      "code": "rb-003",
      "module": null,
      "position": 3,
      "title": "Rut Busters ep.3 Chord Specific Licks",
      "videoId": "eQjRAFjSKcc"
    },
    {
      "slug": "rut-busters-ep-4-how-to-practice-rb-004",
      "track": "fun",
      "code": "rb-004",
      "module": null,
      "position": 4,
      "title": "Rut Busters ep.4 How To Practice",
      "videoId": "MbW8IwACzxI"
    },
    {
      "slug": "rut-busters-ep-5-chords-in-keys-rb-005",
      "track": "fun",
      "code": "rb-005",
      "module": null,
      "position": 5,
      "title": "Rut Busters ep.5 Chords In Keys?",
      "videoId": "N0HVYVHYYR0"
    },
    {
      "slug": "rut-busters-ep-6-what-key-am-i-in-rb-006",
      "track": "fun",
      "code": "rb-006",
      "module": null,
      "position": 6,
      "title": "Rut Busters ep.6 What Key Am I In?",
      "videoId": "fhGx-D7KCUI"
    },
    {
      "slug": "rut-busters-ep-7-sussing-out-rb-007",
      "track": "fun",
      "code": "rb-007",
      "module": null,
      "position": 7,
      "title": "Rut Busters ep.7 Sussing Out",
      "videoId": "ZgLLlzu3nic"
    },
    {
      "slug": "rut-busters-ep-8-unlocking-the-caged-rb-008",
      "track": "fun",
      "code": "rb-008",
      "module": null,
      "position": 8,
      "title": "Rut Busters ep.8 Unlocking The CAGED",
      "videoId": "syDJ-UqHex8"
    },
    {
      "slug": "rut-buster-ep-9-exploring-chord-extension-rb-009",
      "track": "fun",
      "code": "rb-009",
      "module": null,
      "position": 9,
      "title": "Rut Buster ep.9 Exploring Chord Extension!",
      "videoId": "bp0lgKrQ55k"
    },
    {
      "slug": "rut-buster-ep-10-hendrix-fills-rb-010",
      "track": "fun",
      "code": "rb-010",
      "module": null,
      "position": 10,
      "title": "Rut Buster ep.10 Hendrix Fills",
      "videoId": "wtnWgipdDhI"
    },
    {
      "slug": "lee-s-private-lesson-1-cp-001",
      "track": "fun",
      "code": "cp-001",
      "module": null,
      "position": 11,
      "title": "Lee's Private Lesson 1",
      "videoId": "RQV0T2TX-4k"
    },
    {
      "slug": "lee-s-private-lesson-2-cp-002",
      "track": "fun",
      "code": "cp-002",
      "module": null,
      "position": 12,
      "title": "Lee's Private Lesson 2",
      "videoId": "AlSTleWcvwM"
    },
    {
      "slug": "lee-s-private-lesson-3-cp-003",
      "track": "fun",
      "code": "cp-003",
      "module": null,
      "position": 13,
      "title": "Lee's Private Lesson 3",
      "videoId": "zKFkobftUXw"
    },
    {
      "slug": "lee-s-private-lesson-4-cp-004",
      "track": "fun",
      "code": "cp-004",
      "module": null,
      "position": 14,
      "title": "Lee's Private Lesson 4",
      "videoId": "ZFgovvDhhgA"
    },
    {
      "slug": "lee-s-private-lesson-5-cp-005",
      "track": "fun",
      "code": "cp-005",
      "module": null,
      "position": 15,
      "title": "Lee's Private Lesson 5",
      "videoId": "Ol0nBtzb5Bo"
    },
    {
      "slug": "lee-s-private-lesson-6-cp-006",
      "track": "fun",
      "code": "cp-006",
      "module": null,
      "position": 16,
      "title": "Lee's Private Lesson 6",
      "videoId": "3Keqo2qs9l0"
    },
    {
      "slug": "lee-s-private-lesson-7-cp-007",
      "track": "fun",
      "code": "cp-007",
      "module": null,
      "position": 17,
      "title": "Lee's Private Lesson 7",
      "videoId": "b-2Gcj6RoNA"
    },
    {
      "slug": "lee-s-private-lesson-8-cp-008",
      "track": "fun",
      "code": "cp-008",
      "module": null,
      "position": 18,
      "title": "Lee's Private Lesson 8",
      "videoId": "K1T_QdBds3E"
    },
    {
      "slug": "lee-s-private-lesson-9-cp-009",
      "track": "fun",
      "code": "cp-009",
      "module": null,
      "position": 19,
      "title": "Lee's Private Lesson 9",
      "videoId": "jatsaR9lHLc"
    },
    {
      "slug": "lee-s-private-lesson-10-cp-010",
      "track": "fun",
      "code": "cp-010",
      "module": null,
      "position": 20,
      "title": "Lee's Private Lesson 10",
      "videoId": "4O0wr_0zrcM"
    },
    {
      "slug": "lee-s-private-lesson-11-cp-011",
      "track": "fun",
      "code": "cp-011",
      "module": null,
      "position": 21,
      "title": "Lee's Private Lesson 11",
      "videoId": "CUWUKE9WsUA"
    },
    {
      "slug": "student-highlight-small-town-sci-fi-sof-1",
      "track": "fun",
      "code": "sof-1",
      "module": null,
      "position": 1,
      "title": "Student Highlight: Small Town Sci-Fi",
      "videoId": "dJMTndpRKFE"
    },
    {
      "slug": "sofa-showcase-wolf-moon-ss-004",
      "track": "fun",
      "code": "ss-004",
      "module": null,
      "position": 2,
      "title": "Sofa Showcase: Wolf Moon",
      "videoId": "X27JBcNiWOs"
    },
    {
      "slug": "sofa-showcase-samuel-jack-ss-003",
      "track": "fun",
      "code": "ss-003",
      "module": null,
      "position": 3,
      "title": "Sofa Showcase: Samuel Jack",
      "videoId": "0zDxa5PPFqE"
    },
    {
      "slug": "sofa-showcase-klara-ss-002",
      "track": "fun",
      "code": "ss-002",
      "module": null,
      "position": 4,
      "title": "Sofa Showcase: Klara",
      "videoId": "RUcVlLrGjyU"
    },
    {
      "slug": "sofa-showcase-davy-denke-ss-001",
      "track": "fun",
      "code": "ss-001",
      "module": null,
      "position": 5,
      "title": "Sofa Showcase: Davy Denke",
      "videoId": "VbRkJ1UEbZY"
    },
    {
      "slug": "10-sing-along-songs-you-should-know-on-guitar-tp-02",
      "track": "fun",
      "code": "tp-02",
      "module": null,
      "position": 1,
      "title": "10 Sing-Along Songs You Should Know on Guitar",
      "videoId": "VJJPFBbaFkQ"
    },
    {
      "slug": "neil-young-song-lessons-my-favorites-tp-01",
      "track": "fun",
      "code": "tp-01",
      "module": null,
      "position": 2,
      "title": "Neil Young Song Lessons: My Favorites :)"
    },
    {
      "slug": "easy-advanced-christmas-songs-to-play-on-guitar-bb-003",
      "track": "fun",
      "code": "bb-003",
      "module": null,
      "position": 3,
      "title": "Easy & Advanced Christmas Songs to Play on Guitar"
    },
    {
      "slug": "8-halloween-songs-to-play-on-the-guitar-bl-104",
      "track": "fun",
      "code": "bl-104",
      "module": null,
      "position": 4,
      "title": "8 Halloween Songs to Play on the Guitar"
    },
    {
      "slug": "justinguitar-s-top-10-blues-albums-re-666",
      "track": "fun",
      "code": "re-666",
      "module": null,
      "position": 5,
      "title": "JustinGuitar's Top 10 Blues Albums"
    },
    {
      "slug": "win-a-prs-se-ce24-with-the-justinguitar-song-challenge-comp-001",
      "track": "fun",
      "code": "comp-001",
      "module": null,
      "position": 1,
      "title": "Win a PRS SE CE24 with the JustinGuitar Song Challenge",
      "videoId": "zLzPX98MI0g"
    },
    {
      "slug": "12-days-of-guitar-giveaway-nws-037",
      "track": "fun",
      "code": "nws-037",
      "module": null,
      "position": 2,
      "title": "12 Days of Guitar Giveaway"
    },
    {
      "slug": "giveaway-d-addario-practical-music-theory-and-more-gw-3",
      "track": "fun",
      "code": "gw-3",
      "module": null,
      "position": 3,
      "title": "Giveaway: D'Addario, Practical Music Theory, and More!"
    },
    {
      "slug": "raffle-win-a-unique-gray-guitar-rf-002",
      "track": "fun",
      "code": "rf-002",
      "module": null,
      "position": 4,
      "title": "Raffle: Win a Unique Gray Guitar!",
      "videoId": "CNeNhQL1oJY"
    },
    {
      "slug": "raffle-my-suhr-alt-t-guitar-can-be-yours-for-3-rf-001",
      "track": "fun",
      "code": "rf-001",
      "module": null,
      "position": 5,
      "title": "Raffle: My Suhr Alt-T Guitar Can Be Yours for £3!",
      "videoId": "8xzCmp43qjw"
    },
    {
      "slug": "download-share-win-gw-2",
      "track": "fun",
      "code": "gw-2",
      "module": null,
      "position": 6,
      "title": "Download, Share, Win!"
    },
    {
      "slug": "700-songs-giveaway-katana-amp-guitar-pro-more-gw-1",
      "track": "fun",
      "code": "gw-1",
      "module": null,
      "position": 7,
      "title": "700 Songs Giveaway: Katana amp, Guitar Pro & More!"
    },
    {
      "slug": "win-an-ipad-the-big-guitar-survey-sv-01",
      "track": "fun",
      "code": "sv-01",
      "module": null,
      "position": 8,
      "title": "Win an iPad: The Big Guitar Survey",
      "videoId": "1NCbtN2uJew"
    },
    {
      "slug": "tammy-lesson-1-td-001",
      "track": "fun",
      "code": "td-001",
      "module": null,
      "position": 1,
      "title": "Tammy Lesson 1",
      "videoId": "2nBs43BUUhk"
    },
    {
      "slug": "tammy-lesson-2-td-002",
      "track": "fun",
      "code": "td-002",
      "module": null,
      "position": 2,
      "title": "Tammy Lesson 2",
      "videoId": "lmqndXbZtJ4"
    },
    {
      "slug": "tammy-lesson-3-td-003",
      "track": "fun",
      "code": "td-003",
      "module": null,
      "position": 3,
      "title": "Tammy Lesson 3",
      "videoId": "Grnr1w9gdiw"
    },
    {
      "slug": "tammy-lesson-4-td-004",
      "track": "fun",
      "code": "td-004",
      "module": null,
      "position": 4,
      "title": "Tammy Lesson 4",
      "videoId": "ipxn5xcZXck"
    },
    {
      "slug": "tammy-lesson-5-td-005",
      "track": "fun",
      "code": "td-005",
      "module": null,
      "position": 5,
      "title": "Tammy Lesson 5",
      "videoId": "ozipsCXDzH0"
    },
    {
      "slug": "tammy-lesson-6-td-006",
      "track": "fun",
      "code": "td-006",
      "module": null,
      "position": 6,
      "title": "Tammy Lesson 6",
      "videoId": "UBGObFm_Gfo"
    },
    {
      "slug": "tammy-lesson-7-td-007",
      "track": "fun",
      "code": "td-007",
      "module": null,
      "position": 7,
      "title": "Tammy Lesson 7",
      "videoId": "AZcRKesWn00"
    },
    {
      "slug": "tammy-lesson-8-td-008",
      "track": "fun",
      "code": "td-008",
      "module": null,
      "position": 8,
      "title": "Tammy Lesson 8",
      "videoId": "lpIjtNn6Lxo"
    },
    {
      "slug": "tammy-lesson-9-td-009",
      "track": "fun",
      "code": "td-009",
      "module": null,
      "position": 9,
      "title": "Tammy Lesson 9",
      "videoId": "pNiBfdyu0dw"
    },
    {
      "slug": "tammy-lesson-10-td-010",
      "track": "fun",
      "code": "td-010",
      "module": null,
      "position": 10,
      "title": "Tammy Lesson 10",
      "videoId": "hMwnmNvrUuU"
    },
    {
      "slug": "tammy-lesson-11-td-011",
      "track": "fun",
      "code": "td-011",
      "module": null,
      "position": 11,
      "title": "Tammy Lesson 11",
      "videoId": "CYLgHG9qfm0"
    },
    {
      "slug": "tammy-lesson-12-td-012",
      "track": "fun",
      "code": "td-012",
      "module": null,
      "position": 12,
      "title": "Tammy Lesson 12",
      "videoId": "_lQrCBDHK98"
    },
    {
      "slug": "the-hoolahan-slide-gg-401",
      "track": "gtr",
      "code": "gg-401",
      "module": null,
      "position": 1,
      "title": "The Hoolahan Slide",
      "videoId": "EdRL4Se0q70"
    },
    {
      "slug": "gruv-gear-fret-wrap-review-gg-402",
      "track": "gtr",
      "code": "gg-402",
      "module": null,
      "position": 2,
      "title": "Gruv Gear Fret Wrap Review",
      "videoId": "jlfFPH_uaEM"
    },
    {
      "slug": "line6-relay-g10-wireless-system-gg-403",
      "track": "gtr",
      "code": "gg-403",
      "module": null,
      "position": 3,
      "title": "Line6 Relay G10 Wireless System",
      "videoId": "_a_6l6be5m4"
    },
    {
      "slug": "sissel-sitfit-back-saver-gg-405",
      "track": "gtr",
      "code": "gg-405",
      "module": null,
      "position": 4,
      "title": "Sissel SitFit (Back saver!!)",
      "videoId": "3fIX_vWI86Y"
    },
    {
      "slug": "acoustic-string-shoot-out-gg-013",
      "track": "gtr",
      "code": "gg-013",
      "module": null,
      "position": 5,
      "title": "Acoustic String Shoot-out",
      "videoId": "IGe5fo4tddU"
    },
    {
      "slug": "d-addario-cinch-fit-strap-lock-gg-406",
      "track": "gtr",
      "code": "gg-406",
      "module": null,
      "position": 6,
      "title": "D'Addario Cinch Fit Strap Lock",
      "videoId": "qMQr8Alnvns"
    },
    {
      "slug": "50-guitar-pick-can-you-hear-it-gg-324",
      "track": "gtr",
      "code": "gg-324",
      "module": null,
      "position": 7,
      "title": "$50 Guitar Pick + Can You Hear It?",
      "videoId": "wr7b323S5A4"
    },
    {
      "slug": "getting-great-guitar-tone-gg-010",
      "track": "gtr",
      "code": "gg-010",
      "module": null,
      "position": 1,
      "title": "Getting Great Guitar Tone"
    },
    {
      "slug": "speaker-cabinets-and-ohms-gg-011",
      "track": "gtr",
      "code": "gg-011",
      "module": null,
      "position": 2,
      "title": "Speaker Cabinets and Ohms Ω"
    },
    {
      "slug": "justin-s-amps-gg-002",
      "track": "gtr",
      "code": "gg-002",
      "module": null,
      "position": 3,
      "title": "Justin's Amps"
    },
    {
      "slug": "justin-s-amp-rig-2007-gg-009",
      "track": "gtr",
      "code": "gg-009",
      "module": null,
      "position": 4,
      "title": "Justin's Amp Rig 2007",
      "videoId": "XIZ840wVpbA"
    },
    {
      "slug": "effect-pedal-order-fx-151",
      "track": "gtr",
      "code": "fx-151",
      "module": null,
      "position": 1,
      "title": "Effect Pedal Order"
    },
    {
      "slug": "reverb-what-how-history-fx-201",
      "track": "gtr",
      "code": "fx-201",
      "module": null,
      "position": 2,
      "title": "Reverb: What, How & History"
    },
    {
      "slug": "reverb-examples-to-hear-fx-202",
      "track": "gtr",
      "code": "fx-202",
      "module": null,
      "position": 3,
      "title": "Reverb: Examples To Hear"
    },
    {
      "slug": "echo-tape-delay-analog-delay-and-digital-delay-fx-301",
      "track": "gtr",
      "code": "fx-301",
      "module": null,
      "position": 4,
      "title": "Delay: What, How & History"
    },
    {
      "slug": "delay-examples-to-hear-fx-302",
      "track": "gtr",
      "code": "fx-302",
      "module": null,
      "position": 5,
      "title": "Delay: Examples To Hear"
    },
    {
      "slug": "delay-parameters-to-adjust-fx-303",
      "track": "gtr",
      "code": "fx-303",
      "module": null,
      "position": 6,
      "title": "Delay: Parameters To Adjust"
    },
    {
      "slug": "delay-settings-to-start-exploring-fx-304",
      "track": "gtr",
      "code": "fx-304",
      "module": null,
      "position": 7,
      "title": "Delay: Settings To Start Exploring"
    },
    {
      "slug": "delay-pedal-mini-reviews-fx-305",
      "track": "gtr",
      "code": "fx-305",
      "module": null,
      "position": 8,
      "title": "Delay: Pedal Mini Reviews"
    },
    {
      "slug": "how-to-use-a-looper-pedal-fx-402",
      "track": "gtr",
      "code": "fx-402",
      "module": null,
      "position": 9,
      "title": "How to use a Looper Pedal",
      "videoId": "Gd0NhglZWtw"
    },
    {
      "slug": "condition-report-assessment-cc-101",
      "track": "gtr",
      "code": "cc-101",
      "module": null,
      "position": 1,
      "title": "Condition Report & Assessment",
      "videoId": "-0SHE_xooyU"
    },
    {
      "slug": "truss-rod-adjustments-cc-102",
      "track": "gtr",
      "code": "cc-102",
      "module": null,
      "position": 2,
      "title": "Truss Rod Adjustments",
      "videoId": "mtSA3h0VMJ0"
    },
    {
      "slug": "guitar-action-string-heights-cc-103",
      "track": "gtr",
      "code": "cc-103",
      "module": null,
      "position": 3,
      "title": "Guitar Action (String Heights)",
      "videoId": "gKgCVNoHskg"
    },
    {
      "slug": "adjusting-saddle-height-cc-104",
      "track": "gtr",
      "code": "cc-104",
      "module": null,
      "position": 4,
      "title": "Adjusting Saddle Height",
      "videoId": "9ILFo9oUsl8"
    },
    {
      "slug": "adjusting-the-nut-cc-105",
      "track": "gtr",
      "code": "cc-105",
      "module": null,
      "position": 5,
      "title": "Adjusting The Nut",
      "videoId": "pPp3rz6_x2g"
    },
    {
      "slug": "adjusting-the-intonation-cc-106",
      "track": "gtr",
      "code": "cc-106",
      "module": null,
      "position": 6,
      "title": "Adjusting The Intonation",
      "videoId": "RB28OvzhybQ"
    },
    {
      "slug": "recap-output-jack-problems-cc-107",
      "track": "gtr",
      "code": "cc-107",
      "module": null,
      "position": 7,
      "title": "Recap & Output Jack Problems",
      "videoId": "XEj85HmRl10"
    },
    {
      "slug": "how-often-should-you-really-change-guitar-strings-hts-0001",
      "track": "gtr",
      "code": "hts-0001",
      "module": null,
      "position": 1,
      "title": "How Often Should You Really Change Guitar Strings?",
      "videoId": "XiOJRhikCBg"
    },
    {
      "slug": "how-to-change-electric-guitar-strings-prs-guitars-hts-0002",
      "track": "gtr",
      "code": "hts-0002",
      "module": null,
      "position": 2,
      "title": "How to Change Electric Guitar Strings (PRS Guitars)",
      "videoId": "y5D3jMuCipk"
    },
    {
      "slug": "how-to-change-acoustic-guitar-strings-hts-0003",
      "track": "gtr",
      "code": "hts-0003",
      "module": null,
      "position": 3,
      "title": "How to Change Acoustic Guitar Strings",
      "videoId": "eaUbs13xBl0"
    },
    {
      "slug": "how-to-change-strings-on-a-les-paul-guitar-hts-0004",
      "track": "gtr",
      "code": "hts-0004",
      "module": null,
      "position": 4,
      "title": "How to Change Strings on a Les Paul Guitar",
      "videoId": "odiKctxCNG4"
    },
    {
      "slug": "what-string-gauge-should-we-use-hts-0005",
      "track": "gtr",
      "code": "hts-0005",
      "module": null,
      "position": 5,
      "title": "What String Gauge Should We Use?",
      "videoId": "mwco9V8rhn8"
    },
    {
      "slug": "boss-katana-50-unboxing-exploring-ka-001",
      "track": "gtr",
      "code": "ka-001",
      "module": null,
      "position": 1,
      "title": "Boss Katana 50: Unboxing & Exploring",
      "videoId": "P8_9CAlHYpA"
    },
    {
      "slug": "installing-the-boss-tone-studio-ka-002",
      "track": "gtr",
      "code": "ka-002",
      "module": null,
      "position": 2,
      "title": "Installing the Boss Tone Studio",
      "videoId": "O3Rdsfw4454"
    },
    {
      "slug": "importing-patches-into-tone-studio-ka-005",
      "track": "gtr",
      "code": "ka-005",
      "module": null,
      "position": 3,
      "title": "Importing Patches Into Tone Studio",
      "videoId": "-4f5bD0d480"
    },
    {
      "slug": "boss-tone-studio-software-overview-ka-110",
      "track": "gtr",
      "code": "ka-110",
      "module": null,
      "position": 4,
      "title": "Boss Tone Studio Software Overview ",
      "videoId": "VkntkG3oDlw"
    },
    {
      "slug": "effect-slot-overview-ka-120",
      "track": "gtr",
      "code": "ka-120",
      "module": null,
      "position": 5,
      "title": "Effect Slot Overview"
    },
    {
      "slug": "katana-effect-chain-ka-130",
      "track": "gtr",
      "code": "ka-130",
      "module": null,
      "position": 6,
      "title": "Katana Effect Chain"
    },
    {
      "slug": "booster-parameters-overview-ka-200",
      "track": "gtr",
      "code": "ka-200",
      "module": null,
      "position": 7,
      "title": "Booster Parameters & Overview"
    },
    {
      "slug": "katana-boost-effect-types-ka-201",
      "track": "gtr",
      "code": "ka-201",
      "module": null,
      "position": 8,
      "title": "Katana Boost Effect Types"
    },
    {
      "slug": "t-wah-effect-patch-ka-321",
      "track": "gtr",
      "code": "ka-321",
      "module": null,
      "position": 9,
      "title": "T Wah Effect (+PATCH)",
      "videoId": "yLnY_zgU-2k"
    },
    {
      "slug": "all-about-reverb-ka-501",
      "track": "gtr",
      "code": "ka-501",
      "module": null,
      "position": 10,
      "title": "All About Reverb",
      "videoId": "boqGkn4kfvA"
    },
    {
      "slug": "tone-tips-with-juca-nery-ka-900",
      "track": "gtr",
      "code": "ka-900",
      "module": null,
      "position": 11,
      "title": "Tone Tips with Juca Nery",
      "videoId": "8f6yRPvUdgI"
    },
    {
      "slug": "about-the-katana-patches-kp-000",
      "track": "gtr",
      "code": "kp-000",
      "module": null,
      "position": 12,
      "title": "About The Katana Patches"
    },
    {
      "slug": "katana-patch-kleen-start-ka-700",
      "track": "gtr",
      "code": "ka-700",
      "module": null,
      "position": 13,
      "title": "Katana PATCH: Kleen Start"
    },
    {
      "slug": "sweet-home-alabama-tsl-kp-001",
      "track": "gtr",
      "code": "kp-001",
      "module": null,
      "position": 14,
      "title": "Sweet Home Alabama TSL",
      "videoId": "iKqmNfo5eyw"
    },
    {
      "slug": "highway-to-hell-tsl-kp-002",
      "track": "gtr",
      "code": "kp-002",
      "module": null,
      "position": 15,
      "title": "Highway To Hell TSL"
    },
    {
      "slug": "smells-like-teen-spirit-tsl-kp-003",
      "track": "gtr",
      "code": "kp-003",
      "module": null,
      "position": 16,
      "title": "Smells Like Teen Spirit TSL"
    },
    {
      "slug": "slow-dancing-in-a-burning-room-tsl-kp-004",
      "track": "gtr",
      "code": "kp-004",
      "module": null,
      "position": 17,
      "title": "Slow Dancing In A Burning Room TSL"
    },
    {
      "slug": "mary-had-a-little-lamb-tsl-kp-005",
      "track": "gtr",
      "code": "kp-005",
      "module": null,
      "position": 18,
      "title": "Mary Had A Little Lamb TSL"
    },
    {
      "slug": "killing-in-the-name-tsl-kp-006",
      "track": "gtr",
      "code": "kp-006",
      "module": null,
      "position": 19,
      "title": "Killing In The Name TSL"
    },
    {
      "slug": "little-wing-tsl-kp-007",
      "track": "gtr",
      "code": "kp-007",
      "module": null,
      "position": 20,
      "title": "Little Wing TSL"
    },
    {
      "slug": "sultans-of-swing-tsl-kp-008",
      "track": "gtr",
      "code": "kp-008",
      "module": null,
      "position": 21,
      "title": "Sultans Of Swing TSL"
    },
    {
      "slug": "under-the-bridge-tsl-kp-009",
      "track": "gtr",
      "code": "kp-009",
      "module": null,
      "position": 22,
      "title": "Under The Bridge TSL"
    },
    {
      "slug": "folsom-prison-blues-tsl-kp-010",
      "track": "gtr",
      "code": "kp-010",
      "module": null,
      "position": 23,
      "title": "Folsom Prison Blues TSL"
    },
    {
      "slug": "gravity-john-mayer-tsl-kp-101",
      "track": "gtr",
      "code": "kp-101",
      "module": null,
      "position": 24,
      "title": "Gravity (John Mayer) TSL",
      "videoId": "r_EEiHaVGMs"
    },
    {
      "slug": "get-lucky-daft-punk-tsl-kp-102",
      "track": "gtr",
      "code": "kp-102",
      "module": null,
      "position": 25,
      "title": "Get Lucky (Daft Punk) TSL",
      "videoId": "GCWl2wQrRe8"
    },
    {
      "slug": "alive-pearl-jam-tsl-ka-103",
      "track": "gtr",
      "code": "ka-103",
      "module": null,
      "position": 26,
      "title": "Alive (Pearl Jam) TSL",
      "videoId": "qeIXMxRhgJQ"
    },
    {
      "slug": "dirty-deed-ac-dc-tsl-ka-104",
      "track": "gtr",
      "code": "ka-104",
      "module": null,
      "position": 27,
      "title": "Dirty Deed (AC/DC) TSL",
      "videoId": "DHtoUqJqcRg"
    },
    {
      "slug": "basket-case-green-day-tsl-ka-105",
      "track": "gtr",
      "code": "ka-105",
      "module": null,
      "position": 28,
      "title": "Basket Case (Green Day) TSL",
      "videoId": "9lejzTuCCIU"
    },
    {
      "slug": "guitar-amp-pedal-tone-controls-finally-explained-gtq-0001",
      "track": "gtr",
      "code": "gtq-0001",
      "module": 2026,
      "position": 1,
      "title": "Guitar Amp & Pedal Tone Controls Finally Explained",
      "videoId": "UUdENXBsTOc"
    },
    {
      "slug": "guitar-anatomy-b0-010",
      "track": "gtr",
      "code": "b0-010",
      "module": null,
      "position": 1,
      "title": "Guitar Anatomy",
      "videoId": "zpRoq0jcWfQ"
    },
    {
      "slug": "what-s-the-best-guitar-for-beginners-b0-020",
      "track": "gtr",
      "code": "b0-020",
      "module": null,
      "position": 2,
      "title": "What's the best guitar for beginners?",
      "videoId": "7m4H8aIsTBQ"
    },
    {
      "slug": "top-10-tips-for-buying-a-guitar-b0-030",
      "track": "gtr",
      "code": "b0-030",
      "module": null,
      "position": 3,
      "title": "Top 10 Tips For Buying A Guitar"
    },
    {
      "slug": "beginner-electric-guitar-buyers-guide-b0-035",
      "track": "gtr",
      "code": "b0-035",
      "module": null,
      "position": 4,
      "title": "Beginner Electric Guitar Buyers Guide",
      "videoId": "tCluTk2ety4"
    },
    {
      "slug": "beginner-guitar-amp-buyers-guide-b0-037",
      "track": "gtr",
      "code": "b0-037",
      "module": null,
      "position": 5,
      "title": "Beginner Guitar Amp Buyers Guide",
      "videoId": "CrM4oHr71D0"
    },
    {
      "slug": "what-guitar-accessories-do-you-need-b0-040",
      "track": "gtr",
      "code": "b0-040",
      "module": null,
      "position": 6,
      "title": "What guitar accessories do you need?",
      "videoId": "2qrbKIL80xk"
    },
    {
      "slug": "beginner-guide-to-effects-pedals-b0-050",
      "track": "gtr",
      "code": "b0-050",
      "module": null,
      "position": 7,
      "title": "Beginner Guide To Effects Pedals",
      "videoId": "XcmIbuYHahw"
    },
    {
      "slug": "62-electric-guitar-vs-my-custom-fender-b0-060",
      "track": "gtr",
      "code": "b0-060",
      "module": null,
      "position": 8,
      "title": "£62 Electric Guitar vs My Custom Fender",
      "videoId": "yni-J0Lhhls"
    },
    {
      "slug": "cheapest-acoustic-guitar-on-amazon-vs-7500-froggy-bottom-b0-070",
      "track": "gtr",
      "code": "b0-070",
      "module": null,
      "position": 9,
      "title": "£32 Acoustic Guitar vs my $7500 Froggy",
      "videoId": "4Dtct1Xdfgk"
    },
    {
      "slug": "drop-d-tuning-es-021",
      "track": "kno",
      "code": "es-021",
      "module": null,
      "position": 1,
      "title": "Drop D Tuning",
      "videoId": "h_HVUCSPoXk"
    },
    {
      "slug": "double-drop-d-tuning-es-022",
      "track": "kno",
      "code": "es-022",
      "module": null,
      "position": 2,
      "title": "Double Drop D Tuning",
      "videoId": "gxNluzhdcec"
    },
    {
      "slug": "dadgad-tuning-es-023",
      "track": "kno",
      "code": "es-023",
      "module": null,
      "position": 3,
      "title": "DADGAD Tuning",
      "videoId": "J1FPDv2GHRg"
    },
    {
      "slug": "open-g-tuning-es-031",
      "track": "kno",
      "code": "es-031",
      "module": null,
      "position": 4,
      "title": "Open G Tuning",
      "videoId": "hKmdTvfjqSU"
    },
    {
      "slug": "open-d-tuning-es-032",
      "track": "kno",
      "code": "es-032",
      "module": null,
      "position": 5,
      "title": "Open D Tuning",
      "videoId": "tROtu9IpI0g"
    },
    {
      "slug": "open-e-tuning-es-033",
      "track": "kno",
      "code": "es-033",
      "module": null,
      "position": 6,
      "title": "Open E Tuning",
      "videoId": "NUS85SLQkW4"
    },
    {
      "slug": "tuning-in-4ths-p4-es-041",
      "track": "kno",
      "code": "es-041",
      "module": null,
      "position": 7,
      "title": "Tuning in 4ths (P4)",
      "videoId": "PEcxPRAxrOY"
    },
    {
      "slug": "nashville-tuning-es-034",
      "track": "kno",
      "code": "es-034",
      "module": null,
      "position": 8,
      "title": "Nashville Tuning",
      "videoId": "2JLdPU_RKxc"
    },
    {
      "slug": "kinda-nashville-tuning-es-036",
      "track": "kno",
      "code": "es-036",
      "module": null,
      "position": 9,
      "title": "'Kinda' Nashville Tuning",
      "videoId": "Ji0lauQL8io"
    },
    {
      "slug": "all-about-guitar-strings-gm-102",
      "track": "kno",
      "code": "gm-102",
      "module": null,
      "position": 1,
      "title": "All About Guitar Strings"
    },
    {
      "slug": "handy-string-change-tools-gm-103",
      "track": "kno",
      "code": "gm-103",
      "module": null,
      "position": 2,
      "title": "Handy String Change Tools"
    },
    {
      "slug": "how-to-change-strings-on-an-electric-guitar-1-2-gm-104",
      "track": "kno",
      "code": "gm-104",
      "module": null,
      "position": 3,
      "title": "How To Change Strings On An Electric Guitar [1/2]",
      "videoId": "xHeFA_qlR0I"
    },
    {
      "slug": "how-to-change-strings-on-an-electric-guitar-2-2-gm-104b",
      "track": "kno",
      "code": "gm-104b",
      "module": null,
      "position": 4,
      "title": "How To Change Strings On An Electric Guitar [2/2]",
      "videoId": "qgVAhI8PqPU"
    },
    {
      "slug": "how-to-change-strings-on-an-acoustic-guitar-gm-105",
      "track": "kno",
      "code": "gm-105",
      "module": null,
      "position": 5,
      "title": "How To Change Strings On An Acoustic Guitar",
      "videoId": "eFGjZyk8k_o"
    },
    {
      "slug": "tips-for-flying-with-a-guitar-gm-111",
      "track": "kno",
      "code": "gm-111",
      "module": null,
      "position": 6,
      "title": "Tips for flying with a guitar"
    },
    {
      "slug": "wobbly-whammy-bar-fix-gg-012",
      "track": "kno",
      "code": "gg-012",
      "module": null,
      "position": 7,
      "title": "Wobbly Whammy Bar Fix",
      "videoId": "Z5ini0uUg7s"
    },
    {
      "slug": "blank-necks-diagrams-chord-boxes-bp-100",
      "track": "kno",
      "code": "bp-100",
      "module": null,
      "position": 1,
      "title": "Blank Necks Diagrams (Chord Boxes)"
    },
    {
      "slug": "blank-tab-paper-bp-200",
      "track": "kno",
      "code": "bp-200",
      "module": null,
      "position": 2,
      "title": "Blank TAB Paper"
    },
    {
      "slug": "blank-manuscript-paper-bp-300",
      "track": "kno",
      "code": "bp-300",
      "module": null,
      "position": 3,
      "title": "Blank Manuscript Paper"
    },
    {
      "slug": "blank-tab-manuscript-bp-400",
      "track": "kno",
      "code": "bp-400",
      "module": null,
      "position": 4,
      "title": "Blank TAB & Manuscript"
    },
    {
      "slug": "blank-chord-finding-method-bp-500",
      "track": "kno",
      "code": "bp-500",
      "module": null,
      "position": 5,
      "title": "Blank \"Chord Finding Method\""
    },
    {
      "slug": "blank-practice-routines-bp-600",
      "track": "kno",
      "code": "bp-600",
      "module": null,
      "position": 6,
      "title": "Blank Practice Routines"
    },
    {
      "slug": "tune-your-guitar-using-a-tuner-tu-001",
      "track": "kno",
      "code": "tu-001",
      "module": null,
      "position": 1,
      "title": "Tune Your Guitar Using A Tuner"
    },
    {
      "slug": "tune-up-with-reference-pitches-tu-002",
      "track": "kno",
      "code": "tu-002",
      "module": null,
      "position": 2,
      "title": "Tune Up With Reference Pitches",
      "videoId": "3qXQEoiBVgc"
    },
    {
      "slug": "no-tuner-learn-how-to-tune-your-guitar-by-ear-using-harmonics-bites-0001",
      "track": "kno",
      "code": "bites-0001",
      "module": null,
      "position": 3,
      "title": "No Tuner? Learn How to Tune Your Guitar by Ear (using Harmonics!)",
      "videoId": "ihlDFZjNM6g"
    },
    {
      "slug": "5th-fret-tuning-technique-tu-003",
      "track": "kno",
      "code": "tu-003",
      "module": null,
      "position": 4,
      "title": "\"5th Fret\" Tuning Technique",
      "videoId": "7VNNS5srsJI"
    },
    {
      "slug": "tune-your-guitar-using-harmonics-tu-004",
      "track": "kno",
      "code": "tu-004",
      "module": null,
      "position": 5,
      "title": "Tune Your Guitar Using Harmonics",
      "videoId": "jFbwPZWJzmo"
    },
    {
      "slug": "e-tuning-tu-010",
      "track": "kno",
      "code": "tu-010",
      "module": null,
      "position": 6,
      "title": "E♭ Tuning"
    },
    {
      "slug": "dog-walks-guitar-talks-an-idea-bl-001",
      "track": "old",
      "code": "bl-001",
      "module": null,
      "position": 1,
      "title": "Dog Walks & Guitar Talks: An idea?",
      "videoId": "v3SyFm2pQxw"
    },
    {
      "slug": "justin-s-guitar-journey-early-years-bl-002",
      "track": "old",
      "code": "bl-002",
      "module": null,
      "position": 2,
      "title": "Justin's Guitar Journey (Early Years)",
      "videoId": "MZXoy9jXgSE"
    },
    {
      "slug": "sneak-peak-at-justin-s-studio-bl-003",
      "track": "old",
      "code": "bl-003",
      "module": null,
      "position": 3,
      "title": "Sneak Peak At Justin's Studio",
      "videoId": "-f0haqaKqrg"
    },
    {
      "slug": "top-tips-for-overcoming-performance-anxiety-stage-fright-and-red-light-fever-bl-004",
      "track": "old",
      "code": "bl-004",
      "module": null,
      "position": 4,
      "title": "Performance Anxiety, Stage Fright & Red Light Fever",
      "videoId": "zd9YvzbX2Zo"
    },
    {
      "slug": "b-b-king-gr-001",
      "track": "old",
      "code": "gr-001",
      "module": null,
      "position": 1,
      "title": "B.B. King",
      "videoId": "4fk2prKnYnI"
    },
    {
      "slug": "albert-king-gr-002",
      "track": "old",
      "code": "gr-002",
      "module": null,
      "position": 2,
      "title": "Albert King",
      "videoId": "uAFO4cBlS8o"
    },
    {
      "slug": "freddie-king-gr-003",
      "track": "old",
      "code": "gr-003",
      "module": null,
      "position": 3,
      "title": "Freddie King",
      "videoId": "wEmGbMd2duk"
    },
    {
      "slug": "eric-clapton-gr-004",
      "track": "old",
      "code": "gr-004",
      "module": null,
      "position": 4,
      "title": "Eric Clapton",
      "videoId": "fX5USg8_1gA"
    },
    {
      "slug": "peter-green-gr-005",
      "track": "old",
      "code": "gr-005",
      "module": null,
      "position": 5,
      "title": "Peter Green",
      "videoId": "RtmW2ek7WkQ"
    },
    {
      "slug": "jeff-beck-gr-006",
      "track": "old",
      "code": "gr-006",
      "module": null,
      "position": 6,
      "title": "Jeff Beck",
      "videoId": "_o3CIa3nrZE"
    },
    {
      "slug": "mrpc-1-we-rock-rp-001",
      "track": "old",
      "code": "rp-001",
      "module": null,
      "position": 1,
      "title": "MRPC 1: We Rock"
    },
    {
      "slug": "mrpc-2-in-the-bar-rp-002",
      "track": "old",
      "code": "rp-002",
      "module": null,
      "position": 2,
      "title": "MRPC 2: In The Bar"
    },
    {
      "slug": "mrpc-3-country-rocks-rp-003",
      "track": "old",
      "code": "rp-003",
      "module": null,
      "position": 3,
      "title": "MRPC 3: Country Rocks"
    },
    {
      "slug": "mrpc-4-space-eights-rp-004",
      "track": "old",
      "code": "rp-004",
      "module": null,
      "position": 4,
      "title": "MRPC 4: Space Eights"
    },
    {
      "slug": "mrpc-5-watchtower-rp-005",
      "track": "old",
      "code": "rp-005",
      "module": null,
      "position": 5,
      "title": "MRPC 5: Watchtower"
    },
    {
      "slug": "mrpc-6-i-told-you-no-rp-006",
      "track": "old",
      "code": "rp-006",
      "module": null,
      "position": 6,
      "title": "MRPC 6: I Told You No"
    },
    {
      "slug": "mrpc-7-chuggin-rp-007",
      "track": "old",
      "code": "rp-007",
      "module": null,
      "position": 7,
      "title": "MRPC 7: Chuggin"
    },
    {
      "slug": "mrpc-8-metal-maiden-rp-008",
      "track": "old",
      "code": "rp-008",
      "module": null,
      "position": 8,
      "title": "MRPC 8: Metal Maiden"
    },
    {
      "slug": "mrpc-9-high-five-rp-009",
      "track": "old",
      "code": "rp-009",
      "module": null,
      "position": 9,
      "title": "MRPC 9: High Five"
    },
    {
      "slug": "mrpc-10-tom-s-thumb-rp-010",
      "track": "old",
      "code": "rp-010",
      "module": null,
      "position": 10,
      "title": "MRPC 10: Tom's Thumb"
    },
    {
      "slug": "mrpc-11-drive-rp-011",
      "track": "old",
      "code": "rp-011",
      "module": null,
      "position": 11,
      "title": "MRPC 11: Drive"
    },
    {
      "slug": "mrpc-12-going-down-rp-012",
      "track": "old",
      "code": "rp-012",
      "module": null,
      "position": 12,
      "title": "MRPC 12: Going Down"
    },
    {
      "slug": "mrpc-13-rough-morning-rp-013",
      "track": "old",
      "code": "rp-013",
      "module": null,
      "position": 13,
      "title": "MRPC 13: Rough Morning"
    },
    {
      "slug": "mrpc-14-mr-skunk-rp-014",
      "track": "old",
      "code": "rp-014",
      "module": null,
      "position": 14,
      "title": "MRPC 14: Mr Skunk"
    },
    {
      "slug": "caged-shape-explorers-d-shape-cs-100",
      "track": "old",
      "code": "cs-100",
      "module": null,
      "position": 1,
      "title": "CAGED Shape Explorers - D-Shape",
      "videoId": "DRR8OGLyE3A"
    },
    {
      "slug": "caged-shape-explorers-c-shape-ce-200",
      "track": "old",
      "code": "ce-200",
      "module": null,
      "position": 2,
      "title": "CAGED Shape Explorers - C-Shape",
      "videoId": "mVQiJuM8-do"
    },
    {
      "slug": "caged-shape-explorers-g-shape-ce-300",
      "track": "old",
      "code": "ce-300",
      "module": null,
      "position": 3,
      "title": "CAGED Shape Explorers - G-Shape",
      "videoId": "keGUS7jsBq8"
    },
    {
      "slug": "caged-shape-explorers-a-shape-ce-400",
      "track": "old",
      "code": "ce-400",
      "module": null,
      "position": 4,
      "title": "CAGED Shape Explorers - A-Shape",
      "videoId": "3h760geAdCg"
    },
    {
      "slug": "caged-shape-explorers-e-shape-ce-500",
      "track": "old",
      "code": "ce-500",
      "module": null,
      "position": 5,
      "title": "CAGED Shape Explorers - E-shape",
      "videoId": "UComzTRzdDc"
    },
    {
      "slug": "play-the-same-chords-using-different-grips-ch-702",
      "track": "old",
      "code": "ch-702",
      "module": null,
      "position": 6,
      "title": "Play the same chords using different grips",
      "videoId": "bprDRabVdb4"
    },
    {
      "slug": "set-your-guitar-goals-pc-101",
      "track": "old",
      "code": "pc-101",
      "module": null,
      "position": 1,
      "title": "Set Your Guitar Goals",
      "videoId": "gDOB40L2dEg"
    },
    {
      "slug": "decide-what-to-practice-pc-102",
      "track": "old",
      "code": "pc-102",
      "module": null,
      "position": 2,
      "title": "Decide What To Practice",
      "videoId": "IucozqgzJcw"
    },
    {
      "slug": "keep-a-practice-schedule-pc-103",
      "track": "old",
      "code": "pc-103",
      "module": null,
      "position": 3,
      "title": "Keep A Practice Schedule",
      "videoId": "FEo106Ysdic"
    },
    {
      "slug": "use-a-timer-pc-104",
      "track": "old",
      "code": "pc-104",
      "module": null,
      "position": 4,
      "title": "Use A Timer",
      "videoId": "7L80Jn1yMtQ"
    },
    {
      "slug": "practice-makes-permanent-pc-105",
      "track": "old",
      "code": "pc-105",
      "module": null,
      "position": 5,
      "title": "Practice Makes Permanent",
      "videoId": "gA3uCfZCEyk"
    },
    {
      "slug": "always-start-slow-pc-106",
      "track": "old",
      "code": "pc-106",
      "module": null,
      "position": 6,
      "title": "Always Start Slow",
      "videoId": "FmTK6VJyh-s"
    },
    {
      "slug": "observe-your-mistakes-pc-107",
      "track": "old",
      "code": "pc-107",
      "module": null,
      "position": 7,
      "title": "Observe Your Mistakes",
      "videoId": "towoE_JBLv8"
    },
    {
      "slug": "use-visualisation-pc-108",
      "track": "old",
      "code": "pc-108",
      "module": null,
      "position": 8,
      "title": "Use Visualisation",
      "videoId": "yC8f606UZBY"
    },
    {
      "slug": "practice-without-an-instrument-pc-109",
      "track": "old",
      "code": "pc-109",
      "module": null,
      "position": 9,
      "title": "Practice Without An Instrument",
      "videoId": "C8xuLYeDH2Q"
    },
    {
      "slug": "beginners-practice-routine-pc-501",
      "track": "old",
      "code": "pc-501",
      "module": null,
      "position": 10,
      "title": "Beginners Practice Routine"
    },
    {
      "slug": "intermediate-practice-routine-pc-502",
      "track": "old",
      "code": "pc-502",
      "module": null,
      "position": 11,
      "title": "Intermediate Practice Routine"
    },
    {
      "slug": "my-thoughts-on-learning-pc-801",
      "track": "old",
      "code": "pc-801",
      "module": null,
      "position": 12,
      "title": "My Thoughts On Learning"
    },
    {
      "slug": "5-tips-to-make-this-year-your-best-guitar-year-pc-901",
      "track": "old",
      "code": "pc-901",
      "module": null,
      "position": 13,
      "title": "5 Tips To Make THIS Year Your Best Guitar Year!",
      "videoId": "rCUicrtYabU"
    },
    {
      "slug": "pick-n-mix-practice-pc-850",
      "track": "old",
      "code": "pc-850",
      "module": null,
      "position": 14,
      "title": "Pick N Mix Practice",
      "videoId": "QwFr6cXpAEk"
    },
    {
      "slug": "chromatic-6th-s-lk-001",
      "track": "old",
      "code": "lk-001",
      "module": null,
      "position": 1,
      "title": "Chromatic 6th's",
      "videoId": "vfZ2dbrNfus"
    },
    {
      "slug": "half-diminished-slidey-lk-002",
      "track": "old",
      "code": "lk-002",
      "module": null,
      "position": 2,
      "title": "Half Diminished Slidey",
      "videoId": "X0OfxOzDs5w"
    },
    {
      "slug": "bent-3rd-chromatic-lk-003",
      "track": "old",
      "code": "lk-003",
      "module": null,
      "position": 3,
      "title": "Bent 3rd Chromatic",
      "videoId": "Yj7E5Am5GxE"
    },
    {
      "slug": "hammer-6-s-lk-004",
      "track": "old",
      "code": "lk-004",
      "module": null,
      "position": 4,
      "title": "Hammer 6's",
      "videoId": "Rz4TY4kEIRk"
    },
    {
      "slug": "static-root-blues-lk-005",
      "track": "old",
      "code": "lk-005",
      "module": null,
      "position": 5,
      "title": "Static Root Blues",
      "videoId": "Gihw_iZuOno"
    },
    {
      "slug": "becks-bendy-trick-lk-006",
      "track": "old",
      "code": "lk-006",
      "module": null,
      "position": 6,
      "title": "Becks Bendy Trick",
      "videoId": "VYHHDIl75vQ"
    },
    {
      "slug": "return-of-the-bend-lk-007",
      "track": "old",
      "code": "lk-007",
      "module": null,
      "position": 7,
      "title": "Return Of The Bend",
      "videoId": "xF85_xidQ2k"
    },
    {
      "slug": "slide-to-the-same-lk-008",
      "track": "old",
      "code": "lk-008",
      "module": null,
      "position": 8,
      "title": "Slide To The Same",
      "videoId": "Wujg0-uYkeQ"
    },
    {
      "slug": "jazzy-7th-rolls-lk-009",
      "track": "old",
      "code": "lk-009",
      "module": null,
      "position": 9,
      "title": "Jazzy 7th Rolls",
      "videoId": "D7KavmQr2kg"
    },
    {
      "slug": "reverse-3-in-a-line-lk-010",
      "track": "old",
      "code": "lk-010",
      "module": null,
      "position": 10,
      "title": "Reverse 3-in-a-line",
      "videoId": "PSeL_Q7US-4"
    },
    {
      "slug": "rock-sliding-octaves-lk-011",
      "track": "old",
      "code": "lk-011",
      "module": null,
      "position": 11,
      "title": "Rock Sliding Octaves",
      "videoId": "SKOiG_8aYMk"
    },
    {
      "slug": "tapping-bends-lk-012",
      "track": "old",
      "code": "lk-012",
      "module": null,
      "position": 12,
      "title": "Tapping Bends",
      "videoId": "pej7Izlp0ME"
    },
    {
      "slug": "string-skippin-blues-lk-013",
      "track": "old",
      "code": "lk-013",
      "module": null,
      "position": 13,
      "title": "String Skippin Blues",
      "videoId": "OHTQjGq3zzw"
    },
    {
      "slug": "diad-bends-lk-014",
      "track": "old",
      "code": "lk-014",
      "module": null,
      "position": 14,
      "title": "Diad Bends",
      "videoId": "MX0ATxmbo1M"
    },
    {
      "slug": "falling-legato-lk-015",
      "track": "old",
      "code": "lk-015",
      "module": null,
      "position": 15,
      "title": "Falling Legato",
      "videoId": "jnn_jNTeTXE"
    },
    {
      "slug": "wes-style-8ve-7th-lk-016",
      "track": "old",
      "code": "lk-016",
      "module": null,
      "position": 16,
      "title": "Wes Style 8ve 7th",
      "videoId": "AP1xo92wNcc"
    },
    {
      "slug": "chromixo-lk-017",
      "track": "old",
      "code": "lk-017",
      "module": null,
      "position": 17,
      "title": "Chromixo",
      "videoId": "FjqBu_dfDuM"
    },
    {
      "slug": "pass-major-9-lk-018",
      "track": "old",
      "code": "lk-018",
      "module": null,
      "position": 18,
      "title": "Pass Major 9",
      "videoId": "KOsHrh9LqA4"
    },
    {
      "slug": "minor-9-lk-019",
      "track": "old",
      "code": "lk-019",
      "module": null,
      "position": 19,
      "title": "Minor 9",
      "videoId": "ZQzMxGAHiFs"
    },
    {
      "slug": "triangles-lk-020",
      "track": "old",
      "code": "lk-020",
      "module": null,
      "position": 20,
      "title": "Triangles",
      "videoId": "nzmiq7lDXzc"
    },
    {
      "slug": "angus-s-repeater-lk-021",
      "track": "old",
      "code": "lk-021",
      "module": null,
      "position": 21,
      "title": "Angus's Repeater",
      "videoId": "Ut5zsJa2XI4"
    },
    {
      "slug": "chuck-s-thirds-lk-022",
      "track": "old",
      "code": "lk-022",
      "module": null,
      "position": 22,
      "title": "Chuck's Thirds",
      "videoId": "d9CAg7vW9TU"
    },
    {
      "slug": "stevie-s-wrong-un-lk-023",
      "track": "old",
      "code": "lk-023",
      "module": null,
      "position": 23,
      "title": "Stevie's Wrong'un",
      "videoId": "Bdm_Xq7IUQg"
    },
    {
      "slug": "robben-s-poorly-lk-024",
      "track": "old",
      "code": "lk-024",
      "module": null,
      "position": 24,
      "title": "Robben's Poorly",
      "videoId": "bem7AgRLcgc"
    },
    {
      "slug": "garage-band-introduction-rt-201",
      "track": "prd",
      "code": "rt-201",
      "module": null,
      "position": 1,
      "title": "Garage Band: Introduction",
      "videoId": "C1CCkHBpLos"
    },
    {
      "slug": "garage-band-using-loops-to-make-a-backing-track-rt-202",
      "track": "prd",
      "code": "rt-202",
      "module": null,
      "position": 2,
      "title": "Garage Band: Using Loops To Make A Backing Track",
      "videoId": "Edhw9LONhlQ"
    },
    {
      "slug": "garage-band-recording-electric-guitar-rt-203",
      "track": "prd",
      "code": "rt-203",
      "module": null,
      "position": 3,
      "title": "Garage Band: Recording Electric Guitar",
      "videoId": "7zjuydCKq1c"
    },
    {
      "slug": "music-production-introduction-pb-001",
      "track": "prd",
      "code": "pb-001",
      "module": null,
      "position": 1,
      "title": "Music Production Introduction",
      "videoId": "9chHi3pm-gM"
    },
    {
      "slug": "what-is-a-daw-logic-pro-x-basics-pb-002",
      "track": "prd",
      "code": "pb-002",
      "module": null,
      "position": 2,
      "title": "What is a DAW?!? (Logic Pro X Basics)",
      "videoId": "rqwfZB9QFPI"
    },
    {
      "slug": "take-your-chords-to-the-next-level-pb-003",
      "track": "prd",
      "code": "pb-003",
      "module": null,
      "position": 3,
      "title": "Take Your Chords To The Next Level",
      "videoId": "yqT7_699D0c"
    },
    {
      "slug": "make-midi-drums-sound-better-pb-004",
      "track": "prd",
      "code": "pb-004",
      "module": null,
      "position": 4,
      "title": "Make Midi Drums Sound Better!",
      "videoId": "ePjmJIMmkdE"
    },
    {
      "slug": "make-electric-guitars-sound-great-pb-005",
      "track": "prd",
      "code": "pb-005",
      "module": null,
      "position": 5,
      "title": "Make Electric Guitars Sound Great!",
      "videoId": "SRfbbRaYyz4"
    },
    {
      "slug": "how-to-record-acoustic-guitar-pb-006",
      "track": "prd",
      "code": "pb-006",
      "module": null,
      "position": 6,
      "title": "How to Record Acoustic Guitar",
      "videoId": "5_EpNZyc3oI"
    },
    {
      "slug": "recording-clean-vocals-super-fast-pb-007",
      "track": "prd",
      "code": "pb-007",
      "module": null,
      "position": 7,
      "title": "Recording Clean Vocals Super Fast",
      "videoId": "pobsyLJatso"
    },
    {
      "slug": "live-percussion-is-the-secret-pb-008",
      "track": "prd",
      "code": "pb-008",
      "module": null,
      "position": 8,
      "title": "Live Percussion Is the SECRET!",
      "videoId": "UIRm-JY_qE4"
    },
    {
      "slug": "how-to-use-compression-like-a-pro-pb-009",
      "track": "prd",
      "code": "pb-009",
      "module": null,
      "position": 9,
      "title": "How To Use Compression Like a Pro",
      "videoId": "i3iAbLNUDLw"
    },
    {
      "slug": "eq-tips-to-fix-your-mix-pb-010",
      "track": "prd",
      "code": "pb-010",
      "module": null,
      "position": 10,
      "title": "EQ Tips To Fix Your Mix",
      "videoId": "F7rz1qjO8yY"
    },
    {
      "slug": "using-reverb-delay-the-right-way-pb-011",
      "track": "prd",
      "code": "pb-011",
      "module": null,
      "position": 11,
      "title": "Using Reverb + Delay the Right Way",
      "videoId": "ASKx9IMQjQM"
    },
    {
      "slug": "what-next-pb-012",
      "track": "prd",
      "code": "pb-012",
      "module": null,
      "position": 12,
      "title": "What Next...?",
      "videoId": "xoBm7K0F5a4"
    },
    {
      "slug": "home-recording-guide-introduction-rt-101",
      "track": "prd",
      "code": "rt-101",
      "module": null,
      "position": 1,
      "title": "Home Recording Guide & Introduction"
    },
    {
      "slug": "home-recording-set-up-rt-102",
      "track": "prd",
      "code": "rt-102",
      "module": null,
      "position": 2,
      "title": "Home Recording Set Up"
    },
    {
      "slug": "home-recording-jargon-buster-rt-103",
      "track": "prd",
      "code": "rt-103",
      "module": null,
      "position": 3,
      "title": "Home Recording Jargon Buster"
    },
    {
      "slug": "microphone-guide-rt-131",
      "track": "prd",
      "code": "rt-131",
      "module": null,
      "position": 4,
      "title": "Microphone Guide"
    },
    {
      "slug": "recording-acoustic-guitars-rt-601",
      "track": "prd",
      "code": "rt-601",
      "module": null,
      "position": 5,
      "title": "Recording Acoustic Guitars"
    },
    {
      "slug": "recording-electric-guitars-rt-602",
      "track": "prd",
      "code": "rt-602",
      "module": null,
      "position": 6,
      "title": "Recording Electric Guitars"
    },
    {
      "slug": "so-you-want-to-be-a-writer-by-charles-bukowski-so-010",
      "track": "prd",
      "code": "so-010",
      "module": null,
      "position": 1,
      "title": "So You Want To Be A Writer by Charles Bukowski"
    },
    {
      "slug": "pete-cunnah-on-bukowski-so-011",
      "track": "prd",
      "code": "so-011",
      "module": null,
      "position": 2,
      "title": "Pete Cunnah on Bukowski"
    },
    {
      "slug": "songs-you-love-so-012",
      "track": "prd",
      "code": "so-012",
      "module": null,
      "position": 3,
      "title": "Songs You Love"
    },
    {
      "slug": "starting-writing-songs-so-013",
      "track": "prd",
      "code": "so-013",
      "module": null,
      "position": 4,
      "title": "Starting Writing Songs"
    },
    {
      "slug": "music-business-quotes-so-111",
      "track": "prd",
      "code": "so-111",
      "module": null,
      "position": 5,
      "title": "Music Business Quotes"
    },
    {
      "slug": "sequence-in-3rds-major-p1-ms-101",
      "track": "sca",
      "code": "ms-101",
      "module": null,
      "position": 1,
      "title": "Sequence: In 3rds (Major P1)",
      "videoId": "QazNQ0B4lBo"
    },
    {
      "slug": "sequence-in-3rds-major-p2-p3-ms-102",
      "track": "sca",
      "code": "ms-102",
      "module": null,
      "position": 2,
      "title": "Sequence: In 3rds (Major P2 P3)",
      "videoId": "G9Krav96OQI"
    },
    {
      "slug": "sequence-in-3rds-major-p4-p5-ms-103",
      "track": "sca",
      "code": "ms-103",
      "module": null,
      "position": 3,
      "title": "Sequence: In 3rds (Major P4 P5)",
      "videoId": "Oh5WdMSzp0g"
    },
    {
      "slug": "sequence-in-4ths-min-pent-p1-ms-201",
      "track": "sca",
      "code": "ms-201",
      "module": null,
      "position": 4,
      "title": "Sequence: In 4ths (Min Pent P1)",
      "videoId": "1Mvl79-Jedc"
    },
    {
      "slug": "sequence-in-4ths-min-pent-p2-p3-ms-202",
      "track": "sca",
      "code": "ms-202",
      "module": null,
      "position": 5,
      "title": "Sequence: In 4ths (Min Pent P2 P3)",
      "videoId": "CNjBLZl9bsk"
    },
    {
      "slug": "sequence-in-4ths-min-pent-p4-p5-ms-203",
      "track": "sca",
      "code": "ms-203",
      "module": null,
      "position": 6,
      "title": "Sequence: In 4ths (Min Pent P4 P5)",
      "videoId": "lrW-kX-zclQ"
    },
    {
      "slug": "sequence-3-in-a-line-min-pent-legato-ms-251",
      "track": "sca",
      "code": "ms-251",
      "module": null,
      "position": 7,
      "title": "Sequence: 3-In-A-Line (Min Pent - Legato)",
      "videoId": "bHm6XZNeZBY"
    },
    {
      "slug": "sequence-rev-3-in-a-line-min-pent-legato-ms-252",
      "track": "sca",
      "code": "ms-252",
      "module": null,
      "position": 8,
      "title": "Sequence: Rev 3-In-A-Line (Min Pent - Legato)",
      "videoId": "-FIHE3nlEtk"
    },
    {
      "slug": "harmonic-minor-essential-information-sc-701",
      "track": "sca",
      "code": "sc-701",
      "module": null,
      "position": 1,
      "title": "Harmonic Minor: Essential Information"
    },
    {
      "slug": "harmonic-minor-the-five-patterns-sc-704",
      "track": "sca",
      "code": "sc-704",
      "module": null,
      "position": 2,
      "title": "Harmonic Minor: The Five Patterns"
    },
    {
      "slug": "major-scale-essential-information-sc-201",
      "track": "sca",
      "code": "sc-201",
      "module": null,
      "position": 1,
      "title": "Major Scale: Essential Information"
    },
    {
      "slug": "the-major-scale-why-and-how-sc-202",
      "track": "sca",
      "code": "sc-202",
      "module": null,
      "position": 2,
      "title": "The Major Scale: Why and How",
      "videoId": "LmbMnc2vpFg"
    },
    {
      "slug": "major-scale-improvising-jamming-sc-203",
      "track": "sca",
      "code": "sc-203",
      "module": null,
      "position": 3,
      "title": "Major Scale: Improvising & Jamming"
    },
    {
      "slug": "the-major-scale-pattern-1-sc-251",
      "track": "sca",
      "code": "sc-251",
      "module": null,
      "position": 4,
      "title": "The Major Scale: Pattern 1",
      "videoId": "T84Wiid_ZfE"
    },
    {
      "slug": "the-major-scale-pattern-2-sc-252",
      "track": "sca",
      "code": "sc-252",
      "module": null,
      "position": 5,
      "title": "The Major Scale: Pattern 2",
      "videoId": "cnnXJXGtZGk"
    },
    {
      "slug": "the-major-scale-pattern-3-sc-253",
      "track": "sca",
      "code": "sc-253",
      "module": null,
      "position": 6,
      "title": "The Major Scale: Pattern 3",
      "videoId": "jrVE2T9CyjU"
    },
    {
      "slug": "the-major-scale-pattern-4-sc-254",
      "track": "sca",
      "code": "sc-254",
      "module": null,
      "position": 7,
      "title": "The Major Scale: Pattern 4",
      "videoId": "CdKjrc9YDw8"
    },
    {
      "slug": "the-major-scale-pattern-5-sc-255",
      "track": "sca",
      "code": "sc-255",
      "module": null,
      "position": 8,
      "title": "The Major Scale: Pattern 5",
      "videoId": "2pum1AOLwKU"
    },
    {
      "slug": "major-pentatonic-essential-information-sc-401",
      "track": "sca",
      "code": "sc-401",
      "module": null,
      "position": 1,
      "title": "Major Pentatonic: Essential Information"
    },
    {
      "slug": "major-pentatonic-the-five-patterns-sc-404",
      "track": "sca",
      "code": "sc-404",
      "module": null,
      "position": 2,
      "title": "Major Pentatonic: The Five Patterns"
    },
    {
      "slug": "minor-pentatonic-essential-information-sc-301",
      "track": "sca",
      "code": "sc-301",
      "module": null,
      "position": 1,
      "title": "Minor Pentatonic: Essential Information"
    },
    {
      "slug": "minor-pentatonic-how-why-sc-302",
      "track": "sca",
      "code": "sc-302",
      "module": null,
      "position": 2,
      "title": "Minor Pentatonic: How & Why"
    },
    {
      "slug": "minor-pentatonic-the-5-patterns-sc-304",
      "track": "sca",
      "code": "sc-304",
      "module": null,
      "position": 3,
      "title": "Minor Pentatonic: The 5 Patterns",
      "videoId": "ZHBomQaAvQo"
    },
    {
      "slug": "minor-pentatonic-legato-sequences-sc-305",
      "track": "sca",
      "code": "sc-305",
      "module": null,
      "position": 4,
      "title": "Minor Pentatonic: Legato Sequences",
      "videoId": "GHdvWgmGh34"
    },
    {
      "slug": "3nps-major-scale-pattern-1-sc-271",
      "track": "sca",
      "code": "sc-271",
      "module": null,
      "position": 1,
      "title": "3NPS Major Scale Pattern 1",
      "videoId": "q_UYtj-1nvQ"
    },
    {
      "slug": "3nps-major-scale-pattern-2-sc-272",
      "track": "sca",
      "code": "sc-272",
      "module": null,
      "position": 2,
      "title": "3NPS Major Scale Pattern 2",
      "videoId": "jgZUgzEAg80"
    },
    {
      "slug": "3nps-major-scale-pattern-3-sc-273",
      "track": "sca",
      "code": "sc-273",
      "module": null,
      "position": 3,
      "title": "3NPS Major Scale Pattern 3",
      "videoId": "lmvq5XcbPm0"
    },
    {
      "slug": "3nps-major-scale-pattern-4-sc-274",
      "track": "sca",
      "code": "sc-274",
      "module": null,
      "position": 4,
      "title": "3NPS Major Scale Pattern 4",
      "videoId": "MUnN1htnI40"
    },
    {
      "slug": "3nps-major-scale-pattern-5-sc-275",
      "track": "sca",
      "code": "sc-275",
      "module": null,
      "position": 5,
      "title": "3NPS Major Scale Pattern 5",
      "videoId": "guftQN7kiFo"
    },
    {
      "slug": "3nps-major-scale-pattern-6-sc-276",
      "track": "sca",
      "code": "sc-276",
      "module": null,
      "position": 6,
      "title": "3NPS Major Scale Pattern 6",
      "videoId": "Z3RZKqRJci0"
    },
    {
      "slug": "3nps-major-scale-pattern-7-sc-277",
      "track": "sca",
      "code": "sc-277",
      "module": null,
      "position": 7,
      "title": "3NPS Major Scale Pattern 7",
      "videoId": "CfR69EMKALE"
    },
    {
      "slug": "melodic-minor-essential-information-sc-600",
      "track": "sca",
      "code": "sc-600",
      "module": null,
      "position": 1,
      "title": "Melodic Minor: Essential Information"
    },
    {
      "slug": "melodic-minor-pattern-1-sc-601",
      "track": "sca",
      "code": "sc-601",
      "module": null,
      "position": 2,
      "title": "Melodic Minor: Pattern 1"
    },
    {
      "slug": "melodic-minor-pattern-2-sc-602",
      "track": "sca",
      "code": "sc-602",
      "module": null,
      "position": 3,
      "title": "Melodic Minor: Pattern 2"
    },
    {
      "slug": "melodic-minor-pattern-3-sc-603",
      "track": "sca",
      "code": "sc-603",
      "module": null,
      "position": 4,
      "title": "Melodic Minor: Pattern 3"
    },
    {
      "slug": "melodic-minor-pattern-4-sc-604",
      "track": "sca",
      "code": "sc-604",
      "module": null,
      "position": 5,
      "title": "Melodic Minor: Pattern 4"
    },
    {
      "slug": "melodic-minor-pattern-5-sc-605",
      "track": "sca",
      "code": "sc-605",
      "module": null,
      "position": 6,
      "title": "Melodic Minor: Pattern 5"
    },
    {
      "slug": "melodic-minor-the-five-patterns-sc-610",
      "track": "sca",
      "code": "sc-610",
      "module": null,
      "position": 7,
      "title": "Melodic Minor: The Five Patterns"
    },
    {
      "slug": "jazz-minor-scale-sc-651",
      "track": "sca",
      "code": "sc-651",
      "module": null,
      "position": 1,
      "title": "Jazz Minor Scale"
    },
    {
      "slug": "dorian-2-sc-652",
      "track": "sca",
      "code": "sc-652",
      "module": null,
      "position": 2,
      "title": "Dorian ♭2"
    },
    {
      "slug": "lydian-augmented-sc-653",
      "track": "sca",
      "code": "sc-653",
      "module": null,
      "position": 3,
      "title": "Lydian Augmented"
    },
    {
      "slug": "lydian-dominant-sc-654",
      "track": "sca",
      "code": "sc-654",
      "module": null,
      "position": 4,
      "title": "Lydian Dominant"
    },
    {
      "slug": "mixolydian-6-sc-655",
      "track": "sca",
      "code": "sc-655",
      "module": null,
      "position": 5,
      "title": "Mixolydian ♭6"
    },
    {
      "slug": "locrian-2-sc-656",
      "track": "sca",
      "code": "sc-656",
      "module": null,
      "position": 6,
      "title": "Locrian♮2"
    },
    {
      "slug": "super-locrian-altered-scale-sc-657",
      "track": "sca",
      "code": "sc-657",
      "module": null,
      "position": 7,
      "title": "Super Locrian (Altered Scale)"
    },
    {
      "slug": "whole-tone-scale-essential-info-sc-750",
      "track": "sca",
      "code": "sc-750",
      "module": null,
      "position": 1,
      "title": "Whole Tone Scale: Essential Info"
    },
    {
      "slug": "diminished-half-whole-essential-info-sc-700",
      "track": "sca",
      "code": "sc-700",
      "module": null,
      "position": 2,
      "title": "Diminished Half Whole: Essential Info"
    },
    {
      "slug": "diminished-whole-half-essential-info-sc-725",
      "track": "sca",
      "code": "sc-725",
      "module": null,
      "position": 3,
      "title": "Diminished Whole Half: Essential Info"
    },
    {
      "slug": "beginners-scale-faq-sc-101",
      "track": "sca",
      "code": "sc-101",
      "module": null,
      "position": 1,
      "title": "Beginners Scale FAQ"
    },
    {
      "slug": "how-to-practice-scales-sc-102",
      "track": "sca",
      "code": "sc-102",
      "module": null,
      "position": 2,
      "title": "How To Practice Scales",
      "videoId": "oKFGLYpX4EE?list=PLAEBBD885ECD8B675"
    },
    {
      "slug": "when-not-to-learn-scales-sc-104",
      "track": "sca",
      "code": "sc-104",
      "module": null,
      "position": 3,
      "title": "When NOT To Learn Scales...",
      "videoId": "O1C9sGuhbpk"
    },
    {
      "slug": "scale-comparison-chart-sc-150",
      "track": "sca",
      "code": "sc-150",
      "module": null,
      "position": 1,
      "title": "Scale Comparison Chart"
    },
    {
      "slug": "notes-chord-relationships-sc-160",
      "track": "sca",
      "code": "sc-160",
      "module": null,
      "position": 2,
      "title": "Notes & Chord Relationships"
    },
    {
      "slug": "applied-melodic-sequences-sc-120",
      "track": "sca",
      "code": "sc-120",
      "module": null,
      "position": 3,
      "title": "Applied Melodic Sequences"
    },
    {
      "slug": "caged-vs-3-notes-per-string-3nps-scale-systems-sc-987",
      "track": "sca",
      "code": "sc-987",
      "module": null,
      "position": 4,
      "title": "CAGED vs 3 Notes Per String (3NPS) Scale Systems"
    },
    {
      "slug": "demystify-the-minor-scales-1-2-sc-130",
      "track": "sca",
      "code": "sc-130",
      "module": null,
      "position": 5,
      "title": "Demystify The Minor Scales [1/2]",
      "videoId": "68jbE1_7A7U"
    },
    {
      "slug": "demystify-the-minor-scales-2-2-sc-130b",
      "track": "sca",
      "code": "sc-130b",
      "module": null,
      "position": 6,
      "title": "Demystify The Minor Scales [2/2]",
      "videoId": "yfKT6MGiokE"
    },
    {
      "slug": "3-awesome-rock-vocal-tricks-sg-333",
      "track": "tec",
      "code": "sg-333",
      "module": null,
      "position": 1,
      "title": "3 Awesome Rock Vocal Tricks",
      "videoId": "H_aCXeJuckw"
    },
    {
      "slug": "how-to-sing-in-tune-sg-334",
      "track": "tec",
      "code": "sg-334",
      "module": null,
      "position": 2,
      "title": "How to Sing in Tune",
      "videoId": "twvc8RvgaNg"
    },
    {
      "slug": "how-harmonics-work-te-501",
      "track": "tec",
      "code": "te-501",
      "module": null,
      "position": 1,
      "title": "How Harmonics Work"
    },
    {
      "slug": "natural-harmonic-series-te-502",
      "track": "tec",
      "code": "te-502",
      "module": null,
      "position": 2,
      "title": "Natural Harmonic Series",
      "videoId": "v-IIWRqnT0c"
    },
    {
      "slug": "pinch-harmonics-squealies-te-012",
      "track": "tec",
      "code": "te-012",
      "module": null,
      "position": 3,
      "title": "Pinch Harmonics (Squealies)",
      "videoId": "5I5O8P-r5Rk"
    },
    {
      "slug": "tapped-harmonics-te-504",
      "track": "tec",
      "code": "te-504",
      "module": null,
      "position": 4,
      "title": "Tapped Harmonics",
      "videoId": "GLBFEcvONGI"
    },
    {
      "slug": "classical-harmonics-te-505",
      "track": "tec",
      "code": "te-505",
      "module": null,
      "position": 5,
      "title": "Classical Harmonics",
      "videoId": "02FsSd2hgfY"
    },
    {
      "slug": "harp-harmonics-intro-te-506",
      "track": "tec",
      "code": "te-506",
      "module": null,
      "position": 6,
      "title": "Harp Harmonics Intro",
      "videoId": "3QLPZ4KEtzw"
    },
    {
      "slug": "finger-stretching-exercise-te-101",
      "track": "tec",
      "code": "te-101",
      "module": null,
      "position": 1,
      "title": "Finger Stretching Exercise",
      "videoId": "_Zm_ho26O2U"
    },
    {
      "slug": "minimum-movement-exercise-te-102",
      "track": "tec",
      "code": "te-102",
      "module": null,
      "position": 2,
      "title": "Minimum Movement Exercise",
      "videoId": "QvQ6sFfQjuA"
    },
    {
      "slug": "finger-rolling-te-108",
      "track": "tec",
      "code": "te-108",
      "module": null,
      "position": 3,
      "title": "Finger Rolling",
      "videoId": "P_7Rf2wqPy8"
    },
    {
      "slug": "finger-gym-te-110",
      "track": "tec",
      "code": "te-110",
      "module": null,
      "position": 4,
      "title": "Finger Gym",
      "videoId": "XDt_4ha9Xjs"
    },
    {
      "slug": "correct-thumb-placement-on-the-neck-te-109",
      "track": "tec",
      "code": "te-109",
      "module": null,
      "position": 5,
      "title": "Correct Thumb Placement On The Neck",
      "videoId": "zQuHqY83mD0"
    },
    {
      "slug": "vibrato-hand-style-te-103",
      "track": "tec",
      "code": "te-103",
      "module": null,
      "position": 6,
      "title": "Vibrato (Hand Style)",
      "videoId": "WNWqobkgdBA"
    },
    {
      "slug": "vibrato-whole-arm-style-te-104",
      "track": "tec",
      "code": "te-104",
      "module": null,
      "position": 7,
      "title": "Vibrato (Whole Arm Style)",
      "videoId": "GoP37ge1rFU"
    },
    {
      "slug": "neck-bending-vibrato-te-303",
      "track": "tec",
      "code": "te-303",
      "module": null,
      "position": 8,
      "title": "Neck Bending Vibrato",
      "videoId": "AYsnB3tN_hM"
    },
    {
      "slug": "string-bending-technique-te-106",
      "track": "tec",
      "code": "te-106",
      "module": null,
      "position": 9,
      "title": "String Bending Technique",
      "videoId": "xGl0urYSuug"
    },
    {
      "slug": "string-bending-vibrato-te-107",
      "track": "tec",
      "code": "te-107",
      "module": null,
      "position": 10,
      "title": "String Bending Vibrato",
      "videoId": "06M2-51JF80"
    },
    {
      "slug": "fake-fingernails-for-guitar-players-te-701",
      "track": "tec",
      "code": "te-701",
      "module": null,
      "position": 1,
      "title": "Fake Fingernails For Guitar Players",
      "videoId": "1K_YtBxx1Kk"
    },
    {
      "slug": "melodic-percussive-fingerstyle-backbeat-te-751",
      "track": "tec",
      "code": "te-751",
      "module": null,
      "position": 2,
      "title": "Melodic Percussive Fingerstyle BackBeat",
      "videoId": "k8_ldh4lJk8"
    },
    {
      "slug": "rolling-chords-te-705",
      "track": "tec",
      "code": "te-705",
      "module": null,
      "position": 3,
      "title": "Rolling Chords",
      "videoId": "CPdiRqi7VwU"
    },
    {
      "slug": "mark-knopfler-style-fast-arpeggio-technique-te-800",
      "track": "tec",
      "code": "te-800",
      "module": null,
      "position": 4,
      "title": "Mark Knopfler Style Fast Arpeggio Technique",
      "videoId": "vuwS3WU5u5E"
    },
    {
      "slug": "folk-fingerstyle-patterns-te-702",
      "track": "tec",
      "code": "te-702",
      "module": null,
      "position": 5,
      "title": "Folk Fingerstyle Patterns",
      "videoId": "rW9IbxIlFuo"
    },
    {
      "slug": "folk-fingerstyle-patterns-te-703",
      "track": "tec",
      "code": "te-703",
      "module": null,
      "position": 6,
      "title": "Folk Fingerstyle Patterns",
      "videoId": "jgn7le-1QFc"
    },
    {
      "slug": "why-technique-practice-is-often-overdone-te-001",
      "track": "tec",
      "code": "te-001",
      "module": null,
      "position": 1,
      "title": "Why Technique Practice Is Often Overdone!"
    },
    {
      "slug": "five-golden-rules-of-technique-practice-te-002",
      "track": "tec",
      "code": "te-002",
      "module": null,
      "position": 2,
      "title": "Five Golden Rules Of Technique Practice"
    },
    {
      "slug": "quality-control-exercise-te-302",
      "track": "tec",
      "code": "te-302",
      "module": null,
      "position": 3,
      "title": "Quality Control Exercise",
      "videoId": "WTGL7cmeYVc"
    },
    {
      "slug": "how-and-why-to-practice-scales-te-301",
      "track": "tec",
      "code": "te-301",
      "module": null,
      "position": 4,
      "title": "How And Why To Practice Scales",
      "videoId": "DYicyOeEU1k"
    },
    {
      "slug": "essential-slide-guitar-techniques-te-801",
      "track": "tec",
      "code": "te-801",
      "module": null,
      "position": 5,
      "title": "Essential Slide Guitar Techniques",
      "videoId": "GpdFe-6ydpo"
    },
    {
      "slug": "the-spider-te-201",
      "track": "tec",
      "code": "te-201",
      "module": null,
      "position": 1,
      "title": "The Spider",
      "videoId": "6s32hmkdrDw"
    },
    {
      "slug": "the-disappearing-metronome-trick-te-403",
      "track": "tec",
      "code": "te-403",
      "module": null,
      "position": 1,
      "title": "The Disappearing Metronome Trick",
      "videoId": "H1mlnUVYkNs"
    },
    {
      "slug": "fartlek-subdivisions-te-401",
      "track": "tec",
      "code": "te-401",
      "module": null,
      "position": 2,
      "title": "Fartlek Subdivisions",
      "videoId": "X17Ipc2Hdr0"
    },
    {
      "slug": "finger-tapping-basics-ro-001",
      "track": "tec",
      "code": "ro-001",
      "module": null,
      "position": 1,
      "title": "Finger Tapping Basics",
      "videoId": "268PcyxU4kE?list=PLBEB68955FA5B93A0"
    },
    {
      "slug": "more-finger-tapping-ro-002",
      "track": "tec",
      "code": "ro-002",
      "module": null,
      "position": 2,
      "title": "More Finger Tapping",
      "videoId": "pH15YwgDhfQ?list=PLBEB68955FA5B93A0"
    },
    {
      "slug": "fast-rock-licks-for-beginners-ro-003",
      "track": "tec",
      "code": "ro-003",
      "module": null,
      "position": 3,
      "title": "Fast Rock Licks For Beginners",
      "videoId": "reJSIZ3ugsE?list=PLBEB68955FA5B93A0"
    },
    {
      "slug": "mini-sweep-picking-arpeggios-ro-004",
      "track": "tec",
      "code": "ro-004",
      "module": null,
      "position": 4,
      "title": "Mini Sweep Picking Arpeggios",
      "videoId": "M29-VU5WliM?list=PLBEB68955FA5B93A0"
    },
    {
      "slug": "fast-legato-ro-011",
      "track": "tec",
      "code": "ro-011",
      "module": null,
      "position": 5,
      "title": "Fast Legato",
      "videoId": "4ls_8xIjBzM?list=PLBEB68955FA5B93A0"
    },
    {
      "slug": "fast-legato-rock-technique-2-ro-012",
      "track": "tec",
      "code": "ro-012",
      "module": null,
      "position": 6,
      "title": "Fast Legato Rock Technique 2",
      "videoId": "GMrPMz9wH20?list=PLBEB68955FA5B93A0"
    },
    {
      "slug": "fast-legato-rock-technique-3-ro-013",
      "track": "tec",
      "code": "ro-013",
      "module": null,
      "position": 7,
      "title": "Fast Legato Rock Technique 3",
      "videoId": "mKTUCGEjsD0?list=PLBEB68955FA5B93A0"
    },
    {
      "slug": "fast-legato-rock-technique-4-ro-014",
      "track": "tec",
      "code": "ro-014",
      "module": null,
      "position": 8,
      "title": "Fast Legato Rock Technique 4",
      "videoId": "kSAWwJn2bog"
    },
    {
      "slug": "fast-legato-rock-technique-5-ro-015",
      "track": "tec",
      "code": "ro-015",
      "module": null,
      "position": 9,
      "title": "Fast Legato Rock Technique 5",
      "videoId": "cYnrIXjR88c?list=PLBEB68955FA5B93A0"
    },
    {
      "slug": "fast-legato-rock-technique-6-ro-016",
      "track": "tec",
      "code": "ro-016",
      "module": null,
      "position": 10,
      "title": "Fast Legato Rock Technique 6",
      "videoId": "VXLg8aKmHBQ?list=PLBEB68955FA5B93A0"
    },
    {
      "slug": "angus-young-ac-dc-style-licks-ro-101",
      "track": "tec",
      "code": "ro-101",
      "module": null,
      "position": 11,
      "title": "Angus Young (AC/DC) Style Licks",
      "videoId": "S5e-5t2GU1Q"
    },
    {
      "slug": "legato-1-hammer-ons-lp-001",
      "track": "tec",
      "code": "lp-001",
      "module": null,
      "position": 1,
      "title": "Legato 1: Hammer-Ons",
      "videoId": "Q-famECZNHw"
    },
    {
      "slug": "legato-2-flick-offs-lp-002",
      "track": "tec",
      "code": "lp-002",
      "module": null,
      "position": 2,
      "title": "Legato 2: Flick-Offs",
      "videoId": "yQxpSFeAZYw"
    },
    {
      "slug": "legato-3-16th-notes-lp-003",
      "track": "tec",
      "code": "lp-003",
      "module": null,
      "position": 3,
      "title": "Legato 3: 16th Notes",
      "videoId": "_yRAv4LN4ME"
    },
    {
      "slug": "legato-4-the-cycle-lp-004",
      "track": "tec",
      "code": "lp-004",
      "module": null,
      "position": 4,
      "title": "Legato 4: The Cycle",
      "videoId": "NheKap5XWxc"
    },
    {
      "slug": "why-transcribing-is-so-important-tr-001",
      "track": "tra",
      "code": "tr-001",
      "module": null,
      "position": 1,
      "title": "Why Transcribing Is So Important",
      "videoId": "fMwFA8HJhlM"
    },
    {
      "slug": "listening-to-the-bass-note-tr-201",
      "track": "tra",
      "code": "tr-201",
      "module": null,
      "position": 2,
      "title": "Listening To The Bass Note"
    },
    {
      "slug": "12-bar-blues-in-every-key-tr-202",
      "track": "tra",
      "code": "tr-202",
      "module": null,
      "position": 3,
      "title": "12 Bar Blues In Every Key"
    },
    {
      "slug": "creating-lyric-and-chord-sheets-tr-301",
      "track": "tra",
      "code": "tr-301",
      "module": null,
      "position": 4,
      "title": "Creating Lyric and Chord Sheets"
    },
    {
      "slug": "basic-chord-chart-writing-tr-302",
      "track": "tra",
      "code": "tr-302",
      "module": null,
      "position": 5,
      "title": "Basic Chord Chart Writing"
    },
    {
      "slug": "song-tips-1-pop-and-rock-tr-501",
      "track": "tra",
      "code": "tr-501",
      "module": null,
      "position": 6,
      "title": "Song Tips 1 (Pop and Rock)"
    },
    {
      "slug": "transcribing-moonlight-shadow-tr-601",
      "track": "tra",
      "code": "tr-601",
      "module": null,
      "position": 1,
      "title": "Transcribing: Moonlight Shadow",
      "videoId": "_oSCDsyp1i4"
    },
    {
      "slug": "transcribing-the-chain-tr-603",
      "track": "tra",
      "code": "tr-603",
      "module": null,
      "position": 2,
      "title": "Transcribing: The Chain",
      "videoId": "nGIraIWfHpc"
    },
    {
      "slug": "transcribing-this-charming-man-tr-604",
      "track": "tra",
      "code": "tr-604",
      "module": null,
      "position": 3,
      "title": "Transcribing: This Charming Man",
      "videoId": "rr8xLvYCKzE"
    },
    {
      "slug": "transcribing-gravity-tr-605",
      "track": "tra",
      "code": "tr-605",
      "module": null,
      "position": 4,
      "title": "Transcribing: Gravity",
      "videoId": "YTvf_f9aB7c"
    },
    {
      "slug": "transcribing-couldn-t-stand-the-weather-tr-606",
      "track": "tra",
      "code": "tr-606",
      "module": null,
      "position": 5,
      "title": "Transcribing: Couldn't Stand The Weather",
      "videoId": "B4mpahVKbQY"
    },
    {
      "slug": "transcribing-while-my-guitar-gently-weeps-tr-607",
      "track": "tra",
      "code": "tr-607",
      "module": null,
      "position": 6,
      "title": "Transcribing - While My Guitar Gently Weeps",
      "videoId": "rMT1VQUZBwI"
    },
    {
      "slug": "live-chat-somebody-that-i-used-to-know-gotye-experiments-tr-609",
      "track": "tra",
      "code": "tr-609",
      "module": null,
      "position": 7,
      "title": "Live Chat - Somebody that I used to know (Gotye) experiments",
      "videoId": "o9kS7ojgxqw"
    },
    {
      "slug": "transcribing-neil-young-s-don-t-let-it-bring-you-down-tr-610",
      "track": "tra",
      "code": "tr-610",
      "module": null,
      "position": 8,
      "title": "Transcribing - Neil Young's Don't Let It Bring You Down",
      "videoId": "bYeQ1YAQ3No"
    },
    {
      "slug": "the-process-of-transcribing-tr-101",
      "track": "tra",
      "code": "tr-101",
      "module": null,
      "position": 1,
      "title": "The Process of Transcribing",
      "videoId": "xNlyoGud2A0"
    },
    {
      "slug": "writing-down-melody-in-tab-tr-102",
      "track": "tra",
      "code": "tr-102",
      "module": null,
      "position": 2,
      "title": "Writing Down Melody in TAB",
      "videoId": "AjwEjsh3QQw"
    },
    {
      "slug": "software-advantages-tr-103",
      "track": "tra",
      "code": "tr-103",
      "module": null,
      "position": 3,
      "title": "Software Advantages"
    },
    {
      "slug": "the-pause-tr-104",
      "track": "tra",
      "code": "tr-104",
      "module": null,
      "position": 4,
      "title": "The Pause",
      "videoId": "ISRujlvFho8"
    },
    {
      "slug": "pentatonic-beginnings-tr-105",
      "track": "tra",
      "code": "tr-105",
      "module": null,
      "position": 5,
      "title": "Pentatonic Beginnings",
      "videoId": "X4gYWkbTaXc"
    },
    {
      "slug": "trust-your-ears-tr-106",
      "track": "tra",
      "code": "tr-106",
      "module": null,
      "position": 6,
      "title": "Trust Your Ears"
    },
    {
      "slug": "more-pentatonics-tr-107",
      "track": "tra",
      "code": "tr-107",
      "module": null,
      "position": 7,
      "title": "More Pentatonics"
    },
    {
      "slug": "major-step-forward-tr-108",
      "track": "tra",
      "code": "tr-108",
      "module": null,
      "position": 8,
      "title": "Major Step Forward"
    },
    {
      "slug": "dream-a-little-dream-of-me-ukulele-us-201",
      "track": "uke",
      "code": "us-201",
      "module": null,
      "position": 1,
      "title": "Dream A Little Dream Of Me (ukulele)",
      "videoId": "-sUfMIOe_3o"
    },
    {
      "slug": "let-it-be-ukulele-us-202",
      "track": "uke",
      "code": "us-202",
      "module": null,
      "position": 2,
      "title": "Let It Be (ukulele)",
      "videoId": "wb2ajiZGXmo"
    },
    {
      "slug": "happy-ukulele-us-203",
      "track": "uke",
      "code": "us-203",
      "module": null,
      "position": 3,
      "title": "Happy (ukulele)",
      "videoId": "kyj5t9HDbTk"
    },
    {
      "slug": "i-m-yours-ukulele-us-204",
      "track": "uke",
      "code": "us-204",
      "module": null,
      "position": 4,
      "title": "I'm Yours (ukulele)",
      "videoId": "FgrX-HTOf0A"
    },
    {
      "slug": "the-rainbow-connection-ukulele-us-205",
      "track": "uke",
      "code": "us-205",
      "module": null,
      "position": 5,
      "title": "The Rainbow Connection (ukulele)",
      "videoId": "aAGz_kovank"
    },
    {
      "slug": "when-i-m-64-ukulele-us-207",
      "track": "uke",
      "code": "us-207",
      "module": null,
      "position": 6,
      "title": "When I'm 64 (ukulele)",
      "videoId": "RL4b68ELXZk"
    },
    {
      "slug": "what-a-wonderful-world-ukulele-us-208",
      "track": "uke",
      "code": "us-208",
      "module": null,
      "position": 7,
      "title": "What A Wonderful World (ukulele)",
      "videoId": "deSJIrSKi9Y"
    },
    {
      "slug": "get-lucky-ukulele-us-209",
      "track": "uke",
      "code": "us-209",
      "module": null,
      "position": 8,
      "title": "Get Lucky (ukulele)",
      "videoId": "R38tbllYcEo"
    },
    {
      "slug": "stand-by-me-ukulele-us-210",
      "track": "uke",
      "code": "us-210",
      "module": null,
      "position": 9,
      "title": "Stand By Me (ukulele)",
      "videoId": "DiJ9sQqx9jA"
    },
    {
      "slug": "10-very-easy-songs-to-play-on-the-ukulele-uk-300",
      "track": "uke",
      "code": "uk-300",
      "module": null,
      "position": 10,
      "title": "10 Very Easy Songs to Play on the Ukulele",
      "videoId": "SpeVF75HZqY"
    },
    {
      "slug": "ukulele-quick-start-for-mums-dads-ku-000",
      "track": "uke",
      "code": "ku-000",
      "module": null,
      "position": 1,
      "title": "Ukulele Quick Start For Mums & Dads",
      "videoId": "Hzge6fKbj5M"
    },
    {
      "slug": "2020-ukulele-buyers-guide-uk-667",
      "track": "uke",
      "code": "uk-667",
      "module": null,
      "position": 2,
      "title": "2020 Ukulele Buyers Guide",
      "videoId": "AcRVyQQ0IxY"
    },
    {
      "slug": "the-wheels-on-the-bus-ku-001",
      "track": "uke",
      "code": "ku-001",
      "module": null,
      "position": 3,
      "title": "The Wheels On The Bus",
      "videoId": "XjSIuiGVi50"
    },
    {
      "slug": "hush-little-baby-ku-009",
      "track": "uke",
      "code": "ku-009",
      "module": null,
      "position": 4,
      "title": "Hush Little Baby",
      "videoId": "YlQFD9fQOcY"
    },
    {
      "slug": "mary-had-a-little-lamb-ku-004",
      "track": "uke",
      "code": "ku-004",
      "module": null,
      "position": 5,
      "title": "Mary Had A Little Lamb",
      "videoId": "CQ3Z1-bf4C8"
    },
    {
      "slug": "row-row-row-your-boat-ku-006",
      "track": "uke",
      "code": "ku-006",
      "module": null,
      "position": 6,
      "title": "Row, Row, Row Your Boat",
      "videoId": "-kwO5WvS8xM"
    },
    {
      "slug": "apples-and-bananas-ku-015",
      "track": "uke",
      "code": "ku-015",
      "module": null,
      "position": 7,
      "title": "Apples And Bananas",
      "videoId": "_Lfu7Cu80sI"
    },
    {
      "slug": "incy-wincy-spider-ku-003",
      "track": "uke",
      "code": "ku-003",
      "module": null,
      "position": 8,
      "title": "Incy Wincy Spider",
      "videoId": "BVoDzLqKWVU"
    },
    {
      "slug": "if-you-re-happy-and-you-know-it-ku-002",
      "track": "uke",
      "code": "ku-002",
      "module": null,
      "position": 9,
      "title": "If You're Happy And You Know It",
      "videoId": "Gr48-i2mgTw"
    },
    {
      "slug": "a-sailor-went-to-sea-ku-007",
      "track": "uke",
      "code": "ku-007",
      "module": null,
      "position": 10,
      "title": "A Sailor Went To Sea",
      "videoId": "c3ONVq5DZ-M"
    },
    {
      "slug": "i-m-a-little-teapot-ku-008",
      "track": "uke",
      "code": "ku-008",
      "module": null,
      "position": 11,
      "title": "I'm a Little Teapot",
      "videoId": "j9bfEdKYnl0"
    },
    {
      "slug": "humpty-dumpty-ku-010",
      "track": "uke",
      "code": "ku-010",
      "module": null,
      "position": 12,
      "title": "Humpty Dumpty",
      "videoId": "L_MCU670WlA"
    },
    {
      "slug": "happy-birthday-ku-011",
      "track": "uke",
      "code": "ku-011",
      "module": null,
      "position": 13,
      "title": "Happy Birthday",
      "videoId": "7Q8koVFkUlg"
    },
    {
      "slug": "five-little-speckled-frogs-ku-012",
      "track": "uke",
      "code": "ku-012",
      "module": null,
      "position": 14,
      "title": "Five Little Speckled Frogs",
      "videoId": "NFSf6FX61KQ"
    },
    {
      "slug": "the-finger-family-ku-013",
      "track": "uke",
      "code": "ku-013",
      "module": null,
      "position": 15,
      "title": "The Finger Family",
      "videoId": "zWCXNNb5zMg"
    },
    {
      "slug": "baa-baa-black-sheep-ku-014",
      "track": "uke",
      "code": "ku-014",
      "module": null,
      "position": 16,
      "title": "Baa Baa Black Sheep",
      "videoId": "mwrfZyVF2mA"
    },
    {
      "slug": "one-two-three-four-five-ku-005",
      "track": "uke",
      "code": "ku-005",
      "module": null,
      "position": 17,
      "title": "One, Two, Three, Four, Five",
      "videoId": "wVEBLC7mtX0"
    },
    {
      "slug": "ukulele-quick-easy-4-chords-many-songs-uk-001",
      "track": "uke",
      "code": "uk-001",
      "module": null,
      "position": 1,
      "title": "Ukulele Quick & Easy! 4 Chords & Many Songs",
      "videoId": "7Qh2JQwkhjk"
    },
    {
      "slug": "ukulele-open-chords-part-1-uk-002",
      "track": "uke",
      "code": "uk-002",
      "module": null,
      "position": 2,
      "title": "Ukulele Open Chords [Part 1]",
      "videoId": "yDsXNLGDle0"
    },
    {
      "slug": "ukulele-open-chords-part-2-uk-003",
      "track": "uke",
      "code": "uk-003",
      "module": null,
      "position": 3,
      "title": "Ukulele Open Chords [Part 2]",
      "videoId": "2n_CA7wdTMg"
    },
    {
      "slug": "ukulele-shuffle-strum-get-your-groove-on-uk-004",
      "track": "uke",
      "code": "uk-004",
      "module": null,
      "position": 4,
      "title": "Ukulele Shuffle Strum, Get Your Groove On!",
      "videoId": "PxVuPIAcnr4"
    },
    {
      "slug": "backbeat-groove-2-4-hit-strums-uk-005",
      "track": "uke",
      "code": "uk-005",
      "module": null,
      "position": 5,
      "title": "Backbeat Groove, 2 & 4 Hit Strums",
      "videoId": "S9QDmoRhG-I"
    },
    {
      "slug": "notes-on-the-ukulele-fretboard-uk-010",
      "track": "uke",
      "code": "uk-010",
      "module": null,
      "position": 6,
      "title": "Notes On The Ukulele Fretboard",
      "videoId": "viOxc62C3HY"
    },
    {
      "slug": "ukulele-movable-chords-shape-1-uk-011",
      "track": "uke",
      "code": "uk-011",
      "module": null,
      "position": 7,
      "title": "Ukulele Movable Chords: Shape 1",
      "videoId": "R78oMs_J-6g"
    },
    {
      "slug": "how-to-tune-a-ukulele-uk-000",
      "track": "uke",
      "code": "uk-000",
      "module": null,
      "position": 8,
      "title": "How to Tune a Ukulele",
      "videoId": "XpABVKv9PZc"
    },
    {
      "slug": "top-5-tips-for-new-guitar-players-bc-001",
      "track": "beg",
      "code": "bc-001",
      "module": null,
      "position": 1,
      "title": "Top 5 Tips for new guitar players",
      "videoId": "CY2vwaYiMoY"
    },
    {
      "slug": "what-s-the-best-guitar-for-a-beginner-bc-010",
      "track": "beg",
      "code": "bc-010",
      "module": null,
      "position": 2,
      "title": "What's the best guitar for a beginner?",
      "videoId": "7m4H8aIsTBQ"
    },
    {
      "slug": "what-to-look-for-when-buying-a-guitar-bc-011",
      "track": "beg",
      "code": "bc-011",
      "module": null,
      "position": 3,
      "title": "What to look for when buying a guitar"
    },
    {
      "slug": "what-guitar-accessories-do-you-need-bc-012",
      "track": "beg",
      "code": "bc-012",
      "module": null,
      "position": 4,
      "title": "What guitar accessories do you need?",
      "videoId": "2qrbKIL80xk"
    },
    {
      "slug": "how-to-tune-a-guitar-for-beginners-bc-109",
      "track": "beg",
      "code": "bc-109",
      "module": null,
      "position": 5,
      "title": "How To Tune A Guitar For Beginners",
      "videoId": "Q3I1wRc0ikw"
    },
    {
      "slug": "quick-start-guitar-5-minute-overview-bc-101",
      "track": "beg",
      "code": "bc-101",
      "module": null,
      "position": 1,
      "title": "Quick Start Guitar - 5 Minute Overview",
      "videoId": "hJmw_ldmTMM"
    },
    {
      "slug": "the-d-chord-bc-111",
      "track": "beg",
      "code": "bc-111",
      "module": null,
      "position": 2,
      "title": "The D Chord",
      "videoId": "yh6sPqDEZCY"
    },
    {
      "slug": "the-a-chord-bc-112",
      "track": "beg",
      "code": "bc-112",
      "module": null,
      "position": 3,
      "title": "The A Chord",
      "videoId": "VkkOFLouQDs"
    },
    {
      "slug": "fun-play-along-with-a-d-bc-112b",
      "track": "beg",
      "code": "bc-112b",
      "module": null,
      "position": 4,
      "title": "Fun play along with A & D",
      "videoId": "j1ryFSPLbzQ"
    },
    {
      "slug": "the-e-chord-bc-113",
      "track": "beg",
      "code": "bc-113",
      "module": null,
      "position": 5,
      "title": "The E Chord",
      "videoId": "8H393ryDkuY"
    },
    {
      "slug": "anchor-fingers-for-a-d-and-e-bc-114",
      "track": "beg",
      "code": "bc-114",
      "module": null,
      "position": 6,
      "title": "Anchor Fingers for A, D and E",
      "videoId": "pBacbX9yefA"
    },
    {
      "slug": "stage-1-one-minute-changes-bc-115",
      "track": "beg",
      "code": "bc-115",
      "module": null,
      "position": 7,
      "title": "Stage 1: One Minute Changes",
      "videoId": "qXK_If0QzDM"
    },
    {
      "slug": "all-down-4-to-a-bar-strumming-bc-116",
      "track": "beg",
      "code": "bc-116",
      "module": null,
      "position": 8,
      "title": "All Down 4 to a Bar Strumming",
      "videoId": "NNl9OpLQzmk"
    },
    {
      "slug": "how-to-use-the-beginner-song-course-bc-997",
      "track": "beg",
      "code": "bc-997",
      "module": null,
      "position": 9,
      "title": "How To Use The Beginner Song Course",
      "videoId": "90CXPYsg7qI"
    },
    {
      "slug": "easy-songs-for-stage-1-bc-117",
      "track": "beg",
      "code": "bc-117",
      "module": null,
      "position": 10,
      "title": "Easy Songs for Stage 1"
    },
    {
      "slug": "fun-play-along-with-a-d-e-bc-117b",
      "track": "beg",
      "code": "bc-117b",
      "module": null,
      "position": 11,
      "title": "Fun Play Along with A, D & E",
      "videoId": "1hOYm1iQr3o"
    },
    {
      "slug": "justin-ear-training-exercises-s1-bc-118",
      "track": "beg",
      "code": "bc-118",
      "module": null,
      "position": 12,
      "title": "JUSTIN Ear Training Exercises (S1)"
    },
    {
      "slug": "top-10-guitar-practice-tips-bc-030",
      "track": "beg",
      "code": "bc-030",
      "module": null,
      "position": 13,
      "title": "Top 10 Guitar Practice Tips",
      "videoId": "POrIlbiDg0Y"
    },
    {
      "slug": "stage-1-practice-schedule-bc-119",
      "track": "beg",
      "code": "bc-119",
      "module": null,
      "position": 14,
      "title": "Stage 1 Practice Schedule",
      "videoId": "TnCQiY-BhXs"
    },
    {
      "slug": "the-amin-chord-bc-121",
      "track": "beg",
      "code": "bc-121",
      "module": null,
      "position": 1,
      "title": "The Amin Chord",
      "videoId": "kV_EABwevy4"
    },
    {
      "slug": "the-emin-chord-bc-122",
      "track": "beg",
      "code": "bc-122",
      "module": null,
      "position": 2,
      "title": "The Emin Chord",
      "videoId": "Hfm4-yOI6oA?list=PLCAAA4629624F20D8"
    },
    {
      "slug": "the-dmin-chord-bc-123",
      "track": "beg",
      "code": "bc-123",
      "module": null,
      "position": 3,
      "title": "The Dmin Chord",
      "videoId": "EovReq8aAgU"
    },
    {
      "slug": "stage-2-one-minute-changes-bc-124",
      "track": "beg",
      "code": "bc-124",
      "module": null,
      "position": 4,
      "title": "Stage 2: One Minute Changes",
      "videoId": "LXXFzXT-pQQ"
    },
    {
      "slug": "introducing-the-metronome-bc-125",
      "track": "beg",
      "code": "bc-125",
      "module": null,
      "position": 5,
      "title": "Introducing the Metronome",
      "videoId": "fzEKVxz__VY"
    },
    {
      "slug": "foot-tapping-bc-126",
      "track": "beg",
      "code": "bc-126",
      "module": null,
      "position": 6,
      "title": "Foot tapping",
      "videoId": "1c8UdW8qokI"
    },
    {
      "slug": "easy-songs-for-stage-2-bc-127",
      "track": "beg",
      "code": "bc-127",
      "module": null,
      "position": 7,
      "title": "Easy Songs For Stage 2"
    },
    {
      "slug": "a-girl-like-you-play-along-bc-127b",
      "track": "beg",
      "code": "bc-127b",
      "module": null,
      "position": 8,
      "title": "A Girl Like You [Play Along]",
      "videoId": "0BRTuza54Rw"
    },
    {
      "slug": "justin-ear-training-exercises-s2-bc-128",
      "track": "beg",
      "code": "bc-128",
      "module": null,
      "position": 9,
      "title": "JUSTIN Ear Training Exercises (S2)"
    },
    {
      "slug": "stage-2-practice-schedule-bc-129",
      "track": "beg",
      "code": "bc-129",
      "module": null,
      "position": 10,
      "title": "Stage 2 Practice Schedule",
      "videoId": "7TCz7hP2p1E"
    },
    {
      "slug": "the-g-chord-bc-131",
      "track": "beg",
      "code": "bc-131",
      "module": null,
      "position": 1,
      "title": "The G Chord",
      "videoId": "gEzwpqmt2gc"
    },
    {
      "slug": "the-c-chord-bc-132",
      "track": "beg",
      "code": "bc-132",
      "module": null,
      "position": 2,
      "title": "The C Chord",
      "videoId": "RBYqdBqogo4"
    },
    {
      "slug": "names-of-open-strings-bc-133",
      "track": "beg",
      "code": "bc-133",
      "module": null,
      "position": 3,
      "title": "Names Of Open Strings",
      "videoId": "rZovoQ_3Jho"
    },
    {
      "slug": "one-minute-changes-stage-3-bc-134",
      "track": "beg",
      "code": "bc-134",
      "module": null,
      "position": 4,
      "title": "One Minute Changes - Stage 3",
      "videoId": "Ck73R_GjowE"
    },
    {
      "slug": "basic-finger-workout-bc-135",
      "track": "beg",
      "code": "bc-135",
      "module": null,
      "position": 5,
      "title": "Basic Finger Workout",
      "videoId": "JCo2Vvtrdvw"
    },
    {
      "slug": "rhythm-guitar-basics-1-bc-136",
      "track": "beg",
      "code": "bc-136",
      "module": null,
      "position": 6,
      "title": "Rhythm Guitar Basics 1",
      "videoId": "2CgX3uOqhtA"
    },
    {
      "slug": "country-roads-play-along-bx-137",
      "track": "beg",
      "code": "bx-137",
      "module": null,
      "position": 7,
      "title": "Country Roads [Play Along]",
      "videoId": "eiyzwEUSHTs"
    },
    {
      "slug": "easy-songs-for-stage-3-bc-137",
      "track": "beg",
      "code": "bc-137",
      "module": null,
      "position": 8,
      "title": "Easy Songs For Stage 3"
    },
    {
      "slug": "justin-ear-training-exercises-s3-bc-138",
      "track": "beg",
      "code": "bc-138",
      "module": null,
      "position": 9,
      "title": "JUSTIN Ear Training Exercises (S3)"
    },
    {
      "slug": "stage-3-practice-schedule-bc-139",
      "track": "beg",
      "code": "bc-139",
      "module": null,
      "position": 10,
      "title": "Stage 3 Practice Schedule",
      "videoId": "Bh2uWvx3lUE"
    },
    {
      "slug": "g7-c7-b7-chords-bc-141",
      "track": "beg",
      "code": "bc-141",
      "module": null,
      "position": 1,
      "title": "G7, C7, B7 Chords",
      "videoId": "xWkXb8jt82g"
    },
    {
      "slug": "the-f-maj7-chord-bc-142",
      "track": "beg",
      "code": "bc-142",
      "module": null,
      "position": 2,
      "title": "The F Maj7 Chord",
      "videoId": "TZ4ITPLIzBc"
    },
    {
      "slug": "the-a-chord-again-bc-143",
      "track": "beg",
      "code": "bc-143",
      "module": null,
      "position": 3,
      "title": "The A Chord again...",
      "videoId": "9GK1Cpc3ELc"
    },
    {
      "slug": "one-minute-changes-stage-4-bc-144",
      "track": "beg",
      "code": "bc-144",
      "module": null,
      "position": 4,
      "title": "One Minute Changes - Stage 4",
      "videoId": "p_zzSYEtY-U"
    },
    {
      "slug": "forcing-the-changes-bc-145",
      "track": "beg",
      "code": "bc-145",
      "module": null,
      "position": 5,
      "title": "Forcing The Changes",
      "videoId": "d3H-GbHduvU"
    },
    {
      "slug": "rhythm-guitar-basics-2-bc-146",
      "track": "beg",
      "code": "bc-146",
      "module": null,
      "position": 6,
      "title": "Rhythm Guitar Basics 2",
      "videoId": "eOXJRQPLUNE"
    },
    {
      "slug": "easy-songs-for-stage-4-bc-147",
      "track": "beg",
      "code": "bc-147",
      "module": null,
      "position": 7,
      "title": "Easy Songs For Stage 4"
    },
    {
      "slug": "using-dynamics-to-improve-your-performances-bc-14x",
      "track": "beg",
      "code": "bc-14x",
      "module": null,
      "position": 8,
      "title": "Using Dynamics to Improve Your Performances",
      "videoId": "mP4knhljqj0"
    },
    {
      "slug": "justin-ear-training-exercises-s4-bc-148",
      "track": "beg",
      "code": "bc-148",
      "module": null,
      "position": 9,
      "title": "JUSTIN Ear Training Exercises (S4)"
    },
    {
      "slug": "stage-4-practice-schedule-bc-149",
      "track": "beg",
      "code": "bc-149",
      "module": null,
      "position": 10,
      "title": "Stage 4 Practice Schedule",
      "videoId": "K-22wD5ZWgE"
    },
    {
      "slug": "a7-d7-e7-chords-bc-151",
      "track": "beg",
      "code": "bc-151",
      "module": null,
      "position": 1,
      "title": "A7, D7, E7 Chords",
      "videoId": "DtPbCSZgKMM"
    },
    {
      "slug": "the-note-circle-bc-152",
      "track": "beg",
      "code": "bc-152",
      "module": null,
      "position": 2,
      "title": "The Note Circle",
      "videoId": "MORsJSJBuXQ"
    },
    {
      "slug": "air-changes-bc-153",
      "track": "beg",
      "code": "bc-153",
      "module": null,
      "position": 3,
      "title": "Air Changes",
      "videoId": "gn3tR6ODaBs"
    },
    {
      "slug": "one-minute-changes-stage-5-bc-154",
      "track": "beg",
      "code": "bc-154",
      "module": null,
      "position": 4,
      "title": "One Minute Changes - Stage 5",
      "videoId": "QMsc1n_NkXE"
    },
    {
      "slug": "triplet-rhythms-bc-155",
      "track": "beg",
      "code": "bc-155",
      "module": null,
      "position": 5,
      "title": "Triplet Rhythms",
      "videoId": "fP_2IApL9zQ"
    },
    {
      "slug": "rhythm-guitar-basics-3-bc-156",
      "track": "beg",
      "code": "bc-156",
      "module": null,
      "position": 6,
      "title": "Rhythm Guitar Basics 3",
      "videoId": "T-R3qPK2MMk"
    },
    {
      "slug": "easy-songs-for-stage-5-bc-157",
      "track": "beg",
      "code": "bc-157",
      "module": null,
      "position": 7,
      "title": "Easy Songs For Stage 5"
    },
    {
      "slug": "justin-ear-training-exercises-s5-bc-158",
      "track": "beg",
      "code": "bc-158",
      "module": null,
      "position": 8,
      "title": "JUSTIN Ear Training Exercises (S5)"
    },
    {
      "slug": "stage-5-practice-schedule-bc-159",
      "track": "beg",
      "code": "bc-159",
      "module": null,
      "position": 9,
      "title": "Stage 5 Practice Schedule",
      "videoId": "OdMDgFEgvLk"
    },
    {
      "slug": "the-dreaded-f-chord-bc-161",
      "track": "beg",
      "code": "bc-161",
      "module": null,
      "position": 1,
      "title": "The Dreaded F Chord",
      "videoId": "ecPzu9sTKbo"
    },
    {
      "slug": "one-minute-changes-stage-6-bc-162",
      "track": "beg",
      "code": "bc-162",
      "module": null,
      "position": 2,
      "title": "One Minute Changes (Stage 6)",
      "videoId": "J_xZ5h_Yb4s"
    },
    {
      "slug": "using-a-capo-bc-163",
      "track": "beg",
      "code": "bc-163",
      "module": null,
      "position": 3,
      "title": "Using a Capo",
      "videoId": "Y22MT3etzwM"
    },
    {
      "slug": "action-guitar-set-up-guide-bc-164",
      "track": "beg",
      "code": "bc-164",
      "module": null,
      "position": 4,
      "title": "\"Action\" & Guitar Set-up Guide",
      "videoId": "SZHohwfzVVM"
    },
    {
      "slug": "rhythm-guitar-basics-4-bc-165",
      "track": "beg",
      "code": "bc-165",
      "module": null,
      "position": 5,
      "title": "Rhythm Guitar Basics 4",
      "videoId": "iT2FK3IzWPE"
    },
    {
      "slug": "picking-individual-strings-bc-166",
      "track": "beg",
      "code": "bc-166",
      "module": null,
      "position": 6,
      "title": "Picking Individual Strings",
      "videoId": "Z1ETtvhPqdQ"
    },
    {
      "slug": "easy-songs-for-stage-6-bc-167",
      "track": "beg",
      "code": "bc-167",
      "module": null,
      "position": 7,
      "title": "Easy Songs For Stage 6"
    },
    {
      "slug": "stage-6-practice-schedule-bc-169",
      "track": "beg",
      "code": "bc-169",
      "module": null,
      "position": 8,
      "title": "Stage 6 Practice Schedule",
      "videoId": "_NrUvgrrkL0"
    },
    {
      "slug": "justin-ear-training-exercises-s6-bc-168",
      "track": "beg",
      "code": "bc-168",
      "module": null,
      "position": 9,
      "title": "JUSTIN Ear Training Exercises (S6)"
    },
    {
      "slug": "notes-in-the-open-position-bc-171",
      "track": "beg",
      "code": "bc-171",
      "module": null,
      "position": 1,
      "title": "Notes In The Open Position",
      "videoId": "Df4Dr2VhHG0"
    },
    {
      "slug": "power-chords-1-bc-172",
      "track": "beg",
      "code": "bc-172",
      "module": null,
      "position": 2,
      "title": "Power Chords 1",
      "videoId": "trf80-R41X8"
    },
    {
      "slug": "easy-open-suspended-chords-bc-173",
      "track": "beg",
      "code": "bc-173",
      "module": null,
      "position": 3,
      "title": "Easy Open Suspended Chords",
      "videoId": "16d6nx_pSrs"
    },
    {
      "slug": "one-minute-changes-stage-7-bc-174",
      "track": "beg",
      "code": "bc-174",
      "module": null,
      "position": 4,
      "title": "One Minute Changes (Stage 7)",
      "videoId": "e30zsCGWWhc"
    },
    {
      "slug": "rhythm-guitar-basics-5-bc-175",
      "track": "beg",
      "code": "bc-175",
      "module": null,
      "position": 5,
      "title": "Rhythm Guitar Basics 5",
      "videoId": "euZCDlFC0Lk"
    },
    {
      "slug": "minor-pentatonic-scale-bc-176",
      "track": "beg",
      "code": "bc-176",
      "module": null,
      "position": 6,
      "title": "Minor Pentatonic Scale",
      "videoId": "G-X1RemAzks"
    },
    {
      "slug": "easy-songs-for-stage-7-bc-177",
      "track": "beg",
      "code": "bc-177",
      "module": null,
      "position": 7,
      "title": "Easy Songs For Stage 7"
    },
    {
      "slug": "stage-7-practice-schedule-bc-179",
      "track": "beg",
      "code": "bc-179",
      "module": null,
      "position": 8,
      "title": "Stage 7 Practice Schedule",
      "videoId": "XLxL9kWYygI"
    },
    {
      "slug": "justin-ear-training-exercises-s7-bc-178",
      "track": "beg",
      "code": "bc-178",
      "module": null,
      "position": 9,
      "title": "JUSTIN Ear Training Exercises (S7)"
    },
    {
      "slug": "g-chord-variations-bc-181",
      "track": "beg",
      "code": "bc-181",
      "module": null,
      "position": 1,
      "title": "G Chord Variations",
      "videoId": "1U6-7_83fUY"
    },
    {
      "slug": "one-minute-changes-stage-8-bc-182",
      "track": "beg",
      "code": "bc-182",
      "module": null,
      "position": 2,
      "title": "One Minute Changes (Stage 8)",
      "videoId": "0lSd3QEy2do"
    },
    {
      "slug": "12-bar-blues-style-bc-183",
      "track": "beg",
      "code": "bc-183",
      "module": null,
      "position": 3,
      "title": "12 Bar Blues Style",
      "videoId": "0TxlHjPK0yk"
    },
    {
      "slug": "basic-fingerstyle-exercise-bc-184",
      "track": "beg",
      "code": "bc-184",
      "module": null,
      "position": 4,
      "title": "Basic Fingerstyle Exercise",
      "videoId": "V6ZqKjH0G78"
    },
    {
      "slug": "minor-pentatonic-picking-exercise-bc-185",
      "track": "beg",
      "code": "bc-185",
      "module": null,
      "position": 5,
      "title": "Minor Pentatonic Picking Exercise",
      "videoId": "c0alXyaLTC4"
    },
    {
      "slug": "power-chords-2-bc-186",
      "track": "beg",
      "code": "bc-186",
      "module": null,
      "position": 6,
      "title": "Power Chords 2",
      "videoId": "gV7l9AsGa7M"
    },
    {
      "slug": "that-ll-be-the-day-play-along-bx-187",
      "track": "beg",
      "code": "bx-187",
      "module": null,
      "position": 7,
      "title": "That'll Be The Day [Play Along]",
      "videoId": "PfVHqw0D4bo"
    },
    {
      "slug": "easy-songs-for-stage-8-bc-187",
      "track": "beg",
      "code": "bc-187",
      "module": null,
      "position": 8,
      "title": "Easy Songs For Stage 8"
    },
    {
      "slug": "stage-8-practice-schedule-bc-189",
      "track": "beg",
      "code": "bc-189",
      "module": null,
      "position": 9,
      "title": "Stage 8 Practice Schedule",
      "videoId": "fRR4NRacNC8"
    },
    {
      "slug": "justin-ear-training-exercises-s8-bc-188",
      "track": "beg",
      "code": "bc-188",
      "module": null,
      "position": 10,
      "title": "JUSTIN Ear Training Exercises (S8)"
    },
    {
      "slug": "easy-slash-chords-bc-191",
      "track": "beg",
      "code": "bc-191",
      "module": null,
      "position": 1,
      "title": "Easy Slash Chords",
      "videoId": "ISl5udYi-ak"
    },
    {
      "slug": "power-chord-shifts-palm-mutes-bc-192",
      "track": "beg",
      "code": "bc-192",
      "module": null,
      "position": 2,
      "title": "Power Chord Shifts & Palm Mutes",
      "videoId": "QJO5vYO4_8I"
    },
    {
      "slug": "applied-fingerstyle-patterns-bc-193",
      "track": "beg",
      "code": "bc-193",
      "module": null,
      "position": 3,
      "title": "Applied Fingerstyle Patterns",
      "videoId": "6KTiCkAkItM"
    },
    {
      "slug": "12-bar-blues-variations-bc-194",
      "track": "beg",
      "code": "bc-194",
      "module": null,
      "position": 4,
      "title": "12 Bar Blues Variations",
      "videoId": "nt133KcqZZc"
    },
    {
      "slug": "minor-pentatonic-pattern-bc-195",
      "track": "beg",
      "code": "bc-195",
      "module": null,
      "position": 5,
      "title": "Minor Pentatonic Pattern",
      "videoId": "KXVD2hVrUx0"
    },
    {
      "slug": "basic-blues-improvisation-bc-196",
      "track": "beg",
      "code": "bc-196",
      "module": null,
      "position": 6,
      "title": "Basic Blues Improvisation",
      "videoId": "A67-Uee4iSI"
    },
    {
      "slug": "struggling-with-strumming-bx-170",
      "track": "beg",
      "code": "bx-170",
      "module": null,
      "position": 7,
      "title": "Struggling With Strumming",
      "videoId": "CjM5fyXoV8w"
    },
    {
      "slug": "easy-songs-for-stage-9-bc-197",
      "track": "beg",
      "code": "bc-197",
      "module": null,
      "position": 8,
      "title": "Easy Songs For Stage 9"
    },
    {
      "slug": "justin-ear-training-exercises-s9-bc-198",
      "track": "beg",
      "code": "bc-198",
      "module": null,
      "position": 9,
      "title": "JUSTIN Ear Training Exercises (S9)"
    },
    {
      "slug": "consolidation-test-practice-bc-199",
      "track": "beg",
      "code": "bc-199",
      "module": null,
      "position": 10,
      "title": "Consolidation Test & Practice",
      "videoId": "SdanPlK842o"
    },
    {
      "slug": "justin-answer-page-bc-998",
      "track": "beg",
      "code": "bc-998",
      "module": null,
      "position": 11,
      "title": "JUSTIN Answer Page"
    },
    {
      "slug": "how-to-tune-a-guitar-for-beginners-b1-101",
      "track": "bg1",
      "code": "b1-101",
      "module": 0,
      "position": 1,
      "title": "How To Tune A Guitar For Beginners",
      "videoId": "X2EmpWr9vUc"
    },
    {
      "slug": "how-to-hold-your-guitar-b1-102",
      "track": "bg1",
      "code": "b1-102",
      "module": 0,
      "position": 2,
      "title": "How To Hold Your Guitar",
      "videoId": "MlV6WhM9YhE"
    },
    {
      "slug": "positive-finger-placement-b1-103",
      "track": "bg1",
      "code": "b1-103",
      "module": 0,
      "position": 3,
      "title": "Positive Finger Placement",
      "videoId": "VB0vWNqNMbA"
    },
    {
      "slug": "how-to-read-guitar-chord-boxes-b1-104",
      "track": "bg1",
      "code": "b1-104",
      "module": 0,
      "position": 4,
      "title": "How To Read Guitar Chord Boxes",
      "videoId": "LlN2yrFQKzY"
    },
    {
      "slug": "how-to-hold-a-guitar-pick-b1-106",
      "track": "bg1",
      "code": "b1-106",
      "module": 0,
      "position": 5,
      "title": "How To Hold A Guitar Pick",
      "videoId": "-04Et5qIoa4"
    },
    {
      "slug": "how-to-strum-without-a-pick-b1-107",
      "track": "bg1",
      "code": "b1-107",
      "module": 0,
      "position": 6,
      "title": "How To Strum Without A Pick",
      "videoId": "j-ljksb6oIY"
    },
    {
      "slug": "how-to-play-the-d-chord-b1-105",
      "track": "bg1",
      "code": "b1-105",
      "module": 1,
      "position": 1,
      "title": "How To Play The D Chord",
      "videoId": "QkrIZBLZEXw"
    },
    {
      "slug": "how-to-play-the-a-chord-b1-108",
      "track": "bg1",
      "code": "b1-108",
      "module": 1,
      "position": 2,
      "title": "How To Play The A Chord",
      "videoId": "1X2rW5ATdLQ"
    },
    {
      "slug": "how-to-use-anchor-fingers-b1-109",
      "track": "bg1",
      "code": "b1-109",
      "module": 1,
      "position": 3,
      "title": "How To Use Anchor Fingers",
      "videoId": "Se__aa_k-ms"
    },
    {
      "slug": "one-minute-changes-exercise-b1-110",
      "track": "bg1",
      "code": "b1-110",
      "module": 1,
      "position": 4,
      "title": "One Minute Changes Exercise",
      "videoId": "mAgc7hr44WM"
    },
    {
      "slug": "bars-strumming-on-1-b1-111",
      "track": "bg1",
      "code": "b1-111",
      "module": 1,
      "position": 5,
      "title": "Bars & Strumming On 1",
      "videoId": "n45PDizCRLw"
    },
    {
      "slug": "how-to-strum-the-correct-strings-b1-112",
      "track": "bg1",
      "code": "b1-112",
      "module": 1,
      "position": 6,
      "title": "How To Strum The Correct Strings",
      "videoId": "72MEHvT9JV4"
    },
    {
      "slug": "how-to-minimize-finger-pain-b1-113",
      "track": "bg1",
      "code": "b1-113",
      "module": 1,
      "position": 7,
      "title": "How To Minimize Finger Pain",
      "videoId": "V0Q0buwLvVA"
    },
    {
      "slug": "super-easy-2-chord-songs-b1-114",
      "track": "bg1",
      "code": "b1-114",
      "module": 1,
      "position": 8,
      "title": "Super Easy 2 Chord Songs",
      "videoId": "E5do76H_mi0"
    },
    {
      "slug": "how-to-use-justin-s-song-app-b1-115",
      "track": "bg1",
      "code": "b1-115",
      "module": 1,
      "position": 9,
      "title": "How To Use Justin's Song App",
      "videoId": "kLYT2B8gyzQ"
    },
    {
      "slug": "module-1-practice-routine-b1-116",
      "track": "bg1",
      "code": "b1-116",
      "module": 1,
      "position": 10,
      "title": "Module 1 Practice Routine",
      "videoId": "uBZsLmmOz9I"
    },
    {
      "slug": "using-my-practice-assistant-b1-117",
      "track": "bg1",
      "code": "b1-117",
      "module": 1,
      "position": 11,
      "title": "Using My Practice Assistant",
      "videoId": "IE5HWnrP9Wk"
    },
    {
      "slug": "when-to-move-on-from-module-1-b1-118",
      "track": "bg1",
      "code": "b1-118",
      "module": 1,
      "position": 12,
      "title": "When to move on from Module 1?",
      "videoId": "-SAo7bvQzmA"
    },
    {
      "slug": "how-to-play-the-e-chord-b1-201",
      "track": "bg1",
      "code": "b1-201",
      "module": 2,
      "position": 1,
      "title": "How To Play The E Chord",
      "videoId": "9NSoRXC9PJI"
    },
    {
      "slug": "e-chord-anchors-tricks-b1-202",
      "track": "bg1",
      "code": "b1-202",
      "module": 2,
      "position": 2,
      "title": "E Chord Anchors & Tricks",
      "videoId": "McSfLPmXcLw"
    },
    {
      "slug": "tapping-your-foot-b1-203",
      "track": "bg1",
      "code": "b1-203",
      "module": 2,
      "position": 3,
      "title": "Tapping Your Foot",
      "videoId": "RPBtKqD6ddQ"
    },
    {
      "slug": "strumming-mechanics-b1-204",
      "track": "bg1",
      "code": "b1-204",
      "module": 2,
      "position": 4,
      "title": "Strumming Mechanics",
      "videoId": "c5pipuvb-EM"
    },
    {
      "slug": "strumming-on-the-beat-b1-205",
      "track": "bg1",
      "code": "b1-205",
      "module": 2,
      "position": 5,
      "title": "Strumming On The Beat",
      "videoId": "JRhwvxl46-8"
    },
    {
      "slug": "chord-changes-for-one-b1-206",
      "track": "bg1",
      "code": "b1-206",
      "module": 2,
      "position": 6,
      "title": "Chord Changes For One",
      "videoId": "7VzPzBsm4sU"
    },
    {
      "slug": "peter-gunn-theme-b1-207",
      "track": "bg1",
      "code": "b1-207",
      "module": 2,
      "position": 7,
      "title": "Peter Gunn Theme",
      "videoId": "FZ9mkji_8PU"
    },
    {
      "slug": "songs-for-module-2-b1-208",
      "track": "bg1",
      "code": "b1-208",
      "module": 2,
      "position": 8,
      "title": "Songs For Module 2",
      "videoId": "p5Ln39q8cj4"
    },
    {
      "slug": "module-2-practice-routine-b1-209",
      "track": "bg1",
      "code": "b1-209",
      "module": 2,
      "position": 9,
      "title": "Module 2 Practice Routine",
      "videoId": "gI8iH5Mg7LQ"
    },
    {
      "slug": "what-are-minor-chords-b1-301",
      "track": "bg1",
      "code": "b1-301",
      "module": 3,
      "position": 1,
      "title": "What Are Minor Chords",
      "videoId": "pbIqk8tTdbw"
    },
    {
      "slug": "the-e-minor-chord-b1-302",
      "track": "bg1",
      "code": "b1-302",
      "module": 3,
      "position": 2,
      "title": "The E Minor Chord",
      "videoId": "lqcd3jVysXY"
    },
    {
      "slug": "the-a-minor-chord-b1-303",
      "track": "bg1",
      "code": "b1-303",
      "module": 3,
      "position": 3,
      "title": "The A Minor Chord",
      "videoId": "1Y2veGF9s44"
    },
    {
      "slug": "holding-the-guitar-b1-304",
      "track": "bg1",
      "code": "b1-304",
      "module": 3,
      "position": 4,
      "title": "Holding the Guitar",
      "videoId": "C-mt8td1teU"
    },
    {
      "slug": "counting-ands-b1-305",
      "track": "bg1",
      "code": "b1-305",
      "module": 3,
      "position": 5,
      "title": "Counting Ands",
      "videoId": "U1TMGzcbbLE"
    },
    {
      "slug": "all-about-up-strums-b1-306",
      "track": "bg1",
      "code": "b1-306",
      "module": 3,
      "position": 6,
      "title": "All About Up Strums",
      "videoId": "JrIxNphnhrM"
    },
    {
      "slug": "strumming-patterns-with-ups-b1-307",
      "track": "bg1",
      "code": "b1-307",
      "module": 3,
      "position": 7,
      "title": "Strumming Patterns With Ups",
      "videoId": "IXL1bG_ao3c"
    },
    {
      "slug": "all-about-capos-b1-308",
      "track": "bg1",
      "code": "b1-308",
      "module": 3,
      "position": 8,
      "title": "All About Capos",
      "videoId": "A4mEBSFn-7w"
    },
    {
      "slug": "seven-nation-army-b1-309",
      "track": "bg1",
      "code": "b1-309",
      "module": 3,
      "position": 9,
      "title": "Seven Nation Army",
      "videoId": "2LEO5xc9rEA"
    },
    {
      "slug": "songs-for-module-3-b1-310",
      "track": "bg1",
      "code": "b1-310",
      "module": 3,
      "position": 10,
      "title": "Songs For Module 3",
      "videoId": "XxICTF-NIZ8"
    },
    {
      "slug": "module-3-practice-routine-b1-311",
      "track": "bg1",
      "code": "b1-311",
      "module": 3,
      "position": 11,
      "title": "Module 3 Practice Routine",
      "videoId": "qckkf38Xk2Y"
    },
    {
      "slug": "beginner-finger-stretches-b1-401",
      "track": "bg1",
      "code": "b1-401",
      "module": 4,
      "position": 1,
      "title": "Beginner Finger Stretches",
      "videoId": "qYx8r0EtGsE"
    },
    {
      "slug": "the-d-minor-chord-b1-402",
      "track": "bg1",
      "code": "b1-402",
      "module": 4,
      "position": 2,
      "title": "The D Minor Chord",
      "videoId": "8mFF8NYVdtI"
    },
    {
      "slug": "meet-the-metronome-b1-403",
      "track": "bg1",
      "code": "b1-403",
      "module": 4,
      "position": 3,
      "title": "Meet The Metronome",
      "videoId": "sNa44EmrsDc"
    },
    {
      "slug": "the-strumming-pattern-b1-404",
      "track": "bg1",
      "code": "b1-404",
      "module": 4,
      "position": 4,
      "title": "THE Strumming Pattern",
      "videoId": "6LmQCdt_ZhQ"
    },
    {
      "slug": "how-to-read-guitar-tab-b1-405",
      "track": "bg1",
      "code": "b1-405",
      "module": 4,
      "position": 5,
      "title": "How To Read Guitar TAB",
      "videoId": "9xsG7n4Jalo"
    },
    {
      "slug": "sunshine-of-your-love-b1-406",
      "track": "bg1",
      "code": "b1-406",
      "module": 4,
      "position": 6,
      "title": "Sunshine Of Your Love",
      "videoId": "Li4urYsFbHQ"
    },
    {
      "slug": "songs-for-module-4-b1-407",
      "track": "bg1",
      "code": "b1-407",
      "module": 4,
      "position": 7,
      "title": "Songs For Module 4",
      "videoId": "CWL_O9kR_b0"
    },
    {
      "slug": "module-4-practice-routine-b1-408",
      "track": "bg1",
      "code": "b1-408",
      "module": 4,
      "position": 8,
      "title": "Module 4 Practice Routine",
      "videoId": "wZ15h9ryY5E"
    },
    {
      "slug": "the-c-chord-b1-501",
      "track": "bg1",
      "code": "b1-501",
      "module": 5,
      "position": 1,
      "title": "The C Chord",
      "videoId": "f18EV2dr008"
    },
    {
      "slug": "guitar-strumming-tips-b1-502",
      "track": "bg1",
      "code": "b1-502",
      "module": 5,
      "position": 2,
      "title": "Guitar Strumming Tips",
      "videoId": "CjM5fyXoV8w"
    },
    {
      "slug": "exploring-strumming-b1-503",
      "track": "bg1",
      "code": "b1-503",
      "module": 5,
      "position": 3,
      "title": "Exploring Strumming",
      "videoId": "0EbliWAtnw0"
    },
    {
      "slug": "understanding-music-notes-b1-504",
      "track": "bg1",
      "code": "b1-504",
      "module": 5,
      "position": 4,
      "title": "Understanding Music Notes",
      "videoId": "Ah-brqdByAY"
    },
    {
      "slug": "your-own-songbook-b1-505",
      "track": "bg1",
      "code": "b1-505",
      "module": 5,
      "position": 5,
      "title": "Your Own Songbook",
      "videoId": "0GTuvZmVDUY"
    },
    {
      "slug": "riff-come-as-you-are-b1-506",
      "track": "bg1",
      "code": "b1-506",
      "module": 5,
      "position": 6,
      "title": "RIFF Come As You Are",
      "videoId": "0EVHt__Ktnw"
    },
    {
      "slug": "songs-for-module-5-b1-507",
      "track": "bg1",
      "code": "b1-507",
      "module": 5,
      "position": 7,
      "title": "Songs For Module 5",
      "videoId": "k3PM4Qc0N-s"
    },
    {
      "slug": "module-5-practice-b1-508",
      "track": "bg1",
      "code": "b1-508",
      "module": 5,
      "position": 8,
      "title": "Module 5 Practice",
      "videoId": "7rQGeJwWfe0"
    },
    {
      "slug": "beginner-alternate-picking-b1-601",
      "track": "bg1",
      "code": "b1-601",
      "module": 6,
      "position": 1,
      "title": "Beginner Alternate Picking",
      "videoId": "q8SHmo1-dac"
    },
    {
      "slug": "the-g-chord-hacked-b1-602",
      "track": "bg1",
      "code": "b1-602",
      "module": 6,
      "position": 2,
      "title": "The G Chord... hacked!",
      "videoId": "i0G69vCTv4s"
    },
    {
      "slug": "about-time-signatures-b1-603",
      "track": "bg1",
      "code": "b1-603",
      "module": 6,
      "position": 3,
      "title": "About Time Signatures",
      "videoId": "FDPWwviOYno"
    },
    {
      "slug": "a-6-8-strumming-pattern-b1-604",
      "track": "bg1",
      "code": "b1-604",
      "module": 6,
      "position": 4,
      "title": "A 6:8 Strumming Pattern",
      "videoId": "bKOmcPTHYpA"
    },
    {
      "slug": "open-string-note-names-b1-605",
      "track": "bg1",
      "code": "b1-605",
      "module": 6,
      "position": 5,
      "title": "Open String Note Names",
      "videoId": "CF08-EwA-nY"
    },
    {
      "slug": "forcing-chord-changes-b1-606",
      "track": "bg1",
      "code": "b1-606",
      "module": 6,
      "position": 6,
      "title": "Forcing Chord Changes",
      "videoId": "d9YRzCF5A9M"
    },
    {
      "slug": "songs-for-module-6-b1-607",
      "track": "bg1",
      "code": "b1-607",
      "module": 6,
      "position": 7,
      "title": "Songs For Module 6",
      "videoId": "MLlWCygtVEc"
    },
    {
      "slug": "module-6-practice-b1-608",
      "track": "bg1",
      "code": "b1-608",
      "module": 6,
      "position": 8,
      "title": "Module 6 Practice",
      "videoId": "yBxyxZx9oiQ"
    },
    {
      "slug": "the-8-essential-beginner-chord-grips-b1-701",
      "track": "bg1",
      "code": "b1-701",
      "module": 7,
      "position": 1,
      "title": "The 8 Essential Beginner Chord Grips",
      "videoId": "lRJ_d3PqPIQ"
    },
    {
      "slug": "best-chord-changes-to-work-on-b1-702",
      "track": "bg1",
      "code": "b1-702",
      "module": 7,
      "position": 2,
      "title": "Best Chord Changes To Work On",
      "videoId": "SNYMRZqopi8"
    },
    {
      "slug": "air-changes-aspire-to-this-b1-703",
      "track": "bg1",
      "code": "b1-703",
      "module": 7,
      "position": 3,
      "title": "Air Changes (aspire to this!)",
      "videoId": "9CsY2PRzt94"
    },
    {
      "slug": "open-strings-between-changes-b1-704",
      "track": "bg1",
      "code": "b1-704",
      "module": 7,
      "position": 4,
      "title": "Open Strings Between Changes",
      "videoId": "p-Rj4svEyrA"
    },
    {
      "slug": "feel-good-strumming-b1-705",
      "track": "bg1",
      "code": "b1-705",
      "module": 7,
      "position": 5,
      "title": "Feel Good Strumming ",
      "videoId": "36cR8twdq7Q"
    },
    {
      "slug": "dynamic-improvements-b1-706",
      "track": "bg1",
      "code": "b1-706",
      "module": 7,
      "position": 6,
      "title": "Dynamic Improvements",
      "videoId": "mP4knhljqj0"
    },
    {
      "slug": "memorize-easy-songs-b1-707",
      "track": "bg1",
      "code": "b1-707",
      "module": 7,
      "position": 7,
      "title": "Memorize Easy Songs",
      "videoId": "Rkke83Gvndk"
    },
    {
      "slug": "why-do-ear-training-b1-708",
      "track": "bg1",
      "code": "b1-708",
      "module": 7,
      "position": 8,
      "title": "Why do Ear Training?",
      "videoId": "bqUdZdhHGVI"
    },
    {
      "slug": "why-study-music-theory-b1-709",
      "track": "bg1",
      "code": "b1-709",
      "module": 7,
      "position": 9,
      "title": "Why study Music Theory?",
      "videoId": "mB54nIZ-CVs"
    },
    {
      "slug": "how-to-pass-grade-1-b1-710",
      "track": "bg1",
      "code": "b1-710",
      "module": 7,
      "position": 10,
      "title": "How to PASS Grade 1",
      "videoId": "BI3S9xSK8Iw"
    },
    {
      "slug": "module-7-practice-b1-711",
      "track": "bg1",
      "code": "b1-711",
      "module": 7,
      "position": 11,
      "title": "Module 7 Practice",
      "videoId": "n-NeP6CTHTc"
    },
    {
      "slug": "consolidation-practice-tip-b1-712",
      "track": "bg1",
      "code": "b1-712",
      "module": 7,
      "position": 12,
      "title": "Consolidation Practice Tip",
      "videoId": "https://player.vimeo.com/video/398685705"
    },
    {
      "slug": "grade-1-feedback-please-b1-7ff",
      "track": "bg1",
      "code": "b1-7ff",
      "module": 7,
      "position": 13,
      "title": "Grade 1 Feedback Please!"
    },
    {
      "slug": "nitsuj-module-1-practice-1-nj-101",
      "track": "bg1",
      "code": "nj-101",
      "module": null,
      "position": 1,
      "title": "Nitsuj Module 1 - Practice 1",
      "videoId": "https://player.vimeo.com/video/389865926"
    },
    {
      "slug": "nitsuj-module-1-practice-2-nj-102",
      "track": "bg1",
      "code": "nj-102",
      "module": null,
      "position": 2,
      "title": "Nitsuj Module 1 - Practice 2",
      "videoId": "https://player.vimeo.com/video/389879693"
    },
    {
      "slug": "nitsuj-module-1-practice-3-nj-103",
      "track": "bg1",
      "code": "nj-103",
      "module": null,
      "position": 3,
      "title": "Nitsuj Module 1 - Practice 3",
      "videoId": "https://player.vimeo.com/video/389888171"
    },
    {
      "slug": "nitsuj-module-1-practice-4-nj-104",
      "track": "bg1",
      "code": "nj-104",
      "module": null,
      "position": 4,
      "title": "Nitsuj Module 1 - Practice 4",
      "videoId": "https://player.vimeo.com/video/390146618"
    },
    {
      "slug": "nitsuj-module-2-practice-1-nj-201",
      "track": "bg1",
      "code": "nj-201",
      "module": null,
      "position": 5,
      "title": "Nitsuj Module 2 - Practice 1",
      "videoId": "https://player.vimeo.com/video/390151792"
    },
    {
      "slug": "nitsuj-module-2-practice-3-nj-203",
      "track": "bg1",
      "code": "nj-203",
      "module": null,
      "position": 6,
      "title": "Nitsuj Module 2 - Practice 3",
      "videoId": "https://player.vimeo.com/video/390156593"
    },
    {
      "slug": "nitsuj-module-2-practice-4-nj-204",
      "track": "bg1",
      "code": "nj-204",
      "module": null,
      "position": 7,
      "title": "Nitsuj Module 2 - Practice 4",
      "videoId": "https://player.vimeo.com/video/390168130"
    },
    {
      "slug": "nitsuj-module-2-practice-5-nj-205",
      "track": "bg1",
      "code": "nj-205",
      "module": null,
      "position": 8,
      "title": "Nitsuj Module 2 - Practice 5",
      "videoId": "https://player.vimeo.com/video/390174667"
    },
    {
      "slug": "nitsuj-module-3-practice-1-nj-301",
      "track": "bg1",
      "code": "nj-301",
      "module": null,
      "position": 9,
      "title": "Nitsuj Module 3 - Practice 1",
      "videoId": "https://player.vimeo.com/video/390232355"
    },
    {
      "slug": "nitsuj-module-3-practice-2-nj-302",
      "track": "bg1",
      "code": "nj-302",
      "module": null,
      "position": 10,
      "title": "Nitsuj Module 3 - Practice 2",
      "videoId": "https://player.vimeo.com/video/390239620"
    },
    {
      "slug": "nitsuj-module-3-practice-3-nj-303",
      "track": "bg1",
      "code": "nj-303",
      "module": null,
      "position": 11,
      "title": "Nitsuj Module 3 - Practice 3",
      "videoId": "https://player.vimeo.com/video/390244879"
    },
    {
      "slug": "nitsuj-module-3-practice-4-nj-304",
      "track": "bg1",
      "code": "nj-304",
      "module": null,
      "position": 12,
      "title": "Nitsuj Module 3 - Practice 4",
      "videoId": "https://player.vimeo.com/video/390253843"
    },
    {
      "slug": "nitsuj-module-3-practice-5-nj-305",
      "track": "bg1",
      "code": "nj-305",
      "module": null,
      "position": 13,
      "title": "Nitsuj Module 3 - Practice 5",
      "videoId": "https://player.vimeo.com/video/390258806"
    },
    {
      "slug": "nitsuj-module-4-practice-1-nj-401",
      "track": "bg1",
      "code": "nj-401",
      "module": null,
      "position": 14,
      "title": "Nitsuj Module 4 - Practice 1",
      "videoId": "https://player.vimeo.com/video/390276042"
    },
    {
      "slug": "nitsuj-module-4-practice-2-nj-402",
      "track": "bg1",
      "code": "nj-402",
      "module": null,
      "position": 15,
      "title": "Nitsuj Module 4 - Practice 2",
      "videoId": "https://player.vimeo.com/video/390281824"
    },
    {
      "slug": "nitsuj-module-4-practice-3-nj-403",
      "track": "bg1",
      "code": "nj-403",
      "module": null,
      "position": 16,
      "title": "Nitsuj Module 4 - Practice 3",
      "videoId": "https://player.vimeo.com/video/390288990"
    },
    {
      "slug": "nitsuj-module-4-practice-4-nj-404",
      "track": "bg1",
      "code": "nj-404",
      "module": null,
      "position": 17,
      "title": "Nitsuj Module 4 - Practice 4",
      "videoId": "https://player.vimeo.com/video/390294364"
    },
    {
      "slug": "nitsuj-module-4-practice-5-nj-405",
      "track": "bg1",
      "code": "nj-405",
      "module": null,
      "position": 18,
      "title": "Nitsuj Module 4 - Practice 5",
      "videoId": "https://player.vimeo.com/video/399873165"
    },
    {
      "slug": "nitsuj-module-5-practice-1-nj-501",
      "track": "bg1",
      "code": "nj-501",
      "module": null,
      "position": 19,
      "title": "Nitsuj Module 5 - Practice 1",
      "videoId": "https://player.vimeo.com/video/393279799"
    },
    {
      "slug": "nitsuj-module-5-practice-2-nj-502",
      "track": "bg1",
      "code": "nj-502",
      "module": null,
      "position": 20,
      "title": "Nitsuj Module 5 - Practice 2",
      "videoId": "https://player.vimeo.com/video/393291284"
    },
    {
      "slug": "nitsuj-module-5-practice-3-nj-503",
      "track": "bg1",
      "code": "nj-503",
      "module": null,
      "position": 21,
      "title": "Nitsuj Module 5 - Practice 3",
      "videoId": "https://player.vimeo.com/video/393300316"
    },
    {
      "slug": "nitsuj-module-5-practice-4-nj-504",
      "track": "bg1",
      "code": "nj-504",
      "module": null,
      "position": 22,
      "title": "Nitsuj Module 5 - Practice 4",
      "videoId": "https://player.vimeo.com/video/393308967"
    },
    {
      "slug": "nitsuj-module-5-practice-5-nj-505",
      "track": "bg1",
      "code": "nj-505",
      "module": null,
      "position": 23,
      "title": "Nitsuj Module 5 - Practice 5",
      "videoId": "https://player.vimeo.com/video/389918109"
    },
    {
      "slug": "nitsuj-module-6-practice-1-nj-601",
      "track": "bg1",
      "code": "nj-601",
      "module": null,
      "position": 24,
      "title": "Nitsuj Module 6 - Practice 1",
      "videoId": "https://player.vimeo.com/video/389976035"
    },
    {
      "slug": "nitsuj-module-6-practice-2-nj-602",
      "track": "bg1",
      "code": "nj-602",
      "module": null,
      "position": 25,
      "title": "Nitsuj Module 6 - Practice 2",
      "videoId": "https://player.vimeo.com/video/389961706"
    },
    {
      "slug": "nitsuj-module-6-practice-3-nj-603",
      "track": "bg1",
      "code": "nj-603",
      "module": null,
      "position": 26,
      "title": "Nitsuj Module 6 - Practice 3",
      "videoId": "https://player.vimeo.com/video/389949654"
    },
    {
      "slug": "nitsuj-module-6-practice-4-nj-604",
      "track": "bg1",
      "code": "nj-604",
      "module": null,
      "position": 27,
      "title": "Nitsuj Module 6 - Practice 4",
      "videoId": "https://player.vimeo.com/video/389939285"
    },
    {
      "slug": "nitsuj-module-6-practice-5-nj-605",
      "track": "bg1",
      "code": "nj-605",
      "module": null,
      "position": 28,
      "title": "Nitsuj Module 6 - Practice 5",
      "videoId": "https://player.vimeo.com/video/389926573"
    },
    {
      "slug": "nitsuj-module-7-practice-1-nj-701",
      "track": "bg1",
      "code": "nj-701",
      "module": null,
      "position": 29,
      "title": "Nitsuj Module 7 - Practice 1",
      "videoId": "https://player.vimeo.com/video/393321920"
    },
    {
      "slug": "nitsuj-module-7-practice-2-nj-702",
      "track": "bg1",
      "code": "nj-702",
      "module": null,
      "position": 30,
      "title": "Nitsuj Module 7 - Practice 2",
      "videoId": "https://player.vimeo.com/video/393330551"
    },
    {
      "slug": "nitsuj-module-7-practice-3-nj-703",
      "track": "bg1",
      "code": "nj-703",
      "module": null,
      "position": 31,
      "title": "Nitsuj Module 7 - Practice 3",
      "videoId": "https://player.vimeo.com/video/393395474"
    },
    {
      "slug": "nitsuj-module-7-practice-4-nj-704",
      "track": "bg1",
      "code": "nj-704",
      "module": null,
      "position": 32,
      "title": "Nitsuj Module 7 - Practice 4",
      "videoId": "https://player.vimeo.com/video/397400384"
    },
    {
      "slug": "nitsuj-module-7-practice-5-nj-705",
      "track": "bg1",
      "code": "nj-705",
      "module": null,
      "position": 33,
      "title": "Nitsuj Module 7 - Practice 5",
      "videoId": "https://player.vimeo.com/video/397241995"
    },
    {
      "slug": "nitsuj-module-7-practice-6-nj-706",
      "track": "bg1",
      "code": "nj-706",
      "module": null,
      "position": 34,
      "title": "Nitsuj Module 7 - Practice 6",
      "videoId": "https://player.vimeo.com/video/397990183"
    },
    {
      "slug": "nitsuj-module-7-practice-7-nj-707",
      "track": "bg1",
      "code": "nj-707",
      "module": null,
      "position": 35,
      "title": "Nitsuj Module 7 - Practice 7",
      "videoId": "https://player.vimeo.com/video/398013699"
    },
    {
      "slug": "nitsuj-module-7-practice-8-nj-708",
      "track": "bg1",
      "code": "nj-708",
      "module": null,
      "position": 36,
      "title": "Nitsuj Module 7 - Practice 8",
      "videoId": "https://player.vimeo.com/video/398037428"
    },
    {
      "slug": "nitsuj-module-7-practice-10-nj-710",
      "track": "bg1",
      "code": "nj-710",
      "module": null,
      "position": 37,
      "title": "Nitsuj Module 7 - Practice 10",
      "videoId": "https://player.vimeo.com/video/398110666"
    },
    {
      "slug": "nitsuj-module-8-practice-1-nk-801",
      "track": "bg2",
      "code": "nk-801",
      "module": null,
      "position": 1,
      "title": "Nitsuj Module 8 - Practice 1",
      "videoId": "https://player.vimeo.com/video/398257808"
    },
    {
      "slug": "nitsuj-module-8-practice-2-nk-802",
      "track": "bg2",
      "code": "nk-802",
      "module": null,
      "position": 2,
      "title": "Nitsuj Module 8 - Practice 2",
      "videoId": "https://player.vimeo.com/video/398580011"
    },
    {
      "slug": "nitsuj-module-8-practice-3-nk-803",
      "track": "bg2",
      "code": "nk-803",
      "module": null,
      "position": 3,
      "title": "Nitsuj Module 8 - Practice 3",
      "videoId": "https://player.vimeo.com/video/400067737"
    },
    {
      "slug": "nitsuj-module-8-practice-4-nk-804",
      "track": "bg2",
      "code": "nk-804",
      "module": null,
      "position": 4,
      "title": "Nitsuj Module 8 - Practice 4",
      "videoId": "https://player.vimeo.com/video/400102696"
    },
    {
      "slug": "nitsuj-module-8-practice-5-nk-805",
      "track": "bg2",
      "code": "nk-805",
      "module": null,
      "position": 5,
      "title": "Nitsuj Module 8 - Practice 5",
      "videoId": "https://player.vimeo.com/video/405028021"
    },
    {
      "slug": "nitsuj-module-9-practice-1-nk-901",
      "track": "bg2",
      "code": "nk-901",
      "module": null,
      "position": 6,
      "title": "Nitsuj Module 9 - Practice 1",
      "videoId": "https://player.vimeo.com/video/421308852"
    },
    {
      "slug": "nitsuj-module-9-practice-2-nk-902",
      "track": "bg2",
      "code": "nk-902",
      "module": null,
      "position": 7,
      "title": "Nitsuj Module 9 - Practice 2",
      "videoId": "https://player.vimeo.com/video/421321750"
    },
    {
      "slug": "nitsuj-module-9-practice-3-nk-903",
      "track": "bg2",
      "code": "nk-903",
      "module": null,
      "position": 8,
      "title": "Nitsuj Module 9 - Practice 3",
      "videoId": "https://player.vimeo.com/video/421329974"
    },
    {
      "slug": "nitsuj-module-9-practice-3-new-guitar-nk-993",
      "track": "bg2",
      "code": "nk-993",
      "module": null,
      "position": 9,
      "title": "Nitsuj Module 9 - Practice 3 (NEW GUITAR!)",
      "videoId": "https://player.vimeo.com/video/421344623"
    },
    {
      "slug": "nitsuj-module-9-practice-4-nk-904",
      "track": "bg2",
      "code": "nk-904",
      "module": null,
      "position": 10,
      "title": "Nitsuj Module 9 - Practice 4",
      "videoId": "https://player.vimeo.com/video/421350068"
    },
    {
      "slug": "nitsuj-module-9-practice-5-nk-905",
      "track": "bg2",
      "code": "nk-905",
      "module": null,
      "position": 11,
      "title": "Nitsuj Module 9 - Practice 5",
      "videoId": "https://player.vimeo.com/video/420223718"
    },
    {
      "slug": "nitsuj-module-9-practice-6-nk-906",
      "track": "bg2",
      "code": "nk-906",
      "module": null,
      "position": 12,
      "title": "Nitsuj Module 9 - Practice 6",
      "videoId": "https://player.vimeo.com/video/420488782"
    },
    {
      "slug": "nitsuj-module-10-practice-1-nk-101",
      "track": "bg2",
      "code": "nk-101",
      "module": null,
      "position": 13,
      "title": "Nitsuj Module 10 - Practice 1",
      "videoId": "https://player.vimeo.com/video/430284834"
    },
    {
      "slug": "nitsuj-module-10-practice-2-nk-102",
      "track": "bg2",
      "code": "nk-102",
      "module": null,
      "position": 14,
      "title": "Nitsuj Module 10 - Practice 2",
      "videoId": "https://player.vimeo.com/video/430336367"
    },
    {
      "slug": "nitsuj-module-10-practice-3-nk-103",
      "track": "bg2",
      "code": "nk-103",
      "module": null,
      "position": 15,
      "title": "Nitsuj Module 10 - Practice 3",
      "videoId": "https://player.vimeo.com/video/430443091"
    },
    {
      "slug": "nitsuj-module-10-practice-4-nk-104",
      "track": "bg2",
      "code": "nk-104",
      "module": null,
      "position": 16,
      "title": "Nitsuj Module 10 - Practice 4",
      "videoId": "https://player.vimeo.com/video/430553876"
    },
    {
      "slug": "nitsuj-module-10-practice-5-nk-105",
      "track": "bg2",
      "code": "nk-105",
      "module": null,
      "position": 17,
      "title": "Nitsuj Module 10 - Practice 5",
      "videoId": "https://player.vimeo.com/video/430981219"
    },
    {
      "slug": "nitsuj-module-10-practice-6-nk-106",
      "track": "bg2",
      "code": "nk-106",
      "module": null,
      "position": 18,
      "title": "Nitsuj Module 10 - Practice 6",
      "videoId": "https://player.vimeo.com/video/431008747"
    },
    {
      "slug": "nitsuj-module-10-practice-7-nk-107",
      "track": "bg2",
      "code": "nk-107",
      "module": null,
      "position": 19,
      "title": "Nitsuj Module 10 - Practice 7",
      "videoId": "https://player.vimeo.com/video/431090944"
    },
    {
      "slug": "nitsuj-module-11-practice-1-nk-111",
      "track": "bg2",
      "code": "nk-111",
      "module": null,
      "position": 20,
      "title": "Nitsuj Module 11 - Practice 1",
      "videoId": "https://player.vimeo.com/video/433092996"
    },
    {
      "slug": "nitsuj-module-11-practice-2-nk-112",
      "track": "bg2",
      "code": "nk-112",
      "module": null,
      "position": 21,
      "title": "Nitsuj Module 11 - Practice 2",
      "videoId": "https://player.vimeo.com/video/433119232"
    },
    {
      "slug": "nitsuj-module-11-practice-3-nk-113",
      "track": "bg2",
      "code": "nk-113",
      "module": null,
      "position": 22,
      "title": "Nitsuj Module 11 - Practice 3",
      "videoId": "https://player.vimeo.com/video/433668499"
    },
    {
      "slug": "nitsuj-module-11-practice-4-nk-114",
      "track": "bg2",
      "code": "nk-114",
      "module": null,
      "position": 23,
      "title": "Nitsuj Module 11 - Practice 4",
      "videoId": "https://player.vimeo.com/video/433718902"
    },
    {
      "slug": "nitsuj-module-11-practice-5-nk-115",
      "track": "bg2",
      "code": "nk-115",
      "module": null,
      "position": 24,
      "title": "Nitsuj Module 11 - Practice 5",
      "videoId": "https://player.vimeo.com/video/437431089"
    },
    {
      "slug": "nitsuj-module-12-practice-1-nk-121",
      "track": "bg2",
      "code": "nk-121",
      "module": null,
      "position": 25,
      "title": "Nitsuj Module 12 - Practice 1",
      "videoId": "https://player.vimeo.com/video/440484302"
    },
    {
      "slug": "nitsuj-module-12-practice-3-nk-123",
      "track": "bg2",
      "code": "nk-123",
      "module": null,
      "position": 26,
      "title": "Nitsuj Module 12 - Practice 3",
      "videoId": "https://player.vimeo.com/video/440609947"
    },
    {
      "slug": "nitsuj-module-12-practice-4-nk-124",
      "track": "bg2",
      "code": "nk-124",
      "module": null,
      "position": 27,
      "title": "Nitsuj Module 12 - Practice 4",
      "videoId": "https://player.vimeo.com/video/440632958"
    },
    {
      "slug": "nitsuj-module-13-practice-1-nj-131",
      "track": "bg2",
      "code": "nj-131",
      "module": null,
      "position": 28,
      "title": "Nitsuj Module 13 - Practice 1",
      "videoId": "https://player.vimeo.com/video/454490844"
    },
    {
      "slug": "nitsuj-module-13-practice-2-nj-132",
      "track": "bg2",
      "code": "nj-132",
      "module": null,
      "position": 29,
      "title": "Nitsuj Module 13 - Practice 2",
      "videoId": "https://player.vimeo.com/video/454768789"
    },
    {
      "slug": "nitsuj-module-13-practice-3-nj-133",
      "track": "bg2",
      "code": "nj-133",
      "module": null,
      "position": 30,
      "title": "Nitsuj Module 13 - Practice 3",
      "videoId": "https://player.vimeo.com/video/454856398"
    },
    {
      "slug": "nitsuj-module-13-practice-4-nj-134",
      "track": "bg2",
      "code": "nj-134",
      "module": null,
      "position": 31,
      "title": "Nitsuj Module 13 - Practice 4",
      "videoId": "https://player.vimeo.com/video/454911566"
    },
    {
      "slug": "the-stuck-3-4-chords-b2-801",
      "track": "bg2",
      "code": "b2-801",
      "module": 8,
      "position": 1,
      "title": "The Stuck 3&4 Chords",
      "videoId": "p5lJTSCUclo"
    },
    {
      "slug": "perfect-fast-changes-b2-802",
      "track": "bg2",
      "code": "b2-802",
      "module": 8,
      "position": 2,
      "title": "Perfect Fast Changes",
      "videoId": "xSFHgeJUuIs"
    },
    {
      "slug": "open-e-minor-pentatonic-scale-b2-803",
      "track": "bg2",
      "code": "b2-803",
      "module": 8,
      "position": 3,
      "title": "Open E Minor Pentatonic Scale",
      "videoId": "eEJpypexUDg"
    },
    {
      "slug": "muting-strings-deliberately-b2-804",
      "track": "bg2",
      "code": "b2-804",
      "module": 8,
      "position": 4,
      "title": "Muting Strings Deliberately",
      "videoId": "4SPgTAAiPw4"
    },
    {
      "slug": "all-down-8th-note-strumming-b2-805",
      "track": "bg2",
      "code": "b2-805",
      "module": 8,
      "position": 5,
      "title": "All Down 8th Note Strumming",
      "videoId": "ImPcqr6w6zM"
    },
    {
      "slug": "pick-manipulation-b2-806",
      "track": "bg2",
      "code": "b2-806",
      "module": 8,
      "position": 6,
      "title": "Pick Manipulation",
      "videoId": "XsLrZpdQHlw"
    },
    {
      "slug": "songs-for-module-8-b2-807",
      "track": "bg2",
      "code": "b2-807",
      "module": 8,
      "position": 7,
      "title": "Songs For Module 8",
      "videoId": "WMPpiwWq3Yg"
    },
    {
      "slug": "wish-you-were-here-riff-for-beginners-b2-808",
      "track": "bg2",
      "code": "b2-808",
      "module": 8,
      "position": 8,
      "title": "Wish You Were Here Riff For Beginners",
      "videoId": "yDY6y8llnA0"
    },
    {
      "slug": "notes-in-open-position-b2-809",
      "track": "bg2",
      "code": "b2-809",
      "module": 8,
      "position": 9,
      "title": "Notes In Open Position",
      "videoId": "Abrd0c92xRE"
    },
    {
      "slug": "module-8-practice-b2-810",
      "track": "bg2",
      "code": "b2-810",
      "module": 8,
      "position": 10,
      "title": "Module 8 Practice",
      "videoId": "YnHo_L5d9YQ"
    },
    {
      "slug": "the-f-chord-b2-901",
      "track": "bg2",
      "code": "b2-901",
      "module": 9,
      "position": 1,
      "title": "The F Chord",
      "videoId": "4cR1sa1_d_8"
    },
    {
      "slug": "f-chord-cheats-b2-902",
      "track": "bg2",
      "code": "b2-902",
      "module": 9,
      "position": 2,
      "title": "F Chord Cheats",
      "videoId": "DcIXL7IU7Ko"
    },
    {
      "slug": "all-stop-mute-b2-903",
      "track": "bg2",
      "code": "b2-903",
      "module": 9,
      "position": 3,
      "title": "All Stop Mute",
      "videoId": "Xhg6xXD8lR8"
    },
    {
      "slug": "your-chord-book-b2-904",
      "track": "bg2",
      "code": "b2-904",
      "module": 9,
      "position": 4,
      "title": "YOUR Chord Book",
      "videoId": "nkn7i3shkKk"
    },
    {
      "slug": "c-major-scale-b2-905",
      "track": "bg2",
      "code": "b2-905",
      "module": 9,
      "position": 5,
      "title": "C Major Scale",
      "videoId": "i4zGDoRvn5o"
    },
    {
      "slug": "ups-to-the-all-down-16ths-b2-906",
      "track": "bg2",
      "code": "b2-906",
      "module": 9,
      "position": 6,
      "title": "Ups To The All Down (16ths)",
      "videoId": "NEVXie3LRaU"
    },
    {
      "slug": "pinky-workout-b2-907",
      "track": "bg2",
      "code": "b2-907",
      "module": 9,
      "position": 7,
      "title": "Pinky Workout",
      "videoId": "xWAgPIQhNg0"
    },
    {
      "slug": "californication-riff-b2-908",
      "track": "bg2",
      "code": "b2-908",
      "module": 9,
      "position": 8,
      "title": "Californication Riff",
      "videoId": "emFaTjKbBIQ"
    },
    {
      "slug": "songs-for-module-9-b2-909",
      "track": "bg2",
      "code": "b2-909",
      "module": 9,
      "position": 9,
      "title": "Songs For Module 9",
      "videoId": "dmqsX8tQRHY"
    },
    {
      "slug": "chords-in-keys-b2-910",
      "track": "bg2",
      "code": "b2-910",
      "module": 9,
      "position": 10,
      "title": "Chords In Keys",
      "videoId": "q_0X6b_MFGw"
    },
    {
      "slug": "module-9-practice-schedule-b2-911",
      "track": "bg2",
      "code": "b2-911",
      "module": 9,
      "position": 11,
      "title": "Module 9 Practice Schedule",
      "videoId": "8sxiIhOXQiQ"
    },
    {
      "slug": "weak-finger-g-bg-1001",
      "track": "bg2",
      "code": "bg-1001",
      "module": 10,
      "position": 1,
      "title": "Weak Finger G",
      "videoId": "AWA5C2MCu2Q"
    },
    {
      "slug": "first-finger-a-chord-bg-1002",
      "track": "bg2",
      "code": "bg-1002",
      "module": 10,
      "position": 2,
      "title": "First Finger A Chord",
      "videoId": "NBWr0BB2Fm8"
    },
    {
      "slug": "f-chord-changes-bg-1003",
      "track": "bg2",
      "code": "bg-1003",
      "module": 10,
      "position": 3,
      "title": "F Chord Changes",
      "videoId": "ryTg1nZ8_PQ"
    },
    {
      "slug": "feeling-the-frets-bg-1004",
      "track": "bg2",
      "code": "bg-1004",
      "module": 10,
      "position": 4,
      "title": "Feeling The Frets",
      "videoId": "1OR8TEVWjc0"
    },
    {
      "slug": "alternate-picking-c-major-bg-1005",
      "track": "bg2",
      "code": "bg-1005",
      "module": 10,
      "position": 5,
      "title": "Alternate Picking C Major",
      "videoId": "JcFgiS6KmHQ"
    },
    {
      "slug": "major-scale-improvisation-bg-1006",
      "track": "bg2",
      "code": "bg-1006",
      "module": 10,
      "position": 6,
      "title": "Major Scale Improvisation",
      "videoId": "754To3ugAx8"
    },
    {
      "slug": "the-rhythm-push-bg-1007",
      "track": "bg2",
      "code": "bg-1007",
      "module": 10,
      "position": 7,
      "title": "The Rhythm Push",
      "videoId": "Gv-W4ZIuxe0"
    },
    {
      "slug": "beginner-hammer-ons-bg-1008",
      "track": "bg2",
      "code": "bg-1008",
      "module": 10,
      "position": 8,
      "title": "Beginner Hammer-Ons",
      "videoId": "7hDdZAjKBjY"
    },
    {
      "slug": "la-bamba-riff-bg-1009",
      "track": "bg2",
      "code": "bg-1009",
      "module": 10,
      "position": 9,
      "title": "La Bamba Riff",
      "videoId": "o-SdTXIAvTE"
    },
    {
      "slug": "5-common-chord-progressions-bg-1011",
      "track": "bg2",
      "code": "bg-1011",
      "module": 10,
      "position": 10,
      "title": "5 Common Chord Progressions",
      "videoId": "ThwuNjbJB00"
    },
    {
      "slug": "songs-for-module-10-bg-1010",
      "track": "bg2",
      "code": "bg-1010",
      "module": 10,
      "position": 11,
      "title": "Songs For Module 10",
      "videoId": "OYrICfeRqHc"
    },
    {
      "slug": "module-10-practice-schedule-bg-1012",
      "track": "bg2",
      "code": "bg-1012",
      "module": 10,
      "position": 12,
      "title": "Module 10 Practice Schedule",
      "videoId": "yNUnyuSJLCs"
    },
    {
      "slug": "chord-freedom-bg-1101",
      "track": "bg2",
      "code": "bg-1101",
      "module": 11,
      "position": 1,
      "title": "Chord Freedom",
      "videoId": "heaI1aGdYCg"
    },
    {
      "slug": "beginner-sus-chords-bg-1102",
      "track": "bg2",
      "code": "bg-1102",
      "module": 11,
      "position": 2,
      "title": "Beginner Sus Chords",
      "videoId": "otjuDwSMRjk"
    },
    {
      "slug": "shifting-the-f-bg-1103",
      "track": "bg2",
      "code": "bg-1103",
      "module": 11,
      "position": 3,
      "title": "Shifting The F",
      "videoId": "WyYuDpQ993c"
    },
    {
      "slug": "re-active-listening-bg-1104",
      "track": "bg2",
      "code": "bg-1104",
      "module": 11,
      "position": 4,
      "title": "Re-Active Listening ™",
      "videoId": "OkTBizvNWoI"
    },
    {
      "slug": "introduction-to-fingerstyle-guitar-bg-1105",
      "track": "bg2",
      "code": "bg-1105",
      "module": 11,
      "position": 5,
      "title": "Introduction to Fingerstyle Guitar",
      "videoId": "2WB8otOcz78"
    },
    {
      "slug": "happy-birthday-finger-style-bg-1106",
      "track": "bg2",
      "code": "bg-1106",
      "module": 11,
      "position": 6,
      "title": "Happy Birthday Finger Style",
      "videoId": "P2Y4n9H55wI"
    },
    {
      "slug": "songs-for-module-11-bg-1107",
      "track": "bg2",
      "code": "bg-1107",
      "module": 11,
      "position": 7,
      "title": "Songs for Module 11",
      "videoId": "Df8c9ZFzhFI"
    },
    {
      "slug": "introduction-to-dice-songwriting-bg-1108",
      "track": "bg2",
      "code": "bg-1108",
      "module": 11,
      "position": 8,
      "title": "Introduction To Dice Songwriting",
      "videoId": "6ZSt-6D9wVo"
    },
    {
      "slug": "module-11-practice-bg-1109",
      "track": "bg2",
      "code": "bg-1109",
      "module": 11,
      "position": 9,
      "title": "Module 11 Practice",
      "videoId": "efWoqoxjEkc"
    },
    {
      "slug": "power-chords-bg-1201",
      "track": "bg2",
      "code": "bg-1201",
      "module": 12,
      "position": 1,
      "title": "Power Chords",
      "videoId": "ZBYoI7e3v5Y"
    },
    {
      "slug": "the-a-minor-pentatonic-bg-1202",
      "track": "bg2",
      "code": "bg-1202",
      "module": 12,
      "position": 2,
      "title": "The A Minor Pentatonic",
      "videoId": "EILFkSGNkdA"
    },
    {
      "slug": "palm-muting-bg-1203",
      "track": "bg2",
      "code": "bg-1203",
      "module": 12,
      "position": 3,
      "title": "Palm Muting",
      "videoId": "5H7Q6dSxuQc"
    },
    {
      "slug": "understanding-distortion-bg-1204",
      "track": "bg2",
      "code": "bg-1204",
      "module": 12,
      "position": 4,
      "title": "Understanding Distortion",
      "videoId": "_ZxZfbkW86M"
    },
    {
      "slug": "enter-sandman-bg-1205",
      "track": "bg2",
      "code": "bg-1205",
      "module": 12,
      "position": 5,
      "title": "Enter Sandman",
      "videoId": "oIEyQK7McGk"
    },
    {
      "slug": "writing-riffs-bg-1206",
      "track": "bg2",
      "code": "bg-1206",
      "module": 12,
      "position": 6,
      "title": "Writing Riffs",
      "videoId": "r7EZXSUQTsw"
    },
    {
      "slug": "awesome-power-chord-songs-bg-1207",
      "track": "bg2",
      "code": "bg-1207",
      "module": 12,
      "position": 7,
      "title": "Awesome Power Chord Songs",
      "videoId": "Nddo7t8TOO0"
    },
    {
      "slug": "module-12-practice-schedule-bg-1208",
      "track": "bg2",
      "code": "bg-1208",
      "module": 12,
      "position": 8,
      "title": "Module 12 Practice Schedule",
      "videoId": "lyVkToSxXyI"
    },
    {
      "slug": "open-7th-chords-bg-1301",
      "track": "bg2",
      "code": "bg-1301",
      "module": 13,
      "position": 1,
      "title": "Open 7th Chords",
      "videoId": "JBUKxR_y0nA"
    },
    {
      "slug": "shuffle-grooves-strumming-bg-1302",
      "track": "bg2",
      "code": "bg-1302",
      "module": 13,
      "position": 2,
      "title": "Shuffle Grooves & Strumming",
      "videoId": "aMygcs5teLM"
    },
    {
      "slug": "12-bar-blues-progressions-bg-1303",
      "track": "bg2",
      "code": "bg-1303",
      "module": 13,
      "position": 3,
      "title": "12 Bar Blues Progressions",
      "videoId": "rLm99QI8eWs"
    },
    {
      "slug": "beginner-blues-solo-bg-1304",
      "track": "bg2",
      "code": "bg-1304",
      "module": 13,
      "position": 4,
      "title": "Beginner Blues Solo ",
      "videoId": "6iLluqLwRAA"
    },
    {
      "slug": "easy-blues-improvisation-on-guitar-bg-1305",
      "track": "bg2",
      "code": "bg-1305",
      "module": 13,
      "position": 5,
      "title": "Easy Blues Improvisation on Guitar",
      "videoId": "us8J0Ex6SiM"
    },
    {
      "slug": "12-bar-shuffle-riff-bg-1306",
      "track": "bg2",
      "code": "bg-1306",
      "module": 13,
      "position": 6,
      "title": "12 Bar Shuffle Riff",
      "videoId": "xWexaS61NwY"
    },
    {
      "slug": "blues-songs-for-beginners-bg-1307",
      "track": "bg2",
      "code": "bg-1307",
      "module": 13,
      "position": 7,
      "title": "Blues Songs For Beginners",
      "videoId": "aE3jY5TwcBg"
    },
    {
      "slug": "module-13-practice-bg-1308",
      "track": "bg2",
      "code": "bg-1308",
      "module": 13,
      "position": 8,
      "title": "Module 13 Practice",
      "videoId": "U_bE9uA4HX4"
    },
    {
      "slug": "essential-slash-chords-bg-1401",
      "track": "bg2",
      "code": "bg-1401",
      "module": 14,
      "position": 1,
      "title": "Essential Slash Chords",
      "videoId": "t4MTCMslUXQ"
    },
    {
      "slug": "playing-without-looking-bg-1402",
      "track": "bg2",
      "code": "bg-1402",
      "module": 14,
      "position": 2,
      "title": "Playing Without Looking",
      "videoId": "BUWEyXX7OSU"
    },
    {
      "slug": "thumb-muting-bg-1403",
      "track": "bg2",
      "code": "bg-1403",
      "module": 14,
      "position": 3,
      "title": "Thumb Muting",
      "videoId": "Wp9X4XFIHR4"
    },
    {
      "slug": "jamming-for-beginners-bg-1404",
      "track": "bg2",
      "code": "bg-1404",
      "module": 14,
      "position": 4,
      "title": "Jamming For Beginners",
      "videoId": "QC87K-09Kqk"
    },
    {
      "slug": "the-backbeat-hit-bg-1405",
      "track": "bg2",
      "code": "bg-1405",
      "module": 14,
      "position": 5,
      "title": "The Backbeat Hit",
      "videoId": "MP292DdVOKs"
    },
    {
      "slug": "developing-repertoire-bg-1406",
      "track": "bg2",
      "code": "bg-1406",
      "module": 14,
      "position": 6,
      "title": "Developing repertoire",
      "videoId": "0X99ZZhdsQY"
    },
    {
      "slug": "stand-up-bg-1407",
      "track": "bg2",
      "code": "bg-1407",
      "module": 14,
      "position": 7,
      "title": "Stand Up",
      "videoId": "KjuF-sIK248"
    },
    {
      "slug": "home-recording-bg-1408",
      "track": "bg2",
      "code": "bg-1408",
      "module": 14,
      "position": 8,
      "title": "Home Recording",
      "videoId": "N6cfhZe5c1U"
    },
    {
      "slug": "module-14-practice-bg-1410",
      "track": "bg2",
      "code": "bg-1410",
      "module": 14,
      "position": 9,
      "title": "Module 14 Practice",
      "videoId": "oubvPZoFYNc"
    },
    {
      "slug": "rut-busting-consolidation-bg-1411",
      "track": "bg2",
      "code": "bg-1411",
      "module": 14,
      "position": 10,
      "title": "Rut Busting & Consolidation",
      "videoId": "79VHas3PFco"
    },
    {
      "slug": "the-8-essential-beginner-chords-ch-110",
      "track": "cho",
      "code": "ch-110",
      "module": null,
      "position": 1,
      "title": "The 8 Essential Beginner Chords"
    },
    {
      "slug": "open-7th-chords-ch-210",
      "track": "cho",
      "code": "ch-210",
      "module": null,
      "position": 2,
      "title": "Open 7th chords"
    },
    {
      "slug": "the-f-chord-ch-310",
      "track": "cho",
      "code": "ch-310",
      "module": null,
      "position": 3,
      "title": "The F Chord"
    },
    {
      "slug": "open-suspended-chords-ch-370",
      "track": "cho",
      "code": "ch-370",
      "module": null,
      "position": 4,
      "title": "Open Suspended Chords"
    },
    {
      "slug": "power-chords-ch-380",
      "track": "cho",
      "code": "ch-380",
      "module": null,
      "position": 5,
      "title": "Power Chords"
    },
    {
      "slug": "open-slash-chords-ch-390",
      "track": "cho",
      "code": "ch-390",
      "module": null,
      "position": 6,
      "title": "Open Slash Chords"
    },
    {
      "slug": "lush-acoustic-chords-w-drone-strings-1-ca-001",
      "track": "cho",
      "code": "ca-001",
      "module": null,
      "position": 1,
      "title": "Lush Acoustic Chords w Drone Strings 1",
      "videoId": "bFE_OHUdVhE"
    },
    {
      "slug": "12-awful-stretchy-guitar-chords-ca-002",
      "track": "cho",
      "code": "ca-002",
      "module": null,
      "position": 2,
      "title": "12 Awful Stretchy Guitar Chords",
      "videoId": "T91kR2d9GPk"
    },
    {
      "slug": "caged-logic-ch-900",
      "track": "cho",
      "code": "ch-900",
      "module": null,
      "position": 1,
      "title": "CAGED Logic",
      "videoId": "HcvirpUyRWw"
    },
    {
      "slug": "the-caged-system-introduction-tb-031",
      "track": "cho",
      "code": "tb-031",
      "module": null,
      "position": 2,
      "title": "The CAGED System Introduction",
      "videoId": "7MbwbWSeZjc"
    },
    {
      "slug": "the-caged-system-e-shape-tb-032",
      "track": "cho",
      "code": "tb-032",
      "module": null,
      "position": 3,
      "title": "The CAGED System E Shape"
    },
    {
      "slug": "the-caged-system-d-shape-tb-033",
      "track": "cho",
      "code": "tb-033",
      "module": null,
      "position": 4,
      "title": "The CAGED System D Shape"
    },
    {
      "slug": "the-caged-system-c-shape-tb-034",
      "track": "cho",
      "code": "tb-034",
      "module": null,
      "position": 5,
      "title": "The CAGED System C Shape"
    },
    {
      "slug": "the-caged-system-a-shape-tb-035",
      "track": "cho",
      "code": "tb-035",
      "module": null,
      "position": 6,
      "title": "The CAGED System A Shape"
    },
    {
      "slug": "the-caged-system-g-shape-tb-036",
      "track": "cho",
      "code": "tb-036",
      "module": null,
      "position": 7,
      "title": "The CAGED System G Shape"
    },
    {
      "slug": "jimi-hendrix-style-how-to-use-your-thumb-to-play-the-bass-notes-of-chords-ch-850",
      "track": "cho",
      "code": "ch-850",
      "module": null,
      "position": 1,
      "title": "Jimi Hendrix Style: How to Use Your Thumb to Play the Bass Notes of Chords",
      "videoId": "OYne3pVyXzM"
    },
    {
      "slug": "triad-chords-1-3-ch-008",
      "track": "cho",
      "code": "ch-008",
      "module": null,
      "position": 1,
      "title": "Triad Chords [1/3]",
      "videoId": "BvD1yoWfis4"
    },
    {
      "slug": "triad-chords-2-3-ch-008b",
      "track": "cho",
      "code": "ch-008b",
      "module": null,
      "position": 2,
      "title": "Triad Chords [2/3]",
      "videoId": "HG9eWe2JIv8"
    },
    {
      "slug": "triad-chords-3-3-ch-008c",
      "track": "cho",
      "code": "ch-008c",
      "module": null,
      "position": 3,
      "title": "Triad Chords [3/3]",
      "videoId": "cIGQGc7nJfg"
    },
    {
      "slug": "6-guitar-areas-you-should-practice-bg-1501",
      "track": "bg3",
      "code": "bg-1501",
      "module": 15,
      "position": 1,
      "title": "6 Guitar Areas You Should Practice",
      "videoId": "Q3HC7gUTkNc"
    },
    {
      "slug": "d-chord-shape-explorer-bg-1502",
      "track": "bg3",
      "code": "bg-1502",
      "module": 15,
      "position": 2,
      "title": "D Chord Shape Explorer",
      "videoId": "xKg3N7NGqGk"
    },
    {
      "slug": "play-better-guitar-the-finger-gym-exercise-bg-1503",
      "track": "bg3",
      "code": "bg-1503",
      "module": 15,
      "position": 3,
      "title": "Play Better Guitar: The Finger Gym Exercise",
      "videoId": "jFHF-U91jow"
    },
    {
      "slug": "how-to-link-guitar-chords-using-scales-bg-1504",
      "track": "bg3",
      "code": "bg-1504",
      "module": 15,
      "position": 4,
      "title": "How to Link Guitar Chords using Scales ",
      "videoId": "tP9CmjQMpSQ"
    },
    {
      "slug": "a-capo-for-two-jamming-for-beginners-bg-1505",
      "track": "bg3",
      "code": "bg-1505",
      "module": 15,
      "position": 5,
      "title": "A Capo For Two: Jamming for Beginners",
      "videoId": "bWelpo7z4AM"
    },
    {
      "slug": "mindful-listening-for-guitar-players-bg-1506",
      "track": "bg3",
      "code": "bg-1506",
      "module": 15,
      "position": 6,
      "title": "Mindful Listening for Guitar Players",
      "videoId": "AM8JjUwhlf0"
    },
    {
      "slug": "great-guitar-tone-starts-here-bg-1507",
      "track": "bg3",
      "code": "bg-1507",
      "module": 15,
      "position": 7,
      "title": "Great Guitar Tone Starts Here!",
      "videoId": "th4HE45_SEs"
    },
    {
      "slug": "4-easy-steps-to-transcribing-songs-for-beginners-bg-1508",
      "track": "bg3",
      "code": "bg-1508",
      "module": 15,
      "position": 8,
      "title": "4 Easy Steps to Transcribing Songs (for beginners!)",
      "videoId": "bCtY6Nv7E0g"
    },
    {
      "slug": "module-15-practice-routine-bg-1509",
      "track": "bg3",
      "code": "bg-1509",
      "module": 15,
      "position": 9,
      "title": "Module 15 Practice Routine",
      "videoId": "Rl1edOcrNvs"
    },
    {
      "slug": "supercharge-your-guitar-practice-with-timeboxing-bg-001",
      "track": "bg3",
      "code": "bg-001",
      "module": 16,
      "position": 1,
      "title": "Supercharge Your Guitar Practice with Timeboxing!",
      "videoId": "_0ICSMeRq_E"
    },
    {
      "slug": "how-to-play-easy-chord-shapes-up-the-neck-bg-1602",
      "track": "bg3",
      "code": "bg-1602",
      "module": 16,
      "position": 2,
      "title": "How to Play Easy Chord Shapes Up The Neck",
      "videoId": "x55gAAdqOLk"
    },
    {
      "slug": "rolling-chords-to-spice-up-your-fingerstyle-bg-1603",
      "track": "bg3",
      "code": "bg-1603",
      "module": 16,
      "position": 3,
      "title": "Rolling Chords to Spice Up Your Fingerstyle",
      "videoId": "hjX8PAtnEkU"
    },
    {
      "slug": "how-to-play-greensleeves-on-the-guitar-bg-1604",
      "track": "bg3",
      "code": "bg-1604",
      "module": 16,
      "position": 4,
      "title": "How to Play Greensleeves on the Guitar",
      "videoId": "x-6YrPi6oKg"
    },
    {
      "slug": "how-to-play-a-melody-on-guitar-bg-1605",
      "track": "bg3",
      "code": "bg-1605",
      "module": 16,
      "position": 5,
      "title": "How to Play a Melody on Guitar",
      "videoId": "dvhwxqDM_70"
    },
    {
      "slug": "flexing-time-the-falling-leaf-bg-1606",
      "track": "bg3",
      "code": "bg-1606",
      "module": 16,
      "position": 6,
      "title": "Flexing Time: The Falling Leaf",
      "videoId": "EQp5hluqF7I"
    },
    {
      "slug": "learn-your-guitar-amp-settings-bg-1607",
      "track": "bg3",
      "code": "bg-1607",
      "module": 16,
      "position": 7,
      "title": "Learn Your Guitar Amp & Settings",
      "videoId": "MbKqz7oCDYU"
    },
    {
      "slug": "module-16-practice-routine-bg-1608",
      "track": "bg3",
      "code": "bg-1608",
      "module": 16,
      "position": 8,
      "title": "Module 16 Practice Routine",
      "videoId": "U9Ujg5J7ypQ"
    },
    {
      "slug": "goals-destinations-bg-1701",
      "track": "bg3",
      "code": "bg-1701",
      "module": 17,
      "position": 1,
      "title": "Goals & Destinations",
      "videoId": "Tx_O4M-h9j8"
    },
    {
      "slug": "c-chord-shape-explorer-bg-1702",
      "track": "bg3",
      "code": "bg-1702",
      "module": 17,
      "position": 2,
      "title": "C Chord Shape Explorer",
      "videoId": "im38gJcca70"
    },
    {
      "slug": "how-to-pick-individual-strings-while-strumming-bg-1703",
      "track": "bg3",
      "code": "bg-1703",
      "module": 17,
      "position": 3,
      "title": "How to Pick Individual Strings While Strumming",
      "videoId": "2hXBMXrdX0k"
    },
    {
      "slug": "how-to-thumb-finger-strums-bg1704",
      "track": "bg3",
      "code": "bg1704",
      "module": 17,
      "position": 4,
      "title": "How To: Thumb & Finger Strums",
      "videoId": "nUnQgMs4k-0"
    },
    {
      "slug": "how-to-use-easy-triads-on-guitar-bg-1705",
      "track": "bg3",
      "code": "bg-1705",
      "module": 17,
      "position": 5,
      "title": "How to Use Easy Triads on Guitar",
      "videoId": "U9UKn6ycg4s"
    },
    {
      "slug": "meet-the-musician-in-you-bg-1706",
      "track": "bg3",
      "code": "bg-1706",
      "module": 17,
      "position": 6,
      "title": "Meet The Musician In You!",
      "videoId": "slGPJSlzHmg"
    },
    {
      "slug": "your-ultimate-guide-to-reverb-bg-1707",
      "track": "bg3",
      "code": "bg-1707",
      "module": 17,
      "position": 7,
      "title": "Your Ultimate Guide to Reverb",
      "videoId": "Gt7jdWnvc9I"
    },
    {
      "slug": "transcribing-easy-riffs-bg-1708",
      "track": "bg3",
      "code": "bg-1708",
      "module": 17,
      "position": 8,
      "title": "Transcribing Easy Riffs",
      "videoId": "aTDzh6ZyZbU"
    },
    {
      "slug": "module-17-practice-routine-bg-1709",
      "track": "bg3",
      "code": "bg-1709",
      "module": 17,
      "position": 9,
      "title": "Module 17 Practice Routine",
      "videoId": "wUYn9BJ3RVU"
    },
    {
      "slug": "perfectly-starts-slowly-bg-1801",
      "track": "bg3",
      "code": "bg-1801",
      "module": 18,
      "position": 1,
      "title": "Perfectly Starts Slowly",
      "videoId": "prEiA2oVzik"
    },
    {
      "slug": "open-tuning-basics-bg-1802",
      "track": "bg3",
      "code": "bg-1802",
      "module": 18,
      "position": 2,
      "title": "Open Tuning Basics",
      "videoId": "ixeFsasPjcI"
    },
    {
      "slug": "legato-pentatonics-bg-1803",
      "track": "bg3",
      "code": "bg-1803",
      "module": 18,
      "position": 3,
      "title": "Legato Pentatonics",
      "videoId": "KgOhkxswQKo"
    },
    {
      "slug": "solo-blues-1-lick-in-riff-bg1804",
      "track": "bg3",
      "code": "bg1804",
      "module": 18,
      "position": 4,
      "title": "Solo Blues 1 Lick-in' Riff",
      "videoId": "I8_XDGnUCHw"
    },
    {
      "slug": "triad-chips-basics-bg-1805",
      "track": "bg3",
      "code": "bg-1805",
      "module": 18,
      "position": 5,
      "title": "Triad Chips Basics",
      "videoId": "MhIZ5IxaUhA"
    },
    {
      "slug": "neuroplasticity-to-learn-guitar-faster-bg-1806",
      "track": "bg3",
      "code": "bg-1806",
      "module": 18,
      "position": 6,
      "title": "Neuroplasticity to Learn Guitar Faster",
      "videoId": "1xY1VS5-rqQ"
    },
    {
      "slug": "transcribing-open-chords-bg-1808",
      "track": "bg3",
      "code": "bg-1808",
      "module": 18,
      "position": 7,
      "title": "Transcribing Open Chords",
      "videoId": "hGQ8QvEknhE"
    },
    {
      "slug": "module-18-practice-routine-bg-1809",
      "track": "bg3",
      "code": "bg-1809",
      "module": 18,
      "position": 8,
      "title": "Module 18 Practice Routine",
      "videoId": "UdHG6Jl8qIk"
    },
    {
      "slug": "3-types-of-songs-you-should-practice-pc-001",
      "track": "bg3",
      "code": "pc-001",
      "module": 19,
      "position": 1,
      "title": "3 Types of Songs You Should Practice",
      "videoId": "X3EbRT-ikPw"
    },
    {
      "slug": "g-chord-shape-explorer-bg-1902",
      "track": "bg3",
      "code": "bg-1902",
      "module": 19,
      "position": 2,
      "title": "G Chord Shape Explorer",
      "videoId": "DDG00QZjQjw"
    },
    {
      "slug": "learning-to-sing-bg-1903",
      "track": "bg3",
      "code": "bg-1903",
      "module": 19,
      "position": 3,
      "title": "Learning to Sing",
      "videoId": "k4w3tvNrvuA"
    },
    {
      "slug": "4-4-fingerstyle-patterns-bg-1904",
      "track": "bg3",
      "code": "bg-1904",
      "module": 19,
      "position": 4,
      "title": "4:4 Fingerstyle Patterns",
      "videoId": "jF0RduFSyHg"
    },
    {
      "slug": "guitar-pro-experiments-bg-1905",
      "track": "bg3",
      "code": "bg-1905",
      "module": 19,
      "position": 5,
      "title": "Guitar Pro Experiments",
      "videoId": "vu40aw1CwBQ"
    },
    {
      "slug": "transcribing-power-chords-be-a-detective-bg-1908",
      "track": "bg3",
      "code": "bg-1908",
      "module": 19,
      "position": 6,
      "title": "Transcribing Power Chords: Be a Detective!",
      "videoId": "2lc-Ohp9T0A"
    },
    {
      "slug": "module-19-practice-routine-bg-1909",
      "track": "bg3",
      "code": "bg-1909",
      "module": 19,
      "position": 7,
      "title": "Module 19 Practice Routine",
      "videoId": "H0_58h0HeIg"
    },
    {
      "slug": "the-spacing-effect-bg-2001",
      "track": "bg3",
      "code": "bg-2001",
      "module": 20,
      "position": 1,
      "title": "The Spacing Effect",
      "videoId": "2gQyogNiQSE"
    },
    {
      "slug": "the-lifted-barre-trick-bg-2002",
      "track": "bg3",
      "code": "bg-2002",
      "module": 20,
      "position": 2,
      "title": "The Lifted Barre Trick",
      "videoId": "rm3Vp2GHDZ4"
    },
    {
      "slug": "singing-playing-at-the-same-time-bg-2003",
      "track": "bg3",
      "code": "bg-2003",
      "module": 20,
      "position": 3,
      "title": "Singing & Playing At The Same Time",
      "videoId": "RLYJW6B53wc"
    },
    {
      "slug": "chords-in-keys-super-easy-bg-2004",
      "track": "bg3",
      "code": "bg-2004",
      "module": 20,
      "position": 4,
      "title": "Chords In Keys (super easy!)",
      "videoId": "6ojIRwpz1Rw"
    },
    {
      "slug": "how-to-co-write-a-song-bg-2005",
      "track": "bg3",
      "code": "bg-2005",
      "module": 20,
      "position": 5,
      "title": "How to co-write a song",
      "videoId": "sQBTFxIPeSc"
    },
    {
      "slug": "record-yourself-production-basics-bg-2010",
      "track": "bg3",
      "code": "bg-2010",
      "module": 20,
      "position": 6,
      "title": "Record Yourself & Production Basics",
      "videoId": "tV9lLqj84PE"
    },
    {
      "slug": "transcribing-not-so-easy-riffs-bg-2008",
      "track": "bg3",
      "code": "bg-2008",
      "module": 20,
      "position": 7,
      "title": "Transcribing (Not So Easy) Riffs",
      "videoId": "TbscFMtw5wg"
    },
    {
      "slug": "module-20-practice-routine-bg-2009",
      "track": "bg3",
      "code": "bg-2009",
      "module": 20,
      "position": 8,
      "title": "Module 20 Practice Routine",
      "videoId": "jy1gev4B2W4"
    },
    {
      "slug": "the-objective-observer-bg-2100",
      "track": "bg3",
      "code": "bg-2100",
      "module": 21,
      "position": 1,
      "title": "The Objective Observer",
      "videoId": "u-MVl9uNFrE"
    },
    {
      "slug": "a-chord-shape-explorer-bg-2102",
      "track": "bg3",
      "code": "bg-2102",
      "module": 21,
      "position": 2,
      "title": "A Chord Shape Explorer",
      "videoId": "-N5SpjdRGKM"
    },
    {
      "slug": "introduction-to-vibrato-techniques-bg-2103",
      "track": "bg3",
      "code": "bg-2103",
      "module": 21,
      "position": 3,
      "title": "Introduction to Vibrato Techniques",
      "videoId": "i9yDenSMpJk"
    },
    {
      "slug": "framing-the-double-strumming-technique-bg-2104",
      "track": "bg3",
      "code": "bg-2104",
      "module": 21,
      "position": 4,
      "title": "Framing: The Double Strumming Technique",
      "videoId": "JfwKPb1zusw"
    },
    {
      "slug": "feeling-stuck-here-are-my-top-10-rutbusters-bg-2106",
      "track": "bg3",
      "code": "bg-2106",
      "module": 21,
      "position": 5,
      "title": "Feeling Stuck? Here Are My Top 10 Rutbusters!",
      "videoId": "NumkX1hVXZU"
    },
    {
      "slug": "transcribing-what-about-the-guitar-capo-bg-2101",
      "track": "bg3",
      "code": "bg-2101",
      "module": 21,
      "position": 6,
      "title": "Transcribing: What about the guitar capo?",
      "videoId": "UMxbaKNzPtM"
    },
    {
      "slug": "module-21-practice-routine-bg-2109",
      "track": "bg3",
      "code": "bg-2109",
      "module": 21,
      "position": 7,
      "title": "Module 21 Practice Routine",
      "videoId": "40IjAq6oR6c"
    },
    {
      "slug": "bridging-beginner-to-intermediate-practice-routines-bg-2201",
      "track": "bg3",
      "code": "bg-2201",
      "module": 22,
      "position": 1,
      "title": "Bridging Beginner to Intermediate Practice Routines",
      "videoId": "TWbJMW0L_GA"
    },
    {
      "slug": "e-chord-shape-explorer-bg-2302",
      "track": "bg3",
      "code": "bg-2302",
      "module": 22,
      "position": 2,
      "title": "E Chord Shape Explorer",
      "videoId": "XSHk-xMd8wE"
    },
    {
      "slug": "transcribing-difficult-riffs-bg-2307",
      "track": "bg3",
      "code": "bg-2307",
      "module": 22,
      "position": 3,
      "title": "Transcribing Difficult Riffs",
      "videoId": "R21FuxLS7cI"
    },
    {
      "slug": "easy-barre-chords-for-beginners-bg-2303",
      "track": "bg3",
      "code": "bg-2303",
      "module": 22,
      "position": 4,
      "title": "Easy Barre Chords For Beginners",
      "videoId": "ZYbxYoG6Mo0"
    },
    {
      "slug": "module-22-practice-routine-bg-2209",
      "track": "bg3",
      "code": "bg-2209",
      "module": 22,
      "position": 5,
      "title": "Module 22 Practice Routine",
      "videoId": "jzVIJVGI_Y0"
    },
    {
      "slug": "master-your-major-scales-intro-dm-000",
      "track": "dwn",
      "code": "dm-000",
      "module": null,
      "position": 1,
      "title": "Master Your Major Scales: Intro",
      "videoId": "https://player.vimeo.com/video/405364490"
    },
    {
      "slug": "mms-lesson-1-dm-001",
      "track": "dwn",
      "code": "dm-001",
      "module": null,
      "position": 2,
      "title": "MMS Lesson 1",
      "videoId": "https://player.vimeo.com/video/405371088"
    },
    {
      "slug": "mms-lesson-2-dm-002",
      "track": "dwn",
      "code": "dm-002",
      "module": null,
      "position": 3,
      "title": "MMS Lesson 2",
      "videoId": "https://player.vimeo.com/video/405376190"
    },
    {
      "slug": "mms-lesson-3-dm-003",
      "track": "dwn",
      "code": "dm-003",
      "module": null,
      "position": 4,
      "title": "MMS Lesson 3",
      "videoId": "https://player.vimeo.com/video/405390741"
    },
    {
      "slug": "mms-lesson-4-dm-004",
      "track": "dwn",
      "code": "dm-004",
      "module": null,
      "position": 5,
      "title": "MMS Lesson 4",
      "videoId": "https://player.vimeo.com/video/405447607"
    },
    {
      "slug": "mms-lesson-5-dm-005",
      "track": "dwn",
      "code": "dm-005",
      "module": null,
      "position": 6,
      "title": "MMS Lesson 5",
      "videoId": "https://player.vimeo.com/video/405475100"
    },
    {
      "slug": "mms-lesson-6-dm-006",
      "track": "dwn",
      "code": "dm-006",
      "module": null,
      "position": 7,
      "title": "MMS Lesson 6",
      "videoId": "https://player.vimeo.com/video/405484119"
    },
    {
      "slug": "mms-lesson-7-dm-007",
      "track": "dwn",
      "code": "dm-007",
      "module": null,
      "position": 8,
      "title": "MMS Lesson 7",
      "videoId": "https://player.vimeo.com/video/405510477"
    },
    {
      "slug": "mms-lesson-8-dm-008",
      "track": "dwn",
      "code": "dm-008",
      "module": null,
      "position": 9,
      "title": "MMS Lesson 8",
      "videoId": "https://player.vimeo.com/video/405536473"
    },
    {
      "slug": "mms-lesson-9-dm-009",
      "track": "dwn",
      "code": "dm-009",
      "module": null,
      "position": 10,
      "title": "MMS Lesson 9",
      "videoId": "https://player.vimeo.com/video/405544671"
    },
    {
      "slug": "mms-lesson-10-dm-010",
      "track": "dwn",
      "code": "dm-010",
      "module": null,
      "position": 11,
      "title": "MMS Lesson 10",
      "videoId": "https://player.vimeo.com/video/405614947"
    },
    {
      "slug": "the-blues-language-bl-401",
      "track": "if4",
      "code": "bl-401",
      "module": 1,
      "position": 1,
      "title": "The Blues Language",
      "videoId": "V4DeCHI-tDQ"
    },
    {
      "slug": "minor-pentatonic-pattern-1-bl-402",
      "track": "if4",
      "code": "bl-402",
      "module": 1,
      "position": 2,
      "title": "Minor Pentatonic Pattern 1",
      "videoId": "7xGqV6Wx_LY"
    },
    {
      "slug": "bending-technique-in-blues-bl-403",
      "track": "if4",
      "code": "bl-403",
      "module": 1,
      "position": 3,
      "title": "Bending Technique In Blues",
      "videoId": "fgDY8k0Gjzc"
    },
    {
      "slug": "5-blues-licks-from-pattern-1-bl-404",
      "track": "if4",
      "code": "bl-404",
      "module": 1,
      "position": 4,
      "title": "5 Blues Licks from Pattern 1",
      "videoId": "Gu2esZ-PzFM"
    },
    {
      "slug": "blues-vibrato-bl-405",
      "track": "if4",
      "code": "bl-405",
      "module": 1,
      "position": 5,
      "title": "Blues Vibrato",
      "videoId": "__lTYlYlaCI"
    },
    {
      "slug": "using-blues-licks-effectively-bl-406",
      "track": "if4",
      "code": "bl-406",
      "module": 1,
      "position": 6,
      "title": "Using Blues Licks Effectively",
      "videoId": "z9RSUG9I20A"
    },
    {
      "slug": "minor-pentatonic-pattern-2-bl-407",
      "track": "if4",
      "code": "bl-407",
      "module": 1,
      "position": 7,
      "title": "Minor Pentatonic Pattern 2",
      "videoId": "DCbqWevnhuo"
    },
    {
      "slug": "5-blues-licks-from-pattern-2-bl-408",
      "track": "if4",
      "code": "bl-408",
      "module": 1,
      "position": 8,
      "title": "5 Blues Licks from Pattern 2",
      "videoId": "Ni6cU7hH5ts"
    },
    {
      "slug": "the-blues-curl-on-the-flat-3rd-bl-409",
      "track": "if4",
      "code": "bl-409",
      "module": 1,
      "position": 9,
      "title": "The Blues Curl on the Flat 3rd",
      "videoId": "e9IxxZ-hlbA"
    },
    {
      "slug": "introducing-the-blues-scale-bl-410",
      "track": "if4",
      "code": "bl-410",
      "module": 1,
      "position": 10,
      "title": "Introducing The Blues Scale",
      "videoId": "jlgq0yamjuY"
    },
    {
      "slug": "five-licks-using-the-blue-note-bl-411",
      "track": "if4",
      "code": "bl-411",
      "module": 1,
      "position": 11,
      "title": "Five Licks Using The Blue Note",
      "videoId": "Hjp87ZyEqQw"
    },
    {
      "slug": "blues-licks-linking-patterns-1-2-bl-412",
      "track": "if4",
      "code": "bl-412",
      "module": 1,
      "position": 12,
      "title": "Blues Licks Linking Patterns 1 & 2",
      "videoId": "YdC31_20V3Q"
    },
    {
      "slug": "jam-the-blues-in-every-key-bl-413",
      "track": "if4",
      "code": "bl-413",
      "module": 1,
      "position": 13,
      "title": "Jam The Blues In Every Key",
      "videoId": "_JP17mPWq7M"
    },
    {
      "slug": "vari-shuffle-climb-be-102",
      "track": "if4",
      "code": "be-102",
      "module": null,
      "position": 1,
      "title": "Vari-Shuffle Climb",
      "videoId": "ajC9kXLM8nk"
    },
    {
      "slug": "blues-study-riff-sidestep-16-bar-blues-be-104",
      "track": "if4",
      "code": "be-104",
      "module": null,
      "position": 2,
      "title": "Tore Up A Sidestep",
      "videoId": "ToybM-bXw4Y"
    },
    {
      "slug": "about-that-bass-be-105",
      "track": "if4",
      "code": "be-105",
      "module": null,
      "position": 3,
      "title": "About That Bass",
      "videoId": "E9ftTmQfQU8"
    },
    {
      "slug": "that-6th-trick-be-101",
      "track": "if4",
      "code": "be-101",
      "module": null,
      "position": 4,
      "title": "That 6th Trick",
      "videoId": "Z1X7E4Wn3ow"
    },
    {
      "slug": "01-srv-p1-flat-5-slide-bl-501",
      "track": "if4",
      "code": "bl-501",
      "module": null,
      "position": 1,
      "title": "#01: SRV: P1 Flat 5 Slide",
      "videoId": "gi2YGvOz9is"
    },
    {
      "slug": "08-srv-p1-leg-pat-bl-508",
      "track": "if4",
      "code": "bl-508",
      "module": null,
      "position": 2,
      "title": "#08: SRV: P1 Leg Pat",
      "videoId": "wMcvTzM0IkY"
    },
    {
      "slug": "15-srv-p1-slo-trill-bl-515",
      "track": "if4",
      "code": "bl-515",
      "module": null,
      "position": 3,
      "title": "#15: SRV: P1 Slo Trill",
      "videoId": "zZHVRVKd8Pw"
    },
    {
      "slug": "22-srv-p2-maj-3-bend-bl-522",
      "track": "if4",
      "code": "bl-522",
      "module": null,
      "position": 4,
      "title": "#22: SRV: P2 Maj 3 Bend",
      "videoId": "xg2Um1-Utx0"
    },
    {
      "slug": "29-srv-p1-classic-p-bl-529",
      "track": "if4",
      "code": "bl-529",
      "module": null,
      "position": 5,
      "title": "#29: SRV: P1 Classic P",
      "videoId": "Hx0n6j2VPAQ"
    },
    {
      "slug": "36-srv-p1-rake-it-bl-536",
      "track": "if4",
      "code": "bl-536",
      "module": null,
      "position": 6,
      "title": "#36: SRV: P1 Rake It",
      "videoId": "GH01doUEf98"
    },
    {
      "slug": "43-srv-p1-b9-hammer-bl-543",
      "track": "if4",
      "code": "bl-543",
      "module": null,
      "position": 7,
      "title": "#43: SRV: P1 b9 hammer",
      "videoId": "-6G7oxAw9lg"
    },
    {
      "slug": "50-srv-p1-9th-hammer-bl-550",
      "track": "if4",
      "code": "bl-550",
      "module": null,
      "position": 8,
      "title": "#50: SRV: P1 9th Hammer",
      "videoId": "joDP8ocJbjg"
    },
    {
      "slug": "02-a-king-p1-p2-linker-bl-502",
      "track": "if4",
      "code": "bl-502",
      "module": null,
      "position": 9,
      "title": "#02: A King: P1 & P2 Linker",
      "videoId": "WhlQSCEJcK8"
    },
    {
      "slug": "09-a-king-p3-double-flick-bl-509",
      "track": "if4",
      "code": "bl-509",
      "module": null,
      "position": 10,
      "title": "#09: A King: P3 double flick",
      "videoId": "5WMTaASWyd8"
    },
    {
      "slug": "16-a-king-iv-chord-out-bl-516",
      "track": "if4",
      "code": "bl-516",
      "module": null,
      "position": 11,
      "title": "#16: A King: IV chord out",
      "videoId": "gSpQn2sqwKQ"
    },
    {
      "slug": "23-a-king-p2-call-it-bl-523",
      "track": "if4",
      "code": "bl-523",
      "module": null,
      "position": 12,
      "title": "#23: A King: P2 Call It",
      "videoId": "9xaUbpQ5J64"
    },
    {
      "slug": "30-a-king-p2-st-to-m3-bl-530",
      "track": "if4",
      "code": "bl-530",
      "module": null,
      "position": 13,
      "title": "#30: A King: P2 ST to M3",
      "videoId": "wNF5bH984_M"
    },
    {
      "slug": "37-a-king-p1-the-ak-bl-537",
      "track": "if4",
      "code": "bl-537",
      "module": null,
      "position": 14,
      "title": "#37: A King: P1 The AK",
      "videoId": "sTtrsX_lW7I"
    },
    {
      "slug": "44-a-king-p1-jump-p2-bl-544",
      "track": "if4",
      "code": "bl-544",
      "module": null,
      "position": 15,
      "title": "#44: A King: P1 Jump P2",
      "videoId": "FPs8RIttB6U"
    },
    {
      "slug": "51-a-king-p3-up-to-v-bl-551",
      "track": "if4",
      "code": "bl-551",
      "module": null,
      "position": 16,
      "title": "#51: A King: P3 up to V",
      "videoId": "lbqtexDWoco"
    },
    {
      "slug": "03-f-king-p2-chro-from-4-bl-503",
      "track": "if4",
      "code": "bl-503",
      "module": null,
      "position": 17,
      "title": "#03: F King: P2 Chro from 4",
      "videoId": "FJVD_FO4R9I"
    },
    {
      "slug": "10-f-king-p2-repeater-flick-bl-510",
      "track": "if4",
      "code": "bl-510",
      "module": null,
      "position": 18,
      "title": "#10: F King: P2 Repeater Flick",
      "videoId": "8h4uikyTjGw"
    },
    {
      "slug": "17-f-king-p1-classic-pk-bl-517",
      "track": "if4",
      "code": "bl-517",
      "module": null,
      "position": 19,
      "title": "#17: F King: P1 ClassiC PK",
      "videoId": "aZ8Jn39z1jo"
    },
    {
      "slug": "24-f-king-p1-pentrip-bl-524",
      "track": "if4",
      "code": "bl-524",
      "module": null,
      "position": 20,
      "title": "#24: F King: P1 Pentrip",
      "videoId": "AXOAxU88rag"
    },
    {
      "slug": "31-f-king-p1-chro-3rds-bl-531",
      "track": "if4",
      "code": "bl-531",
      "module": null,
      "position": 21,
      "title": "#31: F King: P1 Chro 3rds",
      "videoId": "jvENnKTOtdM"
    },
    {
      "slug": "38-f-king-p1-fk-turns-bl-538",
      "track": "if4",
      "code": "bl-538",
      "module": null,
      "position": 22,
      "title": "#38: F King: P1 FK turns",
      "videoId": "AQeX4iLsKVQ"
    },
    {
      "slug": "45-f-king-p1-tore-it-bl-545",
      "track": "if4",
      "code": "bl-545",
      "module": null,
      "position": 23,
      "title": "#45: F King: P1 Tore it",
      "videoId": "VekprHdmXQg"
    },
    {
      "slug": "52-f-king-p2-trip-3-s-bl-552",
      "track": "if4",
      "code": "bl-552",
      "module": null,
      "position": 24,
      "title": "#52: F King: P2 trip 3's",
      "videoId": "TnGqBzfDwNE"
    },
    {
      "slug": "04-tbw-p1-long-frame-bl-504",
      "track": "if4",
      "code": "bl-504",
      "module": null,
      "position": 25,
      "title": "#04: TBW: P1 Long Frame",
      "videoId": "Rufil2V2VPk"
    },
    {
      "slug": "11-tbw-p1-chuck-stole-it-bl-511",
      "track": "if4",
      "code": "bl-511",
      "module": null,
      "position": 26,
      "title": "#11: TBW: P1 Chuck Stole It!",
      "videoId": "tydjK1LuMLU"
    },
    {
      "slug": "18-tbw-p1-trip-st-to-b7-bl-518",
      "track": "if4",
      "code": "bl-518",
      "module": null,
      "position": 27,
      "title": "#18: TBW: P1 Trip St. to b7",
      "videoId": "2UoEjo7iuzI"
    },
    {
      "slug": "25-tbw-p1-b7-by-semi-bl-525",
      "track": "if4",
      "code": "bl-525",
      "module": null,
      "position": 28,
      "title": "#25: TBW: P1 b7 By Semi",
      "videoId": "LrRfmEbjvHw"
    },
    {
      "slug": "32-tbw-jazzy-pent-bl-532",
      "track": "if4",
      "code": "bl-532",
      "module": null,
      "position": 29,
      "title": "#32: TBW: Jazzy Pent",
      "videoId": "waYMjFTL7Ew"
    },
    {
      "slug": "39-tbw-p1-dom-9-bl-539",
      "track": "if4",
      "code": "bl-539",
      "module": null,
      "position": 30,
      "title": "#39: TBW: P1 Dom 9",
      "videoId": "71NJbszUMP0"
    },
    {
      "slug": "46-tbw-p1-16s-dom-bl-546",
      "track": "if4",
      "code": "bl-546",
      "module": null,
      "position": 31,
      "title": "#46: TBW: P1 16s Dom",
      "videoId": "cHMGUDXLb1k"
    },
    {
      "slug": "53-tbw-p1-repeat-bend-bl-553",
      "track": "if4",
      "code": "bl-553",
      "module": null,
      "position": 32,
      "title": "#53: TBW: P1 repeat bend",
      "videoId": "l0Kuceybz3Y"
    },
    {
      "slug": "05-clapton-p1-doublestop-bend-bl-505",
      "track": "if4",
      "code": "bl-505",
      "module": null,
      "position": 33,
      "title": "#05: Clapton: P1 Doublestop Bend",
      "videoId": "9zh_E6mjqiE"
    },
    {
      "slug": "12-clapton-p1-16-classic-bl-512",
      "track": "if4",
      "code": "bl-512",
      "module": null,
      "position": 34,
      "title": "#12: Clapton: P1 16 classic",
      "videoId": "xy0Qgo_P3JU"
    },
    {
      "slug": "19-clapton-p3-country-blue-bl-519",
      "track": "if4",
      "code": "bl-519",
      "module": null,
      "position": 35,
      "title": "#19: Clapton: P3 Country Blue",
      "videoId": "xM8oe_ATtEI"
    },
    {
      "slug": "26-clapton-p1-third-play-bl-526",
      "track": "if4",
      "code": "bl-526",
      "module": null,
      "position": 36,
      "title": "#26: Clapton: P1 Third Play",
      "videoId": "Cji7z3fd4_4"
    },
    {
      "slug": "33-clapton-p1-clapturn-bl-533",
      "track": "if4",
      "code": "bl-533",
      "module": null,
      "position": 37,
      "title": "#33: Clapton: P1 Clapturn",
      "videoId": "CeB-7up-Sh8"
    },
    {
      "slug": "40-clapton-p3-semidown-bl-540",
      "track": "if4",
      "code": "bl-540",
      "module": null,
      "position": 38,
      "title": "#40: Clapton: P3 Semidown",
      "videoId": "JcNLd4ArlKE"
    },
    {
      "slug": "47-clapton-p2-claptic-bl-547",
      "track": "if4",
      "code": "bl-547",
      "module": null,
      "position": 39,
      "title": "#47: Clapton: P2 Claptic",
      "videoId": "i1C0bnX33Dc"
    },
    {
      "slug": "54-clapton-p3-clap-on-iv-bl-554",
      "track": "if4",
      "code": "bl-554",
      "module": null,
      "position": 40,
      "title": "#54: Clapton: P3 Clap On IV",
      "videoId": "0YojdA7vaQs"
    },
    {
      "slug": "06-bb-king-bb-box-1-chord-bl-506",
      "track": "if4",
      "code": "bl-506",
      "module": null,
      "position": 41,
      "title": "#06: BB King: BB Box 1 chord",
      "videoId": "AtC2RpVJm2k"
    },
    {
      "slug": "13-bb-king-that-slide-bl-513",
      "track": "if4",
      "code": "bl-513",
      "module": null,
      "position": 42,
      "title": "#13: BB King: That Slide!",
      "videoId": "KJQxU70NHDo"
    },
    {
      "slug": "20-bb-king-step-to-4-bl-520",
      "track": "if4",
      "code": "bl-520",
      "module": null,
      "position": 43,
      "title": "#20: BB King: Step To 4",
      "videoId": "bbuQtX_QSQ4"
    },
    {
      "slug": "27-bb-king-four-over-1-bl-527",
      "track": "if4",
      "code": "bl-527",
      "module": null,
      "position": 44,
      "title": "#27: BB King: Four Over 1",
      "videoId": "TTApwU5Iq2Q"
    },
    {
      "slug": "34-bb-king-maj6-end-bl-534",
      "track": "if4",
      "code": "bl-534",
      "module": null,
      "position": 45,
      "title": "#34: BB King: Maj6 End",
      "videoId": "ee-tUI0HiS8"
    },
    {
      "slug": "41-bb-king-bbs-arp-bl-541",
      "track": "if4",
      "code": "bl-541",
      "module": null,
      "position": 46,
      "title": "#41: BB King: BBs Arp",
      "videoId": "WXcs7m0kBvw"
    },
    {
      "slug": "48-bb-king-slide-to-blue-bl-548",
      "track": "if4",
      "code": "bl-548",
      "module": null,
      "position": 47,
      "title": "#48: BB King: Slide To Blue",
      "videoId": "TVTyPeNUUqs"
    },
    {
      "slug": "55-bb-king-bb-big-bend-bl-555",
      "track": "if4",
      "code": "bl-555",
      "module": null,
      "position": 48,
      "title": "#55: BB King: BB Big Bend",
      "videoId": "A6McWqcftt8"
    },
    {
      "slug": "07-robben-p1-penta-4ths-bl-507",
      "track": "if4",
      "code": "bl-507",
      "module": null,
      "position": 49,
      "title": "#07: Robben: P1 Penta 4ths",
      "videoId": "fBeHidiBaz4"
    },
    {
      "slug": "14-robben-p1-fast-trips-bl-514",
      "track": "if4",
      "code": "bl-514",
      "module": null,
      "position": 50,
      "title": "#14: Robben: P1 Fast Trips",
      "videoId": "TQX48u37Xao"
    },
    {
      "slug": "21-robben-robbend-to-b7-bl-521",
      "track": "if4",
      "code": "bl-521",
      "module": null,
      "position": 51,
      "title": "#21: Robben: Robbend to b7",
      "videoId": "RJqCNkg3KLg"
    },
    {
      "slug": "28-robben-rob-s-class-bl-528",
      "track": "if4",
      "code": "bl-528",
      "module": null,
      "position": 52,
      "title": "#28: Robben: Rob's Class",
      "videoId": "IvoV7P1t2b0"
    },
    {
      "slug": "35-robben-fancy-blue-bl-535",
      "track": "if4",
      "code": "bl-535",
      "module": null,
      "position": 53,
      "title": "#35: Robben: Fancy Blue",
      "videoId": "x9XSagMuT48"
    },
    {
      "slug": "42-robben-slick-16-s-bl-542",
      "track": "if4",
      "code": "bl-542",
      "module": null,
      "position": 54,
      "title": "#42: Robben: Slick 16's",
      "videoId": "TLpBetB1jJ4"
    },
    {
      "slug": "49-robben-em-over-a-bl-549",
      "track": "if4",
      "code": "bl-549",
      "module": null,
      "position": 55,
      "title": "#49: Robben: Em Over A",
      "videoId": "MCoaCvq_TS0"
    },
    {
      "slug": "56-robben-poor-lick-bl-556",
      "track": "if4",
      "code": "bl-556",
      "module": null,
      "position": 56,
      "title": "#56: Robben: Poor Lick",
      "videoId": "Ux9X2sGNwd4"
    },
    {
      "slug": "e-shape-barre-chords-major-4b-001",
      "track": "if4",
      "code": "4b-001",
      "module": null,
      "position": 1,
      "title": "E Shape Barre Chords: Major",
      "videoId": "IxXG5S8vSd8"
    },
    {
      "slug": "e-shape-barre-chords-minor-4b-002",
      "track": "if4",
      "code": "4b-002",
      "module": null,
      "position": 2,
      "title": "E Shape Barre Chords: Minor",
      "videoId": "BkUwCSRmlEw"
    },
    {
      "slug": "e-shape-chords-dominant-7th-4b-003",
      "track": "if4",
      "code": "4b-003",
      "module": null,
      "position": 3,
      "title": "E Shape Chords: Dominant 7th",
      "videoId": "i36Py9SmIck"
    },
    {
      "slug": "introduction-to-note-function-4b-004",
      "track": "if4",
      "code": "4b-004",
      "module": null,
      "position": 4,
      "title": "Introduction to Note Function",
      "videoId": "e4LtZ6ogm6A"
    },
    {
      "slug": "introduction-to-triads-4b-005",
      "track": "if4",
      "code": "4b-005",
      "module": null,
      "position": 5,
      "title": "Introduction to Triads",
      "videoId": "qWS22cV9REg"
    },
    {
      "slug": "major-scale-pattern-1-mm-001",
      "track": "if4",
      "code": "mm-001",
      "module": null,
      "position": 1,
      "title": "Major Scale Pattern 1",
      "videoId": "YLJPjrcoBp8"
    },
    {
      "slug": "chords-in-keys-for-jamming-mm-002",
      "track": "if4",
      "code": "mm-002",
      "module": null,
      "position": 2,
      "title": "Chords In Keys - For Jamming",
      "videoId": "lhHSU4AnXSU"
    },
    {
      "slug": "one-finger-solos-mm-003",
      "track": "if4",
      "code": "mm-003",
      "module": null,
      "position": 3,
      "title": "One Finger Solos",
      "videoId": "FVvYj_T2q_w"
    },
    {
      "slug": "re-active-listening-mm-004",
      "track": "if4",
      "code": "mm-004",
      "module": null,
      "position": 4,
      "title": "Re-Active Listening ™",
      "videoId": "-VjHVHzWL0o"
    },
    {
      "slug": "major-scale-pattern-2-mm-005",
      "track": "if4",
      "code": "mm-005",
      "module": null,
      "position": 5,
      "title": "Major Scale Pattern 2",
      "videoId": "J4TN5AajcyQ"
    },
    {
      "slug": "moving-between-scale-patterns-mm-006",
      "track": "if4",
      "code": "mm-006",
      "module": null,
      "position": 6,
      "title": "Moving Between Scale Patterns",
      "videoId": "yLU7XPU37fM"
    },
    {
      "slug": "major-scale-in-3rds-mm-007",
      "track": "if4",
      "code": "mm-007",
      "module": null,
      "position": 7,
      "title": "Major Scale In 3rds",
      "videoId": "RmX9fmw96o4"
    },
    {
      "slug": "motif-development-mm-008",
      "track": "if4",
      "code": "mm-008",
      "module": null,
      "position": 8,
      "title": "Motif Development",
      "videoId": "XceHccli9DI"
    },
    {
      "slug": "major-scale-pattern-3-mm-009",
      "track": "if4",
      "code": "mm-009",
      "module": null,
      "position": 9,
      "title": "Major Scale Pattern 3 ",
      "videoId": "JSdDTi5A6eY"
    },
    {
      "slug": "fretboard-framework-mm-010",
      "track": "if4",
      "code": "mm-010",
      "module": null,
      "position": 10,
      "title": "Fretboard Framework",
      "videoId": "kMefnTfg_6c"
    },
    {
      "slug": "rhythm-essentials-rm-001",
      "track": "if4",
      "code": "rm-001",
      "module": null,
      "position": 1,
      "title": "Rhythm Essentials",
      "videoId": "dIYw6gFhj98"
    },
    {
      "slug": "understanding-music-ties-strumming-patterns-rm-002",
      "track": "if4",
      "code": "rm-002",
      "module": null,
      "position": 2,
      "title": "Understanding Music Ties & Strumming Patterns",
      "videoId": "6DHelkAJlcE"
    },
    {
      "slug": "understanding-rests-rm-003",
      "track": "if4",
      "code": "rm-003",
      "module": null,
      "position": 3,
      "title": "Understanding Rests",
      "videoId": "ZRyaSrM6JBg"
    },
    {
      "slug": "e-shape-barre-chord-grips-im-111",
      "track": "ifc",
      "code": "im-111",
      "module": null,
      "position": 1,
      "title": "E Shape Barre Chord Grips",
      "videoId": "-uJP2rWbMig"
    },
    {
      "slug": "one-minute-changes-f1-im-112",
      "track": "ifc",
      "code": "im-112",
      "module": null,
      "position": 2,
      "title": "One Minute Changes (F1)",
      "videoId": "Hwy78VXtCdM?list=PL43C2305D88D6D806"
    },
    {
      "slug": "major-scale-pattern-1-im-113",
      "track": "ifc",
      "code": "im-113",
      "module": null,
      "position": 3,
      "title": "Major Scale Pattern 1",
      "videoId": "DtaRQoXtIOs"
    },
    {
      "slug": "minimum-movement-exercise-old-im-114",
      "track": "ifc",
      "code": "im-114",
      "module": null,
      "position": 4,
      "title": "Minimum Movement Exercise (OLD)",
      "videoId": "jDHaLMj4Oic?list=PL43C2305D88D6D806"
    },
    {
      "slug": "introducing-16th-note-strumming-im-115",
      "track": "ifc",
      "code": "im-115",
      "module": null,
      "position": 5,
      "title": "Introducing 16th Note Strumming",
      "videoId": "hyi4htExE9E"
    },
    {
      "slug": "using-octaves-to-find-notes-im-116",
      "track": "ifc",
      "code": "im-116",
      "module": null,
      "position": 6,
      "title": "Using Octaves To Find Notes",
      "videoId": "wElX3v3POWU"
    },
    {
      "slug": "songs-for-foundation-1-im-117",
      "track": "ifc",
      "code": "im-117",
      "module": null,
      "position": 7,
      "title": "Songs for Foundation 1"
    },
    {
      "slug": "ear-training-exercises-f1-im-118",
      "track": "ifc",
      "code": "im-118",
      "module": null,
      "position": 8,
      "title": "Ear Training Exercises (F1)",
      "videoId": "1usL7U7a_QA"
    },
    {
      "slug": "foundation-1-practice-schedule-im-119",
      "track": "ifc",
      "code": "im-119",
      "module": null,
      "position": 9,
      "title": "Foundation 1 Practice Schedule",
      "videoId": "R1mF56MALqk"
    },
    {
      "slug": "e-shape-barre-chord-grips-7-min7-im-121",
      "track": "ifc",
      "code": "im-121",
      "module": null,
      "position": 1,
      "title": "E Shape Barre Chord Grips: 7 & Min7",
      "videoId": "7DsFYpH-ZOg"
    },
    {
      "slug": "major-scale-basic-improvisation-im-123",
      "track": "ifc",
      "code": "im-123",
      "module": null,
      "position": 2,
      "title": "Major Scale Basic Improvisation",
      "videoId": "wEMMddpcIe0"
    },
    {
      "slug": "playing-scales-with-a-metronome-im-124",
      "track": "ifc",
      "code": "im-124",
      "module": null,
      "position": 3,
      "title": "Playing Scales With A Metronome",
      "videoId": "FLgq5VPRT6k"
    },
    {
      "slug": "intermediate-rhythm-guitar-2-im-125",
      "track": "ifc",
      "code": "im-125",
      "module": null,
      "position": 4,
      "title": "Intermediate Rhythm Guitar 2",
      "videoId": "J2VEgdhWHxk"
    },
    {
      "slug": "open-position-note-reading-im-126",
      "track": "ifc",
      "code": "im-126",
      "module": null,
      "position": 5,
      "title": "Open Position Note Reading",
      "videoId": "8Mj6305Rr2w"
    },
    {
      "slug": "songs-for-intermediate-foundation-2-im-127",
      "track": "ifc",
      "code": "im-127",
      "module": null,
      "position": 6,
      "title": "Songs for Intermediate Foundation 2"
    },
    {
      "slug": "foundation-2-practice-schedule-im-129",
      "track": "ifc",
      "code": "im-129",
      "module": null,
      "position": 7,
      "title": "Foundation 2 Practice Schedule",
      "videoId": "A7qtngmwh6Y"
    },
    {
      "slug": "one-minute-changes-f2-im-122",
      "track": "ifc",
      "code": "im-122",
      "module": null,
      "position": 8,
      "title": "One Minute Changes (F2)",
      "videoId": "SlEbxrfhHCY"
    },
    {
      "slug": "ear-training-exercises-f2-im-128",
      "track": "ifc",
      "code": "im-128",
      "module": null,
      "position": 9,
      "title": "Ear Training Exercises (F2)",
      "videoId": "2IZtN-ih2KI"
    },
    {
      "slug": "a-shape-major-barre-chord-grip-im-131",
      "track": "ifc",
      "code": "im-131",
      "module": null,
      "position": 1,
      "title": "A Shape Major Barre Chord Grip",
      "videoId": "8sh9a6HzM9Y"
    },
    {
      "slug": "major-scale-one-finger-solos-im-133",
      "track": "ifc",
      "code": "im-133",
      "module": null,
      "position": 2,
      "title": "Major Scale One Finger Solos",
      "videoId": "dttvWSRjQkE"
    },
    {
      "slug": "string-muting-techniques-im-134",
      "track": "ifc",
      "code": "im-134",
      "module": null,
      "position": 3,
      "title": "String Muting Techniques",
      "videoId": "xARmgKQmbYw"
    },
    {
      "slug": "intermediate-rhythm-guitar-3-im-135",
      "track": "ifc",
      "code": "im-135",
      "module": null,
      "position": 4,
      "title": "Intermediate Rhythm Guitar 3",
      "videoId": "hB4Gh_J_ty8"
    },
    {
      "slug": "building-melodic-patterns-im-136",
      "track": "ifc",
      "code": "im-136",
      "module": null,
      "position": 5,
      "title": "Building Melodic Patterns",
      "videoId": "4c8o2HdUuZ4"
    },
    {
      "slug": "songs-for-intermediate-foundation-3-im-137",
      "track": "ifc",
      "code": "im-137",
      "module": null,
      "position": 6,
      "title": "Songs for Intermediate Foundation 3"
    },
    {
      "slug": "foundation-3-practice-schedule-im-139",
      "track": "ifc",
      "code": "im-139",
      "module": null,
      "position": 7,
      "title": "Foundation 3 Practice Schedule",
      "videoId": "bjsNkuhzfwE"
    },
    {
      "slug": "one-minute-changes-f3-im-132",
      "track": "ifc",
      "code": "im-132",
      "module": null,
      "position": 8,
      "title": "One Minute Changes (F3)",
      "videoId": "xzytcTKpMWE"
    },
    {
      "slug": "ear-training-exercises-f3-im-138",
      "track": "ifc",
      "code": "im-138",
      "module": null,
      "position": 9,
      "title": "Ear Training Exercises (F3)",
      "videoId": "BAtHDdjgk7A"
    },
    {
      "slug": "a-shape-dom7-min7-chords-im-141",
      "track": "ifc",
      "code": "im-141",
      "module": null,
      "position": 1,
      "title": "A Shape Dom7 & Min7 Chords",
      "videoId": "Z5l9VL-yeUQ"
    },
    {
      "slug": "using-the-blues-hybrid-scale-im-143",
      "track": "ifc",
      "code": "im-143",
      "module": null,
      "position": 2,
      "title": "Using The Blues Hybrid Scale",
      "videoId": "nIdcWySWiyc"
    },
    {
      "slug": "technique-bending-strings-im-144",
      "track": "ifc",
      "code": "im-144",
      "module": null,
      "position": 3,
      "title": "Technique: Bending Strings",
      "videoId": "xGl0urYSuug"
    },
    {
      "slug": "intermediate-rhythm-guitar-4-im-145",
      "track": "ifc",
      "code": "im-145",
      "module": null,
      "position": 4,
      "title": "Intermediate Rhythm Guitar 4",
      "videoId": "HnhbAvAruao"
    },
    {
      "slug": "12-bar-blues-bass-lines-im-146",
      "track": "ifc",
      "code": "im-146",
      "module": null,
      "position": 5,
      "title": "12 Bar Blues Bass Lines",
      "videoId": "Nx9WSE4LDUA"
    },
    {
      "slug": "songs-for-intermediate-foundation-4-im-147",
      "track": "ifc",
      "code": "im-147",
      "module": null,
      "position": 6,
      "title": "Songs for Intermediate Foundation 4"
    },
    {
      "slug": "foundation-4-practice-schedule-im-149",
      "track": "ifc",
      "code": "im-149",
      "module": null,
      "position": 7,
      "title": "Foundation 4 Practice Schedule",
      "videoId": "oxAetuFaXqY"
    },
    {
      "slug": "one-minute-changes-f4-im-142",
      "track": "ifc",
      "code": "im-142",
      "module": null,
      "position": 8,
      "title": "One Minute Changes (F4)",
      "videoId": "w5RG1yQat_Q"
    },
    {
      "slug": "ear-training-exercises-f4-im-148",
      "track": "ifc",
      "code": "im-148",
      "module": null,
      "position": 9,
      "title": "Ear Training Exercises (F4)",
      "videoId": "kFI8X-5moi0"
    },
    {
      "slug": "triad-chord-grips-im-151",
      "track": "ifc",
      "code": "im-151",
      "module": null,
      "position": 1,
      "title": "Triad Chord Grips",
      "videoId": "e9O2oPzCmeo"
    },
    {
      "slug": "major-pentatonic-scale-im-153",
      "track": "ifc",
      "code": "im-153",
      "module": null,
      "position": 2,
      "title": "Major Pentatonic Scale",
      "videoId": "kNJQsKIUYQE"
    },
    {
      "slug": "technique-legato-scale-playing-im-154",
      "track": "ifc",
      "code": "im-154",
      "module": null,
      "position": 3,
      "title": "Technique: Legato Scale Playing",
      "videoId": "tVKAbx3KLXY"
    },
    {
      "slug": "intermediate-rhythm-guitar-5-im-155",
      "track": "ifc",
      "code": "im-155",
      "module": null,
      "position": 4,
      "title": "Intermediate Rhythm Guitar 5",
      "videoId": "RdKQGIzKZ_c"
    },
    {
      "slug": "picked-fingerstyle-im-156",
      "track": "ifc",
      "code": "im-156",
      "module": null,
      "position": 5,
      "title": "Picked Fingerstyle",
      "videoId": "QDT7dgBF6Fc"
    },
    {
      "slug": "songs-for-intermediate-foundation-5-im-157",
      "track": "ifc",
      "code": "im-157",
      "module": null,
      "position": 6,
      "title": "Songs for Intermediate Foundation 5"
    },
    {
      "slug": "foundation-5-practice-schedule-im-159",
      "track": "ifc",
      "code": "im-159",
      "module": null,
      "position": 7,
      "title": "Foundation 5 Practice Schedule",
      "videoId": "z_CEDchTYOE"
    },
    {
      "slug": "intermediate-revision-im-160",
      "track": "ifc",
      "code": "im-160",
      "module": null,
      "position": 8,
      "title": "Intermediate Revision",
      "videoId": "r8S0sNavJC4"
    },
    {
      "slug": "one-minute-changes-f5-im-152",
      "track": "ifc",
      "code": "im-152",
      "module": null,
      "position": 9,
      "title": "One Minute Changes (F5)",
      "videoId": "ZC_8yaoM4j4"
    },
    {
      "slug": "ear-training-exercises-f5-im-158",
      "track": "ifc",
      "code": "im-158",
      "module": null,
      "position": 10,
      "title": "Ear Training Exercises (F5)",
      "videoId": "N0iabWo2T2A"
    },
    {
      "slug": "download-your-a-shape-barre-chord-ebook-ebo-a001",
      "track": "if5",
      "code": "ebo-a001",
      "module": null,
      "position": 1,
      "title": "Download your A Shape Barre Chord eBook"
    },
    {
      "slug": "a-shape-barre-chords-major-ash-001",
      "track": "if5",
      "code": "ash-001",
      "module": null,
      "position": 2,
      "title": "A Shape Barre Chords: Major",
      "videoId": "C7k0CWgI-xI"
    },
    {
      "slug": "a-shape-barre-chords-minor-ash-002",
      "track": "if5",
      "code": "ash-002",
      "module": null,
      "position": 3,
      "title": "A Shape Barre Chords: Minor",
      "videoId": "noNKHcnSZQg"
    },
    {
      "slug": "a-shape-barre-chords-dominant-7ths-ash-003",
      "track": "if5",
      "code": "ash-003",
      "module": null,
      "position": 4,
      "title": "A Shape Barre Chords: Dominant 7ths",
      "videoId": "X8y6qz9tN6A"
    },
    {
      "slug": "a-shape-barre-chords-minor-7-ash-004",
      "track": "if5",
      "code": "ash-004",
      "module": null,
      "position": 5,
      "title": "A Shape Barre Chords: Minor 7",
      "videoId": "ToPmQGuMR7E"
    },
    {
      "slug": "a-shape-barre-chords-sus2-ash-005",
      "track": "if5",
      "code": "ash-005",
      "module": null,
      "position": 6,
      "title": "A Shape Barre Chords: Sus2",
      "videoId": "CV4jCtl6kU8"
    },
    {
      "slug": "a-shape-barre-chords-sus4-ash-006",
      "track": "if5",
      "code": "ash-006",
      "module": null,
      "position": 7,
      "title": "A Shape Barre Chords: Sus4",
      "videoId": "v0F_hZ56mak"
    },
    {
      "slug": "a-shape-barre-chords-triads-ash-007",
      "track": "if5",
      "code": "ash-007",
      "module": null,
      "position": 8,
      "title": "A Shape Barre Chords: Triads",
      "videoId": "k1ewnGt2i0c"
    },
    {
      "slug": "folk-fingerstyle-module-intro-fo-100",
      "track": "if5",
      "code": "fo-100",
      "module": null,
      "position": 1,
      "title": "Folk Fingerstyle Module Intro",
      "videoId": "3Efg3jbXAnQ"
    },
    {
      "slug": "folk-fingerstyle-patterns-part-1-fo-101",
      "track": "if5",
      "code": "fo-101",
      "module": null,
      "position": 2,
      "title": "Folk Fingerstyle Patterns Part 1",
      "videoId": "rGt-lMXYzZc"
    },
    {
      "slug": "folk-fingerstyle-patterns-part-2-fo-102",
      "track": "if5",
      "code": "fo-102",
      "module": null,
      "position": 3,
      "title": "Folk Fingerstyle Patterns Part 2",
      "videoId": "E1xSevevCt4"
    },
    {
      "slug": "creating-fingerstyle-patterns-fo-103",
      "track": "if5",
      "code": "fo-103",
      "module": null,
      "position": 4,
      "title": "Creating Fingerstyle Patterns",
      "videoId": "sVtM9prhM24"
    },
    {
      "slug": "major-chord-scale-relations-fo-104",
      "track": "if5",
      "code": "fo-104",
      "module": null,
      "position": 5,
      "title": "Major Chord Scale Relations",
      "videoId": "ieinHTN1jfQ"
    },
    {
      "slug": "happy-birthday-chord-melody-fo-105",
      "track": "if5",
      "code": "fo-105",
      "module": null,
      "position": 6,
      "title": "Happy Birthday Chord Melody",
      "videoId": "rpzeYL3wW9w"
    },
    {
      "slug": "minor-chord-scale-relations-fo-106",
      "track": "if5",
      "code": "fo-106",
      "module": null,
      "position": 7,
      "title": "Minor Chord Scale Relations",
      "videoId": "S5dWSIydqb8"
    },
    {
      "slug": "waltzing-matilda-chords-melody-fo-107",
      "track": "if5",
      "code": "fo-107",
      "module": null,
      "position": 8,
      "title": "Waltzing Matilda Chords & Melody",
      "videoId": "FmSzo5QtxLY"
    },
    {
      "slug": "basic-travis-picking-fo-108",
      "track": "if5",
      "code": "fo-108",
      "module": null,
      "position": 9,
      "title": "Basic Travis Picking",
      "videoId": "K2Z3RZc5t-A?list=PL8FF1196CB2F61FF3"
    },
    {
      "slug": "folk-hammer-ons-flick-offs-fo-109",
      "track": "if5",
      "code": "fo-109",
      "module": null,
      "position": 10,
      "title": "Folk Hammer-ons & Flick-offs",
      "videoId": "Fc_KjZa2_lw"
    },
    {
      "slug": "major-scale-pattern-4-mm-011",
      "track": "if5",
      "code": "mm-011",
      "module": null,
      "position": 1,
      "title": "Major Scale Pattern 4",
      "videoId": "J5-1CWtyiok"
    },
    {
      "slug": "legato-experiments-mm-012",
      "track": "if5",
      "code": "mm-012",
      "module": null,
      "position": 2,
      "title": "Legato Experiments",
      "videoId": "dYaeIXXyy1Y"
    },
    {
      "slug": "exploring-melodic-sequences-mt-013",
      "track": "if5",
      "code": "mt-013",
      "module": null,
      "position": 3,
      "title": "Exploring Melodic Sequences",
      "videoId": "L2Ryrr6txwA"
    },
    {
      "slug": "introduction-to-string-bending-mm-014",
      "track": "if5",
      "code": "mm-014",
      "module": null,
      "position": 4,
      "title": "Introduction to String Bending",
      "videoId": "mTh-x2SnGp4"
    },
    {
      "slug": "12-bar-blues-in-12-keys-bl-201",
      "track": "inm",
      "code": "bl-201",
      "module": 1,
      "position": 1,
      "title": "12 Bar Blues in 12 Keys",
      "videoId": "E6X80uAzqFQ"
    },
    {
      "slug": "12-bar-shuffle-picking-techniques-bl-202",
      "track": "inm",
      "code": "bl-202",
      "module": 1,
      "position": 2,
      "title": "12 Bar Shuffle Picking Techniques",
      "videoId": "qFZnRrOvPSw"
    },
    {
      "slug": "12-bar-chord-sequence-variations-bl-203",
      "track": "inm",
      "code": "bl-203",
      "module": 1,
      "position": 3,
      "title": "12 Bar Chord Sequence Variations",
      "videoId": "oEbgIiiHw5g"
    },
    {
      "slug": "12-bar-riff-ideas-approach-chords-bl-204",
      "track": "inm",
      "code": "bl-204",
      "module": 1,
      "position": 4,
      "title": "12 Bar Riff Ideas & Approach Chords",
      "videoId": "WtKIA6I5Blg"
    },
    {
      "slug": "dominant-7th-chord-grips-bl-205",
      "track": "inm",
      "code": "bl-205",
      "module": 1,
      "position": 5,
      "title": "Dominant 7th Chord Grips",
      "videoId": "8KwBfqLOokU"
    },
    {
      "slug": "blues-chord-extensions-bl-206",
      "track": "inm",
      "code": "bl-206",
      "module": 1,
      "position": 6,
      "title": "Blues Chord Extensions",
      "videoId": "FYWgO4ckyyk"
    },
    {
      "slug": "blues-gospel-slide-chords-bl-207",
      "track": "inm",
      "code": "bl-207",
      "module": 1,
      "position": 7,
      "title": "Blues Gospel Slide Chords",
      "videoId": "hSRcmGmgDhY"
    },
    {
      "slug": "mini-blues-7th-chord-grips-bl-208",
      "track": "inm",
      "code": "bl-208",
      "module": 1,
      "position": 8,
      "title": "Mini Blues 7th Chord Grips",
      "videoId": "jEhozS3oKX4"
    },
    {
      "slug": "blues-turnarounds-last-2-bars-bl-209",
      "track": "inm",
      "code": "bl-209",
      "module": 1,
      "position": 9,
      "title": "Blues Turnarounds (Last 2 Bars!)",
      "videoId": "bTVAFfbkKqU"
    },
    {
      "slug": "creating-blues-riffs-bl-210",
      "track": "inm",
      "code": "bl-210",
      "module": 1,
      "position": 10,
      "title": "Creating Blues Riffs",
      "videoId": "Ar8IHjEaee0"
    },
    {
      "slug": "introduction-to-5-pattern-play-bl-601",
      "track": "inm",
      "code": "bl-601",
      "module": 2,
      "position": 1,
      "title": "Introduction To 5 Pattern Play",
      "videoId": "N56hX1bkmhE"
    },
    {
      "slug": "minor-pentatonic-pattern-3-bl-602",
      "track": "inm",
      "code": "bl-602",
      "module": 2,
      "position": 2,
      "title": "Minor Pentatonic Pattern 3",
      "videoId": "4DV9cskraBY"
    },
    {
      "slug": "5-blues-licks-from-pattern-3-bl-603",
      "track": "inm",
      "code": "bl-603",
      "module": 2,
      "position": 3,
      "title": "5 Blues Licks from Pattern 3",
      "videoId": "r-czdtlbpBE"
    },
    {
      "slug": "adding-vibrato-to-string-bends-bl-604",
      "track": "inm",
      "code": "bl-604",
      "module": 2,
      "position": 4,
      "title": "Adding Vibrato to String Bends",
      "videoId": "ck2uxWh4qvo"
    },
    {
      "slug": "minor-pentatonic-pattern-4-bl-605",
      "track": "inm",
      "code": "bl-605",
      "module": 2,
      "position": 5,
      "title": "Minor Pentatonic Pattern 4",
      "videoId": "CszE9HfyYcQ"
    },
    {
      "slug": "5-blues-licks-from-pattern-4-bl-606",
      "track": "inm",
      "code": "bl-606",
      "module": 2,
      "position": 6,
      "title": "5 Blues Licks from Pattern 4",
      "videoId": "mPD0AaqkAxc"
    },
    {
      "slug": "unison-bend-technique-bl-607",
      "track": "inm",
      "code": "bl-607",
      "module": 2,
      "position": 7,
      "title": "Unison Bend Technique",
      "videoId": "1MSnYiXMZ0g"
    },
    {
      "slug": "minor-pentatonic-pattern-5-bl-608",
      "track": "inm",
      "code": "bl-608",
      "module": 2,
      "position": 8,
      "title": "Minor Pentatonic Pattern 5",
      "videoId": "EkiBNoWD39M"
    },
    {
      "slug": "5-blues-licks-from-pattern-5-bl-609",
      "track": "inm",
      "code": "bl-609",
      "module": 2,
      "position": 9,
      "title": "5 Blues Licks from Pattern 5",
      "videoId": "KGnqVasabKk"
    },
    {
      "slug": "one-string-blues-solos-bl-610",
      "track": "inm",
      "code": "bl-610",
      "module": 2,
      "position": 10,
      "title": "One String Blues Solos",
      "videoId": "1BmotdD7bsk"
    },
    {
      "slug": "linking-patterns-licks-concepts-bl-611",
      "track": "inm",
      "code": "bl-611",
      "module": 2,
      "position": 11,
      "title": "Linking Patterns: Licks & Concepts",
      "videoId": "Miaeg9a0jiA"
    },
    {
      "slug": "raking-in-the-blues-bl-612",
      "track": "inm",
      "code": "bl-612",
      "module": 2,
      "position": 12,
      "title": "Raking In The Blues"
    },
    {
      "slug": "consolidation-putting-it-together-bl-613",
      "track": "inm",
      "code": "bl-613",
      "module": 2,
      "position": 13,
      "title": "Consolidation & Putting It Together"
    },
    {
      "slug": "open-e-blues-rhythm-lick-bl-301",
      "track": "inm",
      "code": "bl-301",
      "module": 2,
      "position": 1,
      "title": "Open E Blues Rhythm Lick",
      "videoId": "NNNjNsQRdj4"
    },
    {
      "slug": "i-to-iv-blues-climb-bl-302",
      "track": "inm",
      "code": "bl-302",
      "module": 2,
      "position": 2,
      "title": "I to IV Blues Climb",
      "videoId": "mOSHkmDhoeo"
    },
    {
      "slug": "the-blues-full-stop-the-end-bl-303",
      "track": "inm",
      "code": "bl-303",
      "module": 2,
      "position": 3,
      "title": "The Blues Full Stop. The End.",
      "videoId": "bAWXxuAYb40"
    },
    {
      "slug": "the-major-6-blues-colour-bl-701",
      "track": "inm",
      "code": "bl-701",
      "module": 3,
      "position": 1,
      "title": " The “Major 6” Blues Colour",
      "videoId": "F6VEzGkVxg4"
    },
    {
      "slug": "counting-16th-notes-in-funk-fu-501",
      "track": "inm",
      "code": "fu-501",
      "module": null,
      "position": 1,
      "title": "Counting 16th Notes In Funk",
      "videoId": "np3SwTiOjpc"
    },
    {
      "slug": "strumming-technique-mechanics-fu-502",
      "track": "inm",
      "code": "fu-502",
      "module": null,
      "position": 2,
      "title": "Strumming Technique & Mechanics",
      "videoId": "hKFwe3BgFUI"
    },
    {
      "slug": "e9-the-funk-chord-fu-503",
      "track": "inm",
      "code": "fu-503",
      "module": null,
      "position": 3,
      "title": "E9 THE Funk Chord",
      "videoId": "mF_LazDrYxQ"
    },
    {
      "slug": "put-hits-in-yer-scratches-fu-504",
      "track": "inm",
      "code": "fu-504",
      "module": null,
      "position": 4,
      "title": "Put Hits In Yer Scratches",
      "videoId": "Hk4Wfc5BfNE"
    },
    {
      "slug": "grooves-using-hits-and-scratches-fu-505",
      "track": "inm",
      "code": "fu-505",
      "module": null,
      "position": 5,
      "title": "Grooves Using Hits And Scratches",
      "videoId": "r6JKyahHvGg"
    },
    {
      "slug": "funky-minor-chords-fu-506",
      "track": "inm",
      "code": "fu-506",
      "module": null,
      "position": 6,
      "title": "Funky Minor Chords",
      "videoId": "YC85xzYc06Q"
    },
    {
      "slug": "concepts-space-sustain-staccato-fu-507",
      "track": "inm",
      "code": "fu-507",
      "module": null,
      "position": 7,
      "title": "Concepts: Space, Sustain & Staccato",
      "videoId": "NDZKzN-Nhjs"
    },
    {
      "slug": "side-sliding-fu-508",
      "track": "inm",
      "code": "fu-508",
      "module": null,
      "position": 8,
      "title": "Side Sliding",
      "videoId": "7TXaC5vBFE4"
    },
    {
      "slug": "single-note-lines-fu-509",
      "track": "inm",
      "code": "fu-509",
      "module": null,
      "position": 9,
      "title": "Single Note Lines",
      "videoId": "BlZsjpngIzY"
    },
    {
      "slug": "10-funking-awesome-funk-chords-fu-510",
      "track": "inm",
      "code": "fu-510",
      "module": null,
      "position": 10,
      "title": "10 Funking Awesome Funk Chords",
      "videoId": "2be0np9QlBs"
    },
    {
      "slug": "the-jazz-chords-concept-ja-020",
      "track": "inm",
      "code": "ja-020",
      "module": null,
      "position": 1,
      "title": "The Jazz Chords Concept",
      "videoId": "dMZF3Nvvioo"
    },
    {
      "slug": "major-type-jazz-chord-extensions-ja-021",
      "track": "inm",
      "code": "ja-021",
      "module": null,
      "position": 2,
      "title": "Major Type Jazz Chord Extensions",
      "videoId": "dbqCQpXsULI"
    },
    {
      "slug": "minor-type-jazz-chord-extensions-ja-022",
      "track": "inm",
      "code": "ja-022",
      "module": null,
      "position": 3,
      "title": "Minor Type Jazz Chord Extensions",
      "videoId": "VGHwewnPNNc"
    },
    {
      "slug": "dominant-type-chord-extensions-ja-023",
      "track": "inm",
      "code": "ja-023",
      "module": null,
      "position": 4,
      "title": "Dominant Type Chord Extensions",
      "videoId": "JgS9ai_KEHE"
    },
    {
      "slug": "functioning-static-dominants-ja-024",
      "track": "inm",
      "code": "ja-024",
      "module": null,
      "position": 5,
      "title": "Functioning & Static Dominants",
      "videoId": "ywjb3nNpZ3U"
    },
    {
      "slug": "altered-harmony-why-and-how-ja-025",
      "track": "inm",
      "code": "ja-025",
      "module": null,
      "position": 6,
      "title": "Altered Harmony - Why and How",
      "videoId": "95bx07DWHKc"
    },
    {
      "slug": "altered-chord-grips-ja-026",
      "track": "inm",
      "code": "ja-026",
      "module": null,
      "position": 7,
      "title": "Altered Chord Grips",
      "videoId": "n1s6Qq7LqMc"
    },
    {
      "slug": "10-basic-jazz-chords-ja-001",
      "track": "inm",
      "code": "ja-001",
      "module": null,
      "position": 1,
      "title": "10 Basic Jazz Chords",
      "videoId": "6QcEoGrmpqc"
    },
    {
      "slug": "basic-jazz-rhythm-guitar-ja-002",
      "track": "inm",
      "code": "ja-002",
      "module": null,
      "position": 2,
      "title": "Basic Jazz Rhythm Guitar",
      "videoId": "zkXRaL6z8M0"
    },
    {
      "slug": "the-2-4-jazz-metronome-ja-003",
      "track": "inm",
      "code": "ja-003",
      "module": null,
      "position": 3,
      "title": "The 2 & 4 Jazz Metronome",
      "videoId": "iohp4BsYDUE"
    },
    {
      "slug": "getting-a-real-book-ja-004",
      "track": "inm",
      "code": "ja-004",
      "module": null,
      "position": 4,
      "title": "Getting A Real Book?",
      "videoId": "Gta5__noZME"
    },
    {
      "slug": "jazz-lingo-common-jazz-terms-ja-005",
      "track": "inm",
      "code": "ja-005",
      "module": null,
      "position": 5,
      "title": "Jazz Lingo - Common Jazz Terms",
      "videoId": "L57j92DPNU4"
    },
    {
      "slug": "reading-a-jazz-chart-ja-006",
      "track": "inm",
      "code": "ja-006",
      "module": null,
      "position": 6,
      "title": "Reading A Jazz Chart",
      "videoId": "m23eXyXin4s"
    },
    {
      "slug": "how-to-learn-a-jazz-standard-ja-007",
      "track": "inm",
      "code": "ja-007",
      "module": null,
      "position": 7,
      "title": "How To Learn A Jazz Standard",
      "videoId": "TYGqRG0jvzM"
    },
    {
      "slug": "basic-bossa-nova-rhythm-pattern-ja-009",
      "track": "inm",
      "code": "ja-009",
      "module": null,
      "position": 8,
      "title": "Basic Bossa Nova Rhythm Pattern",
      "videoId": "U4AXvcZ8ePw"
    },
    {
      "slug": "jazz-guitar-recommended-listening-ja-101",
      "track": "inm",
      "code": "ja-101",
      "module": null,
      "position": 9,
      "title": "Jazz Guitar Recommended Listening"
    },
    {
      "slug": "autumn-leaves-introduction-ja-520",
      "track": "inm",
      "code": "ja-520",
      "module": null,
      "position": 1,
      "title": "Autumn Leaves [Introduction]",
      "videoId": "DDauV1Ot124"
    },
    {
      "slug": "autumn-leaves-chords-ja-521",
      "track": "inm",
      "code": "ja-521",
      "module": null,
      "position": 2,
      "title": "Autumn Leaves [Chords]",
      "videoId": "DDauV1Ot124"
    },
    {
      "slug": "autumn-leaves-melody-ja-522",
      "track": "inm",
      "code": "ja-522",
      "module": null,
      "position": 3,
      "title": "Autumn Leaves [Melody]",
      "videoId": "AIMyL4rtvQQ"
    },
    {
      "slug": "autumn-leaves-harmonic-analysis-ja-523",
      "track": "inm",
      "code": "ja-523",
      "module": null,
      "position": 4,
      "title": "Autumn Leaves [Harmonic Analysis]",
      "videoId": "5sPzSp1zjMo"
    },
    {
      "slug": "autumn-leaves-exploring-ja-524",
      "track": "inm",
      "code": "ja-524",
      "module": null,
      "position": 5,
      "title": "Autumn Leaves [Exploring]"
    },
    {
      "slug": "autumn-leaves-walking-bass-ja-525",
      "track": "inm",
      "code": "ja-525",
      "module": null,
      "position": 6,
      "title": "Autumn Leaves [Walking Bass]",
      "videoId": "JjQ7ODj_tZM"
    },
    {
      "slug": "misty-introduction-ja-530",
      "track": "inm",
      "code": "ja-530",
      "module": null,
      "position": 7,
      "title": "Misty [Introduction]"
    },
    {
      "slug": "misty-chords-ja-531",
      "track": "inm",
      "code": "ja-531",
      "module": null,
      "position": 8,
      "title": "Misty [Chords]",
      "videoId": "b1JJfTrgkdU"
    },
    {
      "slug": "misty-melody-ja-532",
      "track": "inm",
      "code": "ja-532",
      "module": null,
      "position": 9,
      "title": "Misty [Melody]",
      "videoId": "-zVtF724C0A"
    },
    {
      "slug": "misty-harmonic-analysis-ja-533",
      "track": "inm",
      "code": "ja-533",
      "module": null,
      "position": 10,
      "title": "Misty [Harmonic Analysis]",
      "videoId": "AaURD1ohdUI"
    },
    {
      "slug": "blue-bossa-introduction-ja-540",
      "track": "inm",
      "code": "ja-540",
      "module": null,
      "position": 11,
      "title": "Blue Bossa [Introduction]"
    },
    {
      "slug": "blue-bossa-chords-ja-541",
      "track": "inm",
      "code": "ja-541",
      "module": null,
      "position": 12,
      "title": "Blue Bossa [Chords]",
      "videoId": "yq5k2VzF6Pw"
    },
    {
      "slug": "blue-bossa-melody-ja-542",
      "track": "inm",
      "code": "ja-542",
      "module": null,
      "position": 13,
      "title": "Blue Bossa [Melody]",
      "videoId": "jFKmjwT6SkE"
    },
    {
      "slug": "blue-bossa-harmonic-analysis-ja-543",
      "track": "inm",
      "code": "ja-543",
      "module": null,
      "position": 14,
      "title": "Blue Bossa [Harmonic Analysis]",
      "videoId": "SQBS4fzWkNo"
    },
    {
      "slug": "major-pentatonic-in-the-blues-bl-801",
      "track": "adv",
      "code": "bl-801",
      "module": 4,
      "position": 1,
      "title": "Major Pentatonic In The Blues",
      "videoId": "KW35LLP1USg"
    },
    {
      "slug": "major-pentatonic-study-lick-1-bl-802",
      "track": "adv",
      "code": "bl-802",
      "module": 4,
      "position": 2,
      "title": "Major Pentatonic Study Lick 1",
      "videoId": "7gTntt9IpSk"
    },
    {
      "slug": "major-pentatonic-study-lick-2-bl-803",
      "track": "adv",
      "code": "bl-803",
      "module": 4,
      "position": 3,
      "title": "Major Pentatonic Study Lick 2",
      "videoId": "BPFclO1_oNU"
    },
    {
      "slug": "mixing-major-minor-pentatonics-bl-804",
      "track": "adv",
      "code": "bl-804",
      "module": 4,
      "position": 4,
      "title": "Mixing Major & Minor Pentatonics",
      "videoId": "Fi1BWmg3JUk"
    },
    {
      "slug": "starting-arpeggios-in-the-blues-bl-805",
      "track": "adv",
      "code": "bl-805",
      "module": 4,
      "position": 5,
      "title": "Starting Arpeggios In The Blues",
      "videoId": "D-GpiMgq-EU"
    },
    {
      "slug": "dominant-7-arpeggio-blues-licks-bl-806",
      "track": "adv",
      "code": "bl-806",
      "module": 4,
      "position": 6,
      "title": "Dominant 7 Arpeggio Blues Licks",
      "videoId": "Oa7wQLjpuA8"
    },
    {
      "slug": "the-iv-chord-arpeggio-bl-807",
      "track": "adv",
      "code": "bl-807",
      "module": 4,
      "position": 7,
      "title": "The IV Chord Arpeggio",
      "videoId": "TAQkuJjfYxo"
    },
    {
      "slug": "the-arpeggiator-be-afraid-bl-808",
      "track": "adv",
      "code": "bl-808",
      "module": 4,
      "position": 8,
      "title": "The Arpeggiator [be afraid!]",
      "videoId": "soHoP9ECmj4"
    },
    {
      "slug": "ii-v-i-chord-sequences-ja-027",
      "track": "adv",
      "code": "ja-027",
      "module": null,
      "position": 1,
      "title": "II-V-I Chord Sequences",
      "videoId": "-hFBa3EMyWE"
    },
    {
      "slug": "tritone-substitution-ja-028",
      "track": "adv",
      "code": "ja-028",
      "module": null,
      "position": 2,
      "title": "Tritone Substitution",
      "videoId": "SbOaHQZwJg4"
    },
    {
      "slug": "diminished-as-a-7b9-chord-ja-029",
      "track": "adv",
      "code": "ja-029",
      "module": null,
      "position": 3,
      "title": "Diminished as a 7b9 Chord",
      "videoId": "0oSCcySR32I"
    },
    {
      "slug": "i-vi-ii-v-chord-sequence-substitutions-ja-030",
      "track": "adv",
      "code": "ja-030",
      "module": null,
      "position": 4,
      "title": "I-VI-II-V Chord Sequence Substitutions",
      "videoId": "UHyK8yCNAXc"
    },
    {
      "slug": "i-vi-ii-v-chord-variation-exercise-ja-031",
      "track": "adv",
      "code": "ja-031",
      "module": null,
      "position": 5,
      "title": "I-VI-II-V Chord Variation Exercise",
      "videoId": "DwJzxA6Lks8"
    },
    {
      "slug": "secondary-dominants-ja-032",
      "track": "adv",
      "code": "ja-032",
      "module": null,
      "position": 1,
      "title": "Secondary Dominants",
      "videoId": "F3C40W_mEPs"
    },
    {
      "slug": "chords-built-in-4ths-ja-033",
      "track": "adv",
      "code": "ja-033",
      "module": null,
      "position": 2,
      "title": "Chords built in 4ths",
      "videoId": "RQTHZOnQsuw"
    },
    {
      "slug": "re-harmonising-melody-notes-ja-034",
      "track": "adv",
      "code": "ja-034",
      "module": null,
      "position": 3,
      "title": "Re-harmonising melody notes",
      "videoId": "9hldVlIe_aI"
    },
    {
      "slug": "johnny-smith-chord-grips-ja-035",
      "track": "adv",
      "code": "ja-035",
      "module": null,
      "position": 4,
      "title": "Johnny Smith Chord Grips "
    },
    {
      "slug": "starting-jazz-improv-w-mike-outram-ja-501",
      "track": "adv",
      "code": "ja-501",
      "module": null,
      "position": 1,
      "title": "Starting Jazz Improv w Mike Outram",
      "videoId": "QlpdfLxSHnE"
    },
    {
      "slug": "minor-pentatonics-over-a-ii-v-i-ja-512",
      "track": "adv",
      "code": "ja-512",
      "module": null,
      "position": 2,
      "title": "Minor Pentatonics Over A II-V-I"
    },
    {
      "slug": "learn-to-walk-the-bass-ja-201",
      "track": "adv",
      "code": "ja-201",
      "module": null,
      "position": 1,
      "title": "Learn To Walk The Bass"
    },
    {
      "slug": "fall-off-trees-ja-202",
      "track": "adv",
      "code": "ja-202",
      "module": null,
      "position": 2,
      "title": "Fall Off Trees"
    },
    {
      "slug": "walking-the-bass-jazz-blues-1-ja-203",
      "track": "adv",
      "code": "ja-203",
      "module": null,
      "position": 3,
      "title": "Walking The Bass (Jazz Blues 1)",
      "videoId": "XrbXGRLIDTc"
    },
    {
      "slug": "walking-the-bass-jazz-blues-2-ja-204",
      "track": "adv",
      "code": "ja-204",
      "module": null,
      "position": 4,
      "title": "Walking The Bass (Jazz Blues 2)"
    },
    {
      "slug": "jazz-up-your-blues-1-ja-010",
      "track": "adv",
      "code": "ja-010",
      "module": null,
      "position": 1,
      "title": "Jazz Up Your Blues 1",
      "videoId": "Kdmis6mucJc"
    },
    {
      "slug": "jazz-up-your-blues-2-ja-011",
      "track": "adv",
      "code": "ja-011",
      "module": null,
      "position": 2,
      "title": "Jazz Up Your Blues 2",
      "videoId": "OBEYUNKAupQ"
    },
    {
      "slug": "jazz-up-your-blues-3-ja-012",
      "track": "adv",
      "code": "ja-012",
      "module": null,
      "position": 3,
      "title": "Jazz Up Your Blues 3",
      "videoId": "XcQLUDiLHb8"
    },
    {
      "slug": "jazz-up-your-blues-4-ja-013",
      "track": "adv",
      "code": "ja-013",
      "module": null,
      "position": 4,
      "title": "Jazz Up Your Blues 4",
      "videoId": "kXmVu3Yxofo"
    },
    {
      "slug": "jazz-up-your-blues-5-ja-014",
      "track": "adv",
      "code": "ja-014",
      "module": null,
      "position": 5,
      "title": "Jazz Up Your Blues 5",
      "videoId": "qszJKejVsOQ"
    },
    {
      "slug": "jazz-blues-with-voice-leading-ja-205",
      "track": "adv",
      "code": "ja-205",
      "module": null,
      "position": 6,
      "title": "Jazz Blues With Voice Leading"
    },
    {
      "slug": "mayfield-hendrix-style-fills-rf-101",
      "track": "adv",
      "code": "rf-101",
      "module": null,
      "position": 1,
      "title": "Mayfield & Hendrix Style Fills",
      "videoId": "QN9bJkqJkJ4"
    },
    {
      "slug": "rhythm-lick-1-rf-102",
      "track": "adv",
      "code": "rf-102",
      "module": null,
      "position": 2,
      "title": "Rhythm Lick 1",
      "videoId": "ND7p2dyUf_4"
    },
    {
      "slug": "rhythm-lick-2-rf-103",
      "track": "adv",
      "code": "rf-103",
      "module": null,
      "position": 3,
      "title": "Rhythm Lick 2",
      "videoId": "btK760GBeb0"
    },
    {
      "slug": "arpeggios-why-how-which-when-ar-101",
      "track": "arp",
      "code": "ar-101",
      "module": null,
      "position": 1,
      "title": "Arpeggios: Why? How? Which? When?",
      "videoId": "6o3lWAnWCig"
    },
    {
      "slug": "major-7th-arpeggios-ar-001",
      "track": "arp",
      "code": "ar-001",
      "module": null,
      "position": 2,
      "title": "Major 7th Arpeggios"
    },
    {
      "slug": "minor-7th-arpeggios-ar-002",
      "track": "arp",
      "code": "ar-002",
      "module": null,
      "position": 3,
      "title": "Minor 7th Arpeggios"
    },
    {
      "slug": "dominant-7th-arpeggios-ar-003",
      "track": "arp",
      "code": "ar-003",
      "module": null,
      "position": 4,
      "title": "Dominant 7th Arpeggios"
    },
    {
      "slug": "minor-7b5th-arpeggios-ar-004",
      "track": "arp",
      "code": "ar-004",
      "module": null,
      "position": 5,
      "title": "Minor 7b5th Arpeggios"
    },
    {
      "slug": "diminished-7th-arpeggios-ar-005",
      "track": "arp",
      "code": "ar-005",
      "module": null,
      "position": 6,
      "title": "Diminished 7th Arpeggios"
    },
    {
      "slug": "superimposing-arpeggios-ar-111",
      "track": "arp",
      "code": "ar-111",
      "module": null,
      "position": 7,
      "title": "Superimposing Arpeggios"
    }
  ]
};

const BY_SLUG = new Map(CURRICULUM.lessons.map((l) => [l.slug, l]));
const BY_CODE = new Map(CURRICULUM.lessons.map((l) => [l.code, l]));

export const getLesson = (slug: string): CurriculumLesson | null => BY_SLUG.get(slug) ?? null;
export const getLessonByCode = (code: string): CurriculumLesson | null => BY_CODE.get(code) ?? null;
export const getTrack = (code: string): CurriculumTrack | null =>
  CURRICULUM.tracks.find((t) => t.code === code) ?? null;

/**
 * The course a lesson code belongs to.
 *
 * Splitting the code on its first dash used to answer this, and it was wrong
 * for every Grade 2 and Grade 3 lesson: those are coded BG-1501, so the split
 * returned 'bg' and matched no course at all. Ask the lesson instead.
 */
export const trackOfLesson = (code: string): string | null =>
  BY_CODE.get(code)?.track ?? null;

/** A track's modules with their lessons resolved, in taught order. */
export function trackModules(
  code: string,
): Array<{ number: number | null; companion: boolean; reference: string; title: string; grade: number | null; lessons: CurriculumLesson[] }> {
  const track = getTrack(code);
  if (!track) return [];
  return track.modules.map((m) => ({
    number: m.number,
    companion: m.companion,
    reference: m.reference,
    title: m.title,
    grade: m.grade,
    lessons: m.lessons.map(getLesson).filter((l): l is CurriculumLesson => l !== null),
  }));
}
