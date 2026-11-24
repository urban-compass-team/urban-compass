# Confidential Team Feedback — Final-Stage Preparation

**Project:** Urban Compass (بوصلة العمران)
**Purpose:** Gather honest, independent team input before final-stage scope and responsibilities are agreed.
**Language:** English
**Current state:** Questionnaire and creation script prepared; **the live Google Form has not yet been created or distributed**.

## Privacy model — read this first

**Feedback is confidential from other teammates, not necessarily anonymous to the project lead.**

- The **Google Form owner / designated project lead** is the only person who should be able to see raw responses. Do **not** grant teammates Form editor permissions or access to a linked response spreadsheet.
- Share the **responder URL only**. Avoid "View results summary": that option may expose full-text answers to other respondents.
- **Email collection should be off** and the optional name/role field should stay optional. However, identifying details inside answers can still reveal a respondent's identity, especially in a small team.
- Do **not** publish, export, upload or commit any original responses to this shared repository, a PR, issue, branch, workflow artifact, or commit history. A private branch of the same repo is **not** private from collaborators.
- Share only a **reviewed, non-attributed synthesis** of recurring themes and decisions. Paraphrase or seek permission before sharing a distinctive quote that could identify a teammate.
- Responses are for constructive project planning, not individual performance evaluation.
- If team members want follow-up, arrange a private conversation rather than opening a public comment thread.

## Included files

| File | Use |
| --- | --- |
| [QUESTIONNAIRE.md](QUESTIONNAIRE.md) | Form introduction and exact questions, types and settings |
| [create_google_form.gs](create_google_form.gs) | Optional Google Apps Script to create the form in the project lead's own Google account |
| [FACILITATION_GUIDE.md](FACILITATION_GUIDE.md) | Review and synthesis workflow, team-message template and privacy checks |
| [SYNTHESIS_TEMPLATE.md](SYNTHESIS_TEMPLATE.md) | Blank **public-to-team** aggregated summary, never raw responses |
| [FINAL_STAGE_PRIORITIES_TEMPLATE.md](FINAL_STAGE_PRIORITIES_TEMPLATE.md) | Blank prioritized decisions and ownership record |

## Quick setup

1. The designated project lead opens [Google Apps Script](https://script.google.com/) and creates a new project, pastes `create_google_form.gs`, then runs `createUrbanCompassFeedbackForm` once and grants their Google account the requested form permissions. **Alternatively** manually create a form using `QUESTIONNAIRE.md`.
2. Open the resulting **editor URL** (in script execution logs) in Google Forms. Confirm settings: email collection **off**, **View results summary off**, no team editor access, and the appropriate responder-access settings. Do not rely on script settings alone; manually inspect.
3. Publish the form as necessary and share only the **responder link**, not the editor URL. Test with another account that cannot see any results.
4. Allow everyone to respond **independently before the group meeting**; do not share early summaries.
5. Project lead privately reviews answers, removes identifying details and aggregates ideas using `SYNTHESIS_TEMPLATE.md`.
6. Team discusses the non-attributed summary, agrees priorities and commits only final decisions to `FINAL_STAGE_PRIORITIES_TEMPLATE.md` and relevant existing issues.

**No team feedback has been collected or stored in this repository by this setup.**

## Related project documentation

- [Preparing for the Next Stage](../NEXT_STAGE_READINESS.md)
- [Shared end-to-end acceptance gate #19](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/19)
- [P0 Spatial Identity spike #43](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/43)
