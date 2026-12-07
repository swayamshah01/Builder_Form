import { Box, Tooltip, Typography } from '@mui/material';
import { SHADCN_PALETTE } from '../theme/theme';
import type { StorageMode } from '../types/form';

interface StorageBadgeProps {
  mode: StorageMode;
}

export function StorageBadge({ mode }: StorageBadgeProps) {
  const isApi = mode === 'api';
  return (
    <Tooltip
      title={
        isApi
          ? 'Synced with .NET local JSON backend and browser LocalStorage'
          : 'Running in browser LocalStorage mode (start .NET backend to sync)'
      }
    >
      <Box
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 0.75,
          px: 1.25,
          py: 0.5,
          borderRadius: '999px',
          border: `1px solid ${SHADCN_PALETTE.border}`,
          backgroundColor: SHADCN_PALETTE.surface,
        }}
      >
        <Box
          sx={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            backgroundColor: isApi ? SHADCN_PALETTE.success : SHADCN_PALETTE.textSecondary,
          }}
        />
        <Typography variant="caption" sx={{ fontWeight: 500, color: SHADCN_PALETTE.textSecondary }}>
          {isApi ? 'Local + .NET API' : 'LocalStorage'}
        </Typography>
      </Box>
    </Tooltip>
  );
}
