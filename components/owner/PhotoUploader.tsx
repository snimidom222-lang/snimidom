import { useQuery } from "@tanstack/react-query";
import { ImagePlus, Loader2, Star, X } from "lucide-react";
import { useRef, useState } from "react";

import { MAX_PHOTO_BYTES, MAX_PHOTOS } from "@/data/listing";
import { photoUrlsQuery, removePhotos, uploadPhoto } from "@/lib/owner-listings";
import { cn } from "@/lib/utils";

const ACCEPT = ["image/jpeg", "image/png", "image/webp"];

/** Photos are uploaded right away; `value` holds storage paths, the first one is the cover. */
export function PhotoUploader({
  userId,
  value,
  onChange,
}: {
  userId: string;
  value: string[];
  onChange: (paths: string[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [local, setLocal] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const stored = value.filter((p) => !local[p]);
  const { data: signed = {} } = useQuery(photoUrlsQuery(stored));
  const latest = useRef(value);
  latest.current = value;

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setError(null);
    const room = MAX_PHOTOS - latest.current.length;
    const picked = [...files].slice(0, Math.max(0, room));
    if (files.length > room) setError(`Можно добавить не больше ${MAX_PHOTOS} фото`);
    for (const file of picked) {
      if (!ACCEPT.includes(file.type)) {
        setError("Подходят фото в форматах JPG, PNG или WebP");
        continue;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        setError("Фото должно быть не больше 10 МБ");
        continue;
      }
      setUploading((n) => n + 1);
      try {
        const path = await uploadPhoto(userId, file);
        setLocal((m) => ({ ...m, [path]: URL.createObjectURL(file) }));
        latest.current = [...latest.current, path];
        onChange(latest.current);
      } catch {
        setError("Не удалось загрузить фото. Попробуйте ещё раз");
      } finally {
        setUploading((n) => n - 1);
      }
    }
    if (inputRef.current) inputRef.current.value = "";
  };

  const remove = (path: string) => {
    onChange(value.filter((p) => p !== path));
    // Fresh uploads are deleted right away; saved photos stay until the house is saved.
    if (local[path]) void removePhotos([path]);
  };

  const makeCover = (path: string) => onChange([path, ...value.filter((p) => p !== path)]);

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {value.map((path, i) => {
          const src = local[path] ?? signed[path];
          return (
            <div key={path} className="group relative aspect-[4/3] overflow-hidden rounded-xl bg-muted">
              {src && <img src={src} alt={`Фото ${i + 1}`} className="size-full object-cover" />}
              {i === 0 ? (
                <span className="absolute left-2 top-2 rounded-full bg-background/95 px-2 py-0.5 text-xs font-medium">
                  Обложка
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => makeCover(path)}
                  className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-background/95 px-2 py-0.5 text-xs font-medium opacity-0 transition-opacity focus:opacity-100 group-hover:opacity-100"
                >
                  <Star className="size-3" aria-hidden /> Сделать обложкой
                </button>
              )}
              <button
                type="button"
                onClick={() => remove(path)}
                aria-label={`Удалить фото ${i + 1}`}
                className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-full bg-background/95 shadow-sm"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
          );
        })}
        {value.length < MAX_PHOTOS && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading > 0}
            className={cn(
              "flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed text-sm text-muted-foreground transition-colors hover:border-primary hover:text-primary",
              uploading > 0 && "cursor-wait",
            )}
          >
            {uploading > 0 ? <Loader2 className="size-6 animate-spin" /> : <ImagePlus className="size-6" />}
            {uploading > 0 ? "Загружаем…" : "Добавить фото"}
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT.join(",")}
        multiple
        className="sr-only"
        aria-label="Выбрать фото дома"
        onChange={(e) => void onFiles(e.target.files)}
      />
      <p className="mt-2 text-xs text-muted-foreground">
        До {MAX_PHOTOS} фото, JPG/PNG/WebP до 10 МБ. Первое фото — обложка в каталоге.
      </p>
      {error && (
        <p className="mt-2 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
