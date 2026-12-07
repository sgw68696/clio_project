import type { EducationItem, FamilyForm, FormStage } from '@/components/feature/family-law/types';

export const CUSTODY_STAGES: FormStage[] = [
  {
    id: 'opening',
    title: 'Opening a custody case or request',
    description: 'Forms used to ask a California court to make custody and visitation orders.',
  },
  {
    id: 'parenting',
    title: 'Custody, visitation and the parenting schedule',
    description: 'Forms used to describe the schedule and the legal and physical custody arrangement.',
  },
  {
    id: 'support',
    title: 'Child support paperwork',
    description: 'Forms used when child support is part of the request.',
  },
  {
    id: 'orders',
    title: 'Orders and judgment',
    description: 'Forms that record the orders the court makes and make them enforceable.',
  },
];

export const CUSTODY_FORMS: FamilyForm[] = [
  {
    id: 'fl300',
    code: 'FL-300',
    name: 'Request for Order',
    description:
      'The form that asks the court to make orders about custody, visitation or support, and sets the date for the court to consider the request.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/FL-300',
    stage: 'opening',
  },
  {
    id: 'fl105',
    code: 'FL-105',
    name: 'Declaration Under UCCJEA',
    description:
      'Tells the court where the children have lived recently and whether any other custody case exists, so the correct court hears the case.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/FL-105',
    stage: 'opening',
  },
  {
    id: 'fl311',
    code: 'FL-311',
    name: 'Child Custody and Visitation Application Attachment',
    description:
      'Used to describe the custody and visitation schedule a parent is asking the court to order.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/FL-311',
    stage: 'parenting',
  },
  {
    id: 'fl341',
    code: 'FL-341',
    name: 'Child Custody and Visitation Order Attachment',
    description:
      'An attachment that records the custody and visitation orders the court actually makes.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/FL-341',
    stage: 'parenting',
  },
  {
    id: 'fl341c',
    code: 'FL-341(C)',
    name: "Children's Holiday Schedule Attachment",
    description:
      'Used to record how holidays and school breaks are divided between the parents.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/FL-341C',
    stage: 'parenting',
  },
  {
    id: 'fl150',
    code: 'FL-150',
    name: 'Income and Expense Declaration',
    description:
      'A statement of each parent’s monthly income and expenses, commonly used when support is requested.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/FL-150',
    stage: 'support',
  },
  {
    id: 'fl342',
    code: 'FL-342',
    name: 'Child Support Information and Order Attachment',
    description:
      'An attachment that records the child support amount and the information the court relies on.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/FL-342',
    stage: 'support',
  },
  {
    id: 'fl192',
    code: 'FL-192',
    name: 'Notice of Rights and Responsibilities — Health-Care Costs and Reimbursement Procedures',
    description:
      'Explains how health-care costs for the children are shared and reimbursed, and is commonly attached to support orders.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/FL-192',
    stage: 'support',
  },
  {
    id: 'fl190',
    code: 'FL-190',
    name: 'Notice of Entry of Judgment',
    description:
      'The form that records the date an order or judgment was entered, which is when it becomes enforceable.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/FL-190',
    stage: 'orders',
  },
  {
    id: 'fl191',
    code: 'FL-191',
    name: 'Child Support Case Registry Form',
    description:
      'Provides the court and the child support agency with the information needed to keep support records accurate.',
    learnMoreUrl: 'https://selfhelp.courts.ca.gov/jcc-form/FL-191',
    stage: 'orders',
  },
];

export const CUSTODY_EDUCATION: EducationItem[] = [
  {
    id: 'two-kinds',
    question: 'What is the difference between legal and physical custody?',
    paragraphs: [
      'Legal custody is about who makes important decisions for a child — school, medical care, and similar matters. Physical custody is about where the child lives and how time is divided between the parents.',
      'Courts commonly order joint legal custody, and physical custody can be joint or primary with one parent. The arrangement that fits your family depends on your circumstances, and we cannot advise you about which arrangement to request.',
    ],
  },
  {
    id: 'how-it-starts',
    question: 'How does a California custody case start?',
    paragraphs: [
      'Custody can be requested as part of a divorce or parentage case, or by filing a Request for Order in an existing case. The request states what orders you are asking the court to make and is served on the other parent.',
      'The court then sets a date. Depending on the county, the case may be assigned to a mediator or to child custody recommending counseling before the hearing.',
    ],
  },
  {
    id: 'parenting-plan',
    question: 'What is a parenting plan?',
    paragraphs: [
      'A parenting plan is the written description of how parents will share time with their children — the regular weekly schedule, holidays, school breaks, exchanges, and how decisions will be made.',
      'Courts generally expect a specific schedule rather than a general description. The Judicial Council forms use attachments to record the schedule in detail.',
    ],
  },
  {
    id: 'support',
    question: 'How is child support handled?',
    paragraphs: [
      'California child support is calculated using a statewide guideline formula that considers each parent’s income, the amount of time the child spends with each parent, and certain other factors. The court uses the Income and Expense Declaration to obtain the financial information it needs.',
      'We can prepare the support forms you choose using the information you provide. We cannot calculate what support should be or predict what a court will order.',
    ],
  },
  {
    id: 'choosing',
    question: 'How do I choose which documents to prepare?',
    paragraphs: [
      'You choose. We do not select forms for you, and we do not use AI or a questionnaire to decide which forms apply to your situation.',
      'Review the list below, read what each form is for, and check the documents you want prepared. If you are working with an independent licensed attorney, you can give us their list instead.',
      'If you are not sure, the California Courts Self Help Guide and your local Self Help Center offer free information, and the State Bar can help you find an attorney for advice. Bring your list back and we will prepare exactly those documents.',
    ],
  },
];

export const CUSTODY_FAQS = [
  {
    q: 'Will you tell me what custody arrangement to ask for?',
    a: 'No. We cannot advise you about custody, visitation or support, and we cannot tell you which arrangement to request. We prepare the documents you choose, using the information you give us. For advice about your own situation, the court Self Help Center offers free information and the State Bar can help you find an attorney.',
  },
  {
    q: 'Does every package include the same document preparation?',
    a: 'Yes. Every package includes complete document preparation within the agreed scope, human quality review, applicable filing assistance and status tracking. Genie Take This Off My Hands adds a scheduled intake call and personalized human support. Genie VIP adds a dedicated specialist, priority scheduling and expedited internal preparation. The documents we prepare are the same at every level.',
  },
  {
    q: 'Do we have to attend mediation?',
    a: 'Many California counties require parents to meet with a mediator or attend child custody recommending counseling before a custody hearing. That requirement comes from the court, not from us. If your county requires it, we can explain what the process generally involves, but we cannot advise you about your case.',
  },
  {
    q: 'Are court filing fees included?',
    a: 'No. Government court fees and third-party expenses are separate and are paid to the court. Our document preparation and applicable filing assistance are included in every package, and court-approved fee waivers may be available if you qualify.',
  },
  {
    q: 'Can you prepare forms for an existing case?',
    a: 'Yes. If a case is already open, you can direct us to prepare additional documents for that case. Documents inside your agreed scope carry no additional per-form charge; documents you add outside that scope start at $149 per form, disclosed and approved before work begins.',
  },
];
