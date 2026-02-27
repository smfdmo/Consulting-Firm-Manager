import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Upload, X, Loader2, ImageIcon } from "lucide-react";

interface ImageUploadProps {
  value: string;
  onChange: (url: string) => void;
  placeholder?: string;
  previewSize?: "sm" | "md" | "lg";
  testIdPrefix: string;
}

export function ImageUpload({ value, onChange, placeholder = "Upload image or paste URL", previewSize = "md", testIdPrefix }: ImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sizeClasses = {
    sm: "w-12 h-12",
    md: "w-20 h-20",
    lg: "w-28 h-28",
  };

  async function handleFileUpload(file: File) {
    setError("");
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Upload failed" }));
        throw new Error(err.message);
      }
      const data = await res.json();
      onChange(data.url);
    } catch (e: any) {
      setError(e.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith("image/")) {
      handleFileUpload(file);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-start gap-3">
        {value ? (
          <div className="relative group shrink-0">
            <img
              src={value}
              alt="Preview"
              className={`${sizeClasses[previewSize]} rounded-lg object-contain bg-white border`}
              data-testid={`${testIdPrefix}-preview`}
            />
            <button
              type="button"
              onClick={() => onChange("")}
              className="absolute -top-1.5 -right-1.5 bg-destructive text-destructive-foreground rounded-full w-5 h-5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
              data-testid={`${testIdPrefix}-remove`}
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ) : (
          <div
            className={`${sizeClasses[previewSize]} rounded-lg border-2 border-dashed border-muted-foreground/25 flex items-center justify-center cursor-pointer hover:border-muted-foreground/50 transition-colors`}
            onClick={() => fileInputRef.current?.click()}
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            data-testid={`${testIdPrefix}-dropzone`}
          >
            {uploading ? (
              <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            ) : (
              <ImageIcon className="w-5 h-5 text-muted-foreground/50" />
            )}
          </div>
        )}
        <div className="flex-1 space-y-1.5">
          <div className="flex gap-2">
            <Input
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              className="text-xs h-8"
              data-testid={`${testIdPrefix}-url`}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 px-2.5 shrink-0"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              data-testid={`${testIdPrefix}-upload-btn`}
            >
              {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            </Button>
          </div>
          <p className="text-[10px] text-muted-foreground">Upload an image or paste a URL</p>
        </div>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFileUpload(file);
          e.target.value = "";
        }}
        data-testid={`${testIdPrefix}-file-input`}
      />
    </div>
  );
}
