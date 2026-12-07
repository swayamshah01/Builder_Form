using System.Text.Json;

namespace FormBuilder.Api.Models;

public static class QuestionTypes
{
    public const string ShortText = "short_text";
    public const string LongText = "long_text";
    public const string MultipleChoice = "multiple_choice";
    public const string Checkboxes = "checkboxes";
    public const string Dropdown = "dropdown";
    public const string LinearScale = "linear_scale";
    public const string Date = "date";
}

public sealed class QuestionOption
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..8];
    public string Label { get; set; } = string.Empty;
}

public sealed class FormQuestion
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..8];
    public string Type { get; set; } = QuestionTypes.ShortText;
    public string Title { get; set; } = "Untitled Question";
    public string? Description { get; set; }
    public bool Required { get; set; }
    public List<QuestionOption> Options { get; set; } = [];
    public int? ScaleMin { get; set; }
    public int? ScaleMax { get; set; }
    public string? ScaleMinLabel { get; set; }
    public string? ScaleMaxLabel { get; set; }
    public int Order { get; set; }
}

public sealed class FormDocument
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..12];
    public string Title { get; set; } = "Untitled Form";
    public string Description { get; set; } = string.Empty;
    public bool AcceptingResponses { get; set; } = true;
    public string ConfirmationMessage { get; set; } = "Your response has been recorded.";
    public List<FormQuestion> Questions { get; set; } = [];
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class FormWithStatsDto
{
    public required FormDocument Form { get; init; }
    public int ResponseCount { get; init; }
}

public sealed class FormResponse
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..12];
    public string FormId { get; set; } = string.Empty;
    public DateTimeOffset SubmittedAt { get; set; } = DateTimeOffset.UtcNow;
    public Dictionary<string, JsonElement> Answers { get; set; } = [];
}

public sealed class SubmitResponseRequest
{
    public string? Id { get; set; }
    public Dictionary<string, JsonElement> Answers { get; set; } = [];
}

public sealed class LocalDatabaseSnapshot
{
    public bool Seeded { get; set; }
    public List<FormDocument> Forms { get; set; } = [];
    public List<FormResponse> Responses { get; set; } = [];
    public List<UserAccount> Users { get; set; } = [];
}
