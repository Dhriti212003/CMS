"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import LinkExtension from "@tiptap/extension-link";
import ImageExtension from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableCell } from "@tiptap/extension-table-cell";
import { TableHeader } from "@tiptap/extension-table-header";
import { useState } from "react";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Link2,
  ImagePlus,
  Table as TableIcon,
  Undo2,
  Redo2,
  PackagePlus,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { MediaPickerDialog } from "./media-picker-dialog";

export interface ProductInsertOption {
  id: string;
  label: string;
  slug: string;
}

export function TiptapEditor({
  value,
  onChange,
  products = [],
}: {
  value: string;
  onChange: (html: string) => void;
  products?: ProductInsertOption[];
}) {
  const [mediaOpen, setMediaOpen] = useState(false);
  const [productPickerOpen, setProductPickerOpen] = useState(false);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
      }),
      Underline,
      LinkExtension.configure({
        openOnClick: false,
        HTMLAttributes: { rel: "noopener noreferrer" },
      }),
      ImageExtension.configure({
        HTMLAttributes: { class: "rounded-xl max-w-full h-auto" },
      }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({
        placeholder:
          "Write helpful buying guidance, honest pros/cons, and practical comparison advice...",
      }),
    ],
    content: value,
    onUpdate({ editor: instance }) {
      onChange(instance.getHTML());
    },
    editorProps: {
      attributes: {
        class:
          "editorial-prose min-h-[340px] px-4 py-3 focus:outline-none max-w-none",
      },
    },
  });

  if (!editor) {
    return (
      <div className="min-h-[380px] animate-pulse rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
    );
  }

  function handleSetLink() {
    if (!editor) return;
    const previous = editor.getAttributes("link").href || "";
    const url = window.prompt("Enter link URL (https://... or /products/...):", previous);
    if (url === null) return;
    if (url.trim() === "") {
      editor.chain().focus().unsetLink().run();
      return;
    }
    if (!/^(https?:\/\/|\/)/i.test(url.trim())) {
      window.alert("Only http(s):// or relative / paths are allowed.");
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  }

  const ToolbarBtn = ({
    onClick,
    active = false,
    title,
    children,
  }: {
    onClick: () => void;
    active?: boolean;
    title: string;
    children: React.ReactNode;
  }) => (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className={cn(
        "rounded-md p-2 text-sm transition-colors",
        active
          ? "bg-[var(--accent-primary)] text-white"
          : "text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
      )}
    >
      {children}
    </button>
  );

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/60 p-2">
        <ToolbarBtn
          title="Heading 2"
          active={editor.isActive("heading", { level: 2 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          <Heading2 className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Heading 3"
          active={editor.isActive("heading", { level: 3 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        >
          <Heading3 className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Bold"
          active={editor.isActive("bold")}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Italic"
          active={editor.isActive("italic")}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Underline"
          active={editor.isActive("underline")}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <UnderlineIcon className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Bullet list"
          active={editor.isActive("bulletList")}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Numbered list"
          active={editor.isActive("orderedList")}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Blockquote"
          active={editor.isActive("blockquote")}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          <Quote className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Add or edit link"
          active={editor.isActive("link")}
          onClick={handleSetLink}
        >
          <Link2 className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Insert image from Media Library"
          onClick={() => setMediaOpen(true)}
        >
          <ImagePlus className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Insert comparison table"
          onClick={() =>
            editor
              .chain()
              .focus()
              .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
              .run()
          }
        >
          <TableIcon className="h-4 w-4" />
        </ToolbarBtn>
        {products.length > 0 && (
          <div className="relative">
            <ToolbarBtn
              title="Insert product link"
              onClick={() => setProductPickerOpen((v) => !v)}
            >
              <PackagePlus className="h-4 w-4" />
            </ToolbarBtn>
            {productPickerOpen && (
              <div className="absolute left-0 top-10 z-20 max-h-60 w-64 overflow-y-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-2 shadow-lg">
                <p className="px-2 py-1 text-xs font-medium text-[var(--text-muted)]">
                  Insert link to product
                </p>
                {products.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      editor
                        .chain()
                        .focus()
                        .insertContent(
                          `<p><a href="/products/${p.slug}">${p.label}</a></p>`
                        )
                        .run();
                      setProductPickerOpen(false);
                    }}
                    className="block w-full truncate rounded-md px-2 py-1.5 text-left text-xs hover:bg-[var(--bg-surface)]"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        <div className="ml-auto flex items-center gap-1">
          <ToolbarBtn
            title="Undo"
            onClick={() => editor.chain().focus().undo().run()}
          >
            <Undo2 className="h-4 w-4" />
          </ToolbarBtn>
          <ToolbarBtn
            title="Redo"
            onClick={() => editor.chain().focus().redo().run()}
          >
            <Redo2 className="h-4 w-4" />
          </ToolbarBtn>
        </div>
      </div>

      <EditorContent editor={editor} />

      <MediaPickerDialog
        open={mediaOpen}
        onOpenChange={setMediaOpen}
        variant="editorial"
        title="Insert article image"
        onSelect={(media) => {
          editor
            .chain()
            .focus()
            .setImage({
              src: media.url,
              alt: media.altText || media.fileName,
            })
            .run();
        }}
      />
    </div>
  );
}
