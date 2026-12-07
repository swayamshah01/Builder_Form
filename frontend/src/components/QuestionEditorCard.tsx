import {
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  FormControl,
  IconButton,
  MenuItem,
  Select,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  AlignLeft,
  ArrowDown,
  ArrowUp,
  Calendar,
  CheckSquare,
  ChevronDownCircle,
  CircleDot,
  Copy,
  Minus,
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { SHADCN_PALETTE } from '../theme/theme';
import {
  QUESTION_TYPE_META,
  type FormQuestion,
  type QuestionType,
} from '../types/form';
import { makeId } from '../services/formStorage';

interface QuestionEditorCardProps {
  question: FormQuestion;
  index: number;
  total: number;
  isActive: boolean;
  onSelect: () => void;
  onChange: (updated: FormQuestion) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onMove: (direction: 'up' | 'down') => void;
}

const TYPE_ICONS: Record<QuestionType, React.ReactNode> = {
  short_text: <Minus size={15} />,
  long_text: <AlignLeft size={15} />,
  multiple_choice: <CircleDot size={15} />,
  checkboxes: <CheckSquare size={15} />,
  dropdown: <ChevronDownCircle size={15} />,
  linear_scale: <SlidersHorizontal size={15} />,
  date: <Calendar size={15} />,
};

export function QuestionEditorCard({
  question,
  index,
  total,
  isActive,
  onSelect,
  onChange,
  onDuplicate,
  onDelete,
  onMove,
}: QuestionEditorCardProps) {
  const meta = QUESTION_TYPE_META[question.type];

  const handleTypeChange = (nextType: QuestionType) => {
    const nextMeta = QUESTION_TYPE_META[nextType];
    const hasOptions = nextMeta.hasOptions;
    onChange({
      ...question,
      type: nextType,
      options: hasOptions
        ? question.options.length > 0
          ? question.options
          : [
              { id: makeId('opt'), label: 'Option 1' },
              { id: makeId('opt'), label: 'Option 2' },
            ]
        : [],
      scaleMin: nextType === 'linear_scale' ? (question.scaleMin ?? 1) : null,
      scaleMax: nextType === 'linear_scale' ? (question.scaleMax ?? 5) : null,
      scaleMinLabel: nextType === 'linear_scale' ? (question.scaleMinLabel ?? 'Poor') : '',
      scaleMaxLabel: nextType === 'linear_scale' ? (question.scaleMaxLabel ?? 'Excellent') : '',
    });
  };

  const handleOptionLabelChange = (optionId: string, label: string) => {
    onChange({
      ...question,
      options: question.options.map((opt) => (opt.id === optionId ? { ...opt, label } : opt)),
    });
  };

  const handleAddOption = () => {
    onChange({
      ...question,
      options: [
        ...question.options,
        { id: makeId('opt'), label: `Option ${question.options.length + 1}` },
      ],
    });
  };

  const handleRemoveOption = (optionId: string) => {
    if (question.options.length <= 1) return;
    onChange({
      ...question,
      options: question.options.filter((opt) => opt.id !== optionId),
    });
  };

  return (
    <Card
      onClick={onSelect}
      sx={{
        position: 'relative',
        borderColor: isActive ? SHADCN_PALETTE.primary : SHADCN_PALETTE.border,
        boxShadow: isActive
          ? '0 4px 12px -2px rgba(9, 9, 11, 0.08)'
          : '0 1px 2px 0 rgba(9, 9, 11, 0.04)',
        overflow: 'hidden',
      }}
    >
      {isActive && (
        <Box
          sx={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: 4,
            backgroundColor: SHADCN_PALETTE.primary,
          }}
        />
      )}

      <CardContent sx={{ p: 3, pl: isActive ? 3.5 : 3 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'flex-start' }}>
          <Box sx={{ flex: 1 }}>
            <TextField
              fullWidth
              placeholder="Question"
              value={question.title}
              onChange={(e) => onChange({ ...question, title: e.target.value })}
              InputProps={{
                sx: {
                  fontWeight: 500,
                  fontSize: '1rem',
                  backgroundColor: isActive ? SHADCN_PALETTE.muted : SHADCN_PALETTE.surface,
                },
              }}
            />
          </Box>

          <FormControl sx={{ minWidth: { xs: '100%', sm: 205 } }}>
            <Select
              value={question.type}
              onChange={(e) => handleTypeChange(e.target.value as QuestionType)}
              renderValue={(selected) => (
                <Stack direction="row" spacing={1} alignItems="center">
                  {TYPE_ICONS[selected]}
                  <Typography variant="body2" fontWeight={500}>
                    {QUESTION_TYPE_META[selected].label}
                  </Typography>
                </Stack>
              )}
            >
              {(Object.keys(QUESTION_TYPE_META) as QuestionType[]).map((typeKey) => (
                <MenuItem key={typeKey} value={typeKey}>
                  <Stack direction="row" spacing={1.25} alignItems="center">
                    <Box sx={{ color: SHADCN_PALETTE.textSecondary, display: 'flex' }}>
                      {TYPE_ICONS[typeKey]}
                    </Box>
                    <Typography variant="body2">{QUESTION_TYPE_META[typeKey].label}</Typography>
                  </Stack>
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>

        <TextField
          fullWidth
          size="small"
          placeholder="Add helper text or description (optional)"
          value={question.description ?? ''}
          onChange={(e) => onChange({ ...question, description: e.target.value })}
          sx={{ mt: 1.5 }}
          InputProps={{
            sx: {
              fontSize: '0.8125rem',
              color: SHADCN_PALETTE.textSecondary,
            },
          }}
        />

        <Box sx={{ mt: 2.5 }}>
          {question.type === 'short_text' && (
            <Box
              sx={{
                py: 1,
                px: 1.5,
                borderRadius: 1.5,
                border: `1px dashed ${SHADCN_PALETTE.borderStrong}`,
                backgroundColor: SHADCN_PALETTE.background,
                maxWidth: 360,
              }}
            >
              <Typography variant="body2" color="text.secondary">
                Short answer text
              </Typography>
            </Box>
          )}

          {question.type === 'long_text' && (
            <Box
              sx={{
                py: 1.5,
                px: 1.5,
                borderRadius: 1.5,
                border: `1px dashed ${SHADCN_PALETTE.borderStrong}`,
                backgroundColor: SHADCN_PALETTE.background,
                minHeight: 64,
              }}
            >
              <Typography variant="body2" color="text.secondary">
                Long answer text
              </Typography>
            </Box>
          )}

          {question.type === 'date' && (
            <Box
              sx={{
                py: 1,
                px: 1.5,
                borderRadius: 1.5,
                border: `1px dashed ${SHADCN_PALETTE.borderStrong}`,
                backgroundColor: SHADCN_PALETTE.background,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 1,
              }}
            >
              <Calendar size={15} color={SHADCN_PALETTE.textSecondary} />
              <Typography variant="body2" color="text.secondary">
                Month, day, year
              </Typography>
            </Box>
          )}

          {meta.hasOptions && (
            <Stack spacing={1.25}>
              {question.options.map((opt, optIdx) => (
                <Stack key={opt.id} direction="row" spacing={1.25} alignItems="center">
                  <Box
                    sx={{
                      width: 20,
                      display: 'flex',
                      justifyContent: 'center',
                      color: SHADCN_PALETTE.textSecondary,
                      flexShrink: 0,
                    }}
                  >
                    {question.type === 'multiple_choice' && (
                      <Box
                        sx={{
                          width: 15,
                          height: 15,
                          borderRadius: '50%',
                          border: `1.5px solid ${SHADCN_PALETTE.borderStrong}`,
                        }}
                      />
                    )}
                    {question.type === 'checkboxes' && (
                      <Box
                        sx={{
                          width: 15,
                          height: 15,
                          borderRadius: '4px',
                          border: `1.5px solid ${SHADCN_PALETTE.borderStrong}`,
                        }}
                      />
                    )}
                    {question.type === 'dropdown' && (
                      <Typography variant="caption" color="text.secondary" fontWeight={600}>
                        {optIdx + 1}.
                      </Typography>
                    )}
                  </Box>

                  <TextField
                    fullWidth
                    size="small"
                    value={opt.label}
                    placeholder={`Option ${optIdx + 1}`}
                    onChange={(e) => handleOptionLabelChange(opt.id, e.target.value)}
                  />

                  <Tooltip title={question.options.length <= 1 ? 'At least 1 option required' : 'Remove option'}>
                    <span>
                      <IconButton
                        size="small"
                        disabled={question.options.length <= 1}
                        onClick={() => handleRemoveOption(opt.id)}
                      >
                        <X size={16} />
                      </IconButton>
                    </span>
                  </Tooltip>
                </Stack>
              ))}

              <Box sx={{ pt: 0.5 }}>
                <Button
                  size="small"
                  variant="text"
                  startIcon={<Plus size={15} />}
                  onClick={handleAddOption}
                  sx={{ color: SHADCN_PALETTE.textSecondary }}
                >
                  Add option
                </Button>
              </Box>
            </Stack>
          )}

          {question.type === 'linear_scale' && (
            <Stack spacing={2}>
              <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
                <FormControl size="small" sx={{ width: 90 }}>
                  <Select
                    value={question.scaleMin ?? 1}
                    onChange={(e) => onChange({ ...question, scaleMin: Number(e.target.value) })}
                  >
                    <MenuItem value={0}>0</MenuItem>
                    <MenuItem value={1}>1</MenuItem>
                  </Select>
                </FormControl>
                <Typography variant="body2" color="text.secondary">
                  to
                </Typography>
                <FormControl size="small" sx={{ width: 90 }}>
                  <Select
                    value={question.scaleMax ?? 5}
                    onChange={(e) => onChange({ ...question, scaleMax: Number(e.target.value) })}
                  >
                    {[2, 3, 4, 5, 6, 7, 8, 9, 10].map((val) => (
                      <MenuItem key={val} value={val}>
                        {val}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Stack>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                <TextField
                  size="small"
                  fullWidth
                  label={`Label for ${question.scaleMin ?? 1} (optional)`}
                  value={question.scaleMinLabel ?? ''}
                  onChange={(e) => onChange({ ...question, scaleMinLabel: e.target.value })}
                />
                <TextField
                  size="small"
                  fullWidth
                  label={`Label for ${question.scaleMax ?? 5} (optional)`}
                  value={question.scaleMaxLabel ?? ''}
                  onChange={(e) => onChange({ ...question, scaleMaxLabel: e.target.value })}
                />
              </Stack>
            </Stack>
          )}
        </Box>

        <Divider sx={{ my: 2.25 }} />

        <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
          <Stack direction="row" spacing={0.5} alignItems="center">
            <Tooltip title="Move up">
              <span>
                <IconButton
                  size="small"
                  disabled={index === 0}
                  onClick={(e) => {
                    e.stopPropagation();
                    onMove('up');
                  }}
                >
                  <ArrowUp size={16} />
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip title="Move down">
              <span>
                <IconButton
                  size="small"
                  disabled={index === total - 1}
                  onClick={(e) => {
                    e.stopPropagation();
                    onMove('down');
                  }}
                >
                  <ArrowDown size={16} />
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip title="Duplicate question">
              <IconButton
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  onDuplicate();
                }}
              >
                <Copy size={16} />
              </IconButton>
            </Tooltip>
            <Tooltip title="Delete question">
              <IconButton
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
                }}
                sx={{ '&:hover': { color: SHADCN_PALETTE.danger, backgroundColor: SHADCN_PALETTE.dangerSoft } }}
              >
                <Trash2 size={16} />
              </IconButton>
            </Tooltip>
          </Stack>

          <Stack direction="row" spacing={1.25} alignItems="center">
            <Typography variant="body2" color="text.secondary" fontWeight={500}>
              Required
            </Typography>
            <Switch
              checked={question.required}
              onChange={(e) => onChange({ ...question, required: e.target.checked })}
            />
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}
