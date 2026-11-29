"use client";

import { useRef, useState } from "react";
import { Save, Sparkles } from "lucide-react";
import { savePost } from "@/app/admin/actions";
import { PLATFORMS, REPEAT_LABEL, buildCaption, type CaptionStory, type PlatformId, type RepeatId } from "@/lib/schedule";
import { FormMessage, SubmitButton, useFormAction } from "./FormBits";
import { PlatformIcon } from "./PlatformBadge";

type Story = CaptionStory & { id: number };

type Props = {
  stories: Story[];
  siteUrl: string;
  defaultWhen: string;
  post?: {
    id: number;
    storyId: number | null;
    platform: PlatformId;
    scheduledAt: string;
    repeat: RepeatId;
    note: string;
    caption: string;
  };
  presetStoryId?: number;
};

export function PostForm({ stories, siteUrl, defaultWhen, post, presetStoryId }: Props) {
  const { state, onSubmit, pending } = useFormAction(savePost);
  const [platform, setPlatform] = useState<PlatformId>(post?.platform ?? "FACEBOOK");
  const [storyId, setStoryId] = useState<string>(String(post?.storyId ?? presetStoryId ?? ""));
  const captionRef = useRef<HTMLTextAreaElement>(null);

  const generate = () => {
    const story = stories.find((s) => String(s.id) === storyId);
    if (!story || !captionRef.current) return;
    if (captionRef.current.value.trim() && !confirm("Thay văn án hiện tại bằng văn án tự soạn?")) return;
    captionRef.current.value = buildCaption(story, platform, siteUrl);
  };

  return (
    <form onSubmit={onSubmit} className="card space-y-5 p-5 sm:p-6">
      {post && <input type="hidden" name="id" value={post.id} />}

      <fieldset>
        <legend className="label">Nền tảng *</legend>
        <div className="grid grid-cols-2 gap-3">
          {(Object.keys(PLATFORMS) as PlatformId[]).map((p) => (
            <label
              key={p}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border-2 p-3 transition-colors ${
                platform === p ? "border-son bg-son/5" : "border-gold/40 hover:border-gold"
              }`}
            >
              <input
                type="radio"
                name="platform"
                value={p}
                checked={platform === p}
                onChange={() => setPlatform(p)}
                className="sr-only"
              />
              <PlatformIcon platform={p} size={36} />
              <span className="font-semibold">{PLATFORMS[p].label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="storyId">
            Truyện
          </label>
          <select id="storyId" name="storyId" className="input" value={storyId} onChange={(e) => setStoryId(e.target.value)}>
            <option value="">— Không gắn truyện —</option>
            {stories.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="note">
            Ghi chú (đăng ở trang / nhóm nào)
          </label>
          <input id="note" name="note" className="input" defaultValue={post?.note} placeholder="Ví dụ: Fanpage Mộng Linh Các" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="scheduledAt">
            Ngày giờ đăng (giờ Việt Nam) *
          </label>
          <input
            id="scheduledAt"
            name="scheduledAt"
            type="datetime-local"
            className="input"
            defaultValue={post?.scheduledAt ?? defaultWhen}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="repeat">
            Lặp lại
          </label>
          <select id="repeat" name="repeat" className="input" defaultValue={post?.repeat ?? "NONE"}>
            {(Object.keys(REPEAT_LABEL) as RepeatId[]).map((r) => (
              <option key={r} value={r}>
                {REPEAT_LABEL[r]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <div className="mb-1 flex flex-wrap items-end justify-between gap-2">
          <label className="label !mb-0" htmlFor="caption">
            Văn án
          </label>
          <button
            type="button"
            onClick={generate}
            disabled={!storyId}
            className="btn-ghost !px-3 !py-1.5 text-sm disabled:opacity-40"
            title={storyId ? "" : "Chọn truyện trước"}
          >
            <Sparkles size={15} /> Tự soạn văn án cho {PLATFORMS[platform].label}
          </button>
        </div>
        <textarea
          ref={captionRef}
          id="caption"
          name="caption"
          rows={10}
          className="input leading-relaxed"
          defaultValue={post?.caption}
          placeholder="Nội dung bài đăng. Bấm “Tự soạn văn án” để tạo nhanh từ thông tin truyện."
        />
      </div>

      <FormMessage state={state} />
      <SubmitButton pending={pending}>
        <Save size={17} /> {post ? "Lưu lịch" : "Tạo lịch đăng"}
      </SubmitButton>
    </form>
  );
}
