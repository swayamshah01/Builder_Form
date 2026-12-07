import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Container,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { ClipboardList, KeyRound, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SHADCN_PALETTE } from '../theme/theme';

export function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register(name.trim(), email.trim(), password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        backgroundColor: SHADCN_PALETTE.background,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        py: 4,
      }}
    >
      <Container maxWidth="xs">
        <Stack spacing={3}>
          <Stack direction="row" spacing={1.25} alignItems="center" justifyContent="center">
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: 2,
                backgroundColor: SHADCN_PALETTE.primary,
                color: SHADCN_PALETTE.primaryText,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ClipboardList size={19} />
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 700, color: SHADCN_PALETTE.textPrimary }}>
              FormCraft
            </Typography>
          </Stack>

          <Card>
            <CardContent sx={{ p: 3 }}>
              <Stack spacing={2.5}>
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    p: 0.5,
                    borderRadius: 2,
                    backgroundColor: SHADCN_PALETTE.muted,
                    border: `1px solid ${SHADCN_PALETTE.border}`,
                  }}
                >
                  <Button
                    size="small"
                    onClick={() => switchMode('login')}
                    sx={{
                      borderRadius: 1.5,
                      backgroundColor: mode === 'login' ? SHADCN_PALETTE.surface : 'transparent',
                      color:
                        mode === 'login'
                          ? SHADCN_PALETTE.textPrimary
                          : SHADCN_PALETTE.textSecondary,
                      boxShadow:
                        mode === 'login' ? '0 1px 2px rgba(9, 9, 11, 0.06)' : 'none',
                      '&:hover': {
                        backgroundColor:
                          mode === 'login' ? SHADCN_PALETTE.surface : SHADCN_PALETTE.mutedHover,
                      },
                    }}
                  >
                    Sign In
                  </Button>
                  <Button
                    size="small"
                    onClick={() => switchMode('register')}
                    sx={{
                      borderRadius: 1.5,
                      backgroundColor: mode === 'register' ? SHADCN_PALETTE.surface : 'transparent',
                      color:
                        mode === 'register'
                          ? SHADCN_PALETTE.textPrimary
                          : SHADCN_PALETTE.textSecondary,
                      boxShadow:
                        mode === 'register' ? '0 1px 2px rgba(9, 9, 11, 0.06)' : 'none',
                      '&:hover': {
                        backgroundColor:
                          mode === 'register' ? SHADCN_PALETTE.surface : SHADCN_PALETTE.mutedHover,
                      },
                    }}
                  >
                    Create Account
                  </Button>
                </Box>

                <Box>
                  <Typography variant="h6" sx={{ color: SHADCN_PALETTE.textPrimary }}>
                    {mode === 'login' ? 'Welcome back' : 'Create your account'}
                  </Typography>
                  <Typography variant="body2" sx={{ color: SHADCN_PALETTE.textSecondary, mt: 0.5 }}>
                    {mode === 'login'
                      ? 'Sign in with your local account to manage forms.'
                      : 'Register locally to start building and managing forms.'}
                  </Typography>
                </Box>

                {error && (
                  <Alert
                    severity="error"
                    sx={{
                      backgroundColor: SHADCN_PALETTE.dangerSoft,
                      color: SHADCN_PALETTE.danger,
                      border: `1px solid ${SHADCN_PALETTE.border}`,
                      '& .MuiAlert-icon': { color: SHADCN_PALETTE.danger },
                    }}
                  >
                    {error}
                  </Alert>
                )}

                <Box component="form" onSubmit={handleSubmit}>
                  <Stack spacing={2}>
                    {mode === 'register' && (
                      <Box>
                        <Typography
                          variant="caption"
                          sx={{ display: 'block', mb: 0.5, fontWeight: 500, color: SHADCN_PALETTE.textPrimary }}
                        >
                          Full name
                        </Typography>
                        <TextField
                          fullWidth
                          size="small"
                          required
                          placeholder="Jane Doe"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          autoComplete="name"
                        />
                      </Box>
                    )}

                    <Box>
                      <Typography
                        variant="caption"
                        sx={{ display: 'block', mb: 0.5, fontWeight: 500, color: SHADCN_PALETTE.textPrimary }}
                      >
                        Email
                      </Typography>
                      <TextField
                        fullWidth
                        size="small"
                        type="email"
                        required
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="email"
                      />
                    </Box>

                    <Box>
                      <Typography
                        variant="caption"
                        sx={{ display: 'block', mb: 0.5, fontWeight: 500, color: SHADCN_PALETTE.textPrimary }}
                      >
                        Password
                      </Typography>
                      <TextField
                        fullWidth
                        size="small"
                        type="password"
                        required
                        placeholder="At least 6 characters"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      />
                    </Box>

                    <Button
                      type="submit"
                      variant="contained"
                      fullWidth
                      disabled={submitting}
                      startIcon={<KeyRound size={16} />}
                      sx={{ py: 1 }}
                    >
                      {submitting
                        ? mode === 'login'
                          ? 'Signing in...'
                          : 'Creating account...'
                        : mode === 'login'
                          ? 'Sign In'
                          : 'Create Account'}
                    </Button>
                  </Stack>
                </Box>
              </Stack>
            </CardContent>
          </Card>

          <Box
            sx={{
              p: 1.5,
              borderRadius: 2,
              backgroundColor: SHADCN_PALETTE.muted,
              border: `1px solid ${SHADCN_PALETTE.border}`,
            }}
          >
            <Stack direction="row" spacing={1} alignItems="flex-start">
              <ShieldCheck
                size={16}
                color={SHADCN_PALETTE.textSecondary}
                style={{ flexShrink: 0, marginTop: 2 }}
              />
              <Typography variant="caption" sx={{ color: SHADCN_PALETTE.textSecondary, lineHeight: 1.45 }}>
                Your JWT token is stored in browser session storage, so closing the browser
                automatically clears your active session. Registered accounts stay saved in local JSON.
              </Typography>
            </Stack>
          </Box>
        </Stack>
      </Container>
    </Box>
  );
}
