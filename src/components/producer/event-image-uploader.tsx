"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { ImageIcon, Loader2, Upload } from "lucide-react";
import { uploadEventImage } from "@/lib/api/core-client";
import { revalidateTagClient } from "@/lib/revalidate-client";
import { Button } from "@/components/ui/button";
import type { EventOutput } from "@/lib/types";

export function EventImageUploader({
  eventId,
  imageThumbnailUrl,
  onUploaded,
}: {
  eventId: string;
  imageThumbnailUrl: string | null;
  onUploaded: (event: EventOutput) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  async function handleFileSelected(file: File) {
    setIsUploading(true);
    const result = await uploadEventImage(eventId, file);
    setIsUploading(false);
    if (inputRef.current) inputRef.current.value = "";

    if (!result.ok) {
      toast.error(result.message);
      return;
    }

    revalidateTagClient(`event:${eventId}`);
    toast.success("Imagem atualizada.");
    onUploaded(result.data);
  }

  return (
    <div className="flex items-center gap-4">
      <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-muted">
        {imageThumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- host arbitrário (bucket OCI), não vale configurar remotePatterns
          <img src={imageThumbnailUrl} alt="" className="size-full object-cover" />
        ) : (
          <ImageIcon className="size-6 text-muted-foreground" />
        )}
      </div>
      <div className="space-y-1.5">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFileSelected(file);
          }}
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="gap-1.5"
          disabled={isUploading}
          onClick={() => inputRef.current?.click()}
        >
          {isUploading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
          {isUploading ? "Enviando..." : imageThumbnailUrl ? "Trocar imagem" : "Enviar imagem"}
        </Button>
        <p className="text-xs text-muted-foreground">
          Aparece na listagem de eventos e na página do evento. Convertida automaticamente para WebP.
        </p>
      </div>
    </div>
  );
}
