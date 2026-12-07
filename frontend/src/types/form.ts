export type QuestionType =
  | 'short_text'
  | 'long_text'
  | 'multiple_choice'
  | 'checkboxes'
  | 'dropdown'
  | 'linear_scale'
  | 'date';

export interface QuestionOption {
  id: string;
  label: string;
}

export interface FormQuestion {
  id: string;
  type: QuestionType;
  title: string;
  description?: string | null;
  required: boolean;
  options: QuestionOption[];
  scaleMin?: number | null;
  scaleMax?: number | null;
  scaleMinLabel?: string | null;
  scaleMaxLabel?: string | null;
  order: number;
}

export interface FormDocument {
  id: string;
  title: string;
  description: string;
  acceptingResponses: boolean;
  confirmationMessage: string;
  questions: FormQuestion[];
  createdAt: string;
  updatedAt: string;
}

export interface FormWithStats {
  form: FormDocument;
  responseCount: number;
}

export type AnswerValue = string | string[] | number | null;

export interface FormResponse {
  id: string;
  formId: string;
  submittedAt: string;
  answers: Record<string, AnswerValue>;
}

export type StorageMode = 'api' | 'local';

export const QUESTION_TYPE_META: Record<
  QuestionType,
  { label: string; hasOptions: boolean; isScale?: boolean }
> = {
  short_text: { label: 'Short Answer', hasOptions: false },
  long_text: { label: 'Paragraph', hasOptions: false },
  multiple_choice: { label: 'Multiple Choice', hasOptions: true },
  checkboxes: { label: 'Checkboxes', hasOptions: true },
  dropdown: { label: 'Dropdown', hasOptions: true },
  linear_scale: { label: 'Linear Scale', hasOptions: false, isScale: true },
  date: { label: 'Date', hasOptions: false },
};
