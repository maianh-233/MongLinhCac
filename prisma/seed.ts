// Dữ liệu mẫu để thử web trên máy: npm run db:seed
// Nội dung truyện mẫu do dự án tự viết, có thể xóa trong trang admin.
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

const stories = [
  {
    title: "Đèn Lồng Đỏ Trên Bến Cũ",
    slug: "den-long-do-tren-ben-cu",
    author: "Mộng Linh Các",
    genres: ["Cổ đại", "Huyền huyễn"],
    status: "ONGOING" as const,
    description:
      "Bến đò Tây Giang mỗi đêm rằm lại có một chiếc đèn lồng đỏ trôi ngược dòng.\nCô lái đò Tiểu Liên quyết định chèo theo nó, và từ đó bước vào một câu chuyện cũ mà cả trấn đã cố quên.",
    chapters: [
      {
        title: "Đêm rằm",
        content:
          "Trăng tháng tám tròn như chiếc mâm đồng treo trên đầu núi.\nTiểu Liên buộc thuyền vào cọc tre, ngồi đếm từng đồng xu khách để lại trong chiếc bát sứ mẻ miệng.\nGió từ thượng nguồn thổi xuống mang theo mùi hoa quế, lẫn trong đó là một mùi hương lạ, như mùi giấy dầu vừa hơ qua lửa.\nNàng ngẩng đầu. Giữa dòng sông đen thẫm, một chiếc đèn lồng đỏ đang lặng lẽ trôi ngược lên phía thượng nguồn.\n“Lại là nó,” nàng thì thầm. Đã ba năm, đêm rằm nào nàng cũng thấy chiếc đèn ấy, nhưng chưa bao giờ dám chèo theo.",
      },
      {
        title: "Người khách không bóng",
        content:
          "Sáng hôm sau, một vị khách mặc áo xanh đứng chờ ở bến từ khi sương còn chưa tan.\nHắn đưa cho Tiểu Liên một lượng bạc, nhiều hơn tiền đò cả tháng của nàng.\n“Đưa ta qua sông, đến miếu Thủy Thần bên kia,” hắn nói.\nTiểu Liên nhận bạc, chống sào đẩy thuyền ra giữa dòng. Nắng sớm rọi xuống mặt nước, nàng chợt nhận ra bên cạnh bóng mình và bóng con thuyền, không hề có bóng của vị khách.\nTay nàng run lên, nhưng sào tre vẫn đều đặn cắm xuống lòng sông.",
      },
      {
        title: "Miếu Thủy Thần",
        content:
          "Miếu Thủy Thần đã bỏ hoang từ đời ông nội Tiểu Liên. Mái ngói vỡ, tượng thần bị rêu phủ kín nửa mặt.\nVị khách áo xanh bước vào, thắp một nén nhang đã cháy sẵn từ bao giờ.\n“Ngươi thấy chiếc đèn lồng rồi phải không?” hắn hỏi mà không quay đầu lại.\nTiểu Liên nắm chặt mái chèo. “Ngài là ai?”\nHắn cười khẽ. “Là người đã thả chiếc đèn ấy, ba mươi năm trước.”",
      },
      {
        title: "Lời hẹn ba mươi năm",
        content:
          "Ba mươi năm trước, trấn Tây Giang có một tiểu thư họ Lâm và một chàng thư sinh nghèo.\nHọ hẹn nhau đêm rằm tháng tám, ai thả đèn lồng đỏ xuống sông trước thì người kia phải chèo theo tìm.\nĐêm ấy nước lũ về. Chàng thư sinh thả đèn rồi chờ mãi bên bến, nhưng con thuyền của tiểu thư không bao giờ tới.\n“Từ đó ta không rời khỏi bến này được nữa,” vị khách nói, giọng nhẹ như gió thổi qua lau sậy.\nTiểu Liên chợt nhớ, bà nội nàng cũng họ Lâm.",
      },
      {
        title: "Chèo ngược dòng",
        content:
          "Rằm tháng chín, Tiểu Liên chờ ở bến từ chập tối.\nKhi chiếc đèn lồng đỏ hiện lên giữa dòng, nàng tháo dây thuyền, chống sào đẩy mạnh.\nNước chảy xiết, nhưng con thuyền lại nhẹ bẫng như có ai đó đang đẩy giúp từ phía sau.\nPhía trước, chiếc đèn lồng chậm dần rồi dừng lại bên một bãi lau trắng xóa.\nỞ đó, có một người đang đứng chờ.",
      },
    ],
  },
  {
    title: "Kiếm Trúc Và Chén Trà Nguội",
    slug: "kiem-truc-va-chen-tra-nguoi",
    author: "Mộng Linh Các",
    genres: ["Kiếm hiệp", "Đời thường"],
    status: "COMPLETED" as const,
    description:
      "Lão Trần bán trà ở chân núi Thanh Vân, ngày ngày ngồi vót kiếm trúc cho lũ trẻ trong làng.\nKhông ai biết lão từng là ai, cho đến ngày một nhóm kiếm khách ghé quán xin một chén trà.",
    chapters: [
      {
        title: "Quán trà chân núi",
        content:
          "Quán trà của lão Trần chỉ có ba chiếc bàn gỗ và một ấm đồng đen bóng.\nKhách qua đường hay chê trà lão nhạt, nhưng ai uống xong cũng ngồi lại thêm một lúc.\nLão không nói nhiều. Khi rảnh tay, lão lại cầm con dao nhỏ vót những thanh trúc thành kiếm cho lũ trẻ.\nThằng Tí hàng xóm có đến bảy thanh kiếm trúc, thanh nào cũng thẳng và nhẹ như lông chim.",
      },
      {
        title: "Ba vị khách",
        content:
          "Chiều hôm ấy, ba kiếm khách áo đen dừng ngựa trước quán.\nNgười đứng đầu đặt thanh kiếm lên bàn, tiếng sắt chạm gỗ vang lên khô khốc.\n“Lão già, ba chén trà nóng.”\nLão Trần rót trà. Tay lão không run, nước không sánh ra ngoài một giọt.\nNgười kiếm khách nhìn đôi tay ấy rất lâu, rồi khẽ nhíu mày.",
      },
      {
        title: "Chén trà nguội",
        content:
          "“Trà nguội rồi,” kiếm khách nói, đẩy chén về phía lão.\n“Trà ở đây vốn không cần nóng,” lão Trần đáp. “Người uống bình tâm thì trà tự ấm.”\nKiếm khách bật cười, tay đặt lên chuôi kiếm. Gió núi bỗng lặng hẳn.\nThằng Tí nấp sau cột quán, ôm chặt thanh kiếm trúc vào ngực.\nLão Trần vẫn ngồi yên, con dao nhỏ trong tay tiếp tục vót một sợi trúc mỏng.",
      },
      {
        title: "Một nhát kiếm trúc",
        content:
          "Không ai thấy lão đứng dậy lúc nào.\nChỉ nghe một tiếng “tách” rất khẽ, thanh kiếm sắt của kiếm khách đã nằm dưới đất, còn thanh kiếm trúc của thằng Tí thì nằm trong tay lão.\n“Về đi,” lão nói. “Núi Thanh Vân không còn ai để các người tìm nữa.”\nBa kiếm khách lên ngựa, đi mất trong bụi đỏ hoàng hôn.\nLão Trần trả kiếm trúc cho thằng Tí, rồi ngồi xuống rót cho mình một chén trà, vẫn nguội như cũ.",
      },
    ],
  },
];

async function main() {
  for (const s of stories) {
    const { chapters, ...data } = s;
    const exists = await prisma.story.findUnique({ where: { slug: data.slug } });
    if (exists) continue;
    await prisma.story.create({
      data: { ...data, chapters: { create: chapters.map((c, i) => ({ ...c, number: i + 1 })) } },
    });
  }
  if ((await prisma.affiliateLink.count()) === 0) {
    await prisma.affiliateLink.create({
      data: { label: "Link mẫu (thay bằng link tiếp thị của bạn)", url: "https://shopee.vn/" },
    });
  }
  await prisma.setting.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
  await seedReaders();
  console.log("Đã tạo dữ liệu mẫu.");
}

/** Ngày "YYYY-MM-DD" giờ Việt Nam, lùi `daysAgo` ngày. */
function vnDay(daysAgo: number) {
  return new Date(Date.now() + 7 * 3_600_000 - daysAgo * 86_400_000).toISOString().slice(0, 10);
}

// Độc giả mẫu (mật khẩu: docgia123), chấm sao, bình luận, báo lỗi, lượt đọc theo ngày
async function seedReaders() {
  const passwordHash = await bcrypt.hash("docgia123", 10);
  const readers = await Promise.all(
    [
      { email: "lan@example.com", name: "Lan Nhi" },
      { email: "minh@example.com", name: "Minh Khôi" },
    ].map((r) =>
      prisma.user.upsert({
        where: { email: r.email },
        update: {},
        create: { ...r, passwordHash, emailVerifiedAt: new Date() },
      }),
    ),
  );

  const all = await prisma.story.findMany({
    where: { slug: { in: stories.map((s) => s.slug) } },
    include: { chapters: { orderBy: { number: "asc" }, select: { id: true } } },
  });

  for (const [si, story] of all.entries()) {
    // Chấm sao
    for (const [ri, reader] of readers.entries()) {
      const stars = 5 - ((si + ri) % 2);
      await prisma.rating.upsert({
        where: { storyId_userId: { storyId: story.id, userId: reader.id } },
        update: {},
        create: { storyId: story.id, userId: reader.id, stars },
      });
    }
    const agg = await prisma.rating.aggregate({ where: { storyId: story.id }, _sum: { stars: true }, _count: true });
    await prisma.$executeRaw`UPDATE "Story" SET "ratingSum" = ${agg._sum.stars ?? 0}, "ratingCount" = ${agg._count} WHERE "id" = ${story.id}`;

    // Bình luận: một bình luận chung + một câu trả lời, một bình luận ở chương 1
    if ((await prisma.comment.count({ where: { storyId: story.id } })) === 0) {
      const top = await prisma.comment.create({
        data: { storyId: story.id, userId: readers[0].id, content: "Văn phong nhẹ nhàng quá, mong tác giả ra chương đều nha!" },
      });
      await prisma.comment.create({
        data: { storyId: story.id, userId: readers[1].id, parentId: top.id, content: "Đồng ý, đọc trước khi ngủ rất hợp." },
      });
      await prisma.comment.create({
        data: { storyId: story.id, chapterId: story.chapters[0].id, userId: readers[1].id, content: "Mở đầu cuốn ghê." },
      });
    }

    // Lượt đọc theo ngày trong 30 ngày gần nhất
    for (let d = 0; d < 30; d++) {
      const date = vnDay(d);
      const views = ((si + 3) * (d + 7) * 13) % 90 + 10;
      await prisma.storyDailyStat.upsert({
        where: { storyId_date: { storyId: story.id, date } },
        update: {},
        create: { storyId: story.id, date, views },
      });
    }
  }

  // Một báo lỗi mẫu đang chờ xử lý
  const firstChapter = all[0]?.chapters[1];
  if (firstChapter && (await prisma.chapterReport.count()) === 0) {
    await prisma.chapterReport.create({
      data: {
        chapterId: firstChapter.id,
        userId: readers[0].id,
        reason: "TYPO",
        note: "Đoạn cuối hình như gõ nhầm chữ.",
        ipHash: "seed",
      },
    });
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
