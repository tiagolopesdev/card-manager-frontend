'use client';

import FileUploadOutlined from '@mui/icons-material/FileUploadOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import { useEffect, useRef, useState } from 'react';
import { useImportCsv } from '../api/import-csv';
import type { ImportResult } from '../types';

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
        <IconButton
          aria-label="Importar CSV do Nubank"
          disabled={busy}
          onClick={() => input.current?.click()}
          sx={{ width: 44, height: 44, borderRadius: '12px', bgcolor: 'secondary.main', color: 'secondary.contrastText', '&:hover': { bgcolor: 'secondary.main' } }}
        >
          <FileUploadOutlined />
        </IconButton>
      ) : (
        <Button variant="contained" color="secondary" fullWidth disabled={busy} onClick={() => input.current?.click()}>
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
        <Box
          sx={{
            position: 'fixed', inset: 0, zIndex: 1500, display: 'grid', placeItems: 'center', pointerEvents: 'none',
            bgcolor: 'color-mix(in srgb, #DDF3E8 92%, transparent)', color: 'success.dark',
          }}
        >
          <Box sx={{ border: '3px dashed currentColor', borderRadius: '24px', px: 8, py: 6, textAlign: 'center' }}>
            <Typography sx={{ fontSize: 24, fontWeight: 800 }}>Solte o CSV da fatura</Typography>
            <Typography sx={{ fontSize: 15, mt: 0.75 }}>Movimentações que já existem são ignoradas.</Typography>
          </Box>
        </Box>
      )}
    </>
  );
}
