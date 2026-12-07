import { useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  IconButton,
  LinearProgress,
  Stack,
  Switch,
  Tooltip,
  Typography,
} from '@mui/material';
import { ChevronLeft, ChevronRight, Download, Inbox, Trash2 } from 'lucide-react';
import { SHADCN_PALETTE } from '../theme/theme';
import type { AnswerValue, FormDocument, FormQuestion, FormResponse } from '../types/form';

interface ResponsesPanelProps {
  form: FormDocument;
  responses: FormResponse[];
  onToggleAccepting: (accepting: boolean) => void;
  onDeleteResponse: (responseId: string) => void;
}

function formatAnswerDisplay(value: AnswerValue | undefined): string {
  if (value === undefined || value === null) return '—';
  if (Array.isArray(value)) return value.length > 0 ? value.join(', ') : '—';
  const text = String(value).trim();
  return text.length > 0 ? text : '—';
}

export function ResponsesPanel({
  form,
  responses,
  onToggleAccepting,
  onDeleteResponse,
}: ResponsesPanelProps) {
  const [viewMode, setViewMode] = useState<'summary' | 'individual'>('summary');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const safeIndex = Math.min(selectedIndex, Math.max(0, responses.length - 1));
  const currentResponse = responses[safeIndex];

  const handleExportCsv = () => {
    const headers = ['Submitted At', ...form.questions.map((q) => q.title || 'Untitled Question')];
    const escapeCell = (val: string) => `"${val.replace(/"/g, '""')}"`;

    const rows = responses.map((resp) => {
      const cells = [
        new Date(resp.submittedAt).toLocaleString(),
        ...form.questions.map((q) => formatAnswerDisplay(resp.answers[q.id])),
      ];
      return cells.map(escapeCell).join(',');
    });

    const csv = [headers.map(escapeCell).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${form.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'form'}-responses.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Stack spacing={2.5}>
      <Card>
        <CardContent sx={{ p: 3 }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ sm: 'center' }}
            spacing={2}
          >
            <Box>
              <Typography variant="h5" fontWeight={700}>
                {responses.length} {responses.length === 1 ? 'response' : 'responses'}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                {responses.length > 0
                  ? `Latest submitted ${new Date(responses[0].submittedAt).toLocaleString()}`
                  : 'Share your form link to start collecting responses.'}
              </Typography>
            </Box>

            <Stack direction="row" spacing={2} alignItems="center">
              <Stack direction="row" spacing={1} alignItems="center">
                <Typography variant="body2" color="text.secondary" fontWeight={500}>
                  Accepting responses
                </Typography>
                <Switch
                  checked={form.acceptingResponses}
                  onChange={(e) => onToggleAccepting(e.target.checked)}
                />
              </Stack>

              {responses.length > 0 && (
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<Download size={15} />}
                  onClick={handleExportCsv}
                >
                  Export CSV
                </Button>
              )}
            </Stack>
          </Stack>

          {responses.length > 0 && (
            <Box
              sx={{
                mt: 2.5,
                display: 'inline-flex',
                p: 0.5,
                borderRadius: 2,
                backgroundColor: SHADCN_PALETTE.muted,
                border: `1px solid ${SHADCN_PALETTE.border}`,
              }}
            >
              {(['summary', 'individual'] as const).map((tab) => {
                const active = viewMode === tab;
                return (
                  <Button
                    key={tab}
                    size="small"
                    onClick={() => setViewMode(tab)}
                    sx={{
                      px: 2,
                      py: 0.5,
                      borderRadius: 1.5,
                      backgroundColor: active ? SHADCN_PALETTE.surface : 'transparent',
                      color: active ? SHADCN_PALETTE.textPrimary : SHADCN_PALETTE.textSecondary,
                      boxShadow: active ? '0 1px 2px rgba(9, 9, 11, 0.06)' : 'none',
                      '&:hover': {
                        backgroundColor: active ? SHADCN_PALETTE.surface : 'transparent',
                      },
                    }}
                  >
                    {tab === 'summary' ? 'Summary' : 'Individual'}
                  </Button>
                );
              })}
            </Box>
          )}
        </CardContent>
      </Card>

      {responses.length === 0 ? (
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
              <Inbox size={20} />
            </Box>
            <Typography variant="subtitle1" fontWeight={600}>
              Waiting for responses
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Open Preview or copy the form link to submit your first test response.
            </Typography>
          </CardContent>
        </Card>
      ) : viewMode === 'summary' ? (
        form.questions.map((question) => (
          <QuestionSummaryCard key={question.id} question={question} responses={responses} />
        ))
      ) : (
        currentResponse && (
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <IconButton
                    size="small"
                    disabled={safeIndex <= 0}
                    onClick={() => setSelectedIndex((prev) => Math.max(0, prev - 1))}
                  >
                    <ChevronLeft size={18} />
                  </IconButton>
                  <Typography variant="body2" fontWeight={600}>
                    Response {safeIndex + 1} of {responses.length}
                  </Typography>
                  <IconButton
                    size="small"
                    disabled={safeIndex >= responses.length - 1}
                    onClick={() => setSelectedIndex((prev) => Math.min(responses.length - 1, prev + 1))}
                  >
                    <ChevronRight size={18} />
                  </IconButton>
                </Stack>

                <Stack direction="row" spacing={1} alignItems="center">
                  <Chip
                    size="small"
                    variant="outlined"
                    label={new Date(currentResponse.submittedAt).toLocaleString()}
                  />
                  <Tooltip title="Delete response">
                    <IconButton
                      size="small"
                      onClick={() => onDeleteResponse(currentResponse.id)}
                      sx={{
                        '&:hover': {
                          color: SHADCN_PALETTE.danger,
                          backgroundColor: SHADCN_PALETTE.dangerSoft,
                        },
                      }}
                    >
                      <Trash2 size={16} />
                    </IconButton>
                  </Tooltip>
                </Stack>
              </Stack>

              <Divider sx={{ mb: 2.5 }} />

              <Stack spacing={2.5}>
                {form.questions.map((question) => (
                  <Box key={question.id}>
                    <Typography variant="body2" fontWeight={600} sx={{ mb: 0.5 }}>
                      {question.title || 'Untitled Question'}
                    </Typography>
                    <Box
                      sx={{
                        p: 1.5,
                        borderRadius: 2,
                        backgroundColor: SHADCN_PALETTE.background,
                        border: `1px solid ${SHADCN_PALETTE.border}`,
                      }}
                    >
                      <Typography variant="body2" color="text.primary">
                        {formatAnswerDisplay(currentResponse.answers[question.id])}
                      </Typography>
                    </Box>
                  </Box>
                ))}
              </Stack>
            </CardContent>
          </Card>
        )
      )}
    </Stack>
  );
}

function QuestionSummaryCard({
  question,
  responses,
}: {
  question: FormQuestion;
  responses: FormResponse[];
}) {
  const rawAnswers = responses
    .map((r) => r.answers[question.id])
    .filter((v) => v !== undefined && v !== null && (!Array.isArray(v) || v.length > 0) && String(v).trim() !== '');

  const isChoice =
    question.type === 'multiple_choice' ||
    question.type === 'checkboxes' ||
    question.type === 'dropdown';

  const isScale = question.type === 'linear_scale';

  const computeCounts = (labels: string[]) => {
    const counts = new Map<string, number>(labels.map((l) => [l, 0]));
    for (const ans of rawAnswers) {
      if (Array.isArray(ans)) {
        for (const item of ans) {
          counts.set(item, (counts.get(item) ?? 0) + 1);
        }
      } else {
        const key = String(ans);
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    return counts;
  };

  return (
    <Card>
      <CardContent sx={{ p: 3 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ mb: 2 }}>
          <Typography variant="subtitle1" fontWeight={600}>
            {question.title || 'Untitled Question'}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {rawAnswers.length} {rawAnswers.length === 1 ? 'answer' : 'answers'}
          </Typography>
        </Stack>

        {isChoice && (
          <Stack spacing={1.5}>
            {Array.from(computeCounts(question.options.map((o) => o.label)).entries()).map(
              ([label, count]) => {
                const pct = rawAnswers.length > 0 ? Math.round((count / rawAnswers.length) * 100) : 0;
                return (
                  <Box key={label}>
                    <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
                      <Typography variant="body2">{label}</Typography>
                      <Typography variant="body2" color="text.secondary" fontWeight={500}>
                        {count} ({pct}%)
                      </Typography>
                    </Stack>
                    <LinearProgress
                      variant="determinate"
                      value={pct}
                      sx={{
                        height: 8,
                        borderRadius: 999,
                        backgroundColor: SHADCN_PALETTE.muted,
                        '& .MuiLinearProgress-bar': {
                          borderRadius: 999,
                          backgroundColor: SHADCN_PALETTE.primary,
                        },
                      }}
                    />
                  </Box>
                );
              },
            )}
          </Stack>
        )}

        {isScale && (
          <Stack spacing={1.25}>
            {(() => {
              const min = question.scaleMin ?? 1;
              const max = question.scaleMax ?? 5;
              const labels: string[] = [];
              for (let i = min; i <= max; i++) labels.push(String(i));
              const counts = computeCounts(labels);
              return labels.map((label) => {
                const count = counts.get(label) ?? 0;
                const pct = rawAnswers.length > 0 ? Math.round((count / rawAnswers.length) * 100) : 0;
                return (
                  <Box key={label}>
                    <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
                      <Typography variant="body2" fontWeight={500}>
                        Rating {label}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {count} ({pct}%)
                      </Typography>
                    </Stack>
                    <LinearProgress
                      variant="determinate"
                      value={pct}
                      sx={{
                        height: 8,
                        borderRadius: 999,
                        backgroundColor: SHADCN_PALETTE.muted,
                        '& .MuiLinearProgress-bar': {
                          borderRadius: 999,
                          backgroundColor: SHADCN_PALETTE.primary,
                        },
                      }}
                    />
                  </Box>
                );
              });
            })()}
          </Stack>
        )}

        {!isChoice && !isScale && (
          <Stack spacing={1}>
            {rawAnswers.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No answers yet.
              </Typography>
            ) : (
              rawAnswers.map((ans, idx) => (
                <Box
                  key={idx}
                  sx={{
                    px: 1.5,
                    py: 1,
                    borderRadius: 1.5,
                    backgroundColor: SHADCN_PALETTE.background,
                    border: `1px solid ${SHADCN_PALETTE.border}`,
                  }}
                >
                  <Typography variant="body2">{formatAnswerDisplay(ans)}</Typography>
                </Box>
              ))
            )}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}
