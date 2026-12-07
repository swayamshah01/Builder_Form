import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Container,
  FormControl,
  FormControlLabel,
  FormGroup,
  MenuItem,
  Radio,
  RadioGroup,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { ArrowLeft, CheckCircle2, Lock, Pencil } from 'lucide-react';
import { StorageBadge } from '../components/StorageBadge';
import { getFormById, submitResponse } from '../services/formStorage';
import { SHADCN_PALETTE } from '../theme/theme';
import type { AnswerValue, FormDocument, StorageMode } from '../types/form';

export function FormPreviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [form, setForm] = useState<FormDocument | null>(null);
  const [mode, setMode] = useState<StorageMode>('local');
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    const load = async () => {
      const res = await getFormById(id);
      if (cancelled) return;
      if (!res.form) {
        setNotFound(true);
        return;
      }
      setForm(res.form);
      setMode(res.mode);
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const setAnswer = (questionId: string, value: AnswerValue) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
    setErrors((prev) => {
      if (!prev[questionId]) return prev;
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
  };

  const toggleCheckbox = (questionId: string, optionLabel: string) => {
    const existing = Array.isArray(answers[questionId]) ? (answers[questionId] as string[]) : [];
    const next = existing.includes(optionLabel)
      ? existing.filter((item) => item !== optionLabel)
      : [...existing, optionLabel];
    setAnswer(questionId, next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;

    const nextErrors: Record<string, string> = {};
    for (const q of form.questions) {
      if (!q.required) continue;
      const val = answers[q.id];
      const empty =
        val === undefined ||
        val === null ||
        (Array.isArray(val) && val.length === 0) ||
        (!Array.isArray(val) && String(val).trim() === '');
      if (empty) {
        nextErrors[q.id] = 'This question is required.';
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    const result = await submitResponse(form.id, answers);
    setMode(result.mode);
    setSubmitting(false);
    setSubmitted(true);
  };

  const handleReset = () => {
    setAnswers({});
    setErrors({});
    setSubmitted(false);
  };

  if (notFound) {
    return (
      <Container maxWidth="sm" sx={{ py: 8, textAlign: 'center' }}>
        <Typography variant="h5" fontWeight={700} sx={{ mb: 1 }}>
          Form not found
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          The form you requested does not exist in local storage.
        </Typography>
        <Button variant="contained" onClick={() => navigate('/')}>
          Back to Dashboard
        </Button>
      </Container>
    );
  }

  if (!form) {
    return (
      <Container maxWidth="sm" sx={{ py: 6 }}>
        <Typography variant="body2" color="text.secondary">
          Loading form...
        </Typography>
      </Container>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: SHADCN_PALETTE.background }}>
      <Box
        component="header"
        sx={{
          backgroundColor: SHADCN_PALETTE.surface,
          borderBottom: `1px solid ${SHADCN_PALETTE.border}`,
        }}
      >
        <Container maxWidth="lg">
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            sx={{ height: 56 }}
          >
            <Button
              size="small"
              variant="text"
              startIcon={<ArrowLeft size={15} />}
              onClick={() => navigate('/')}
            >
              Dashboard
            </Button>

            <Stack direction="row" spacing={1.25} alignItems="center">
              <StorageBadge mode={mode} />
              <Button
                size="small"
                variant="outlined"
                startIcon={<Pencil size={14} />}
                onClick={() => navigate(`/forms/${form.id}/edit`)}
              >
                Edit Form
              </Button>
            </Stack>
          </Stack>
        </Container>
      </Box>

      <Container maxWidth="sm" sx={{ py: 4, maxWidth: '680px !important' }}>
        <Stack spacing={2.25}>
          <Card sx={{ overflow: 'hidden' }}>
            <Box sx={{ height: 6, backgroundColor: SHADCN_PALETTE.primary }} />
            <CardContent sx={{ p: 3.5 }}>
              <Typography variant="h4" sx={{ fontSize: '1.65rem' }}>
                {form.title || 'Untitled Form'}
              </Typography>
              {form.description && (
                <Typography variant="body1" color="text.secondary" sx={{ mt: 1 }}>
                  {form.description}
                </Typography>
              )}
              {form.acceptingResponses && !submitted && (
                <Typography
                  variant="caption"
                  sx={{ display: 'block', mt: 2, color: SHADCN_PALETTE.danger, fontWeight: 500 }}
                >
                  * Indicates required question
                </Typography>
              )}
            </CardContent>
          </Card>

          {!form.acceptingResponses ? (
            <Card>
              <CardContent sx={{ py: 6, textAlign: 'center' }}>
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
                  <Lock size={20} />
                </Box>
                <Typography variant="h6" fontWeight={600}>
                  This form is no longer accepting responses
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, mb: 2.5 }}>
                  You can re-open responses anytime from the Responses tab in the editor.
                </Typography>
                <Button variant="outlined" onClick={() => navigate(`/forms/${form.id}/edit`)}>
                  Back to Editor
                </Button>
              </CardContent>
            </Card>
          ) : submitted ? (
            <Card>
              <CardContent sx={{ p: 4 }}>
                <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1.5 }}>
                  <CheckCircle2 size={24} color={SHADCN_PALETTE.success} />
                  <Typography variant="h6" fontWeight={700}>
                    Response recorded
                  </Typography>
                </Stack>
                <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                  {form.confirmationMessage || 'Your response has been recorded.'}
                </Typography>
                <Stack direction="row" spacing={1.5}>
                  <Button variant="contained" onClick={handleReset}>
                    Submit another response
                  </Button>
                  <Button variant="outlined" onClick={() => navigate(`/forms/${form.id}/edit`)}>
                    Back to editor
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          ) : (
            <Box component="form" onSubmit={handleSubmit}>
              <Stack spacing={2.25}>
                {form.questions.map((question) => {
                  const err = errors[question.id];
                  const val = answers[question.id];

                  return (
                    <Card
                      key={question.id}
                      sx={{
                        borderColor: err ? SHADCN_PALETTE.danger : SHADCN_PALETTE.border,
                      }}
                    >
                      <CardContent sx={{ p: 3 }}>
                        <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 0.5 }}>
                          {question.title || 'Untitled Question'}
                          {question.required && (
                            <Box component="span" sx={{ color: SHADCN_PALETTE.danger, ml: 0.5 }}>
                              *
                            </Box>
                          )}
                        </Typography>

                        {question.description && (
                          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                            {question.description}
                          </Typography>
                        )}

                        <Box sx={{ mt: question.description ? 0 : 1.75 }}>
                          {question.type === 'short_text' && (
                            <TextField
                              fullWidth
                              size="small"
                              placeholder="Your answer"
                              value={typeof val === 'string' ? val : ''}
                              onChange={(e) => setAnswer(question.id, e.target.value)}
                            />
                          )}

                          {question.type === 'long_text' && (
                            <TextField
                              fullWidth
                              multiline
                              minRows={3}
                              placeholder="Your answer"
                              value={typeof val === 'string' ? val : ''}
                              onChange={(e) => setAnswer(question.id, e.target.value)}
                            />
                          )}

                          {question.type === 'date' && (
                            <TextField
                              type="date"
                              size="small"
                              value={typeof val === 'string' ? val : ''}
                              onChange={(e) => setAnswer(question.id, e.target.value)}
                            />
                          )}

                          {question.type === 'multiple_choice' && (
                            <RadioGroup
                              value={typeof val === 'string' ? val : ''}
                              onChange={(e) => setAnswer(question.id, e.target.value)}
                            >
                              {question.options.map((opt) => (
                                <FormControlLabel
                                  key={opt.id}
                                  value={opt.label}
                                  control={<Radio size="small" />}
                                  label={<Typography variant="body2">{opt.label}</Typography>}
                                />
                              ))}
                            </RadioGroup>
                          )}

                          {question.type === 'checkboxes' && (
                            <FormGroup>
                              {question.options.map((opt) => {
                                const checked =
                                  Array.isArray(val) && val.includes(opt.label);
                                return (
                                  <FormControlLabel
                                    key={opt.id}
                                    control={
                                      <Checkbox
                                        size="small"
                                        checked={checked}
                                        onChange={() => toggleCheckbox(question.id, opt.label)}
                                      />
                                    }
                                    label={<Typography variant="body2">{opt.label}</Typography>}
                                  />
                                );
                              })}
                            </FormGroup>
                          )}

                          {question.type === 'dropdown' && (
                            <FormControl fullWidth size="small" sx={{ maxWidth: 320 }}>
                              <Select
                                displayEmpty
                                value={typeof val === 'string' ? val : ''}
                                onChange={(e) => setAnswer(question.id, e.target.value)}
                              >
                                <MenuItem value="">
                                  <Typography variant="body2" color="text.secondary">
                                    Choose an option
                                  </Typography>
                                </MenuItem>
                                {question.options.map((opt) => (
                                  <MenuItem key={opt.id} value={opt.label}>
                                    {opt.label}
                                  </MenuItem>
                                ))}
                              </Select>
                            </FormControl>
                          )}

                          {question.type === 'linear_scale' && (
                            <Box>
                              <Stack
                                direction="row"
                                spacing={1}
                                alignItems="center"
                                flexWrap="wrap"
                                useFlexGap
                              >
                                {question.scaleMinLabel && (
                                  <Typography
                                    variant="caption"
                                    color="text.secondary"
                                    sx={{ mr: 0.5 }}
                                  >
                                    {question.scaleMinLabel}
                                  </Typography>
                                )}
                                {(() => {
                                  const min = question.scaleMin ?? 1;
                                  const max = question.scaleMax ?? 5;
                                  const steps: number[] = [];
                                  for (let n = min; n <= max; n++) steps.push(n);
                                  return steps.map((num) => {
                                    const selected = val === num;
                                    return (
                                      <Button
                                        key={num}
                                        type="button"
                                        variant={selected ? 'contained' : 'outlined'}
                                        onClick={() => setAnswer(question.id, num)}
                                        sx={{
                                          minWidth: 40,
                                          height: 40,
                                          p: 0,
                                          fontWeight: 600,
                                        }}
                                      >
                                        {num}
                                      </Button>
                                    );
                                  });
                                })()}
                                {question.scaleMaxLabel && (
                                  <Typography
                                    variant="caption"
                                    color="text.secondary"
                                    sx={{ ml: 0.5 }}
                                  >
                                    {question.scaleMaxLabel}
                                  </Typography>
                                )}
                              </Stack>
                            </Box>
                          )}
                        </Box>

                        {err && (
                          <Typography
                            variant="caption"
                            sx={{ display: 'block', mt: 1.25, color: SHADCN_PALETTE.danger }}
                          >
                            {err}
                          </Typography>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}

                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ pt: 1 }}>
                  <Button type="submit" variant="contained" disabled={submitting} size="large">
                    {submitting ? 'Submitting...' : 'Submit'}
                  </Button>
                  <Button type="button" variant="text" onClick={handleReset}>
                    Clear form
                  </Button>
                </Stack>
              </Stack>
            </Box>
          )}
        </Stack>
      </Container>
    </Box>
  );
}
