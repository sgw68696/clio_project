import type { FamilyForm, FormStage, EducationItem } from '@/components/feature/family-law/types';

export const RO_STAGES: FormStage[] = [
  {
    id: 'starting',
    title: 'Asking the court for protection',
    description: 'Forms that open a domestic violence restraining order case and set a hearing.',
  },
  {
    id: 'temporary',
    title: 'Temporary orders',
    description: 'Forms the judge can sign before the hearing to provide protection in the meantime.',
  },
  {
    id: 'children',
    title: 'Children and support',
    description: 'Forms used when custody, visitation or support are part of the request.',
  },
  {
    id: 'service',
    title: 'Service and orders after the hearing',
    description: 'Forms that prove the other person was served and record the orders the court makes.',
  },
];

export const RO_FORMS: FamilyForm[] = [
  {
    id: 'dv100',
    code: 'DV-100',
    name: 'Request for Domestic Violence Restraining Order',
    description:
      'The form that asks the court for a restraining order and describes the relationship and the orders being requested.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/DV-100',
    stage: 'starting',
  },
  {
    id: 'dv109',
    code: 'DV-109',
    name: 'Notice of Court Hearing',
    description:
      'Tells both sides the date and time of the hearing where the judge will decide whether to make the orders last.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/DV-109',
    stage: 'starting',
  },
  {
    id: 'dv110',
    code: 'DV-110',
    name: 'Temporary Restraining Order',
    description:
      'The order a judge may sign before the hearing, giving temporary protection until the hearing date.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/DV-110',
    stage: 'temporary',
  },
  {
    id: 'dv120',
    code: 'DV-120',
    name: 'Response to Request for Domestic Violence Restraining Order',
    description:
      'The form the other person files to respond to the request before the hearing.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/DV-120',
    stage: 'temporary',
  },
  {
    id: 'dv105',
    code: 'DV-105',
    name: 'Request for Child Custody and Visitation Orders',
    description:
      'Used when the request includes custody and visitation orders for children.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/DV-105',
    stage: 'children',
  },
  {
    id: 'dv140',
    code: 'DV-140',
    name: 'Child Custody, Visitation, and Support Request',
    description:
      'Describes the custody, visitation and support orders being requested in the restraining order case.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/DV-140',
    stage: 'children',
  },
  {
    id: 'fl150',
    code: 'FL-150',
    name: 'Income and Expense Declaration',
    description:
      'A statement of monthly income and expenses, commonly used when support is requested.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/FL-150',
    stage: 'children',
  },
  {
    id: 'dv200',
    code: 'DV-200',
    name: 'Proof of Personal Service',
    description:
      'Completed by the person who served the other party, showing when and how the papers were delivered.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/DV-200',
    stage: 'service',
  },
  {
    id: 'dv130',
    code: 'DV-130',
    name: 'Restraining Order After Hearing (Order of Protection)',
    description:
      'The order a judge signs after the hearing when protection lasts beyond the hearing date.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/DV-130',
    stage: 'service',
  },
  {
    id: 'dv250',
    code: 'DV-250',
    name: 'Proof of Service by Mail',
    description:
      'Shows that papers were delivered by mail, which the court may require for some documents.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/DV-250',
    stage: 'service',
  },
];

export const RO_EDUCATION: EducationItem[] = [
  {
    id: 'what-is-it',
    question: 'What is a domestic violence restraining order?',
    paragraphs: [
      'A domestic violence restraining order is a court order that can require one person to stay away from another, and can also address things like contact, firearms, pets, and children. In California these cases are heard in the family court.',
      'You are the person who decides what to request. We prepare the documents you choose, using the information you provide. We cannot tell you whether you qualify or what orders to ask for.',
    ],
  },
  {
    id: 'how-it-works',
    question: 'How does the process generally work?',
    paragraphs: [
      'A request is filed with the court. A judge reviews it, and may sign temporary orders that last until a hearing. Both sides are then given a hearing date, and after the hearing the judge decides whether to make the orders last for a set period.',
      'The timing is set by the court. In urgent situations, courts may have a process for same-day or next-day review, but we cannot promise a particular outcome or a particular date.',
    ],
  },
  {
    id: 'temporary-orders',
    question: 'What are temporary orders?',
    paragraphs: [
      'Temporary orders are protection a judge may put in place before the hearing. They usually last until the hearing date, where the judge decides whether to extend them.',
      'Because a judge reviews the paperwork on their own, the documents need to be complete and consistent. That is the part we focus on: preparing exactly what you direct, accurately.',
    ],
  },
  {
    id: 'children',
    question: 'What if children are involved?',
    paragraphs: [
      'If the request includes children, additional forms are used to describe the custody, visitation and support orders being requested. Courts look carefully at the best interest of the child, and may set a hearing or a mediation step.',
      'We can prepare the forms you select. We cannot advise you about custody or tell you what arrangement to request.',
    ],
  },
  {
    id: 'choosing',
    question: 'How do I choose the documents you prepare?',
    paragraphs: [
      'You choose. We do not select forms for you and we do not use a quiz or AI tool to decide which forms apply to you.',
      'Review the list below, read what each form is for, and check the documents you want prepared. If an independent licensed attorney has given you a list, give us that list instead.',
      'If you are not sure, the California Courts Self Help Guide and your local Self Help Center offer free information, and the State Bar can help you find an attorney. Bring your list back and we will prepare exactly those documents.',
    ],
  },
];

export const RO_FAQS = [
  {
    q: 'Will you tell me which forms I need?',
    a: 'No. As a registered California Legal Document Assistant we cannot choose forms for you or tell you which forms apply to your situation. You select the forms you want prepared, or you give us a list from an independent licensed attorney. We can explain in plain language what each form is for and point you to free court resources.',
  },
  {
    q: 'How quickly can you prepare my documents?',
    a: 'Once your intake is complete, timing depends on the package you choose. Priority and rush handling are available, but court review and hearing dates are always set by the court, and we cannot promise that a court will act on a particular day.',
  },
  {
    q: 'Are you attorneys?',
    a: 'No. We are a registered and bonded California Legal Document Assistant (LDA #2025055500). We prepare documents at your direction. We do not provide legal advice, do not represent you in court, and do not decide what to file.',
  },
  {
    q: 'Is there help if I am in immediate danger?',
    a: 'If you are in immediate danger, call 911. For local support and safety planning, the National Domestic Violence Hotline is available 24/7 at 1-800-799-7233. Court Self Help Centers can also explain the court process for free.',
  },
  {
    q: 'Are court filing fees included?',
    a: 'No. Government court fees and third-party expenses are separate and paid to the court. Our document preparation and applicable filing assistance are included in every package, and court-approved fee waivers may be available if you qualify.',
  },
];