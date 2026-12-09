'use client';

import SearchIcon from '@mui/icons-material/Search';
import Box from '@mui/material/Box';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { capitalize, faturaLong, faturaMonth } from '@/utils/format';

export function FaturaHeader({
  faturas,
  fatura,
  dueDate,
  onFaturaChange,
  q,
  onQChange,
}: {
  faturas: string[];
  fatura: string;
  dueDate: string | null;
  onFaturaChange: (f: string) => void;
  q: string;
  onQChange: (q: string) => void;
}) {
  const due = dueDate ? `, vence em ${dueDate.slice(8, 10)}/${dueDate.slice(5, 7)}` : '';
  return (
    <Box
      component="header"
      sx={{
        display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: { xs: 1.25, md: 2 },
        px: { xs: 2, md: 0 }, pb: { xs: 0.5, md: 0 }, bgcolor: { xs: 'brand.surface', md: 'transparent' },
      }}
    >
      <Box>
        <Select
          variant="standard"
          disableUnderline
          value={fatura}
          onChange={(e) => onFaturaChange(e.target.value)}
          inputProps={{ 'aria-label': 'Escolher fatura' }}
          renderValue={(f) => `${capitalize(faturaLong(f))}${due}`}
          sx={{ color: 'brand.ink2', fontSize: 15, '& .MuiSelect-select': { py: 0.75 } }}
        >
          {faturas.map((f) => (
            <MenuItem key={f} value={f}>{capitalize(faturaLong(f))}</MenuItem>
          ))}
        </Select>
        <Typography variant="h1" sx={{ fontSize: { xs: 26, md: 'clamp(30px, 4vw, 40px)' } }}>Fatura de {faturaMonth(fatura)}</Typography>
      </Box>
      <TextField
        type="search"
        size="small"
        placeholder="Buscar estabelecimento"
        value={q}
        onChange={(e) => onQChange(e.target.value)}
        sx={{ width: { xs: '100%', md: 320 }, '& .MuiOutlinedInput-root': { minHeight: 44, borderRadius: '12px' } }}
        slotProps={{
          htmlInput: { 'aria-label': 'Buscar estabelecimento' },
          input: { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> },
        }}
      />
    </Box>
  );
}
