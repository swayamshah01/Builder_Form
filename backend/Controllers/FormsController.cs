using FormBuilder.Api.Models;
using FormBuilder.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FormBuilder.Api.Controllers;

[ApiController]
[Route("api")]
public sealed class FormsController : ControllerBase
{
    private readonly LocalFormStore _store;

    public FormsController(LocalFormStore store)
    {
        _store = store;
    }

    [HttpGet("health")]
    public IActionResult Health()
    {
        return Ok(new { status = "ok", storage = "local-json" });
    }

    [Authorize]
    [HttpGet("forms")]
    public async Task<ActionResult<List<FormWithStatsDto>>> GetForms(CancellationToken ct)
    {
        var forms = await _store.GetFormsAsync(ct);
        return Ok(forms);
    }

    [HttpGet("forms/{id}")]
    public async Task<ActionResult<FormWithStatsDto>> GetForm(string id, CancellationToken ct)
    {
        var form = await _store.GetFormAsync(id, ct);
        if (form is null) return NotFound(new { message = "Form not found." });
        return Ok(form);
    }

    [Authorize]
    [HttpPost("forms")]
    public async Task<ActionResult<FormDocument>> CreateForm([FromBody] FormDocument form, CancellationToken ct)
    {
        var created = await _store.CreateFormAsync(form, ct);
        return CreatedAtAction(nameof(GetForm), new { id = created.Id }, created);
    }

    [Authorize]
    [HttpPut("forms/{id}")]
    public async Task<ActionResult<FormDocument>> UpsertForm(string id, [FromBody] FormDocument form, CancellationToken ct)
    {
        var saved = await _store.UpsertFormAsync(id, form, ct);
        return Ok(saved);
    }

    [Authorize]
    [HttpPost("forms/{id}/duplicate")]
    public async Task<ActionResult<FormDocument>> DuplicateForm(string id, CancellationToken ct)
    {
        var copy = await _store.DuplicateFormAsync(id, ct);
        if (copy is null) return NotFound(new { message = "Form not found." });
        return CreatedAtAction(nameof(GetForm), new { id = copy.Id }, copy);
    }

    [Authorize]
    [HttpDelete("forms/{id}")]
    public async Task<IActionResult> DeleteForm(string id, CancellationToken ct)
    {
        var deleted = await _store.DeleteFormAsync(id, ct);
        if (!deleted) return NotFound(new { message = "Form not found." });
        return NoContent();
    }

    [Authorize]
    [HttpGet("forms/{id}/responses")]
    public async Task<ActionResult<List<FormResponse>>> GetResponses(string id, CancellationToken ct)
    {
        var responses = await _store.GetResponsesAsync(id, ct);
        if (responses is null) return NotFound(new { message = "Form not found." });
        return Ok(responses);
    }

    [HttpPost("forms/{id}/responses")]
    public async Task<ActionResult<FormResponse>> SubmitResponse(
        string id,
        [FromBody] SubmitResponseRequest request,
        CancellationToken ct)
    {
        var (response, error) = await _store.AddResponseAsync(id, request, ct);
        if (response is null)
        {
            if (error == "Form not found.") return NotFound(new { message = error });
            return BadRequest(new { message = error });
        }

        return Ok(response);
    }

    [Authorize]
    [HttpDelete("forms/{id}/responses/{responseId}")]
    public async Task<IActionResult> DeleteResponse(string id, string responseId, CancellationToken ct)
    {
        var deleted = await _store.DeleteResponseAsync(id, responseId, ct);
        if (!deleted) return NotFound(new { message = "Response not found." });
        return NoContent();
    }
}
