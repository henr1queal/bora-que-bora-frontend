"use client";

import { useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Quote,
  Heading2,
  Heading3,
  LinkIcon,
  Unlink,
  Check,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Toggle } from "@/components/ui/toggle";
import { cn } from "@/lib/utils";

export function RichTextEditor({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}) {
  const [linkDraft, setLinkDraft] = useState<string | null>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        codeBlock: false,
        code: false,
        horizontalRule: false,
        strike: false,
        link: false, // configuramos nossa própria instância logo abaixo (openOnClick, rel, etc.)
      }),
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: { rel: "noopener noreferrer nofollow" },
      }),
      Placeholder.configure({ placeholder: placeholder ?? "Descreva o evento..." }),
    ],
    content: value,
    editorProps: {
      attributes: {
        class:
          "prose prose-sm prose-neutral dark:prose-invert max-w-none min-h-40 px-3 py-2.5 focus:outline-none",
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });

  if (!editor) return null;

  function confirmLink() {
    if (!editor) return;
    const url = linkDraft?.trim();
    if (url) {
      editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
    }
    setLinkDraft(null);
  }

  return (
    <div className="rounded-lg border border-input bg-transparent">
      <div className="flex flex-wrap items-center gap-1 border-b p-1.5">
        <Toggle
          size="sm"
          pressed={editor.isActive("bold")}
          onPressedChange={() => editor.chain().focus().toggleBold().run()}
          aria-label="Negrito"
        >
          <Bold className="size-4" />
        </Toggle>
        <Toggle
          size="sm"
          pressed={editor.isActive("italic")}
          onPressedChange={() => editor.chain().focus().toggleItalic().run()}
          aria-label="Itálico"
        >
          <Italic className="size-4" />
        </Toggle>
        <div className="mx-1 h-5 w-px bg-border" />
        <Toggle
          size="sm"
          pressed={editor.isActive("heading", { level: 2 })}
          onPressedChange={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          aria-label="Título 2"
        >
          <Heading2 className="size-4" />
        </Toggle>
        <Toggle
          size="sm"
          pressed={editor.isActive("heading", { level: 3 })}
          onPressedChange={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          aria-label="Título 3"
        >
          <Heading3 className="size-4" />
        </Toggle>
        <div className="mx-1 h-5 w-px bg-border" />
        <Toggle
          size="sm"
          pressed={editor.isActive("bulletList")}
          onPressedChange={() => editor.chain().focus().toggleBulletList().run()}
          aria-label="Lista com marcadores"
        >
          <List className="size-4" />
        </Toggle>
        <Toggle
          size="sm"
          pressed={editor.isActive("orderedList")}
          onPressedChange={() => editor.chain().focus().toggleOrderedList().run()}
          aria-label="Lista numerada"
        >
          <ListOrdered className="size-4" />
        </Toggle>
        <Toggle
          size="sm"
          pressed={editor.isActive("blockquote")}
          onPressedChange={() => editor.chain().focus().toggleBlockquote().run()}
          aria-label="Citação"
        >
          <Quote className="size-4" />
        </Toggle>
        <div className="mx-1 h-5 w-px bg-border" />
        {linkDraft !== null ? (
          <div className="flex items-center gap-1">
            <Input
              autoFocus
              value={linkDraft}
              onChange={(e) => setLinkDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  confirmLink();
                }
                if (e.key === "Escape") setLinkDraft(null);
              }}
              placeholder="https://..."
              className="h-7 w-44 text-xs"
            />
            <Button type="button" size="icon" variant="ghost" className="size-7" onClick={confirmLink}>
              <Check className="size-3.5" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-7"
              onClick={() => setLinkDraft(null)}
            >
              <X className="size-3.5" />
            </Button>
          </div>
        ) : (
          <>
            <Toggle
              size="sm"
              pressed={editor.isActive("link")}
              onPressedChange={() => setLinkDraft(editor.getAttributes("link").href ?? "")}
              aria-label="Adicionar link"
            >
              <LinkIcon className="size-4" />
            </Toggle>
            {editor.isActive("link") && (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-7"
                onClick={() => editor.chain().focus().unsetLink().run()}
                aria-label="Remover link"
              >
                <Unlink className="size-3.5" />
              </Button>
            )}
          </>
        )}
      </div>
      <EditorContent editor={editor} className={cn("[&_.ProseMirror]:min-h-40")} />
    </div>
  );
}
