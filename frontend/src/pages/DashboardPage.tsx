import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  ClipboardList,
  Copy,
  ExternalLink,
  FilePlus2,
  FileText,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { StorageBadge } from '../components/StorageBadge';
import { UserSessionMenu } from '../components/UserSessionMenu';
import {
  createForm,
  deleteForm,
  duplicateForm,
  listForms,
  makeId,
} from '../services/formStorage';
import { SHADCN_PALETTE } from '../theme/theme';
import type { FormDocument, FormWithStats, StorageMode } from '../types/form';

function formatRelativeDate(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export function DashboardPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<FormWithStats[]>([]);
  const [mode, setMode] = useState<StorageMode>('local');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<FormDocument | null>(null);

  const load = async () => {
    setLoading(true);
    const result = await listForms();
    setItems(result.items);
    setMode(result.mode);
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.form.title.toLowerCase().includes(q) ||
        i.form.description.toLowerCase().includes(q),
    );
  }, [items, search]);

  const handleCreateBlank = async () => {
    const created = await createForm();
    navigate(`/forms/${created.id}/edit`);
  };

  const handleCreateEventTemplate = async () => {
    const created = await createForm({
      title: 'Event Registration',
      description: 'Reserve your seat and let us know your session preferences.',
      confirmationMessage: 'You are registered! See you at the event.',
      questions: [
        {
          id: makeId('q'),
          type: 'short_text',
          title: 'Full Name',
          required: true,
          options: [],
          order: 0,
        },
        {
          id: makeId('q'),
          type: 'short_text',
          title: 'Email Address',
          required: true,
          options: [],
          order: 1,
        },
        {
          id: makeId('q'),
          type: 'dropdown',
          title: 'Which track are you attending?',
          required: true,
          options: [
            { id: makeId('opt'), label: 'Frontend & Design' },
            { id: makeId('opt'), label: 'Backend & APIs' },
            { id: makeId('opt'), label: 'AI & Tooling' },
          ],
          order: 2,
        },
        {
          id: makeId('q'),
          type: 'date',
          title: 'Preferred attendance date',
          required: false,
          options: [],
          order: 3,
        },
      ],
    });
    navigate(`/forms/${created.id}/edit`);
  };

  const handleDuplicate = async (id: string) => {
    await duplicateForm(id);
    await load();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteForm(deleteTarget.id);
    setDeleteTarget(null);
    await load();
  };

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: SHADCN_PALETTE.background }}>
      <Box
        component="header"
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 10,
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          backdropFilter: 'blur(8px)',
          borderBottom: `1px solid ${SHADCN_PALETTE.border}`,
        }}
      >
        <Container maxWidth="lg">
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            spacing={2}
            sx={{ height: 64 }}
          >
            <Stack direction="row" spacing={1.25} alignItems="center">
              <Box
                sx={{
                  width: 32,
                  height: 32,
                  borderRadius: 2,
                  backgroundColor: SHADCN_PALETTE.primary,
                  color: SHADCN_PALETTE.primaryText,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ClipboardList size={17} />
              </Box>
              <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '1.05rem' }}>
                FormCraft
              </Typography>
            </Stack>

            <Box sx={{ flex: 1, maxWidth: 420, display: { xs: 'none', sm: 'block' } }}>
              <TextField
                fullWidth
                size="small"
                placeholder="Search forms..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search size={16} color={SHADCN_PALETTE.textSecondary} />
                    </InputAdornment>
                  ),
                }}
              />
            </Box>

            <Stack direction="row" spacing={1.5} alignItems="center">
              <StorageBadge mode={mode} />
              <UserSessionMenu />
              <Button
                variant="contained"
                startIcon={<Plus size={16} />}
                onClick={handleCreateBlank}
              >
                New Form
              </Button>
            </Stack>
          </Stack>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box sx={{ mb: 2, display: { xs: 'block', sm: 'none' } }}>
          <TextField
            fullWidth
            size="small"
            placeholder="Search forms..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={16} color={SHADCN_PALETTE.textSecondary} />
                </InputAdornment>
              ),
            }}
          />
        </Box>

        <Box sx={{ mb: 5 }}>
          <Typography variant="body2" fontWeight={600} color="text.secondary" sx={{ mb: 1.5 }}>
            Start a new form
          </Typography>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 260px))' },
              gap: 2,
            }}
          >
            <Card
              onClick={handleCreateBlank}
              sx={{
                cursor: 'pointer',
                '&:hover': {
                  borderColor: SHADCN_PALETTE.primary,
                  boxShadow: '0 4px 12px -2px rgba(9, 9, 11, 0.08)',
                },
              }}
            >
              <CardContent sx={{ p: 2.5 }}>
                <Stack direction="row" spacing={1.75} alignItems="center">
                  <Box
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: 2,
                      backgroundColor: SHADCN_PALETTE.muted,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: SHADCN_PALETTE.textPrimary,
                    }}
                  >
                    <FilePlus2 size={20} />
                  </Box>
                  <Box>
                    <Typography variant="subtitle2" fontWeight={600}>
                      Blank Form
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Start from scratch
                    </Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>

            <Card
              onClick={handleCreateEventTemplate}
              sx={{
                cursor: 'pointer',
                '&:hover': {
                  borderColor: SHADCN_PALETTE.primary,
                  boxShadow: '0 4px 12px -2px rgba(9, 9, 11, 0.08)',
                },
              }}
            >
              <CardContent sx={{ p: 2.5 }}>
                <Stack direction="row" spacing={1.75} alignItems="center">
                  <Box
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: 2,
                      backgroundColor: SHADCN_PALETTE.muted,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: SHADCN_PALETTE.textPrimary,
                    }}
                  >
                    <Sparkles size={20} />
                  </Box>
                  <Box>
                    <Typography variant="subtitle2" fontWeight={600}>
                      Event Registration
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Pre-built 4-question template
                    </Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Box>
        </Box>

        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
          <Typography variant="body2" fontWeight={600} color="text.secondary">
            Recent forms ({filteredItems.length})
          </Typography>
        </Stack>

        {loading ? (
          <Typography variant="body2" color="text.secondary">
            Loading forms...
          </Typography>
        ) : filteredItems.length === 0 ? (
          <Card>
            <CardContent sx={{ py: 7, textAlign: 'center' }}>
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: 2.5,
                  backgroundColor: SHADCN_PALETTE.muted,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mb: 1.5,
                  color: SHADCN_PALETTE.textSecondary,
                }}
              >
                <FileText size={20} />
              </Box>
              <Typography variant="subtitle1" fontWeight={600}>
                {search ? 'No matching forms' : 'No forms yet'}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 2 }}>
                {search
                  ? 'Try adjusting your search query.'
                  : 'Create your first form to start collecting responses locally.'}
              </Typography>
              {!search && (
                <Button variant="contained" startIcon={<Plus size={16} />} onClick={handleCreateBlank}>
                  Create Form
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                sm: 'repeat(2, minmax(0, 1fr))',
                md: 'repeat(3, minmax(0, 1fr))',
              },
              gap: 2,
            }}
          >
            {filteredItems.map(({ form, responseCount }) => (
              <Card
                key={form.id}
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  '&:hover': {
                    borderColor: SHADCN_PALETTE.borderStrong,
                    boxShadow: '0 4px 12px -2px rgba(9, 9, 11, 0.06)',
                  },
                }}
              >
                <CardContent
                  onClick={() => navigate(`/forms/${form.id}/edit`)}
                  sx={{ p: 2.5, cursor: 'pointer', flex: 1 }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={1}>
                    <Typography variant="subtitle1" fontWeight={600} sx={{ lineHeight: 1.35 }}>
                      {form.title || 'Untitled Form'}
                    </Typography>
                    <Chip
                      size="small"
                      variant="outlined"
                      label={form.acceptingResponses ? 'Active' : 'Closed'}
                    />
                  </Stack>

                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{
                      mt: 0.75,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      minHeight: 40,
                    }}
                  >
                    {form.description || 'No description added.'}
                  </Typography>

                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 2 }}>
                    <Chip
                      size="small"
                      variant="outlined"
                      label={`${form.questions.length} ${form.questions.length === 1 ? 'question' : 'questions'}`}
                    />
                    <Chip
                      size="small"
                      variant="outlined"
                      label={`${responseCount} ${responseCount === 1 ? 'response' : 'responses'}`}
                    />
                  </Stack>
                </CardContent>

                <Box
                  sx={{
                    px: 2,
                    py: 1.25,
                    borderTop: `1px solid ${SHADCN_PALETTE.border}`,
                    backgroundColor: SHADCN_PALETTE.background,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderBottomLeftRadius: 12,
                    borderBottomRightRadius: 12,
                  }}
                >
                  <Typography variant="caption" color="text.secondary">
                    Updated {formatRelativeDate(form.updatedAt)}
                  </Typography>

                  <Stack direction="row" spacing={0.25}>
                    <Tooltip title="Edit form">
                      <IconButton size="small" onClick={() => navigate(`/forms/${form.id}/edit`)}>
                        <Pencil size={15} />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Preview & fill">
                      <IconButton size="small" onClick={() => navigate(`/forms/${form.id}/view`)}>
                        <ExternalLink size={15} />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Duplicate">
                      <IconButton size="small" onClick={() => handleDuplicate(form.id)}>
                        <Copy size={15} />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                      <IconButton
                        size="small"
                        onClick={() => setDeleteTarget(form)}
                        sx={{
                          '&:hover': {
                            color: SHADCN_PALETTE.danger,
                            backgroundColor: SHADCN_PALETTE.dangerSoft,
                          },
                        }}
                      >
                        <Trash2 size={15} />
                      </IconButton>
                    </Tooltip>
                  </Stack>
                </Box>
              </Card>
            ))}
          </Box>
        )}
      </Container>

      <Dialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 600 }}>Delete form?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            This will permanently delete <strong>{deleteTarget?.title || 'Untitled Form'}</strong> and all
            of its recorded responses from local storage.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button variant="outlined" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleConfirmDelete}
            sx={{
              backgroundColor: SHADCN_PALETTE.danger,
              '&:hover': { backgroundColor: '#b91c1c' },
            }}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
