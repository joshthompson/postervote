import type { Color, Facet, FacetValue, MiscTag } from '$lib/features/tags/vocabulary';

// English UI text. ru.ts and sv.ts must match this shape (it's typed against it).
// Functions take raw numbers and format them for the language themselves.
// Arrays are text split around an element (a link or <code>) that the page puts between them.

/** Whose votes a results line is about. */
export type Segment = 'all' | 'designers' | 'others';

const num = (n: number) => n.toLocaleString('en');
const s = (n: number) => (n === 1 ? '' : 's');
/** "September 2026 – now", or one month when it opened and closed in it. */
export const period = (lang: string, from: number, to: number | null, now: string) => {
  const month = (ms: number) => new Date(ms).toLocaleDateString(lang, { month: 'long', year: 'numeric' });
  if (to === null) return `${month(from)} – ${now}`;
  return month(from) === month(to) ? month(from) : `${month(from)} – ${month(to)}`;
};
const by = (segment: Segment) =>
  segment === 'designers' ? ' by designers' : segment === 'others' ? ' by non-designers' : '';

export const en = {
  brand: 'Poster Vote',
  loading: 'Loading',
  yes: 'Yes',
  no: 'No',
  designerQuestion: 'Are you a designer?',
  coffee: 'Buy Us A Coffee',

  share: {
    label: 'Share',
    poster: (title: string) => `Share ${title}`,
    copied: 'Link copied'
  },

  header: {
    mute: 'Mute',
    unmute: 'Unmute',
    muteLabel: 'Mute sound',
    unmuteLabel: 'Unmute sound',
    keepVoting: '← Keep voting',
    rankings: 'Rankings →',
    setupTitle: 'Almost there',
    setupBody: ['Add your Convex URL to ', ' (or run ', ' to set it up).']
  },

  menu: {
    label: 'Menu',
    vote: 'Voting',
    rankings: 'Rankings',
    about: 'About',
    settings: 'Settings',
    collections: 'Collections'
  },

  vote: {
    vaultError: 'Couldn’t reach the poster vault.',
    noPosters: 'No posters yet',
    noPostersBody: ['Drop images into ', ' and run ', '.'],
    start: 'Start voting',
    doneTitle: 'That’s every pair!',
    doneBody: (pairs: number) =>
      `You’ve been through all ${num(pairs)} pairs of the current posters. Come back when new ones go up.`,
    seeRankings: 'See the rankings →',
    // The link to a just-archived collection's results.
    resultsIn: 'The results are in',
    seeWinners: 'See the winners →',
    seenAllTitle: 'You’ve voted on every poster!',
    seenAllBody: '(But there are still many more different combinations you can vote on)',
    continueVoting: 'Continue voting!',
    progress: (seen: number, total: number) => `${num(seen)} of ${num(total)} posters seen`,
    votesOnPair: (n: number) => `${num(n)} vote${s(n)} on this pair`,
    voteFor: (title: string) => `Vote for ${title}`,
    yourPick: 'your pick',
    votes: (n: number) => `${num(n)} vote${s(n)}`,
    skip: 'Can’t decide? Skip →',
    next: 'Next →',
    pastVotes: 'Past Votes',
    previousVote: 'Previous vote',
    nextVote: 'Next vote',
    pauseAutoplay: 'Pause autoplay',
    resumeAutoplay: 'Resume autoplay',
    error: 'That vote got lost in the dots. Try the next pair!',
    // A few wordings of each, one picked per pair (see verdict.ts).
    verdict: {
      tie: [
        'A perfect tie. The votes are neck and neck.',
        'Split decision — it’s 50/50!',
        'It’s a dead heat! Both posters have equal votes.',
        'Deadlock! The votes are perfectly even.',
        'It’s a draw! Are these two perfectly matched?'
      ],
      unanimous: [
        'Unanimous. Everyone agrees.',
        'Unanimous! Everyone’s on the same page.',
        'Complete agreement — 100% of votes are the same.',
        'Total consensus! Every single vote agrees.',
        'Unanimous decision! Not one vote against.'
      ],
      obvious: [
        'Obviously. Almost everyone agrees.',
        'Overwhelming agreement! Almost everyone’s on board.',
        'Nearly a clean sweep! The majority rules.',
        'Decisive majority! Almost all votes line up.',
        'Clear winner! A vast majority agrees.'
      ],
      streak: (n: number) => [
        `In tune with the crowd — ${num(n)} in a row!`,
        `In complete sync — ${num(n)} in a row!`,
        `On a roll — ${num(n)} in a row!`,
        `Spot on with the crowd — ${num(n)} in a row!`,
        `Crowd consensus — ${num(n)} in a row!`
      ],
      crowd: [
        'You’re with the crowd.',
        'Following the crowd — you’re in good company.',
        'In line with the majority — you’re part of the crowd.',
        'Going with the flow — you’re among the majority.',
        'Majority rules — you picked the winner.'
      ],
      contrarian: [
        'A true contrarian. Iconic.',
        'Going against the grain — you stand out from the crowd.',
        'Independent thinker — you march to your own beat.',
        'Lone wolf energy — you voted against the masses.',
        'Against the crowd! You’re in charge of your own destiny.'
      ],
      minority: [
        'Bold taste — you’re in the minority.',
        'In the minority — follow your heart!',
        'No one tells you how to vote — you went against the crowd.',
        'Thinking differently from the crowd — as you should!',
        'Rogue voter — you broke from the majority.'
      ]
    }
  },

  settings: {
    title: 'Settings',
    designerHint: 'Used to split the rankings. A change applies to your votes from now on.',
    language: 'Language',
    yourVotes: 'Your votes',
    counting: 'Counting…',
    // "You have voted <strong>n</strong> times."
    votedBefore: 'You have voted',
    votedAfter: (n: number): string => (n === 1 ? 'time.' : 'times.'),
    clearHint: 'Clearing storage forgets your designer answer, how far you’ve got through the pairs, and your sound and language settings.',
    clear: 'Clear storage',
    clearConfirm:
      'Clear everything Poster Vote remembers on this device? You’ll start again as a new voter. Votes you’ve already cast stay in the rankings.'
  },

  about: {
    title: 'About',
    madeBy: 'Made by',
    supportUs: 'Support Us',
    // Non-breaking spaces keep each name on one line.
    people: ['Alisa Vasileva', 'Josh Thompson'],
    elo: {
      title: 'How the rankings work',
      body: [
        'Posters are ranked with the Elo rating system, the one used in chess. Every poster starts on 1000 points, and each vote moves points from the loser to the winner.',
        'How many depends on who you beat: beating an equal poster wins 16 points, toppling a favourite wins up to 32, and beating an underdog wins only a few.',
        'So a poster that keeps winning over many matches can outrank one with a perfect record from just a few. A gap of a few points is basically a tie.'
      ],
      // [before, link text, after]
      more: ['Read more about the ', 'Elo rating system', ' on Wikipedia.'],
      url: 'https://en.wikipedia.org/wiki/Elo_rating_system'
    },
    bradleyTerry: {
      title: 'How the rankings work',
      body: [
        'Posters are ranked with the Bradley–Terry model, a standard way to rank things from head-to-head contests. It looks at every vote cast so far, all at once, and works out the scores that best explain who beat whom.',
        'So beating a strong poster counts for more than beating a weak one, and the order the votes came in doesn’t matter. Every poster starts near 1000 points, and it takes a run of votes to move far from it.',
        'Scores work like chess ratings: a poster 100 points ahead is expected to win about 64% of the time, and one 400 points ahead about 91%. A gap of a few points is basically a tie.'
      ],
      // [before, link text, after]
      more: ['Read more about the ', 'Bradley–Terry model', ' on Wikipedia.'],
      url: 'https://en.wikipedia.org/wiki/Bradley%E2%80%93Terry_model'
    },
    font: {
      title: 'Our Font',
      // Every other piece, from the second, is set in Remi Pop.
      made: ['We made a font called ', 'Remi Pop', ' for ', 'Poster Vote!', ' to give this project a unique feel and playfulness.'],
      download: 'If you want to use it on your own project, download it here:',
      button: 'Download Remi Pop (.ttf)',
      tellUs:
        'If you do use it, please contact us on our socials to let us know! The font is evolving with the site, so let us know if there are characters that are missing that you need.'
    }
  },

  // The page for a link that goes nowhere (404) or a page that broke.
  error: {
    notFoundTitle: 'Nothing on this wall',
    notFoundBody: 'This page has been torn down, or it was never put up. There are plenty of other posters to look at.',
    title: 'Something went wrong',
    body: 'This page didn’t load. Try again in a moment.',
    vote: 'Go vote',
    rankings: 'See the rankings'
  },

  collections: {
    title: 'Collections',
    // The big two-word heading.
    heading: ['The', 'Collections'],
    intro: 'Every collection of posters put to the vote, and how each one ended.',
    live: 'Live',
    draft: 'Draft',
    draftNote: 'Only dev mode shows it',
    votingNow: 'Voting now',
    vote: 'Vote →',
    period: (from: number, to: number | null) => period('en', from, to, 'now'),
    votes: (n: number) => `${num(n)} vote${s(n)}`,
    posters: (n: number) => `${num(n)} poster${s(n)}`,
    winner: 'Winner',
    leading: 'In the lead',
    none: 'No collections yet.',
    loadError: (message: string) => `Couldn’t load the collections: ${message}`
  },

  // Poster tags (see src/lib/features/tags/vocabulary.ts): what each facet is called, and its values.
  tags: {
    facets: {
      medium: 'Style',
      category: 'Kind',
      colors: 'Main colour',
      density: 'How busy',
      type_style: 'Lettering',
      image_subject: 'Subject',
      text_amount: 'Amount of text',
      tone: 'Background',
      palette: 'Colours used',
      saturation: 'Saturation',
      issuer: 'Made for',
      language: 'Language',
      tags: 'Details'
    } satisfies Record<Facet | 'colors' | 'tags', string>,
    values: {
      medium: { text: 'Text', graphic: 'Graphic', photo: 'Photo', illustration: 'Illustration', collage: 'Collage' },
      category: {
        concert: 'Concert',
        club_night: 'Club night',
        festival: 'Festival',
        release: 'New release',
        event: 'Event',
        film: 'Film',
        film_festival: 'Film festival',
        television: 'Television',
        theatre: 'Theatre',
        opera_dance: 'Opera & dance',
        comedy: 'Comedy',
        exhibition: 'Museum & exhibition',
        fair_market: 'Fair & market',
        venue_programme: 'Venue programme',
        campaign: 'Campaign',
        commercial: 'Shop & brand'
      },
      density: { minimal: 'Minimal', balanced: 'Balanced', busy: 'Busy' },
      type_style: {
        clean_sans: 'Clean sans',
        bold_condensed: 'Big & bold',
        classic_serif: 'Classic serif',
        decorative: 'Decorative',
        handwritten: 'Handwritten',
        experimental: 'Experimental'
      },
      image_subject: {
        portrait: 'Portrait',
        group: 'Group',
        figure: 'Figure',
        object: 'Object',
        place: 'Place',
        abstract: 'Abstract',
        none: 'No image'
      },
      text_amount: { headline: 'Just a headline', headline_details: 'Headline & details', listing: 'Listing' },
      tone: { light: 'Light', mid: 'Mid', dark: 'Dark' },
      palette: { mono: 'One colour', duotone: 'Two colours', limited: 'A few colours', full: 'Full colour' },
      saturation: { muted: 'Muted', vivid: 'Vivid' },
      issuer: { promoter: 'Promoter', independent: 'Independent', institution: 'Institution', brand: 'Brand' },
      language: { swedish: 'Swedish', english: 'English', mixed: 'Mixed' }
    } satisfies { [F in Facet]: Record<FacetValue<F>, string> },
    colors: {
      red: 'Red',
      orange: 'Orange',
      yellow: 'Yellow',
      green: 'Green',
      blue: 'Blue',
      purple: 'Purple',
      pink: 'Pink',
      brown: 'Brown',
      beige: 'Beige',
      black: 'Black',
      white: 'White',
      grey: 'Grey'
    } satisfies Record<Color, string>,
    misc: {
      single_idea: 'One idea',
      visual_pun: 'Visual pun',
      humour: 'Humour',
      playful: 'Playful',
      dramatic: 'Dramatic',
      nostalgic: 'Nostalgic',
      retro: 'Retro',
      modernist: 'Modernist',
      psychedelic: 'Psychedelic',
      punk_diy: 'Punk & DIY',
      hand_drawn: 'Hand-drawn',
      halftone: 'Halftone',
      b_and_w_photo: 'Black & white photo',
      gradient: 'Gradient',
      render_3d: '3D render',
      cut_out: 'Cut-out',
      texture: 'Texture',
      neon_glow: 'Neon glow',
      full_bleed: 'Full bleed',
      white_space: 'White space',
      grid: 'Grid',
      big_date: 'Big date',
      lineup: 'Line-up',
      face_close_up: 'Face close-up',
      eye_contact: 'Eye contact',
      child: 'Child',
      animal: 'Animal',
      nature: 'Nature',
      food: 'Food',
      architecture: 'Architecture',
      stockholm_landmark: 'Stockholm landmark',
      skull: 'Skull',
      qr_code: 'QR code'
    } satisfies Record<MiscTag, string>
  },

  results: {
    title: 'Rankings',
    // The big two-word heading.
    heading: ['The', 'Rankings'],
    views: {
      all: 'Everyone',
      designers: 'Designers',
      others: 'Non-designers',
      disagree: 'Biggest disagreements',
      insights: 'Insights'
    },
    viewsLabel: 'Whose votes to show',
    archived: 'Archived',
    draft: 'Draft',
    draftSub: 'A draft, shown in dev mode only. Voting opens when it’s published.',
    noCollectionHere: 'There’s no collection here.',
    noCollection: 'No collection is live yet.',
    disagreeSub: 'Where designers and everyone else part ways.',
    final: (votes: number, segment: Segment) => `Final results from ${num(votes)} head-to-heads${by(segment)}.`,
    live: (votes: number, segment: Segment) =>
      `Live from ${num(votes)} head-to-heads${by(segment)}. Rankings are at most 15 minutes behind.`,
    tallying: 'Tallying the dots…',
    seeCurrent: 'See the current rankings',
    loadError: (message: string) => `Couldn’t load results: ${message}`,
    notEnough: (min: number, designerVotes: number, otherVotes: number) =>
      `Not enough to compare yet: each poster needs ${num(min)} match-ups from designers and from non-designers. ` +
      `So far: ${num(designerVotes)} designer votes, ${num(otherVotes)} non-designer votes.`,
    versusTitle: 'Designers vs everyone else',
    versusNote: 'How often each poster wins with each group, biggest gap first.',
    designers: 'Designers',
    others: 'Others',
    gap: (points: number) => `${num(points)} pts`,
    designersLove: 'designers love it',
    designersNotSold: 'designers aren’t sold',
    gapChart: {
      title: 'Who likes what',
      note: 'Each poster sits by how much more one group picks it. The further out, the bigger the split.',
      othersPrefer: 'Non-designers prefer',
      designersPrefer: 'Designers prefer',
      even: 'even'
    },
    scoreChart: {
      title: 'Score against score',
      note: (r: string) =>
        `Each poster’s score with non-designers across, and with designers up. On the line, both groups agree. Correlation: ${r} (1 is full agreement, 0 none).`,
      othersScore: 'Non-designers’ score',
      designersScore: 'Designers’ score',
      designersHigher: 'Designers rate it higher',
      othersHigher: 'Non-designers rate it higher',
      points: (n: number) => `${num(n)} pts`
    },
    stats: {
      votes: 'Votes cast',
      voters: 'Voters',
      posters: 'Posters',
      today: 'Votes today',
      explored: 'Match-ups explored'
    },
    noVotesArchived: (segment: Segment) => `No votes were cast${by(segment)}.`,
    noVotesYet: ['No votes yet — ', 'go cast the first one', '.'],
    noVotesSegment: (segment: Segment) => `No votes${by(segment)} yet.`,
    topThree: 'Top three',
    podium: (rating: number, winRate: string) => `${num(rating)} pts · ${winRate} wins`,
    closest: 'Closest rivalry',
    closestBlurb: 'Neck and neck',
    lopsided: 'Most lopsided',
    lopsidedBlurb: 'Not even close',
    vs: 'vs',
    everyPoster: 'Every poster',
    places: {
      title: 'Where the votes come from',
      note: (votes: number, countries: number) =>
        `${num(votes)} vote${s(votes)} from ${num(countries)} countr${countries === 1 ? 'y' : 'ies'} so far.`,
      localTitle: 'Local favourites',
      localNote: (min: number) => `The poster each city picks most. A city needs ${num(min)} votes to count.`,
      localPick: 'Local pick',
      previous: 'Previous cities',
      next: 'More cities',
      wonThere: (wins: number, matches: number) => `Won ${num(wins)} of ${num(matches)} there`
    },
    insights: {
      title: 'Trends',
      note: 'What the winning posters have in common, from the tags we gave each one.',
      untagged: 'This collection’s posters haven’t been tagged yet.',
      fewVotes: 'Not enough votes to spot trends yet. Check back once more head-to-heads are in.',
      best: { medium: 'Winning style', colors: 'Winning colour', category: 'Most-loved kind' },
      won: 'of match-ups won',
      sample: (posters: number, matches: number) =>
        `${num(posters)} poster${s(posters)} · ${num(matches)} match-up${s(matches)}`,
      versusTitle: 'Less is more?',
      lean: { designers: 'Designers go for', others: 'Non-designers go for' },
      explore: {
        title: 'Explore the tags',
        note: 'Group the posters by a tag and see how often each group wins. Open a row for its posters.',
        lensLabel: 'Group posters by',
        groupLabel: 'Whose votes to count',
        groups: { all: 'Everyone', designers: 'Designers', others: 'Non-designers', compare: 'Compare' },
        posters: (n: number) => `${num(n)} poster${s(n)}`,
        few: 'few posters, so take it lightly',
        noVotes: 'no votes yet',
        show: 'Show posters',
        hide: 'Hide posters'
      }
    },
    export: {
      title: 'Get the data',
      note: 'Every vote and poster, with its tags, to dig into yourself. Who voted and when are left out.',
      votes: 'Votes (CSV)',
      posters: 'Posters (CSV)',
      json: 'Everything (JSON)',
      pending: 'The data is published when this collection ends',
      soon: 'The data will be here soon'
    },
    detail: {
      close: 'Close',
      previous: 'Previous poster',
      next: 'Next poster',
      rank: (rank: number) => `No. ${num(rank)}`,
      points: 'Points',
      record: 'Won–lost',
      winRate: 'Win rate',
      matches: 'Match-ups',
      byGroup: 'Who it wins with',
      noVotes: 'no votes yet',
      headToHead: 'Head-to-head',
      noMatches: 'It hasn’t met another poster yet.',
      // Under a poster with no votes, while voting is open.
      emptyHint: 'Once it’s been in a head-to-head, how it does will show up here.',
      fans: 'Biggest fans',
      fanWins: (n: number) => `${num(n)} win${s(n)}`,
      more: (n: number) => `and ${num(n)} more`,
      // On the poster's own page.
      allRankings: '← All rankings',
      noPoster: 'There’s no poster here.',
      seeRankings: 'See the rankings',
      tags: 'Tags'
    }
  }
};

export type Messages = typeof en;
