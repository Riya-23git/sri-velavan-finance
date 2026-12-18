import { Plus, Trash2 } from 'lucide-react';

/** Edits an array of simple objects with typed columns. */
export function ListEditor<T extends Record<string, unknown>>({ items, onChange, columns, blank, addLabel }: {
  items: T[]; onChange: (v: T[]) => void; blank: T; addLabel: string;
  columns: { key: keyof T & string; label: string; type?: 'text' | 'number' | 'select'; options?: { value: string; label: string }[]; width?: string }[];
}) {
  const update = (i: number, k: string, v: unknown) => onChange(items.map((it, j) => (j === i ? { ...it, [k]: v } : it)));
  return (
    <div className="space-y-2">
      {items.map((it, i) => (
        <div key={i} className="flex flex-wrap items-end gap-2 rounded-lg bg-slate-50 p-2">
          {columns.map((c) => (
            <label key={c.key} className={c.width ?? 'flex-1 min-w-[120px]'}>
              <span className="label">{c.label}</span>
              {c.type === 'select' ? (
                <select className="input" value={String(it[c.key] ?? '')} onChange={(e) => update(i, c.key, e.target.value)}>{c.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
              ) : (
                <input className="input" type={c.type === 'number' ? 'number' : 'text'} step="any" value={String(it[c.key] ?? '')}
                  onChange={(e) => update(i, c.key, c.type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value)} />
              )}
            </label>
          ))}
          <button type="button" className="btn-danger btn-sm mb-0.5" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="Remove"><Trash2 className="h-4 w-4" /></button>
        </div>
      ))}
      <button type="button" className="btn-secondary btn-sm" onClick={() => onChange([...items, { ...blank }])}><Plus className="h-4 w-4" />{addLabel}</button>
    </div>
  );
}

export function StringListEditor({ items, onChange, addLabel }: { items: string[]; onChange: (v: string[]) => void; addLabel: string }) {
  return (
    <div className="space-y-2">
      {items.map((s, i) => (
        <div key={i} className="flex gap-2">
          <input className="input" value={s} onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))} />
          <button type="button" className="btn-danger btn-sm" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="Remove"><Trash2 className="h-4 w-4" /></button>
        </div>
      ))}
      <button type="button" className="btn-secondary btn-sm" onClick={() => onChange([...items, ''])}><Plus className="h-4 w-4" />{addLabel}</button>
    </div>
  );
}
