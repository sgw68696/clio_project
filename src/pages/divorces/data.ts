import type { FamilyForm, FormStage } from '@/components/feature/family-law/types';

export const DIVORCE_STAGES: FormStage[] = [
  {
    id: 'starting',
    title: 'Starting the divorce',
    description: 'The forms one spouse files with the court to open a dissolution case and notify the other spouse.',
  },
  {
    id: 'financial',
    title: 'Financial disclosures',
    description: 'The forms both spouses exchange so each side has the same financial information.',
  },
  {
    id: 'children',
    title: 'Child custody and support paperwork',
    description: 'Forms used when minor children are involved, covering custody, visitation and support.',
  },
  {
    id: 'property',
    title: 'Property and debt information',
    description: 'Forms used to list what you own, what you owe, and how each item is held.',
  },
  {
    id: 'judgment',
    title: 'Completing the divorce and final judgment',
    description: 'Forms used to ask the court to make the divorce final.',
  },
];

export const DIVORCE_FORMS: FamilyForm[] = [
  {
    id: 'fl100',
    code: 'FL-100',
    name: 'Petition — Marriage/Domestic Partnership',
    description:
      'The form that opens the case. It identifies the spouses and states what the petitioner is asking the court to order.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/FL-100',
    stage: 'starting',
  },
  {
    id: 'fl110',
    code: 'FL-110',
    name: 'Summons — Family Law',
    description:
      'Tells the other spouse that a family law case has been filed. The standard restraining orders are printed on the form.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/FL-110',
    stage: 'starting',
  },
  {
    id: 'fl115',
    code: 'FL-115',
    name: 'Proof of Service of Summons',
    description:
      'Completed by the person who served the other spouse, showing when, where and how the papers were delivered.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/FL-115',
    stage: 'starting',
  },
  {
    id: 'fl140',
    code: 'FL-140',
    name: 'Declaration of Disclosure',
    description:
      'A cover declaration listing the disclosure documents one spouse is providing to the other.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/FL-140',
    stage: 'financial',
  },
  {
    id: 'fl141',
    code: 'FL-141',
    name: 'Declaration Regarding Service of Declaration of Disclosure',
    description:
      'Confirms to the court that the disclosure documents were given to the other spouse, and when.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/FL-141',
    stage: 'financial',
  },
  {
    id: 'fl150',
    code: 'FL-150',
    name: 'Income and Expense Declaration',
    description:
      'A statement of monthly income, monthly expenses and related financial information.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/FL-150',
    stage: 'financial',
  },
  {
    id: 'fl105',
    code: 'FL-105',
    name: 'Declaration Under UCCJEA',
    description:
      'Tells the court where the children have lived and whether any other custody case exists, so the right court hears the case.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/FL-105',
    stage: 'children',
  },
  {
    id: 'fl311',
    code: 'FL-311',
    name: 'Child Custody and Visitation Application Attachment',
    description:
      'Used to describe the custody and visitation schedule a parent is asking the court to order.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/FL-311',
    stage: 'children',
  },
  {
    id: 'fl341',
    code: 'FL-341',
    name: 'Child Custody and Visitation Order Attachment',
    description:
      'An attachment that records the custody and visitation orders the court makes for minor children.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/FL-341',
    stage: 'children',
  },
  {
    id: 'fl342',
    code: 'FL-342',
    name: 'Child Support Information and Order Attachment',
    description:
      'An attachment that records the child support amount and the information the court relies on.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/FL-342',
    stage: 'children',
  },
  {
    id: 'fl142',
    code: 'FL-142',
    name: 'Schedule of Assets and Debts',
    description:
      'A list of property and debts with their values and how each item is held.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/FL-142',
    stage: 'property',
  },
  {
    id: 'fl160',
    code: 'FL-160',
    name: 'Property Declaration',
    description:
      'Used to state the value of a specific item of property or a debt and how it should be characterized.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/FL-160',
    stage: 'property',
  },
  {
    id: 'fl170',
    code: 'FL-170',
    name: 'Declaration for Default or Uncontested Dissolution',
    description:
      'Used when the other spouse does not respond or when both spouses agree, so the court can decide the case without a trial.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/FL-170',
    stage: 'judgment',
  },
  {
    id: 'fl180',
    code: 'FL-180',
    name: 'Judgment — Marriage/Domestic Partnership',
    description:
      'The judgment form a judge signs when the court makes its orders final in a dissolution case.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/FL-180',
    stage: 'judgment',
  },
  {
    id: 'fl190',
    code: 'FL-190',
    name: 'Notice of Entry of Judgment',
    description:
      'The form that records the date the judgment was entered, which is when the divorce becomes final.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/FL-190',
    stage: 'judgment',
  },
];

export interface EducationItem {
  id: string;
  question: string;
  paragraphs: string[];
}

export const DIVORCE_EDUCATION: EducationItem[] = [
  {
    id: 'what-is-uncontested',
    question: 'What is an uncontested divorce?',
    paragraphs: [
      'An uncontested divorce means both spouses agree on the issues the court needs to decide — how property and debts are divided, and, if there are children, custody, visitation and support. When both spouses agree, the court can usually finish the case on the paperwork alone, without a hearing.',
      'If you and your spouse still disagree about something, the case is contested, and the paperwork alone may not be enough. You may want to speak with an attorney about your options before you decide which documents to prepare.',
    ],
  },
  {
    id: 'how-process-works',
    question: 'How does the California divorce process work?',
    paragraphs: [
      'A California divorce usually moves through the same general stages: one spouse files a petition and has the other spouse served, both spouses exchange financial information, the court is asked to make orders, and finally a judgment ends the marriage.',
      'California also has a mandatory waiting period. The marriage cannot be final sooner than six months from the date the other spouse is served or responds. The six-month date is set by law and cannot be shortened by agreement, so starting the paperwork earlier does not shorten it.',
    ],
  },
  {
    id: 'general-stages',
    question: 'What are the general stages?',
    paragraphs: [
      'Starting the case: a petition and summons are filed with the court and served on the other spouse.',
      'Financial disclosures: both spouses prepare and exchange documents describing income, expenses, assets and debts.',
      'Orders about children and support: if minor children are involved, the court is asked to make custody, visitation and support orders.',
      'Property and debt: the court is asked to confirm or divide what each spouse owns and owes.',
      'Judgment: the court reviews the paperwork and, if everything is in order, signs a judgment that ends the marriage.',
    ],
  },
  {
    id: 'common-forms',
    question: 'What forms are commonly used?',
    paragraphs: [
      'California family law uses forms published by the Judicial Council of California. The forms needed in any case depend on the facts — whether there are children, whether the other spouse responds, whether you own property, and how the case is finished.',
      'The list below shows forms that are commonly used and explains each one in plain language. It is general information only. It is not a recommendation, and it is not a statement that a particular form applies to you. You can review each form on the California Courts website before you decide whether to include it.',
    ],
  },
  {
    id: 'financial-disclosures',
    question: 'What are financial disclosures?',
    paragraphs: [
      'Financial disclosure is the step where each spouse gives the other a complete picture of their finances. In most cases this includes an Income and Expense Declaration, a Schedule of Assets and Debts, and a declaration confirming that the documents were provided.',
      'Disclosure is required by California law in most cases and is not optional. Cases are commonly delayed when disclosure documents are incomplete or were never exchanged, so this stage is worth preparing carefully.',
    ],
  },
  {
    id: 'after-filing',
    question: 'What happens after filing?',
    paragraphs: [
      'After the petition is filed, the other spouse must be served by someone other than you, and proof of that service is filed with the court. The other spouse then has a limited time to respond.',
      'The court charges its own filing fees, and those fees are paid to the court, not to us. If you cannot afford them, the court has a fee waiver process, and the waiver forms can be included in the documents you ask us to prepare.',
    ],
  },
  {
    id: 'final-judgment',
    question: 'What is a final judgment?',
    paragraphs: [
      'A judgment is the court order that ends the marriage and settles the issues it covers. In an uncontested case it is usually submitted as a package: a proposed judgment plus the supporting declarations and any attachments for children, support or property.',
      'If the court finds a problem with the paperwork, it may return it for correction. Correcting our own preparation errors is always done at no additional charge.',
    ],
  },
  {
    id: 'choose-documents',
    question: 'How do customers choose the documents they want prepared?',
    paragraphs: [
      'You choose. We do not select forms for you, and we do not use AI or a questionnaire to decide which forms apply to your situation.',
      'You can review the form list below, read the plain-language description of each form, and check the ones you want prepared. If you are working with an independent licensed attorney, you can follow their instructions and give us that list instead.',
      'If you are not sure which forms you need, the California Courts Self Help Guide and your local court Self Help Center offer free information, and the State Bar can help you find an attorney for advice. Once you have your list, bring it back and we will prepare exactly those documents at your direction.',
    ],
  },
];

export const DIVORCE_FAQS = [
  {
    q: 'Is the Level 1 package an incomplete or DIY product?',
    a: 'No. Level 1, "Genie, Let\'s Get Started!" is a complete document preparation service. Our team prepares the documents within your agreed scope using the information and instructions you provide, and every package includes human quality review, filing assistance and status tracking. The higher levels add personal attention, convenience and priority — not missing paperwork.',
  },
  {
    q: 'What is the difference between the three packages?',
    a: 'Only the level of support. Genie Take This Off My Hands adds a scheduled personal intake call, live human help organizing your information, additional support calls and priority administrative support. Genie VIP adds a dedicated specialist, a 90-minute intake, priority scheduling and expedited internal preparation. The documents we prepare and the filing assistance are the same at every level.',
  },
  {
    q: 'Will you tell me which forms I need?',
    a: 'No. As a registered California Legal Document Assistant we cannot choose forms for you or tell you which forms apply to your situation. You select the forms you want prepared, or you provide instructions from an independent licensed attorney. We can explain what each form is for in plain language and point you to free court resources.',
  },
  {
    q: 'Are court filing fees included?',
    a: 'No. Government court fees and third-party expenses are separate from our service, and they are paid to the court or the third party. Our document preparation and applicable filing assistance are included in every package. If you qualify for a fee waiver, the court waiver forms can be included in the documents you ask us to prepare.',
  },
  {
    q: 'What if I need a document that is not in my package scope?',
    a: 'Documents inside your agreed scope are prepared with no additional per-form charge. If you later ask for a document outside that scope, additional document preparation starts at $149 per form. The price is disclosed and approved in writing before any work begins, and we never charge for routine included forms or for correcting our own errors.',
  },
  {
    q: 'Do I need to appear in court?',
    a: 'Most uncontested cases are decided on the paperwork. Whether any hearing is required depends on the court and the facts of your case. We can explain the process in general terms, but we cannot advise you about your own case or represent you in court.',
  },
];
