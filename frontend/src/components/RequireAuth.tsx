import { Box, CircularProgress, Stack, Typography } from '@mui/material';
import { useAuth } from '../context/AuthContext';
import { AuthPage } from '../pages/AuthPage';
import { SHADCN_PALETTE } from '../theme/theme';

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, initializing } = useAuth();

  if (initializing) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          backgroundColor: SHADCN_PALETTE.background,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Stack spacing={1.5} alignItems="center">
          <CircularProgress size={24} sx={{ color: SHADCN_PALETTE.primary }} />
          <Typography variant="body2" sx={{ color: SHADCN_PALETTE.textSecondary }}>
            Verifying session...
          </Typography>
        </Stack>
      </Box>
    );
  }

  if (!isAuthenticated) {
    return <AuthPage />;
  }

  return <>{children}</>;
}
