import { supabase } from '@/lib/supabase';

export const LDA_AGREEMENT_VERSION = 'lda-service-agreement-v1';

export const getLdaAgreementAcknowledgments = (packagePrice: string) => [
  {
    key: 'disclosures',
    label:
      'I received and reviewed the disclosures above. I understand The Legal Document Genie is not an attorney, cannot give legal advice, and prepares only the documents I direct.',
  },
  {
    key: 'fee',
    label: `I understand the service fee of ${packagePrice} covers the documents in my agreed scope, that government filing fees and third-party costs are separate, and that any additional document outside my scope is quoted and approved in writing before work begins.`,
  },
  {
    key: 'cancellation',
    label:
      'I understand my cancellation rights as described above and in the agreement I will receive.',
  },
  {
    key: 'esign',
    label:
      'I agree that typing my name below is my electronic signature, and that a copy of this executed agreement will be emailed to me.',
  },
];

export interface LdaAgreementSnapshot {
  service: string;
  package: string;
  forms_selected: string;
  decision_source: string;
  sign_date: string;
  acknowledgments: Array<{
    key: string;
    label: string;
    accepted: true;
  }>;
}

export interface LdaAgreementAcceptance {
  id: string;
  client_id: string;
  shopify_order_id: string | null;
  agreement_version: string;
  agreement_snapshot: LdaAgreementSnapshot;
  all_terms_accepted: boolean;
  signer_name: string;
  signed_at: string;
}

export async function submitLdaAgreementAcceptance(input: {
  agreementSnapshot: LdaAgreementSnapshot;
  signerName: string;
}): Promise<string> {
  const { data, error } = await supabase.rpc('submit_lda_agreement_acceptance', {
    p_agreement_version: LDA_AGREEMENT_VERSION,
    p_agreement_snapshot: input.agreementSnapshot,
    p_all_terms_accepted: true,
    p_signer_name: input.signerName,
  });

  if (error) throw error;
  if (typeof data !== 'string' || !data) {
    throw new Error('Agreement submission did not return an acceptance ID.');
  }
  return data;
}

export async function fetchAdminClientLdaAgreementAcceptances(
  clientId: string,
): Promise<LdaAgreementAcceptance[]> {
  const { data, error } = await supabase
    .from('lda_agreement_acceptances')
    .select(
      'id, client_id, shopify_order_id, agreement_version, agreement_snapshot, all_terms_accepted, signer_name, signed_at',
    )
    .eq('client_id', clientId)
    .order('signed_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as LdaAgreementAcceptance[];
}
