/**
 * Urban Compass: confidential final-stage team feedback survey.
 *
 * Run createUrbanCompassFeedbackForm() in Google Apps Script, signed into
 * the account that should OWN the confidential responses.
 *
 * This script only CREATES the form. It does not submit or share responses.
 * Inspect security and responder-access settings in the Google Forms UI
 * before publishing or sharing the respondent link.
 *
 * IMPORTANT: Do not give teammates edit rights to this Form or its response
 * spreadsheet. Do not turn on "View results summary".
 */

function createUrbanCompassFeedbackForm() {
  const form = FormApp.create(
    'Urban Compass — Confidential Final-Stage Team Feedback',
    false // Create unpublished; project lead must review before publishing.
  );

  form.setDescription(
    'Independent final-stage feedback (8–12 minutes). ' +
    'Please share candid, specific suggestions and criticisms. ' +
    'Original answers are intended for the project lead/designated reviewer only; ' +
    'the team will see a reviewed, non-attributed synthesis. ' +
    'The name field is optional and email collection is disabled. ' +
    'Anonymity cannot be guaranteed if your answer identifies you. ' +
    'This is not a performance review.'
  );

  // Do not silently collect user email addresses; verify this setting in the UI.
  form.setCollectEmail(false);
  form.setLimitOneResponsePerUser(false);
  form.setAllowResponseEdits(false);
  form.setConfirmationMessage(
    'Thank you. Your input will help shape the final-stage priorities. ' +
    'Only a non-attributed synthesis will be shared with the team.'
  );

  form.addTextItem()
    .setTitle('1. Your name or track (optional; leave blank if you prefer)')
    .setRequired(false);

  addParagraph_(form,
    '2. What is the strongest part of Urban Compass today, and why should we protect it?', false);
  addParagraph_(form,
    '3. What are the two biggest weaknesses or problems with our current solution? Give specific examples if possible.', true);
  addParagraph_(form,
    '4. Which assumption, technical dependency or evaluation risk worries you most? What evidence would resolve it?', false);
  addParagraph_(form,
    '5. What one feature or improvement would you add for the final stage, and what user problem would it solve?', true);
  addParagraph_(form,
    '6. What should we stop, simplify or postpone so we can deliver a strong final demo?', false);
  addParagraph_(form,
    '7. If you were judging our project, what would make you doubt it or lower its score?', false);

  form.addMultipleChoiceItem()
    .setTitle('8. Which area would you personally prefer to focus on during the final stage?')
    .setChoiceValues([
      'Spatial Identity / GIS / regulatory layers',
      'Regulation sources, editions and applicability',
      'Deterministic pipeline / AI agent / RAG',
      'Interactive 3D modeling and validation',
      'Frontend / user experience / accessibility',
      'End-to-end integration, testing and deployment',
      'Demo storytelling, pitch deck and marketing',
      'Cross-track coordination / quality review',
      'Other (describe in Q9)'
    ])
    .setRequired(true);

  addParagraph_(form,
    '9. What specific, achievable deliverable would you like to own or contribute to? You may state that you prefer a support role.', true);
  addParagraph_(form,
    '10. What support, information, decision or dependency do you need from others to deliver it?', false);

  form.addScaleItem()
    .setTitle('11. How confident are you that our current project can deliver a compelling, working end-to-end demo?')
    .setBounds(1, 5)
    .setLabels('Major blockers', 'High confidence')
    .setRequired(true);

  addParagraph_(form,
    '12. Anything else you want the project lead to know privately? This will not be copied verbatim into a team summary without review.', false);

  Logger.log('Editor URL (PRIVATE — owner only): ' + form.getEditUrl());
  Logger.log('Form URL (share ONLY after security review and publication): ' +
             form.getPublishedUrl());
  Logger.log('REVIEW MANUALLY: View results summary = OFF; no teammate editors; ' +
             'email collection = OFF; inspect responder access and publish the form.');
}

function addParagraph_(form, title, required) {
  form.addParagraphTextItem().setTitle(title).setRequired(required);
}
