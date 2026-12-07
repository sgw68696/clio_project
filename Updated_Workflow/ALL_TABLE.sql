
--this table below is a new table just added today for Callbackrequest from client.
create table public.callback_requests (
  id uuid not null default gen_random_uuid (),
  client_id uuid not null,
  matter_id uuid null,
  phone text not null,
  preferred_date date null,
  preferred_time text null,
  summary text not null,
  status text not null default 'open'::text,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  resolved_at timestamp with time zone null,
  resolved_by uuid null,
  constraint callback_requests_pkey primary key (id),
  constraint callback_requests_client_id_fkey foreign KEY (client_id) references clients (user_id) on delete CASCADE,
  constraint callback_requests_matter_id_fkey foreign KEY (matter_id) references matters (id) on delete set null,
  constraint callback_requests_resolved_by_fkey foreign KEY (resolved_by) references auth.users (id) on delete set null,
  constraint callback_requests_status_check check (
    (
      status = any (
        array[
          'open'::text,
          'in_progress'::text,
          'completed'::text
        ]
      )
    )
  )
) TABLESPACE pg_default;

create trigger trg_callback_requests_updated_at BEFORE
update on callback_requests for EACH row
execute FUNCTION set_updated_at ();




create table public.clients (
  user_id uuid not null,
  email text null,
  display_name text null,
  status text not null default 'active'::text,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  external_id text null,
  first_name text null,
  last_name text null,
  preferred_language text not null default 'en'::text,
  phone text null,
  shopify_email text null,
  shopify_customer_id text null,
  genie_id text not null default (gen_random_uuid ())::text,
  clio_contact_id text null,
  last_login_at timestamp with time zone null,
  constraint clients_pkey primary key (user_id),
  constraint clients_genie_id_key unique (genie_id),
  constraint clients_user_id_fkey foreign KEY (user_id) references auth.users (id) on delete CASCADE,
  constraint clients_preferred_language_check check (
    (
      preferred_language = any (array['en'::text, 'es'::text])
    )
  )
) TABLESPACE pg_default;

create unique INDEX IF not exists idx_clients_external_id on public.clients using btree (external_id) TABLESPACE pg_default
where
  (external_id is not null);

create index IF not exists idx_clients_lower_email on public.clients using btree (lower(email)) TABLESPACE pg_default;

create index IF not exists idx_clients_clio_contact_id on public.clients using btree (clio_contact_id) TABLESPACE pg_default
where
  (clio_contact_id is not null);

create unique INDEX IF not exists idx_clients_genie_id on public.clients using btree (genie_id) TABLESPACE pg_default;

create trigger clients_genie_id_immutable BEFORE
update on clients for EACH row
execute FUNCTION protect_clients_genie_id ();

create trigger trg_clients_updated_at BEFORE
update on clients for EACH row
execute FUNCTION set_updated_at ();




===================================================================



create table public.communications (
  id uuid not null default gen_random_uuid (),
  matter_id uuid null,
  client_id uuid null,
  type text not null,
  direction text not null default 'outbound'::text,
  subject text null,
  summary text null,
  staff_member text null,
  sent_at timestamp with time zone null default now(),
  constraint communications_pkey primary key (id),
  constraint communications_client_id_fkey foreign KEY (client_id) references clients (user_id) on delete set null,
  constraint communications_matter_id_fkey foreign KEY (matter_id) references matters (id) on delete set null,
  constraint communications_direction_check check (
    (
      direction = any (array['inbound'::text, 'outbound'::text])
    )
  ),
  constraint communications_type_check check (
    (
      type = any (
        array[
          'email'::text,
          'phone'::text,
          'chat'::text,
          'callback'::text
        ]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_comms_matter on public.communications using btree (matter_id) TABLESPACE pg_default;





===================================================================




create table public.consumer_status (
  id uuid not null default gen_random_uuid (),
  client_id uuid not null,
  matter_id uuid null,
  current_stage text null,
  service_tier text null,
  preferred_language text not null default 'en'::text,
  last_status text null,
  next_step text null,
  next_step_due timestamp with time zone null,
  missing_items_count integer not null default 0,
  details jsonb not null default '{}'::jsonb,
  last_contact_at timestamp with time zone null,
  assigned_concierge text null,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  constraint consumer_status_pkey primary key (id),
  constraint consumer_status_client_id_fkey foreign KEY (client_id) references clients (user_id) on delete CASCADE,
  constraint consumer_status_matter_id_fkey foreign KEY (matter_id) references matters (id) on delete set null,
  constraint consumer_status_current_stage_check check (
    (
      current_stage = any (
        array[
          'Genie Welcome'::text,
          'Genie Discovery'::text,
          'Genie Received'::text,
          'Genie Gold Review'::text,
          'Genie Follow-Up'::text,
          'Genie Workshop'::text,
          'Genie Final Check'::text,
          'Genie Portal'::text,
          'Wish Granted'::text
        ]
      )
    )
  )
) TABLESPACE pg_default;

create unique INDEX IF not exists idx_consumer_status_matter_unique on public.consumer_status using btree (matter_id) TABLESPACE pg_default
where
  (matter_id is not null);

create index IF not exists idx_consumer_status_client on public.consumer_status using btree (client_id) TABLESPACE pg_default;

create trigger trg_consumer_status_updated_at BEFORE
update on consumer_status for EACH row
execute FUNCTION set_updated_at ();



===================================================================




create table public.documents (
  id uuid not null default gen_random_uuid (),
  matter_id uuid not null,
  name text not null,
  status text not null default 'not_started'::text,
  last_updated timestamp with time zone null default now(),
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  constraint documents_pkey primary key (id),
  constraint documents_matter_id_fkey foreign KEY (matter_id) references matters (id) on delete CASCADE,
  constraint documents_status_check check (
    (
      status = any (
        array[
          'not_started'::text,
          'in_progress'::text,
          'info_needed'::text,
          'prepared'::text
        ]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_documents_matter on public.documents using btree (matter_id) TABLESPACE pg_default;

create trigger trg_documents_updated_at BEFORE
update on documents for EACH row
execute FUNCTION set_updated_at ();




===================================================================





create table public.genie_conversations (
  id uuid not null default gen_random_uuid (),
  client_id uuid not null,
  matter_id uuid null,
  title text null,
  status text not null default 'open'::text,
  language text not null default 'en'::text,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  escalation_reason text null,
  constraint genie_conversations_pkey primary key (id),
  constraint genie_conversations_client_id_fkey foreign KEY (client_id) references clients (user_id) on delete CASCADE,
  constraint genie_conversations_matter_id_fkey foreign KEY (matter_id) references matters (id) on delete set null,
  constraint genie_conversations_status_check check (
    (
      status = any (
        array['open'::text, 'closed'::text, 'escalated'::text]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_genie_convs_client on public.genie_conversations using btree (client_id) TABLESPACE pg_default;

create trigger trg_genie_convs_updated_at BEFORE
update on genie_conversations for EACH row
execute FUNCTION set_updated_at ();




===================================================================




create table public.genie_messages (
  id uuid not null default gen_random_uuid (),
  conversation_id uuid not null,
  role text not null,
  content text not null,
  created_at timestamp with time zone null default now(),
  constraint genie_messages_pkey primary key (id),
  constraint genie_messages_conversation_id_fkey foreign KEY (conversation_id) references genie_conversations (id) on delete CASCADE,
  constraint genie_messages_content_check check ((char_length(content) <= 10000)),
  constraint genie_messages_role_check check (
    (
      role = any (array['user'::text, 'assistant'::text])
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_genie_msgs_conv on public.genie_messages using btree (conversation_id, created_at) TABLESPACE pg_default;



===================================================================




create table public.journey_stages (
  id uuid not null default gen_random_uuid (),
  matter_id uuid not null,
  stage text not null,
  status text not null default 'current'::text,
  details jsonb not null default '{}'::jsonb,
  entered_at timestamp with time zone null default now(),
  exited_at timestamp with time zone null,
  notes text null,
  updated_by text null default (auth.uid ())::text,
  constraint journey_stages_pkey primary key (id),
  constraint journey_stages_matter_id_fkey foreign KEY (matter_id) references matters (id) on delete CASCADE,
  constraint journey_stages_stage_check check (
    (
      stage = any (
        array[
          'Genie Welcome'::text,
          'Genie Discovery'::text,
          'Genie Received'::text,
          'Genie Gold Review'::text,
          'Genie Follow-Up'::text,
          'Genie Workshop'::text,
          'Genie Final Check'::text,
          'Genie Portal'::text,
          'Wish Granted'::text
        ]
      )
    )
  ),
  constraint journey_stages_status_check check (
    (
      status = any (
        array[
          'current'::text,
          'completed'::text,
          'upcoming'::text
        ]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_journey_stages_matter on public.journey_stages using btree (matter_id) TABLESPACE pg_default;

create index IF not exists idx_journey_stages_stage on public.journey_stages using btree (stage) TABLESPACE pg_default;

create trigger journey_stages_set_updated_by BEFORE INSERT on journey_stages for EACH row
execute FUNCTION journey_stages_set_updated_by ();

create trigger trg_sync_consumer_status
after INSERT
or
update OF stage,
status,
details on journey_stages for EACH row
execute FUNCTION sync_consumer_status ();




===================================================================




create table public.make_order_tracking (
  id text not null default (gen_random_uuid ())::text,
  order_id text not null,
  processed_at timestamp with time zone null,
  matter_id text null,
  contact_id text null,
  status text not null default 'received'::text,
  customer_name text null,
  customer_email text null,
  package_name text null,
  failed_module text null,
  error_message text null,
  supabase_matter_id uuid null,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  genie_id text null,
  constraint make_order_tracking_pkey primary key (id),
  constraint make_order_tracking_order_id_key unique (order_id),
  constraint make_order_tracking_genie_id_fkey foreign KEY (genie_id) references clients (genie_id) on delete set null,
  constraint make_order_tracking_supabase_matter_id_fkey foreign KEY (supabase_matter_id) references matters (id) on delete set null
) TABLESPACE pg_default;

create index IF not exists idx_make_order_tracking_status on public.make_order_tracking using btree (status) TABLESPACE pg_default;

create index IF not exists idx_make_order_tracking_customer_email on public.make_order_tracking using btree (lower(customer_email)) TABLESPACE pg_default;

create index IF not exists idx_make_order_tracking_processed_at on public.make_order_tracking using btree (processed_at desc) TABLESPACE pg_default;

create index IF not exists idx_make_order_tracking_genie_id on public.make_order_tracking using btree (genie_id) TABLESPACE pg_default;

create trigger sync_client_name_from_order_tracking
after INSERT
or
update OF customer_name,
genie_id on make_order_tracking for EACH row when (
  new.genie_id is not null
  and new.customer_name is not null
)
execute FUNCTION sync_client_name_from_order_tracking ();

create trigger trg_make_order_tracking_updated_at BEFORE
update on make_order_tracking for EACH row
execute FUNCTION set_updated_at ();

create trigger trg_sync_make_order_to_matter
after INSERT
or
update OF genie_id,
status on make_order_tracking for EACH row
execute FUNCTION sync_make_order_to_matter ();




===================================================================



create table public.matters (
  id uuid not null default gen_random_uuid (),
  client_id uuid not null,
  matter_type text not null,
  service_tier text not null default 'Standard'::text,
  intake_status text not null default 'not_started'::text,
  status text not null default 'pending'::text,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  service_name text null,
  intake_url text null,
  intake_submitted_at timestamp with time zone null,
  completed_at timestamp with time zone null,
  clio_matter_created_at timestamp with time zone null,
  constraint matters_pkey primary key (id),
  constraint matters_client_id_fkey foreign KEY (client_id) references clients (user_id) on delete CASCADE,
  constraint matters_intake_status_check check (
    (
      intake_status = any (
        array[
          'not_started'::text,
          'in_progress'::text,
          'completed'::text
        ]
      )
    )
  ),
  constraint matters_intake_url_https check (
    (
      (intake_url is null)
      or (intake_url ~* '^https://'::text)
    )
  ) not VALID,
  constraint matters_service_tier_check check (
    (
      service_tier = any (
        array[
          'Standard'::text,
          'Mid-Tier'::text,
          'Concierge'::text
        ]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_matters_client on public.matters using btree (client_id) TABLESPACE pg_default;

create index IF not exists idx_matters_status on public.matters using btree (status) TABLESPACE pg_default;

create trigger trg_init_consumer_status
after INSERT on matters for EACH row
execute FUNCTION init_consumer_status ();

create trigger trg_matters_updated_at BEFORE
update on matters for EACH row
execute FUNCTION set_updated_at ();



===================================================================

create table public.missing_information (
  id uuid not null default gen_random_uuid (),
  matter_id uuid not null,
  item text not null,
  status text not null default 'pending'::text,
  requested_at timestamp with time zone null default now(),
  received_at timestamp with time zone null,
  notes text null,
  client_response text null,
  submitted_at timestamp with time zone null,
  attachment_url text null,
  attachment_name text null,
  attachment_type text null,
  constraint missing_information_pkey primary key (id),
  constraint missing_information_matter_id_fkey foreign KEY (matter_id) references matters (id) on delete CASCADE,
  constraint missing_information_status_check check (
    (
      status = any (
        array[
          'pending'::text,
          'submitted'::text,
          'received'::text,
          'waived'::text
        ]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_missing_info_matter on public.missing_information using btree (matter_id) TABLESPACE pg_default;

create trigger trg_sync_missing_count
after INSERT
or DELETE
or
update on missing_information for EACH row
execute FUNCTION sync_missing_count ();




===================================================================



create table public.staff (
  id text not null,
  full_name text not null,
  role text not null default 'Genie Concierge'::text,
  phone text null,
  email text null,
  languages text[] not null default '{}'::text[],
  active boolean not null default true,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  constraint staff_pkey primary key (id)
) TABLESPACE pg_default;

create trigger trg_staff_updated_at BEFORE
update on staff for EACH row
execute FUNCTION set_updated_at ();