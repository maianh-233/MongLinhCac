"use client";

import { Save } from "lucide-react";
import { saveStory } from "@/app/admin/actions";
import { FormMessage, SubmitButton, useFormAction } from "./FormBits";

type Story = {
  id: number;
  title: string;
  slug: string;
  author: string;
  coverUrl: string;
  description: string;
  genres: string[];
  status: "ONGOING" | "COMPLETED";
};

export function StoryForm({ story }: { story?: Story }) {
  const { state, onSubmit, pending } = useFormAction(saveStory);
  return (
    <form onSubmit={onSubmit} className="card space-y-4 p-5 sm:p-6">
      {story && <input type="hidden" name="id" value={story.id} />}
      <div>
        <label className="label" htmlFor="title">
          Tên truyện *
        </label>
        <input id="title" name="title" className="input" defaultValue={story?.title} required />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="slug">
            Đường dẫn (slug)
          </label>
          <input id="slug" name="slug" className="input" defaultValue={story?.slug} placeholder="Để trống: tự tạo từ tên" />
        </div>
        <div>
          <label className="label" htmlFor="author">
            Tác giả
          </label>
          <input id="author" name="author" className="input" defaultValue={story?.author} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="coverUrl">
          Link ảnh bìa
        </label>
        <input id="coverUrl" name="coverUrl" className="input" defaultValue={story?.coverUrl} placeholder="https://…" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="genres">
            Thể loại (cách nhau bằng dấu phẩy)
          </label>
          <input
            id="genres"
            name="genres"
            className="input"
            defaultValue={story?.genres.join(", ")}
            placeholder="Tiên hiệp, Cổ đại, Ngôn tình"
          />
        </div>
        <div>
          <label className="label" htmlFor="status">
            Tình trạng
          </label>
          <select id="status" name="status" className="input" defaultValue={story?.status ?? "ONGOING"}>
            <option value="ONGOING">Đang ra</option>
            <option value="COMPLETED">Hoàn thành</option>
          </select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="description">
          Giới thiệu truyện
        </label>
        <textarea id="description" name="description" rows={6} className="input" defaultValue={story?.description} />
      </div>
      <FormMessage state={state} />
      <SubmitButton pending={pending}>
        <Save size={17} /> {story ? "Lưu thay đổi" : "Tạo truyện"}
      </SubmitButton>
    </form>
  );
}
