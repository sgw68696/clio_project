const en = {
  'adminJourney.title': 'Journey',
  'adminJourney.subtitle':
    'Move each matter through the Genie Journey. Every action records a stage and a timestamp.',
  'adminJourney.searchPlaceholder': 'Search clients, services...',
  'adminJourney.loading': 'Loading matters...',
  'adminJourney.error': 'Could not load matters.',
  'adminJourney.empty': 'No matters yet.',
  'adminJourney.noMatch': 'No matters match your search.',
  'adminJourney.refresh': 'Refresh',
  'adminJourney.close': 'Close',

  'adminJourney.col.client': 'Client',
  'adminJourney.col.service': 'Service',
  'adminJourney.col.matter': 'Matter',
  'adminJourney.col.status': 'Furthest stage',
  'adminJourney.col.created': 'Created',
  'adminJourney.col.actions': 'Actions',

  'adminJourney.filter.all': 'All',
  'adminJourney.filter.none': 'Not started',

  'adminJourney.action.open': 'Open',
  'adminJourney.action.selectHint': 'Select a matter to see its actions.',
  'adminJourney.panel.resize': 'Resize the actions panel',

  'adminJourney.send.title': 'Send the intake link',
  'adminJourney.send.body':
    'Build the questionnaire in Clio Draft, then paste its share link and send it. The client answers it from their portal.',
  'adminJourney.send.label': 'Clio Draft questionnaire link',
  'adminJourney.send.placeholder': 'Paste the shared link to the Clio Draft questionnaire',
  'adminJourney.send.hint': 'Responses stay in Clio Draft. We only track that the stage was reached.',
  'adminJourney.send.cta': 'Send intake link',
  'adminJourney.send.correct': 'Save new link',
  'adminJourney.send.remove': 'Delete link',
  'adminJourney.send.clientSubmitted': 'Client marked this completed {{when}}.',
  'adminJourney.send.sentTitle': 'The client can open this link',
  'adminJourney.send.withdrawnTitle': 'No link is live',
  'adminJourney.send.withdrawnBody':
    'This link was sent and then withdrawn, so the client cannot open it. Send a new one when you are ready.',
  'adminJourney.send.invalidStored':
    'The saved link is not a valid https URL, so it is not shown. Clear the field above and send a new link to replace it.',
  'adminJourney.send.sentAt': 'Sent {{when}} by {{by}}',
  'adminJourney.send.unknownStaff': 'the team',
  'adminJourney.send.noEmail': 'Sending the link does not email the client. They see it on their dashboard and journey page.',

  'adminJourney.missing.title': 'Outstanding information',
  'adminJourney.missing.body': 'List anything the client still needs to send. They see it in their portal.',
  'adminJourney.missing.placeholder': 'e.g. Copy of photo ID',
  'adminJourney.missing.add': 'Add request',
  'adminJourney.missing.empty': 'No outstanding requests.',
  'adminJourney.missing.markReceived': 'Mark received',
  'adminJourney.missing.remove': 'Remove',
  'adminJourney.missing.responded': 'Client Responded',
  'adminJourney.missing.waiting': 'Waiting on Client',
  'adminJourney.missing.responseTitle': 'Client response',
  'adminJourney.missing.responseItem': 'Requested information',
  'adminJourney.missing.responseSubmittedAt': 'Submitted',
  'adminJourney.missing.responseUnavailable': 'No response text is available for this request.',
  'adminJourney.missing.viewResponse': 'View client response for {{item}}',

  'adminJourney.stages.title': 'Record a stage',
  'adminJourney.stages.body':
    'Mark a stage as reached once you have actually done that work. Each one is stamped with your name and the time.',
  'adminJourney.stages.next': 'Next',
  'adminJourney.stages.any': 'Also available',
  'adminJourney.stages.allDone': 'Every stage is recorded. Nothing left to mark.',
  'adminJourney.stages.anyOrder':
    'You can record any stage, not only the next one — simple matters often skip steps.',

  'adminJourney.history.title': 'Status history',
  'adminJourney.history.empty': 'No stages recorded yet.',
  'adminJourney.history.recorded': 'Stage reached',
  'adminJourney.confirm.title': 'Confirm stage change',
  'adminJourney.confirm.advanceTo': 'Set this client to {{stage}}?',
  'adminJourney.confirm.hint':
    'This records the stage and updates what the client sees on their journey.',
  'adminJourney.confirm.irreversible':
    'This cannot be undone. The stage is written to an append-only log, so a mis-click cannot be rolled back from this screen.',
  'adminJourney.confirm.cancel': 'Cancel',
  'adminJourney.confirm.confirm': 'Yes, record it',
  'adminJourney.history.by': 'by',

  'adminJourney.matterType.title': 'Matter type',
  'adminJourney.matterType.body':
    'Purchases start as "Purchased service". Change this to the practice area once you know it — this edits the existing matter and does not create a new one.',
  'adminJourney.matterType.save': 'Save',

  'adminJourney.done.stage': 'Stage recorded.',
  'adminJourney.done.link_removed': 'Intake link removed. The client can no longer open it.',
  'adminJourney.done.link_corrected': 'Intake link updated. The client now opens the new link.',
  'adminJourney.done.matter_type': 'Matter type saved.',
  'adminJourney.done.missing_added': 'Request added.',
  'adminJourney.done.missing_received': 'Marked as received.',
  'adminJourney.done.missing_removed': 'Request removed.',

  'adminJourney.locked':
    'Client emails are not wired up yet. Recording a stage does not email the client.',
  'adminJourney.saving': 'Saving...',
  'adminJourney.openClioMatter': 'Open Clio matter',

  'adminEscalations.title': 'Escalation Queue',
  'adminEscalations.subtitle':
    'Conversations flagged as needing human support team review.',
  'adminEscalations.loading': 'Loading escalations...',
  'adminEscalations.empty': 'No escalated conversations right now.',
  'adminEscalations.error': 'Could not load escalations.',
  'adminEscalations.noService': 'No linked matter',
  'adminEscalations.reason.userRequested': 'Client asked for a person',
  'adminEscalations.reason.modelFlagged': 'Assistant suggested a human',
  'adminEscalations.reason.default': 'Escalated',
  'adminEscalations.viewTranscript': 'View transcript',
  'adminEscalations.markClosed': 'Mark closed',
  'adminEscalations.confirmTitle': 'Close this conversation?',
  'adminEscalations.confirmBody':
    'This moves the conversation out of the escalation queue.',
  'adminEscalations.confirm': 'Yes, close it',
  'adminEscalations.cancel': 'Cancel',
  'adminEscalations.closeFailed': 'Could not close this conversation.',
};

export default en;
