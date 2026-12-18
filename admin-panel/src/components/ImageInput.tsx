import { useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { upload, ApiError } from '../lib/api';
import { Spinner } from './ui';
import { useToast } from '../context/Toast';

export function ImageInput({ value, onChange, endpoint }: { value: string | null | undefined; onChange: (url: string | null) => void; endpoint: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const pick = async (f: File | undefined) => {
    if (!f) return; setBusy(true);
    try { const r = await upload(endpoint, f); onChange(r.url); toast('ok', 'Image uploaded'); }
    catch (e) { toast('err', (e as ApiError).message); } finally { setBusy(false); if (ref.current) ref.current.value = ''; }
  };
  return (
    <div className="flex items-center gap-3">
      {value ? <div className="relative"><img src={value} alt="" className="h-16 w-24 rounded-lg object-cover ring-1 ring-slate-200" />
        <button type="button" onClick={() => onChange(null)} className="absolute -right-2 -top-2 rounded-full bg-white p-0.5 shadow ring-1 ring-slate-200" aria-label="Remove image"><X className="h-3.5 w-3.5" /></button></div>
        : <div className="flex h-16 w-24 items-center justify-center rounded-lg border border-dashed border-slate-300 text-xs text-slate-400">No image</div>}
      <button type="button" className="btn-secondary btn-sm" onClick={() => ref.current?.click()} disabled={busy}>{busy ? <Spinner /> : <ImagePlus className="h-4 w-4" />}Upload</button>
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
    </div>
  );
}
