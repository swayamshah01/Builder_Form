import { AuthError, getStoredToken, notifyAuthExpired } from './authStorage';
import type {
  AnswerValue,
  FormDocument,
  FormQuestion,
  FormResponse,
  FormWithStats,
  QuestionType,
  StorageMode,
} from '../types/form';

const FORMS_KEY = 'formcraft_forms_v1';
const RESPONSES_KEY = 'formcraft_responses_v1';
const SEEDED_KEY = 'formcraft_seeded_v1';

const API_BASE = '/api';

export function makeId(prefix = ''): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return prefix ? `${prefix}_${rand}` : rand;
}

export function createDefaultQuestion(type: QuestionType = 'multiple_choice', order = 0): FormQuestion {
  const needsOptions = type === 'multiple_choice' || type === 'checkboxes' || type === 'dropdown';
  return {
    id: makeId('q'),
    type,
    title: 'Untitled Question',
    description: '',
    required: false,
    options: needsOptions
      ? [
          { id: makeId('opt'), label: 'Option 1' },
          { id: makeId('opt'), label: 'Option 2' },
        ]
      : [],
    scaleMin: type === 'linear_scale' ? 1 : null,
    scaleMax: type === 'linear_scale' ? 5 : null,
    scaleMinLabel: type === 'linear_scale' ? 'Poor' : '',
    scaleMaxLabel: type === 'linear_scale' ? 'Excellent' : '',
    order,
  };
}

function readLocalForms(): FormDocument[] {
  try {
    const raw = localStorage.getItem(FORMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalForms(forms: FormDocument[]): void {
  localStorage.setItem(FORMS_KEY, JSON.stringify(forms));
}

function readLocalResponses(): FormResponse[] {
  try {
    const raw = localStorage.getItem(RESPONSES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalResponses(responses: FormResponse[]): void {
  localStorage.setItem(RESPONSES_KEY, JSON.stringify(responses));
}

function ensureLocalSeeded(): void {
  if (localStorage.getItem(SEEDED_KEY) === '1') return;

  const existing = readLocalForms();
  if (existing.length > 0) {
    localStorage.setItem(SEEDED_KEY, '1');
    return;
  }

  const now = new Date().toISOString();
  const starterForm: FormDocument = {
    id: 'sample-feedback',
    title: 'Product Feedback Survey',
    description: 'Help us improve your experience. Takes less than 2 minutes to complete.',
    acceptingResponses: true,
    confirmationMessage: 'Thanks for sharing your feedback with us!',
    createdAt: now,
    updatedAt: now,
    questions: [
      {
        id: 'q1',
        type: 'short_text',
        title: 'What is your name?',
        description: 'Optional — leave blank to submit anonymously.',
        required: false,
        options: [],
        order: 0,
      },
      {
        id: 'q2',
        type: 'multiple_choice',
        title: 'How often do you use the app?',
        description: '',
        required: true,
        options: [
          { id: 'o1', label: 'Daily' },
          { id: 'o2', label: 'Weekly' },
          { id: 'o3', label: 'Monthly' },
          { id: 'o4', label: 'First time' },
        ],
        order: 1,
      },
      {
        id: 'q3',
        type: 'linear_scale',
        title: 'Overall satisfaction',
        description: '',
        required: true,
        options: [],
        scaleMin: 1,
        scaleMax: 5,
        scaleMinLabel: 'Poor',
        scaleMaxLabel: 'Excellent',
        order: 2,
      },
      {
        id: 'q4',
        type: 'checkboxes',
        title: 'Which features do you value most?',
        description: '',
        required: false,
        options: [
          { id: 'c1', label: 'Quick editing' },
          { id: 'c2', label: 'Clean preview mode' },
          { id: 'c3', label: 'Instant response summary' },
        ],
        order: 3,
      },
      {
        id: 'q5',
        type: 'long_text',
        title: 'Any suggestions for our next release?',
        description: '',
        required: false,
        options: [],
        order: 4,
      },
    ],
  };

  writeLocalForms([starterForm]);
  localStorage.setItem(SEEDED_KEY, '1');
}

async function fetchJson<T>(path: string, init?: RequestInit, timeoutMs = 2000): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  const token = getStoredToken();
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers ?? {}),
      },
      signal: controller.signal,
    });
    if (res.status === 401) {
      const body = await res.json().catch(() => ({}));
      notifyAuthExpired();
      throw new AuthError(body.message || 'Authentication required.');
    }
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.message || `API error ${res.status}`);
    }
    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function checkBackendHealth(): Promise<StorageMode> {
  try {
    await fetchJson<{ status: string }>('/health', undefined, 1500);
    return 'api';
  } catch {
    return 'local';
  }
}

export async function listForms(): Promise<{ items: FormWithStats[]; mode: StorageMode }> {
  ensureLocalSeeded();
  const localForms = readLocalForms();
  const localResponses = readLocalResponses();

  try {
    const remoteItems = await fetchJson<FormWithStats[]>('/forms');
    const mergedMap = new Map<string, FormDocument>();

    for (const item of remoteItems) {
      mergedMap.set(item.form.id, item.form);
    }

    for (const localForm of localForms) {
      const remote = mergedMap.get(localForm.id);
      if (!remote) {
        mergedMap.set(localForm.id, localForm);
        void fetchJson(`/forms/${localForm.id}`, {
          method: 'PUT',
          body: JSON.stringify(localForm),
        }).catch(() => {});
      } else if (new Date(localForm.updatedAt).getTime() > new Date(remote.updatedAt).getTime()) {
        mergedMap.set(localForm.id, localForm);
        void fetchJson(`/forms/${localForm.id}`, {
          method: 'PUT',
          body: JSON.stringify(localForm),
        }).catch(() => {});
      }
    }

    const mergedForms = Array.from(mergedMap.values()).sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
    writeLocalForms(mergedForms);

    const remoteCounts = new Map(remoteItems.map((i) => [i.form.id, i.responseCount]));
    const items: FormWithStats[] = mergedForms.map((form) => {
      const localCount = localResponses.filter((r) => r.formId === form.id).length;
      return {
        form,
        responseCount: Math.max(remoteCounts.get(form.id) ?? 0, localCount),
      };
    });

    return { items, mode: 'api' };
  } catch (err) {
    if (err instanceof AuthError) throw err;
    const items: FormWithStats[] = localForms
      .slice()
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .map((form) => ({
        form,
        responseCount: localResponses.filter((r) => r.formId === form.id).length,
      }));
    return { items, mode: 'local' };
  }
}

export async function getFormById(id: string): Promise<{ form: FormDocument | null; mode: StorageMode }> {
  ensureLocalSeeded();
  const localForms = readLocalForms();
  const localMatch = localForms.find((f) => f.id === id) ?? null;

  try {
    const remote = await fetchJson<FormWithStats>(`/forms/${id}`);
    if (localMatch && new Date(localMatch.updatedAt).getTime() > new Date(remote.form.updatedAt).getTime()) {
      return { form: localMatch, mode: 'api' };
    }
    const updated = localForms.filter((f) => f.id !== remote.form.id);
    updated.push(remote.form);
    writeLocalForms(updated);
    return { form: remote.form, mode: 'api' };
  } catch (err) {
    if (err instanceof AuthError) throw err;
    return { form: localMatch, mode: 'local' };
  }
}

export async function createForm(partial?: Partial<FormDocument>): Promise<FormDocument> {
  ensureLocalSeeded();
  const now = new Date().toISOString();
  const newForm: FormDocument = {
    id: makeId('form'),
    title: partial?.title ?? 'Untitled Form',
    description: partial?.description ?? '',
    acceptingResponses: partial?.acceptingResponses ?? true,
    confirmationMessage: partial?.confirmationMessage ?? 'Your response has been recorded.',
    questions: partial?.questions ?? [createDefaultQuestion('multiple_choice', 0)],
    createdAt: now,
    updatedAt: now,
  };

  const forms = readLocalForms();
  forms.unshift(newForm);
  writeLocalForms(forms);

  try {
    const saved = await fetchJson<FormDocument>('/forms', {
      method: 'POST',
      body: JSON.stringify(newForm),
    });
    const next = readLocalForms().map((f) => (f.id === newForm.id ? saved : f));
    writeLocalForms(next);
    return saved;
  } catch (err) {
    if (err instanceof AuthError) throw err;
    return newForm;
  }
}

export async function saveForm(form: FormDocument): Promise<{ form: FormDocument; mode: StorageMode }> {
  const updated: FormDocument = {
    ...form,
    updatedAt: new Date().toISOString(),
    questions: form.questions.map((q, index) => ({ ...q, order: index })),
  };

  const forms = readLocalForms();
  const exists = forms.some((f) => f.id === updated.id);
  const nextForms = exists ? forms.map((f) => (f.id === updated.id ? updated : f)) : [updated, ...forms];
  writeLocalForms(nextForms);

  try {
    const saved = await fetchJson<FormDocument>(`/forms/${updated.id}`, {
      method: 'PUT',
      body: JSON.stringify(updated),
    });
    writeLocalForms(readLocalForms().map((f) => (f.id === saved.id ? saved : f)));
    return { form: saved, mode: 'api' };
  } catch (err) {
    if (err instanceof AuthError) throw err;
    return { form: updated, mode: 'local' };
  }
}

export async function duplicateForm(id: string): Promise<FormDocument | null> {
  const { form } = await getFormById(id);
  if (!form) return null;

  return createForm({
    title: `${form.title} (Copy)`,
    description: form.description,
    acceptingResponses: form.acceptingResponses,
    confirmationMessage: form.confirmationMessage,
    questions: form.questions.map((q, idx) => ({
      ...q,
      id: makeId('q'),
      order: idx,
      options: q.options.map((o) => ({ ...o, id: makeId('opt') })),
    })),
  });
}

export async function deleteForm(id: string): Promise<void> {
  writeLocalForms(readLocalForms().filter((f) => f.id !== id));
  writeLocalResponses(readLocalResponses().filter((r) => r.formId !== id));

  try {
    await fetchJson<void>(`/forms/${id}`, { method: 'DELETE' });
  } catch (err) {
    if (err instanceof AuthError) throw err;
    // Local deletion already persisted
  }
}

export async function getResponses(formId: string): Promise<{ responses: FormResponse[]; mode: StorageMode }> {
  const local = readLocalResponses().filter((r) => r.formId === formId);
  try {
    const remote = await fetchJson<FormResponse[]>(`/forms/${formId}/responses`);
    const mergedMap = new Map<string, FormResponse>();
    for (const r of remote) mergedMap.set(r.id, r);
    for (const r of local) {
      if (!mergedMap.has(r.id)) mergedMap.set(r.id, r);
    }
    const merged = Array.from(mergedMap.values()).sort(
      (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
    );

    const allOthers = readLocalResponses().filter((r) => r.formId !== formId);
    writeLocalResponses([...merged, ...allOthers]);
    return { responses: merged, mode: 'api' };
  } catch (err) {
    if (err instanceof AuthError) throw err;
    const sorted = local.sort(
      (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
    );
    return { responses: sorted, mode: 'local' };
  }
}

export async function submitResponse(
  formId: string,
  answers: Record<string, AnswerValue>,
): Promise<{ response: FormResponse; mode: StorageMode }> {
  const response: FormResponse = {
    id: makeId('resp'),
    formId,
    submittedAt: new Date().toISOString(),
    answers,
  };

  const all = readLocalResponses();
  all.unshift(response);
  writeLocalResponses(all);

  try {
    const saved = await fetchJson<FormResponse>(`/forms/${formId}/responses`, {
      method: 'POST',
      body: JSON.stringify({ id: response.id, answers }),
    });
    return { response: saved, mode: 'api' };
  } catch {
    return { response, mode: 'local' };
  }
}

export async function deleteResponse(formId: string, responseId: string): Promise<void> {
  writeLocalResponses(readLocalResponses().filter((r) => !(r.formId === formId && r.id === responseId)));
  try {
    await fetchJson<void>(`/forms/${formId}/responses/${responseId}`, { method: 'DELETE' });
  } catch (err) {
    if (err instanceof AuthError) throw err;
    // Local deletion already persisted
  }
}
