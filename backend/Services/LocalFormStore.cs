using System.Text.Json;
using FormBuilder.Api.Models;

namespace FormBuilder.Api.Services;

/// <summary>
/// Minimal thread-safe local JSON file persistence for forms and responses.
/// Keeps all data strictly local without requiring an external database server.
/// </summary>
public sealed class LocalFormStore
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        WriteIndented = true
    };

    private readonly string _dbFilePath;
    private readonly SemaphoreSlim _lock = new(1, 1);
    private LocalDatabaseSnapshot _snapshot = new();
    private bool _loaded;

    public LocalFormStore(IHostEnvironment env)
    {
        var dataDir = Path.Combine(env.ContentRootPath, "Data");
        Directory.CreateDirectory(dataDir);
        _dbFilePath = Path.Combine(dataDir, "local-db.json");
    }

    public async Task<List<FormWithStatsDto>> GetFormsAsync(CancellationToken ct = default)
    {
        await _lock.WaitAsync(ct);
        try
        {
            await EnsureLoadedAsync(ct);
            return _snapshot.Forms
                .OrderByDescending(f => f.UpdatedAt)
                .Select(f => new FormWithStatsDto
                {
                    Form = f,
                    ResponseCount = _snapshot.Responses.Count(r => r.FormId == f.Id)
                })
                .ToList();
        }
        finally
        {
            _lock.Release();
        }
    }

    public async Task<FormWithStatsDto?> GetFormAsync(string id, CancellationToken ct = default)
    {
        await _lock.WaitAsync(ct);
        try
        {
            await EnsureLoadedAsync(ct);
            var form = _snapshot.Forms.FirstOrDefault(f => f.Id == id);
            if (form is null) return null;

            return new FormWithStatsDto
            {
                Form = form,
                ResponseCount = _snapshot.Responses.Count(r => r.FormId == form.Id)
            };
        }
        finally
        {
            _lock.Release();
        }
    }

    public async Task<FormDocument> CreateFormAsync(FormDocument form, CancellationToken ct = default)
    {
        await _lock.WaitAsync(ct);
        try
        {
            await EnsureLoadedAsync(ct);
            var now = DateTimeOffset.UtcNow;
            form.Id = string.IsNullOrWhiteSpace(form.Id) ? Guid.NewGuid().ToString("N")[..12] : form.Id;
            form.CreatedAt = form.CreatedAt == default ? now : form.CreatedAt;
            form.UpdatedAt = now;
            NormalizeQuestions(form);

            _snapshot.Forms.RemoveAll(f => f.Id == form.Id);
            _snapshot.Forms.Add(form);
            await PersistAsync(ct);
            return form;
        }
        finally
        {
            _lock.Release();
        }
    }

    public async Task<FormDocument> UpsertFormAsync(string id, FormDocument updated, CancellationToken ct = default)
    {
        await _lock.WaitAsync(ct);
        try
        {
            await EnsureLoadedAsync(ct);
            var existing = _snapshot.Forms.FirstOrDefault(f => f.Id == id);
            var now = DateTimeOffset.UtcNow;

            updated.Id = id;
            updated.CreatedAt = existing?.CreatedAt ?? (updated.CreatedAt == default ? now : updated.CreatedAt);
            updated.UpdatedAt = now;
            NormalizeQuestions(updated);

            if (existing is not null)
            {
                var idx = _snapshot.Forms.IndexOf(existing);
                _snapshot.Forms[idx] = updated;
            }
            else
            {
                _snapshot.Forms.Add(updated);
            }

            await PersistAsync(ct);
            return updated;
        }
        finally
        {
            _lock.Release();
        }
    }

    public async Task<FormDocument?> DuplicateFormAsync(string id, CancellationToken ct = default)
    {
        await _lock.WaitAsync(ct);
        try
        {
            await EnsureLoadedAsync(ct);
            var source = _snapshot.Forms.FirstOrDefault(f => f.Id == id);
            if (source is null) return null;

            var now = DateTimeOffset.UtcNow;
            var clone = new FormDocument
            {
                Id = Guid.NewGuid().ToString("N")[..12],
                Title = $"{source.Title} (Copy)",
                Description = source.Description,
                AcceptingResponses = source.AcceptingResponses,
                ConfirmationMessage = source.ConfirmationMessage,
                CreatedAt = now,
                UpdatedAt = now,
                Questions = source.Questions.Select((q, index) => new FormQuestion
                {
                    Id = Guid.NewGuid().ToString("N")[..8],
                    Type = q.Type,
                    Title = q.Title,
                    Description = q.Description,
                    Required = q.Required,
                    ScaleMin = q.ScaleMin,
                    ScaleMax = q.ScaleMax,
                    ScaleMinLabel = q.ScaleMinLabel,
                    ScaleMaxLabel = q.ScaleMaxLabel,
                    Order = index,
                    Options = q.Options.Select(o => new QuestionOption
                    {
                        Id = Guid.NewGuid().ToString("N")[..8],
                        Label = o.Label
                    }).ToList()
                }).ToList()
            };

            _snapshot.Forms.Add(clone);
            await PersistAsync(ct);
            return clone;
        }
        finally
        {
            _lock.Release();
        }
    }

    public async Task<bool> DeleteFormAsync(string id, CancellationToken ct = default)
    {
        await _lock.WaitAsync(ct);
        try
        {
            await EnsureLoadedAsync(ct);
            var removed = _snapshot.Forms.RemoveAll(f => f.Id == id);
            if (removed == 0) return false;

            _snapshot.Responses.RemoveAll(r => r.FormId == id);
            await PersistAsync(ct);
            return true;
        }
        finally
        {
            _lock.Release();
        }
    }

    public async Task<List<FormResponse>?> GetResponsesAsync(string formId, CancellationToken ct = default)
    {
        await _lock.WaitAsync(ct);
        try
        {
            await EnsureLoadedAsync(ct);
            if (_snapshot.Forms.All(f => f.Id != formId)) return null;

            return _snapshot.Responses
                .Where(r => r.FormId == formId)
                .OrderByDescending(r => r.SubmittedAt)
                .ToList();
        }
        finally
        {
            _lock.Release();
        }
    }

    public async Task<(FormResponse? Response, string? Error)> AddResponseAsync(
        string formId,
        SubmitResponseRequest request,
        CancellationToken ct = default)
    {
        await _lock.WaitAsync(ct);
        try
        {
            await EnsureLoadedAsync(ct);
            var form = _snapshot.Forms.FirstOrDefault(f => f.Id == formId);
            if (form is null) return (null, "Form not found.");
            if (!form.AcceptingResponses) return (null, "This form is no longer accepting responses.");

            foreach (var question in form.Questions.Where(q => q.Required))
            {
                if (!request.Answers.TryGetValue(question.Id, out var answer) || IsAnswerEmpty(answer))
                {
                    return (null, $"Question '{question.Title}' is required.");
                }
            }

            var response = new FormResponse
            {
                Id = string.IsNullOrWhiteSpace(request.Id) ? Guid.NewGuid().ToString("N")[..12] : request.Id,
                FormId = formId,
                SubmittedAt = DateTimeOffset.UtcNow,
                Answers = request.Answers
            };

            _snapshot.Responses.Add(response);
            await PersistAsync(ct);
            return (response, null);
        }
        finally
        {
            _lock.Release();
        }
    }

    public async Task<bool> DeleteResponseAsync(string formId, string responseId, CancellationToken ct = default)
    {
        await _lock.WaitAsync(ct);
        try
        {
            await EnsureLoadedAsync(ct);
            var removed = _snapshot.Responses.RemoveAll(r => r.FormId == formId && r.Id == responseId);
            if (removed == 0) return false;

            await PersistAsync(ct);
            return true;
        }
        finally
        {
            _lock.Release();
        }
    }

    public async Task<UserAccount?> GetUserByEmailAsync(string email, CancellationToken ct = default)
    {
        var normalized = email.Trim().ToLowerInvariant();
        await _lock.WaitAsync(ct);
        try
        {
            await EnsureLoadedAsync(ct);
            return _snapshot.Users.FirstOrDefault(u => u.Email.Equals(normalized, StringComparison.OrdinalIgnoreCase));
        }
        finally
        {
            _lock.Release();
        }
    }

    public async Task<UserAccount?> GetUserByIdAsync(string id, CancellationToken ct = default)
    {
        await _lock.WaitAsync(ct);
        try
        {
            await EnsureLoadedAsync(ct);
            return _snapshot.Users.FirstOrDefault(u => u.Id == id);
        }
        finally
        {
            _lock.Release();
        }
    }

    public async Task<(UserAccount? User, string? Error)> CreateUserAsync(
        string name,
        string email,
        string passwordHash,
        CancellationToken ct = default)
    {
        var normalizedEmail = email.Trim().ToLowerInvariant();
        await _lock.WaitAsync(ct);
        try
        {
            await EnsureLoadedAsync(ct);
            if (_snapshot.Users.Any(u => u.Email.Equals(normalizedEmail, StringComparison.OrdinalIgnoreCase)))
            {
                return (null, "An account with this email already exists.");
            }

            var account = new UserAccount
            {
                Id = Guid.NewGuid().ToString("N")[..12],
                Name = name.Trim(),
                Email = normalizedEmail,
                PasswordHash = passwordHash,
                CreatedAt = DateTimeOffset.UtcNow
            };

            _snapshot.Users.Add(account);
            await PersistAsync(ct);
            return (account, null);
        }
        finally
        {
            _lock.Release();
        }
    }

    private static void NormalizeQuestions(FormDocument form)
    {
        for (var i = 0; i < form.Questions.Count; i++)
        {
            var q = form.Questions[i];
            q.Order = i;
            if (string.IsNullOrWhiteSpace(q.Id))
            {
                q.Id = Guid.NewGuid().ToString("N")[..8];
            }
        }
    }

    private static bool IsAnswerEmpty(JsonElement value)
    {
        return value.ValueKind switch
        {
            JsonValueKind.Undefined or JsonValueKind.Null => true,
            JsonValueKind.String => string.IsNullOrWhiteSpace(value.GetString()),
            JsonValueKind.Array => value.GetArrayLength() == 0,
            _ => false
        };
    }

    private async Task EnsureLoadedAsync(CancellationToken ct)
    {
        if (_loaded) return;

        if (File.Exists(_dbFilePath))
        {
            var json = await File.ReadAllTextAsync(_dbFilePath, ct);
            if (!string.IsNullOrWhiteSpace(json))
            {
                _snapshot = JsonSerializer.Deserialize<LocalDatabaseSnapshot>(json, JsonOptions)
                            ?? new LocalDatabaseSnapshot();
            }
        }

        if (!_snapshot.Seeded && _snapshot.Forms.Count == 0)
        {
            SeedInitialData();
            await PersistAsync(ct);
        }

        _loaded = true;
    }

    private async Task PersistAsync(CancellationToken ct)
    {
        var json = JsonSerializer.Serialize(_snapshot, JsonOptions);
        await File.WriteAllTextAsync(_dbFilePath, json, ct);
    }

    private void SeedInitialData()
    {
        var now = DateTimeOffset.UtcNow;
        var feedbackForm = new FormDocument
        {
            Id = "sample-feedback",
            Title = "Product Feedback Survey",
            Description = "Help us improve your experience. Takes less than 2 minutes to complete.",
            AcceptingResponses = true,
            ConfirmationMessage = "Thanks for sharing your feedback with us!",
            CreatedAt = now.AddDays(-2),
            UpdatedAt = now.AddHours(-4),
            Questions =
            [
                new FormQuestion
                {
                    Id = "q1",
                    Type = QuestionTypes.ShortText,
                    Title = "What is your name?",
                    Description = "Optional — leave blank to submit anonymously.",
                    Required = false,
                    Order = 0
                },
                new FormQuestion
                {
                    Id = "q2",
                    Type = QuestionTypes.MultipleChoice,
                    Title = "How often do you use the app?",
                    Required = true,
                    Order = 1,
                    Options =
                    [
                        new QuestionOption { Id = "o1", Label = "Daily" },
                        new QuestionOption { Id = "o2", Label = "Weekly" },
                        new QuestionOption { Id = "o3", Label = "Monthly" },
                        new QuestionOption { Id = "o4", Label = "First time" }
                    ]
                },
                new FormQuestion
                {
                    Id = "q3",
                    Type = QuestionTypes.LinearScale,
                    Title = "Overall satisfaction",
                    Required = true,
                    ScaleMin = 1,
                    ScaleMax = 5,
                    ScaleMinLabel = "Poor",
                    ScaleMaxLabel = "Excellent",
                    Order = 2
                },
                new FormQuestion
                {
                    Id = "q4",
                    Type = QuestionTypes.Checkboxes,
                    Title = "Which features do you value most?",
                    Required = false,
                    Order = 3,
                    Options =
                    [
                        new QuestionOption { Id = "c1", Label = "Drag-free quick editing" },
                        new QuestionOption { Id = "c2", Label = "Clean preview mode" },
                        new QuestionOption { Id = "c3", Label = "Instant response summary" }
                    ]
                },
                new FormQuestion
                {
                    Id = "q5",
                    Type = QuestionTypes.LongText,
                    Title = "Any suggestions for our next release?",
                    Required = false,
                    Order = 4
                }
            ]
        };

        _snapshot.Seeded = true;
        _snapshot.Forms.Add(feedbackForm);
    }
}
