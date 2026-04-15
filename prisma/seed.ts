import { Plan, PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

type SeedManga = {
  title: string;
  description: string;
  author: string;
  genre: string;
  coverImage: string;
};

const CURATED_MANGAS: SeedManga[] = [
  {
    title: "Berserk",
    description:
      "Guts carves his way through a brutal dark-fantasy world, chasing survival, revenge, and the people who shattered his life.",
    author: "Kentarou Miura",
    genre: "Action",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30002-Cul4OeN7bYtn.jpg",
  },
  {
    title: "JoJo's Bizarre Adventure: Part 7 - Steel Ball Run",
    description:
      "Johnny Joestar and Gyro Zeppeli enter a transcontinental race that turns into a supernatural battle across the American frontier.",
    author: "Hirohiko Araki",
    genre: "Adventure",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx31706-lRncu9VbcBB7.png",
  },
  {
    title: "Vagabond",
    description:
      "Takezo begins the long transformation into Miyamoto Musashi, searching for strength, meaning, and mastery through the sword.",
    author: "Takehiko Inoue",
    genre: "Action",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30656-9mW113O7rDnA.png",
  },
  {
    title: "One Piece",
    description:
      "Luffy sails toward the Grand Line with impossible ambition, building a crew and chasing the greatest treasure in the world.",
    author: "Eiichirou Oda",
    genre: "Adventure",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30013-BeslEMqiPhlk.jpg",
  },
  {
    title: "Monster",
    description:
      "A gifted surgeon saves the wrong life and is pulled into a quiet, terrifying chase for the truth behind a perfect monster.",
    author: "Naoki Urasawa",
    genre: "Thriller",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30001-Knby7l1jevE7.jpg",
  },
  {
    title: "Vinland Saga",
    description:
      "Thorfinn grows from vengeance-driven child warrior into a man forced to question violence, freedom, and the meaning of home.",
    author: "Makoto Yukimura",
    genre: "Action",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30642-0mjRDkf4THpo.jpg",
  },
  {
    title: "Slam Dunk",
    description:
      "A reckless delinquent stumbles into basketball and discovers the drive, teamwork, and rivalry that change his life.",
    author: "Takehiko Inoue",
    genre: "Sports",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30051-5KJyPlO7z5F4.png",
  },
  {
    title: "Land of the Lustrous",
    description:
      "Fragile gem-being Phos searches for purpose in a dazzling, mysterious world under constant threat from lunar invaders.",
    author: "Haruko Ichikawa",
    genre: "Fantasy",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx74489-5HtDCFfut8Be.jpg",
  },
  {
    title: "Fullmetal Alchemist",
    description:
      "The Elric brothers cross a war-scarred world of alchemy, sacrifice, and state secrets to reclaim what they lost.",
    author: "Hiromu Arakawa",
    genre: "Fantasy",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30025-mpPVpCKFTowt.png",
  },
  {
    title: "Real",
    description:
      "Three young men face injury, disability, and directionless lives while basketball becomes the thread that binds them together.",
    author: "Takehiko Inoue",
    genre: "Sports",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30657-AzyyUOWMJ6fd.png",
  },
  {
    title: "Haikyu!!",
    description:
      "Hinata throws himself into volleyball with relentless energy, turning rivalry and teamwork into one of manga's best sports runs.",
    author: "Haruichi Furudate",
    genre: "Sports",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx65243-mR4MnJFmfaOF.png",
  },
  {
    title: "Kingdom",
    description:
      "Xin rises from war orphan to battlefield force during China's Warring States era, chasing the dream of becoming a great general.",
    author: "Yasuhisa Hara",
    genre: "Action",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/nx46765-KPXir4sRqJBW.png",
  },
  {
    title: "Ashita no Joe",
    description:
      "Joe Yabuki brings raw talent and self-destruction into the boxing ring, shaping one of manga's defining underdog stories.",
    author: "Ikki Kajiwara",
    genre: "Sports",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx31303-l21HJn9AXl7w.jpg",
  },
  {
    title: "Grand Blue Dreaming",
    description:
      "Iori expects a fresh college life by the sea and instead gets diving, chaos, and nonstop comedy with an unforgettable cast.",
    author: "Kenji Inoue",
    genre: "Comedy",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx87395-axsA49kSZp72.jpg",
  },
  {
    title: "Yotsuba&!",
    description:
      "Yotsuba turns ordinary days into adventures, making neighborhood life feel endlessly warm, funny, and surprising.",
    author: "Kiyohiko Azuma",
    genre: "Slice of Life",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30104-sUVzNlTWZ5cu.jpg",
  },
  {
    title: "Nana",
    description:
      "Two women named Nana chase love, music, and adulthood in Tokyo while their friendship carries both of them through the fallout.",
    author: "Ai Yazawa",
    genre: "Romance",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30028-VJqBC1ar6AxE.png",
  },
  {
    title: "Goodnight Punpun",
    description:
      "Punpun grows up under the weight of loneliness, desire, and self-destruction in a coming-of-age story that never looks away.",
    author: "Inio Asano",
    genre: "Psychological",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx34632-5xMDkx3pXsEh.png",
  },
  {
    title: "20th Century Boys",
    description:
      "Childhood memories, cult symbolism, and a growing apocalypse pull Kenji and his friends back into the promise they made as boys.",
    author: "Naoki Urasawa",
    genre: "Mystery",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30003-E84fwIh22LAQ.jpg",
  },
  {
    title: "Hunter x Hunter",
    description:
      "Gon leaves home to become a Hunter, stepping into a dangerous world where every arc rewrites what shonen adventure can be.",
    author: "Yoshihiro Togashi",
    genre: "Adventure",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30026-uCvXMudMzmwI.jpg",
  },
  {
    title: "Delicious in Dungeon",
    description:
      "A rescue mission turns into a monster-cooking fantasy as Laios and his party eat their way through a living dungeon.",
    author: "Ryouko Kui",
    genre: "Fantasy",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx86082-MXizJxzbijdd.jpg",
  },
];

function subscriptionState(plan: Plan) {
  return {
    plan,
    stripeCustomerId: null,
    stripeSubscriptionId: null,
    stripePriceId: null,
    stripeStatus: null,
    lastCheckoutSessionId: null,
    currentPeriodEnd: null,
    cancelAtPeriodEnd: false,
  };
}

function buildDemoChapters(title: string, description: string) {
  return [
    {
      title: "Preview 01",
      content: `${title} preview chapter 1.\n\n${description}\n\nThis sample introduces the premise, tone, and lead cast for the reading demo.`,
      orderIndex: 1,
      isPreview: true,
    },
    {
      title: "Preview 02",
      content: `${title} preview chapter 2.\n\nThe second preview expands the central conflict and gives readers a stronger feel for the series.`,
      orderIndex: 2,
      isPreview: true,
    },
    {
      title: "Premium Sample 01",
      content: `${title} premium sample chapter 1.\n\nThis locked chapter shows how premium access extends beyond the free previews.`,
      orderIndex: 3,
      isPreview: false,
    },
    {
      title: "Premium Sample 02",
      content: `${title} premium sample chapter 2.\n\nThis final sample acts as a premium-only continuation for the seeded library demo.`,
      orderIndex: 4,
      isPreview: false,
    },
  ];
}

async function upsertSeedUser({
  email,
  password,
  name,
  role,
  plan,
}: {
  email: string;
  password: string;
  name: string;
  role: Role;
  plan: Plan;
}) {
  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      password: hashedPassword,
      name,
      role,
      deletedAt: null,
      subscription: {
        upsert: {
          update: subscriptionState(plan),
          create: { plan },
        },
      },
    },
    create: {
      email,
      password: hashedPassword,
      name,
      role,
      subscription: { create: { plan } },
    },
  });

  console.log(`[seed] user ready: ${user.email}`);
}

async function upsertCuratedManga(manga: SeedManga) {
  const chapters = buildDemoChapters(manga.title, manga.description);
  const existing = await prisma.manga.findFirst({
    where: { title: manga.title },
    select: { id: true },
  });

  if (existing) {
    await prisma.chapter.deleteMany({ where: { mangaId: existing.id } });
    await prisma.manga.update({
      where: { id: existing.id },
      data: {
        description: manga.description,
        author: manga.author,
        genre: manga.genre,
        coverImage: manga.coverImage,
        deletedAt: null,
        chapters: { create: chapters },
      },
    });
    console.log(`[seed] manga updated: ${manga.title}`);
    return;
  }

  await prisma.manga.create({
    data: {
      title: manga.title,
      description: manga.description,
      author: manga.author,
      genre: manga.genre,
      coverImage: manga.coverImage,
      chapters: { create: chapters },
    },
  });

  console.log(`[seed] manga created: ${manga.title}`);
}

async function main() {
  console.log("[seed] seeding database...");

  await upsertSeedUser({
    email: "admin@manga.com",
    password: "Admin@123456",
    name: "Super Admin",
    role: Role.ADMIN,
    plan: Plan.PREMIUM,
  });

  await upsertSeedUser({
    email: "user@manga.com",
    password: "User@123456",
    name: "Free User",
    role: Role.USER,
    plan: Plan.FREE,
  });

  await upsertSeedUser({
    email: "premium@manga.com",
    password: "Premium@123456",
    name: "Premium User",
    role: Role.USER,
    plan: Plan.PREMIUM,
  });

  for (const manga of CURATED_MANGAS) {
    await upsertCuratedManga(manga);
  }

  console.log("");
  console.log("[seed] accounts:");
  console.log("  admin@manga.com   | Admin@123456");
  console.log("  user@manga.com    | User@123456");
  console.log("  premium@manga.com | Premium@123456");
  console.log(`[seed] curated manga count: ${CURATED_MANGAS.length}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
