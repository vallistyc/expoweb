"use client";

import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import "./rich-text-editor.css";

type Props = {
  value: string;
  onChange: (html: string) => void;
};

type BtnProps = {
  label: string;
  onClick: () => void;
  active?: boolean;
  title?: string;
};

// Toolbar button — didefinisikan di module scope (bukan di dalam render).
function Btn({ label, onClick, active, title }: BtnProps) {
  return (
    <button type="button" title={title ?? label} onClick={onClick} className={active ? "is-active" : undefined}>
      {label}
    </button>
  );
}

export default function RichTextEditor({ value, onChange }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3, 4] } }),
      Image,
      Placeholder.configure({ placeholder: "Tulis artikel di sini…" }),
    ],
    content: value,
    editorProps: { attributes: { class: "rte-content" } },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });

  async function onPickImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !editor) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("bucket", "news");
      const response = await fetch("/api/admin/media", { method: "POST", body: formData });
      const data = await response.json();
      if (response.ok && data.url) {
        editor.chain().focus().setImage({ src: data.url, alt: file.name }).run();
      }
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  function setLink() {
    if (!editor) return;
    const previous = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Masukkan tautan (kosongkan untuk menghapus):", previous ?? "https://");
    if (url === null) return;
    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  }

  if (!editor) {
    return <div className="min-h-40 border border-[#d7cbbb] bg-white p-3 text-sm text-[#776a5e]">Memuat editor…</div>;
  }

  return (
    <div className="rte">
      <div className="rte-toolbar">
        <Btn label="H2" active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} />
        <Btn label="H3" active={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} />
        <Btn label="B" title="Bold" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()} />
        <Btn label="I" title="Italic" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()} />
        <Btn label="U" title="Underline" active={editor.isActive("underline")} onClick={() => editor.chain().focus().toggleUnderline().run()} />
        <Btn label="• List" active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()} />
        <Btn label="1. List" active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()} />
        <Btn label="❝" title="Kutipan" active={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()} />
        <Btn label="🔗" title="Tautan" active={editor.isActive("link")} onClick={setLink} />
        <Btn label={uploading ? "Mengunggah…" : "🖼 Gambar"} onClick={() => fileRef.current?.click()} />
        <Btn label="—" title="Garis" onClick={() => editor.chain().focus().setHorizontalRule().run()} />
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={onPickImage} className="hidden" />
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
