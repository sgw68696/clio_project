/**
 * California Legal Document Assistant registration details.
 * Single source of truth for the registered business, so every public
 * disclosure stays consistent. Verify against current county records before launch.
 */
export const LDA_INFO = {
  legalName: 'Los Angeles Legal Lab, Inc.',
  tradeName: 'The Legal Document Genie',
  officer: 'Edith Pomposo',
  ldaNumber: '2025055500',
  county: 'Los Angeles County, California',
  countyShort: 'Los Angeles County',
  expires: 'March 17, 2027',
  address: '6150 Canoga Avenue, Suite 440, Woodland Hills, CA 91367',
  // Placeholder until a business line is purchased. Replace with the verified number.
  phone: '000-000-0000',
  email: 'info@thelegaldocumentgenie.com',
};

/** Statutory disclaimer required of a registered Legal Document Assistant. */
export const LDA_STATUTORY_DISCLAIMER =
  'I am not an attorney. I can only provide self-help services at your specific direction.';

export const LDA_SHORT_LINE = `Licensed & bonded · LDA #${LDA_INFO.ldaNumber} · ${LDA_INFO.countyShort}`;

export const LDA_REGISTRATION_LINE = `${LDA_INFO.legalName} dba ${LDA_INFO.tradeName}, Legal Document Assistant, ${LDA_INFO.county} Registration No. ${LDA_INFO.ldaNumber}, expires ${LDA_INFO.expires}.`;

export const LDA_REGISTRATION_NOTE =
  'County registration is a registration requirement, not an approval or endorsement of our services by the county or the State of California.';

/**
 * What every package scope covers and what it does not. Written to be reviewed
 * by a California-licensed attorney before launch.
 */
export const AGREED_SCOPE_INCLUDED = [
  'Preparation of the specific documents you list and direct us to prepare',
  'Human quality review of every document we prepare',
  'Delivery of drafts for your review and approval',
  'Filing assistance for those documents, within the agreed scope',
  'Filing acceptance and status updates where the court provides them',
];

export const AGREED_SCOPE_EXCLUDED = [
  'Legal advice, legal strategy, or which forms you should file',
  'Representation in court, at a hearing, or in negotiations',
  'Government filing fees and third-party costs (paid separately)',
  'Documents outside your agreed scope (additional preparation from $149)',
  'Corrections of our own drafting errors — these are always free',
];