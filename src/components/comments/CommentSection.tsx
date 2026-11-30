import { getCurrentUser } from "@/lib/reader-auth";
import { getCommentPage } from "@/lib/comments";
import { CommentThread } from "./CommentThread";

type Props = {
  storyId: number;
  /** null = bình luận chung của truyện */
  chapterId: number | null;
  /** Đường dẫn trang hiện tại, để đăng nhập xong quay lại đúng chỗ */
  path: string;
  title?: string;
};

/** Khung bình luận cuối trang truyện / cuối chương. Tải sẵn trang đầu trên server. */
export async function CommentSection({ storyId, chapterId, path, title = "Bình luận" }: Props) {
  const user = await getCurrentUser();
  const first = await getCommentPage(storyId, chapterId, user?.id ?? null);
  return (
    <section id="binh-luan" className="scroll-mt-6" aria-labelledby="binh-luan-title">
      <h2 id="binh-luan-title" className="heading-orn mb-4 text-xl">
        {title}
      </h2>
      <CommentThread
        // đổi chương thì làm mới hoàn toàn danh sách
        key={`${storyId}:${chapterId ?? "story"}`}
        storyId={storyId}
        chapterId={chapterId}
        initial={first}
        user={user?.verified ? { name: user.name } : null}
        loginHref={`/dang-nhap?tiep=${encodeURIComponent(`${path}#binh-luan`)}`}
      />
    </section>
  );
}
