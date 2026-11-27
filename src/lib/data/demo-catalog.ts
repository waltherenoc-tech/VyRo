/**
 * Demo catalog used while Supabase and the streaming provider are not connected.
 * Thumbnails come from picsum.photos and playback uses public sample media
 * (Blender open movies via Google's sample bucket and Mux's public HLS test streams).
 * Every record has the same shape as the planned database rows.
 */
import type { Category, Comment, Creator, PlaybackRef, Short, Video } from "../types";

const BASE = new Date("2026-11-26T15:00:00Z").getTime();
const H = 3_600_000;
const ago = (hours: number) => new Date(BASE - hours * H).toISOString();
const img = (seed: string, w = 1280, h = 720) => `https://picsum.photos/seed/vyro-${seed}/${w}/${h}`;

const GTV = "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample";
const SAMPLE_MEDIA: PlaybackRef[] = [
  { provider: "demo", kind: "hls", url: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8" },
  { provider: "demo", kind: "mp4", url: `${GTV}/ElephantsDream.mp4` },
  { provider: "demo", kind: "mp4", url: `${GTV}/Sintel.mp4` },
  { provider: "demo", kind: "hls", url: "https://test-streams.mux.dev/tos_ismc/main.m3u8" },
  { provider: "demo", kind: "mp4", url: `${GTV}/ForBiggerBlazes.mp4` },
  { provider: "demo", kind: "mp4", url: `${GTV}/SubaruOutbackOnStreetAndDirt.mp4` },
  { provider: "demo", kind: "mp4", url: `${GTV}/TearsOfSteel.mp4` },
  { provider: "demo", kind: "mp4", url: `${GTV}/BigBuckBunny.mp4` },
  { provider: "demo", kind: "mp4", url: `${GTV}/ForBiggerEscapes.mp4` },
  { provider: "demo", kind: "mp4", url: `${GTV}/VolkswagenGTIReview.mp4` },
  { provider: "demo", kind: "mp4", url: `${GTV}/ForBiggerJoyrides.mp4` },
  { provider: "demo", kind: "mp4", url: `${GTV}/WeAreGoingOnBullrun.mp4` },
];
const SHORT_MEDIA: PlaybackRef[] = [
  { provider: "demo", kind: "mp4", url: `${GTV}/ForBiggerFun.mp4` },
  { provider: "demo", kind: "mp4", url: `${GTV}/ForBiggerMeltdowns.mp4` },
  { provider: "demo", kind: "mp4", url: `${GTV}/ForBiggerJoyrides.mp4` },
  { provider: "demo", kind: "mp4", url: `${GTV}/ForBiggerBlazes.mp4` },
  { provider: "demo", kind: "mp4", url: `${GTV}/ForBiggerEscapes.mp4` },
];

type CreatorSeed = Omit<Creator, "avatarUrl" | "bannerUrl" | "links"> & { site?: string };

const creatorSeeds: CreatorSeed[] = [
  { id: "c1", handle: "novakade", name: "Nova Kade", verified: true, subscribers: 2_410_000, primaryCategory: "Music", joinedAt: "2019-03-14", location: "Atlanta, GA", description: "Producer and multi-instrumentalist. I break down how records get made, from the first loop to the final master. New beat-making sessions every Friday." },
  { id: "c2", handle: "pixelforge", name: "Pixel Forge", verified: true, subscribers: 5_120_000, primaryCategory: "Gaming", joinedAt: "2016-08-02", location: "Austin, TX", description: "Speedruns, deep-dive reviews and the occasional 24-hour stream. If a game has a hidden mechanic, we will find it." },
  { id: "c3", handle: "thelongtable", name: "The Long Table", verified: true, subscribers: 892_000, primaryCategory: "Podcasts", joinedAt: "2020-01-20", location: "Brooklyn, NY", description: "Two-hour conversations with people who build things: founders, chefs, scientists and artists. Full episodes every Tuesday." },
  { id: "c4", handle: "circuitlab", name: "Circuit Lab", verified: true, subscribers: 3_240_000, primaryCategory: "Technology", joinedAt: "2015-11-09", location: "San Jose, CA", description: "Honest hardware reviews and teardowns. We buy our own review units and say exactly what we think." },
  { id: "c5", handle: "mayaokafor", name: "Maya Okafor", verified: true, subscribers: 1_130_000, primaryCategory: "Lifestyle", joinedAt: "2018-06-30", location: "Houston, TX", description: "Weeknight cooking, small-space living and the routines that actually stick. Recipes are always in the description." },
  { id: "c6", handle: "wanderatlas", name: "Wander Atlas", verified: true, subscribers: 764_000, primaryCategory: "Travel", joinedAt: "2017-04-11", location: "Lisbon, Portugal", description: "Slow travel on a real budget. Train routes, local food and the places guidebooks skip." },
  { id: "c7", handle: "courtsidedaily", name: "Courtside Daily", verified: true, subscribers: 1_920_000, primaryCategory: "Sports", joinedAt: "2018-10-01", location: "Chicago, IL", description: "Game breakdowns, film study and the stats behind the highlights. Basketball first, everything else close behind." },
  { id: "c8", handle: "professorplot", name: "Professor Plot", verified: true, subscribers: 2_730_000, primaryCategory: "Education", joinedAt: "2016-02-18", location: "Toronto, Canada", description: "Math and physics explained with drawings, not formulas. If you ever asked 'but why?', this channel is for you." },
  { id: "c9", handle: "signaldesk", name: "Signal Desk", verified: true, subscribers: 641_000, primaryCategory: "News", joinedAt: "2021-05-05", location: "Washington, DC", description: "Daily ten-minute briefings on technology, policy and the economy. Sourced, linked and corrected in public." },
  { id: "c10", handle: "deadpanclub", name: "Deadpan Club", verified: true, subscribers: 1_410_000, primaryCategory: "Comedy", joinedAt: "2019-09-23", location: "Los Angeles, CA", description: "Sketches, stand-up sets and a very serious cooking show that is not about cooking." },
  { id: "c11", handle: "reeltheory", name: "Reel Theory", verified: true, subscribers: 983_000, primaryCategory: "Entertainment", joinedAt: "2017-12-12", location: "London, UK", description: "Video essays on film and television: how scenes are built, why some endings land and others don't." },
  { id: "c12", handle: "lumensessions", name: "Lumen Sessions", verified: false, subscribers: 418_000, primaryCategory: "Music", joinedAt: "2022-02-02", location: "New Orleans, LA", description: "One room, one take. Live sessions with independent artists recorded in a converted warehouse in New Orleans." },
  { id: "c13", handle: "kitandkettle", name: "Kit & Kettle", verified: false, subscribers: 38_400, primaryCategory: "Lifestyle", joinedAt: "2023-07-19", location: "Portland, OR", description: "Tiny apartment, big plants, slow mornings. Weekly vlogs." },
  { id: "c14", handle: "bytesize", name: "Byte Size", verified: false, subscribers: 12_900, primaryCategory: "Technology", joinedAt: "2024-03-03", location: "Denver, CO", description: "Five-minute coding lessons for people who are short on time." },
];

export const creators: Creator[] = creatorSeeds.map((c) => ({
  ...c,
  avatarUrl: "",
  bannerUrl: img(`banner-${c.handle}`, 2048, 512),
  links: [
    { label: "Website", url: `https://${c.handle}.example.com` },
    { label: "Instagram", url: `https://instagram.com/${c.handle}` },
    { label: "X", url: `https://x.com/${c.handle}` },
  ],
}));

type VideoSeed = [
  id: string,
  title: string,
  creatorId: string,
  category: Category,
  durationSec: number,
  views: number,
  hoursAgo: number,
  tags: string[],
  summary: string,
];

const videoSeeds: VideoSeed[] = [
  ["v1", "I made a full album in 72 hours with only analog gear", "c1", "Music", 1842, 2_840_000, 30, ["production", "analog", "synth", "album"], "Three days, a borrowed tape machine and a rule: no plugins. This is everything that worked, everything that broke and the songs that came out of it."],
  ["v2", "The hidden physics engine trick speedrunners just discovered", "c2", "Gaming", 1214, 4_120_000, 12, ["speedrun", "glitch", "physics"], "A frame-perfect clip that shaves eleven seconds off the world record. We slow it down, explain why it works and try it ourselves."],
  ["v3", "Why every phone camera looks the same now", "c4", "Technology", 967, 1_930_000, 50, ["smartphone", "camera", "computational photography"], "We shot the same scenes on eight flagship phones and traced the look back to one shared idea in image processing."],
  ["v4", "Sourdough for people who have failed at sourdough", "c5", "Lifestyle", 1388, 812_000, 75, ["baking", "sourdough", "recipe"], "A forgiving schedule, a starter that survives neglect and the one temperature mistake almost everyone makes."],
  ["v5", "Seven days across Japan on a single rail pass", "c6", "Travel", 2210, 1_240_000, 140, ["japan", "rail", "budget travel"], "Tokyo to Kagoshima with stops most visitors miss. Total spend, route map and every connection are in the description."],
  ["v6", "Film study: the defensive scheme nobody is talking about", "c7", "Sports", 1096, 640_000, 20, ["basketball", "film study", "defense"], "A possession-by-possession look at the switching scheme that held the league's best offense under 100 points."],
  ["v7", "Imaginary numbers are not imaginary", "c8", "Education", 1563, 6_310_000, 900, ["math", "complex numbers", "explained"], "A visual story of how mathematicians stopped fearing the square root of minus one and started using it to describe rotation."],
  ["v8", "Today's briefing: chips, tariffs and the supply chain", "c9", "News", 612, 288_000, 6, ["briefing", "economy", "semiconductors"], "Ten minutes on what changed this week and what it means for prices. Sources linked below."],
  ["v9", "When the meeting could have been an email (but it's a musical)", "c10", "Comedy", 498, 3_050_000, 200, ["sketch", "office", "musical"], "An all-hands meeting, four-part harmony and one very confused intern."],
  ["v10", "How the best one-take scenes are actually filmed", "c11", "Entertainment", 1745, 1_470_000, 330, ["film", "cinematography", "video essay"], "Hidden cuts, choreographed crews and the camera rigs that make long takes possible."],
  ["v11", "Live from the warehouse: Marisol Vega, full session", "c12", "Music", 1520, 196_000, 44, ["live session", "indie", "new orleans"], "Five songs recorded live in one take. No overdubs, no edits."],
  ["v12", "Episode 214: building a restaurant from an empty lot", "c3", "Podcasts", 7412, 431_000, 26, ["podcast", "restaurant", "founders"], "Chef Daniel Ruiz on permits, failed openings and the dish that kept the doors open."],
  ["v13", "I tested every budget mechanical keyboard so you don't have to", "c4", "Technology", 1322, 2_210_000, 190, ["keyboard", "review", "budget"], "Twelve keyboards under $80, scored on typing feel, build quality and what breaks first."],
  ["v14", "This indie game is the best thing I've played all year", "c2", "Gaming", 1048, 1_610_000, 98, ["indie", "review"], "No spoilers for the first hour, then a full breakdown of why its ending works."],
  ["v15", "Making a beat from sounds recorded on a city bus", "c1", "Music", 935, 1_150_000, 410, ["sampling", "beat making", "field recording"], "Every sound in this track came from one bus ride. Here is how they were chopped, tuned and layered."],
  ["v16", "The one-pan dinner I make every week", "c5", "Lifestyle", 642, 1_020_000, 520, ["recipe", "weeknight", "one pan"], "Twenty-five minutes, one pan and ingredients you probably have. Full recipe below."],
  ["v17", "Lisbon's best food is in neighborhoods tourists skip", "c6", "Travel", 1288, 590_000, 260, ["lisbon", "food", "portugal"], "Six spots, one long walk and how to order like you live there."],
  ["v18", "Entropy explained with a deck of cards", "c8", "Education", 1180, 2_480_000, 1500, ["physics", "entropy", "explained"], "Why a shuffled deck never unshuffles itself, and what that says about the direction of time."],
  ["v19", "Ranking every stadium I visited this season", "c7", "Sports", 1530, 420_000, 340, ["stadium", "ranking", "fan experience"], "Sightlines, food and noise levels across twenty-two arenas."],
  ["v20", "Stand-up: my landlord discovered TikTok", "c10", "Comedy", 742, 1_890_000, 80, ["stand-up", "landlord"], "Twelve minutes from a Thursday night set at the Laugh Factory."],
  ["v21", "The quiet genius of the sitcom laugh track", "c11", "Entertainment", 1388, 760_000, 700, ["television", "sitcom", "history"], "From the Laff Box to streaming: how recorded laughter shaped half a century of comedy."],
  ["v22", "Today's briefing: what the new AI rules actually say", "c9", "News", 584, 352_000, 30, ["briefing", "policy", "ai"], "We read the full text so you don't have to. Key provisions, timelines and who it applies to."],
  ["v23", "Building a $600 gaming PC that runs everything", "c4", "Technology", 1690, 3_420_000, 260, ["pc build", "budget", "gaming pc"], "Parts list, assembly and benchmarks across fifteen games at 1080p and 1440p."],
  ["v24", "We tried to beat the game without jumping", "c2", "Gaming", 2412, 2_960_000, 400, ["challenge", "speedrun"], "It took nine hours and one very creative use of a ladder."],
  ["v25", "Episode 215: the scientist mapping the ocean floor", "c3", "Podcasts", 6894, 298_000, 170, ["podcast", "science", "ocean"], "Dr. Lena Park on sonar, shipwrecks and why we know more about Mars than our own seabed."],
  ["v26", "Live from the warehouse: The Delta Hours", "c12", "Music", 1340, 88_000, 300, ["live session", "blues"], "A four-piece blues band, one room and a thunderstorm outside."],
  ["v27", "Small apartment, big plants: my weekly routine", "c13", "Lifestyle", 816, 41_000, 60, ["plants", "vlog", "apartment"], "Watering schedule, repotting and the light setup that keeps everything alive through winter."],
  ["v28", "Learn Git in five minutes", "c14", "Technology", 318, 22_400, 120, ["git", "coding", "tutorial"], "Commit, branch, merge and undo. The only commands you need on day one."],
  ["v29", "Why the Monty Hall problem breaks everyone's brain", "c8", "Education", 968, 3_880_000, 2400, ["probability", "puzzle", "math"], "We play the game a thousand times with real cards and watch the numbers settle."],
  ["v30", "The rookie who changed how teams scout", "c7", "Sports", 1212, 1_090_000, 150, ["scouting", "analytics", "profile"], "How one draft pick nobody wanted rewrote the scouting playbook."],
  ["v31", "Night trains of Europe, ranked", "c6", "Travel", 1630, 880_000, 1100, ["europe", "night train", "rail"], "Twelve sleeper routes, from cramped couchettes to private cabins with breakfast."],
  ["v32", "How a mixing engineer hears your song", "c1", "Music", 1475, 690_000, 620, ["mixing", "production", "audio"], "The ten-second checks a pro does on every rough mix, and how to fix what they find."],
  ["v33", "Sketch: the group chat has a new member", "c10", "Comedy", 384, 2_240_000, 14, ["sketch", "group chat"], "Everyone is being normal about it. Very normal."],
  ["v34", "The editing trick behind every great trailer", "c11", "Entertainment", 1094, 1_120_000, 40, ["trailer", "editing", "film"], "Rhythm, silence and the 'braam': a cut-by-cut breakdown of five trailers."],
  ["v35", "Today's briefing: the housing market in five charts", "c9", "News", 640, 410_000, 72, ["briefing", "housing", "economy"], "Prices, rates, inventory and what changed this month."],
  ["v36", "Episode 216: designing the cities of 2050", "c3", "Podcasts", 7105, 512_000, 2, ["podcast", "urban design", "architecture"], "Architect Sofia Mendes on density, heat and building neighborhoods people want to walk through."],
];

export const videos: Video[] = videoSeeds.map(
  ([id, title, creatorId, category, durationSec, views, hoursAgo, tags, summary], i) => ({
    id,
    title,
    creatorId,
    category,
    durationSec,
    views,
    likes: Math.round(views * (0.028 + (i % 5) * 0.006)),
    commentCount: Math.round(views * 0.0021),
    publishedAt: ago(hoursAgo),
    tags,
    description: `${summary}\n\nChapters\n0:00 Intro\n1:12 The setup\n4:38 What actually happened\n9:05 Final thoughts\n\nThanks for watching. Subscribe for new videos every week.`,
    thumbnailUrl: img(`thumb-${id}`),
    playback: SAMPLE_MEDIA[i % SAMPLE_MEDIA.length],
    visibility: "public",
  }),
);

type ShortSeed = [id: string, caption: string, creatorId: string, views: number, hoursAgo: number, captions?: string[]];

const shortSeeds: ShortSeed[] = [
  ["s1", "The fastest way to fix a muddy mix", "c1", 1_840_000, 8, ["Your mix sounds muddy?", "Cut 250 hertz on everything but the bass.", "That's it. That's the trick."]],
  ["s2", "Frame-perfect skip, slowed down 10x", "c2", 3_210_000, 20],
  ["s3", "The phone setting you should turn off today", "c4", 2_650_000, 36, ["Go to Settings.", "Find background app refresh.", "Turn it off for apps you rarely use."]],
  ["s4", "Two-ingredient pasta sauce", "c5", 980_000, 50],
  ["s5", "This train window view is unreal", "c6", 1_120_000, 70],
  ["s6", "Pythagoras in 30 seconds, no formulas", "c8", 4_400_000, 100, ["Draw a square on each side.", "Cut the two small ones up.", "They fill the big one exactly."]],
  ["s7", "When the group project is due tomorrow", "c10", 5_020_000, 4],
  ["s8", "One cut that made this scene work", "c11", 760_000, 130],
  ["s9", "The pass that won the game", "c7", 2_090_000, 16],
  ["s10", "Monstera repotting in under a minute", "c13", 54_000, 90],
];

export const shorts: Short[] = shortSeeds.map(([id, caption, creatorId, views, hoursAgo, captions], i) => ({
  id,
  caption,
  creatorId,
  views,
  likes: Math.round(views * 0.07),
  commentCount: Math.round(views * 0.003),
  publishedAt: ago(hoursAgo),
  posterUrl: img(`short-${id}`, 720, 1280),
  playback: SHORT_MEDIA[i % SHORT_MEDIA.length],
  captions,
}));

const commentPool: [string, string, string][] = [
  ["Jordan Ellis", "jordanellis", "The part at 4:38 completely changed how I think about this. Rewatched it three times."],
  ["Priya Natarajan", "priyan", "Production quality on this channel keeps getting better. Seriously underrated."],
  ["Marcus Reid", "mreid", "Can you do a follow-up on the setup you mentioned? Would love the full details."],
  ["Ana Lucía Torres", "analucia", "Watching this at 2am instead of sleeping and I regret nothing."],
  ["Theo Bauer", "theob", "I tried this after the last video and it actually worked. Thank you!"],
  ["Sam Okoro", "samokoro", "The editing in the second half is so clean."],
  ["Hana Kim", "hanakim", "Respectfully disagree with the conclusion, but this was a fair breakdown of both sides."],
];

export function demoCommentsFor(video: Video): Comment[] {
  const creator = creators.find((c) => c.id === video.creatorId)!;
  const seed = Number(video.id.replace(/\D/g, "")) || 1;
  return Array.from({ length: 6 }, (_, k) => {
    const [author, handle, body] = commentPool[(seed + k) % commentPool.length];
    const hasReply = k % 3 === 0;
    return {
      id: `${video.id}-cm${k}`,
      videoId: video.id,
      author,
      authorHandle: handle,
      body,
      likes: Math.round((video.likes / 40) / (k + 1)),
      createdAt: ago(((seed * 7 + k * 11) % 90) + 1),
      replies: hasReply
        ? [
            {
              id: `${video.id}-cm${k}-r0`,
              author: creator.name,
              authorHandle: creator.handle,
              body: "Really appreciate this. More on that soon.",
              likes: Math.round(video.likes / 300),
              createdAt: ago(((seed * 3 + k) % 40) + 1),
              isCreator: true,
            },
          ]
        : [],
    };
  });
}
