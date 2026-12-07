import { Box, Button, Stack, Tooltip, Typography } from '@mui/material';
import { LogOut, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SHADCN_PALETTE } from '../theme/theme';

export function UserSessionMenu() {
  const { user, logout } = useAuth();
  if (!user) return null;

  return (
    <Stack direction="row" spacing={1} alignItems="center">
      <Tooltip title={`Signed in as ${user.email} (JWT in sessionStorage)`}>
        <Box
          sx={{
            display: { xs: 'none', md: 'inline-flex' },
            alignItems: 'center',
            gap: 0.75,
            px: 1.25,
            py: 0.5,
            borderRadius: '999px',
            border: `1px solid ${SHADCN_PALETTE.border}`,
            backgroundColor: SHADCN_PALETTE.muted,
          }}
        >
          <User size={13} color={SHADCN_PALETTE.textSecondary} />
          <Typography
            variant="caption"
            sx={{
              fontWeight: 500,
              color: SHADCN_PALETTE.textPrimary,
              maxWidth: 130,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {user.name}
          </Typography>
        </Box>
      </Tooltip>
      <Tooltip title="Sign out">
        <Button
          variant="outlined"
          size="small"
          startIcon={<LogOut size={14} />}
          onClick={logout}
        >
          Sign Out
        </Button>
      </Tooltip>
    </Stack>
  );
}
