import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Container,
  IconButton,
  Snackbar,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  ArrowLeft,
  Check,
  Eye,
  Plus,
  Share2,
} from 'lucide-react';
import { QuestionEditorCard } from '../components/QuestionEditorCard';
import { ResponsesPanel } from '../components/ResponsesPanel';
import { StorageBadge } from '../components/StorageBadge';
import { UserSessionMenu } from '../components/UserSessionMenu';
import {
  createDefaultQuestion,
  deleteResponse,
  getFormById,
  getResponses,
  makeId,
  saveForm,
} from '../services/formStorage';
import { SHADCN_PALETTE } from '../theme/theme';
import type { FormDocument, FormQuestion, FormResponse, QuestionType, StorageMode } from '../types/form';

export function FormEditorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [form, setForm] = useState<FormDocument | null>(null);
  const [responses, setResponses] = useState<FormResponse[]>([]);
  const [mode, setMode] = useState<StorageMode>('local');
  const [activeTab, setActiveTab] = useState<'questions' | 'responses'>('questions');
  const [activeQuestionId, setActiveQuestionId] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');
  const [notFound, setNotFound] = useState(false);
  const [copiedOpen, setCopiedOpen] = useState(false);

  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    const load = async () => {
      const [{ form: loaded, mode: formMode }, { responses: loadedResponses }] = await Promise.all([
        getFormById(id),
        getResponses(id),
      ]);
      if (cancelled) return;

      if (!loaded) {
        setNotFound(true);
        return;
      }

      setForm(loaded);
      setMode(formMode);
      setResponses(loadedResponses);
      if (loaded.questions.length > 0) {
        setActiveQuestionId(loaded.questions[0].id);
      }
    };

    void load();
    return () => {
      cancelled = true;
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [id]);

  const scheduleSave = (nextForm: FormDocument) => {
    setForm(nextForm);
    setSaveState('saving');
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);

    saveTimerRef.current = window.setTimeout(async () => {
      const result = await saveForm(nextForm);
      setMode(result.mode);
      setSaveState('saved');
    }, 350);
  };

  const handleQuestionChange = (updated: FormQuestion) => {
    if (!form) return;
    scheduleSave({
      ...form,
      questions: form.questions.map((q) => (q.id === updated.id ? updated : q)),
    });
  };

  const handleAddQuestion = (type: QuestionType = 'multiple_choice') => {
    if (!form) return;
    const newQuestion = createDefaultQuestion(type, form.questions.length);
    const nextForm = {
      ...form,
      questions: [...form.questions, newQuestion],
    };
    scheduleSave(nextForm);
    setActiveQuestionId(newQuestion.id);
  };

  const handleDuplicateQuestion = (question: FormQuestion) => {
    if (!form) return;
    const clone: FormQuestion = {
      ...question,
      id: makeId('q'),
      options: question.options.map((o) => ({ ...o, id: makeId('opt') })),
    };
    const idx = form.questions.findIndex((q) => q.id === question.id);
    const nextQuestions = [...form.questions];
    nextQuestions.splice(idx + 1, 0, clone);
    scheduleSave({ ...form, questions: nextQuestions });
    setActiveQuestionId(clone.id);
  };

  const handleDeleteQuestion = (questionId: string) => {
    if (!form) return;
    const nextQuestions = form.questions.filter((q) => q.id !== questionId);
    scheduleSave({ ...form, questions: nextQuestions });
    if (activeQuestionId === questionId) {
      setActiveQuestionId(nextQuestions[0]?.id ?? null);
    }
  };

  const handleMoveQuestion = (index: number, direction: 'up' | 'down') => {
    if (!form) return;
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= form.questions.length) return;
    const next = [...form.questions];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    scheduleSave({ ...form, questions: next });
  };

  const handleCopyShareLink = async () => {
    if (!form) return;
    const shareUrl = `${window.location.origin}/forms/${form.id}/view`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedOpen(true);
    } catch {
      setCopiedOpen(true);
    }
  };

  const handleDeleteResponse = async (responseId: string) => {
    if (!form) return;
    await deleteResponse(form.id, responseId);
    setResponses((prev) => prev.filter((r) => r.id !== responseId));
  };

  if (notFound) {
    return (
      <Container maxWidth="sm" sx={{ py: 8, textAlign: 'center' }}>
        <Typography variant="h5" fontWeight={700} sx={{ mb: 1 }}>
          Form not found
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          This form may have been deleted from local storage.
        </Typography>
        <Button variant="contained" onClick={() => navigate('/')}>
          Back to Dashboard
        </Button>
      </Container>
    );
  }

  if (!form) {
    return (
      <Container maxWidth="md" sx={{ py: 6 }}>
        <Typography variant="body2" color="text.secondary">
          Loading editor...
        </Typography>
      </Container>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: SHADCN_PALETTE.background }}>
      <Box
        component="header"
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 10,
          backgroundColor: 'rgba(255, 255, 255, 0.92)',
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
            sx={{ minHeight: 64, py: 1, flexWrap: 'wrap' }}
          >
            <Stack direction="row" spacing={1.25} alignItems="center" sx={{ minWidth: 0 }}>
              <Tooltip title="Back to Dashboard">
                <IconButton size="small" onClick={() => navigate('/')}>
                  <ArrowLeft size={18} />
                </IconButton>
              </Tooltip>

              <TextField
                size="small"
                value={form.title}
                onChange={(e) => scheduleSave({ ...form, title: e.target.value })}
                placeholder="Untitled Form"
                sx={{ width: { xs: 160, sm: 240 } }}
                InputProps={{
                  sx: {
                    fontWeight: 600,
                    backgroundColor: 'transparent',
                  },
                }}
              />

              <Stack
                direction="row"
                spacing={0.5}
                alignItems="center"
                sx={{ display: { xs: 'none', md: 'flex' }, color: SHADCN_PALETTE.textSecondary }}
              >
                {saveState === 'saved' && <Check size={14} color={SHADCN_PALETTE.success} />}
                <Typography variant="caption" color="text.secondary">
                  {saveState === 'saving' ? 'Saving...' : 'Saved'}
                </Typography>
              </Stack>
            </Stack>

            <Box
              sx={{
                display: 'inline-flex',
                p: 0.5,
                borderRadius: 2,
                backgroundColor: SHADCN_PALETTE.muted,
                border: `1px solid ${SHADCN_PALETTE.border}`,
              }}
            >
              <Button
                size="small"
                onClick={() => setActiveTab('questions')}
                sx={{
                  px: 2,
                  py: 0.5,
                  borderRadius: 1.5,
                  backgroundColor:
                    activeTab === 'questions' ? SHADCN_PALETTE.surface : 'transparent',
                  color:
                    activeTab === 'questions'
                      ? SHADCN_PALETTE.textPrimary
                      : SHADCN_PALETTE.textSecondary,
                  boxShadow:
                    activeTab === 'questions' ? '0 1px 2px rgba(9, 9, 11, 0.06)' : 'none',
                  '&:hover': {
                    backgroundColor:
                      activeTab === 'questions' ? SHADCN_PALETTE.surface : 'transparent',
                  },
                }}
              >
                Questions
              </Button>
              <Button
                size="small"
                onClick={async () => {
                  setActiveTab('responses');
                  const res = await getResponses(form.id);
                  setResponses(res.responses);
                }}
                sx={{
                  px: 2,
                  py: 0.5,
                  borderRadius: 1.5,
                  backgroundColor:
                    activeTab === 'responses' ? SHADCN_PALETTE.surface : 'transparent',
                  color:
                    activeTab === 'responses'
                      ? SHADCN_PALETTE.textPrimary
                      : SHADCN_PALETTE.textSecondary,
                  boxShadow:
                    activeTab === 'responses' ? '0 1px 2px rgba(9, 9, 11, 0.06)' : 'none',
                  '&:hover': {
                    backgroundColor:
                      activeTab === 'responses' ? SHADCN_PALETTE.surface : 'transparent',
                  },
                }}
              >
                Responses ({responses.length})
              </Button>
            </Box>

            <Stack direction="row" spacing={1} alignItems="center">
              <Box sx={{ display: { xs: 'none', lg: 'block' } }}>
                <StorageBadge mode={mode} />
              </Box>
              <UserSessionMenu />
              <Button
                variant="outlined"
                size="small"
                startIcon={<Eye size={15} />}
                onClick={() => navigate(`/forms/${form.id}/view`)}
              >
                Preview
              </Button>
              <Button
                variant="contained"
                size="small"
                startIcon={<Share2 size={15} />}
                onClick={handleCopyShareLink}
              >
                Copy Link
              </Button>
            </Stack>
          </Stack>
        </Container>
      </Box>

      <Container maxWidth="md" sx={{ py: 4, maxWidth: '760px !important' }}>
        {activeTab === 'questions' ? (
          <Stack spacing={2.25}>
            <Card sx={{ overflow: 'hidden' }}>
              <Box sx={{ height: 6, backgroundColor: SHADCN_PALETTE.primary }} />
              <CardContent sx={{ p: 3 }}>
                <TextField
                  fullWidth
                  placeholder="Form Title"
                  value={form.title}
                  onChange={(e) => scheduleSave({ ...form, title: e.target.value })}
                  InputProps={{
                    sx: {
                      fontSize: '1.5rem',
                      fontWeight: 700,
                      letterSpacing: '-0.02em',
                    },
                  }}
                />
                <TextField
                  fullWidth
                  multiline
                  minRows={2}
                  placeholder="Form description (optional)"
                  value={form.description}
                  onChange={(e) => scheduleSave({ ...form, description: e.target.value })}
                  sx={{ mt: 1.5 }}
                />
                <TextField
                  fullWidth
                  size="small"
                  label="Confirmation message shown after submit"
                  value={form.confirmationMessage}
                  onChange={(e) => scheduleSave({ ...form, confirmationMessage: e.target.value })}
                  sx={{ mt: 2 }}
                />
              </CardContent>
            </Card>

            {form.questions.map((question, index) => (
              <QuestionEditorCard
                key={question.id}
                question={question}
                index={index}
                total={form.questions.length}
                isActive={activeQuestionId === question.id}
                onSelect={() => setActiveQuestionId(question.id)}
                onChange={handleQuestionChange}
                onDuplicate={() => handleDuplicateQuestion(question)}
                onDelete={() => handleDeleteQuestion(question.id)}
                onMove={(dir) => handleMoveQuestion(index, dir)}
              />
            ))}

            <Card
              sx={{
                borderStyle: 'dashed',
                borderColor: SHADCN_PALETTE.borderStrong,
                backgroundColor: SHADCN_PALETTE.surface,
              }}
            >
              <CardContent sx={{ p: 2 }}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  flexWrap="wrap"
                  gap={1}
                >
                  <Button
                    variant="contained"
                    startIcon={<Plus size={16} />}
                    onClick={() => handleAddQuestion('multiple_choice')}
                  >
                    Add Question
                  </Button>

                  <Stack direction="row" spacing={1} flexWrap="wrap">
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => handleAddQuestion('short_text')}
                    >
                      + Short Text
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => handleAddQuestion('checkboxes')}
                    >
                      + Checkboxes
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => handleAddQuestion('linear_scale')}
                    >
                      + Scale
                    </Button>
                  </Stack>
                </Stack>
              </CardContent>
            </Card>
          </Stack>
        ) : (
          <ResponsesPanel
            form={form}
            responses={responses}
            onToggleAccepting={(accepting) => scheduleSave({ ...form, acceptingResponses: accepting })}
            onDeleteResponse={handleDeleteResponse}
          />
        )}
      </Container>

      <Snackbar
        open={copiedOpen}
        autoHideDuration={2600}
        onClose={() => setCopiedOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setCopiedOpen(false)}
          severity="success"
          variant="outlined"
          sx={{
            backgroundColor: SHADCN_PALETTE.surface,
            borderColor: SHADCN_PALETTE.borderStrong,
            color: SHADCN_PALETTE.textPrimary,
          }}
        >
          Form link copied to clipboard!
        </Alert>
      </Snackbar>
    </Box>
  );
}
