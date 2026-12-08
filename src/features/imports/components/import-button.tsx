'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useImportCsv } from '../api/import-csv';
import type { ImportResult } from '../types';
import s from './import-button.module.css';

/**
 * Botão "Importar CSV do Nubank". Com dropZone, aceita também o arquivo
 * arrastado para qualquer lugar da janela (use em uma instância só).
 */
export function ImportButton({
  variant = 'full',
  dropZone = false,
  onImported,
  onError,
}: {
  variant?: 'full' | 'icon';
  dropZone?: boolean;
  onImported: (r: ImportResult, file: File) => void;
  onError: (e: Error, file: File) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const mutation = useImportCsv({ onSuccess: onImported, onError });

  const importAll = async (files: FileList | File[]) => {
    for (const f of Array.from(files)) {
      await mutation.mutateAsync(f).catch(() => {});
    }
  };

  useEffect(() => {
    if (!dropZone) return;
    let depth = 0;
    const hasFiles = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files');
    const enter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth++;
      setDragging(true);
    };
    const over = (e: DragEvent) => hasFiles(e) && e.preventDefault();
    const leave = () => {
      depth = Math.max(0, depth - 1);
      if (!depth) setDragging(false);
    };
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0;
      setDragging(false);
      if (e.dataTransfer?.files.length) importAll(e.dataTransfer.files);
    };
    window.addEventListener('dragenter', enter);
    window.addEventListener('dragover', over);
    window.addEventListener('dragleave', leave);
    window.addEventListener('drop', drop);
    return () => {
      window.removeEventListener('dragenter', enter);
      window.removeEventListener('dragover', over);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('drop', drop);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dropZone]);

  const busy = mutation.isPending;
  return (
    <>
      {variant === 'icon' ? (
        <button type="button" className={s.icon} aria-label="Importar CSV do Nubank" disabled={busy} onClick={() => input.current?.click()}>
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M9 3v9m0 0-3.5-3.5M9 12l3.5-3.5M3 15h12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      ) : (
        <Button variant="accent" block disabled={busy} onClick={() => input.current?.click()}>
          {busy ? 'Importando…' : 'Importar CSV do Nubank'}
        </Button>
      )}
      <input
        ref={input}
        type="file"
        accept=".csv,text/csv"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files?.length) importAll(e.target.files);
          e.target.value = '';
        }}
      />
      {dragging && (
        <div className={s.drop}>
          <div>Solte o CSV da fatura<small>Movimentações que já existem são ignoradas.</small></div>
        </div>
      )}
    </>
  );
}
