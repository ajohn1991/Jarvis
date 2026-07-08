"use client";

import { useState, useRef } from "react";
import { Camera, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PhotoUpload({ jobId }: { jobId: string }) {
  const [loading, setLoading] = useState(false);
  const [photos, setPhotos] = useState<Array<{ id: string; public_url: string; photo_type: string }>>([]);
  const [photoType, setPhotoType] = useState<"before" | "after" | "issue">("after");
  const inputRef = useRef<HTMLInputElement>(null);

  async function loadPhotos() {
    const res = await fetch(`/api/portal/jobs/${jobId}/photos`);
    if (res.ok) setPhotos(await res.json());
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    try {
      const reader = new FileReader();
      const dataUrl = await new Promise<string>((resolve) => {
        reader.onload = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });

      const res = await fetch(`/api/portal/jobs/${jobId}/photos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photo_type: photoType, image_data: dataUrl }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Upload failed");
      }

      await loadPhotos();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setLoading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-3 border-t border-slate-800 pt-3">
      <p className="text-xs font-medium text-slate-500 uppercase">Job Photos</p>

      {photos.length > 0 && (
        <div className="flex gap-2 overflow-x-auto">
          {photos.map((p) => (
            <img
              key={p.id}
              src={p.public_url}
              alt={p.photo_type}
              className="h-16 w-16 rounded-lg object-cover border border-slate-700"
            />
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <select
          value={photoType}
          onChange={(e) => setPhotoType(e.target.value as "before" | "after" | "issue")}
          className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-300"
        >
          <option value="before">Before</option>
          <option value="after">After</option>
          <option value="issue">Issue</option>
        </select>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => inputRef.current?.click()}
          disabled={loading}
        >
          <Camera className="h-3 w-3" />
          {loading ? "Uploading..." : "Add Photo"}
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={handleUpload}
        />
      </div>
    </div>
  );
}
