-- Read-only verification for Phase 3.4. Run manually after the setup migration.

select p.proname as function_name,
       pg_get_function_identity_arguments(p.oid) as arguments,
       p.prosecdef as is_security_definer,
       p.proconfig as function_settings,
       coalesce(p.proconfig @> array['search_path=public, pg_temp']::text[], false)
         as fixed_search_path_is_public_then_pg_temp,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_can_execute,
       not has_function_privilege('anon', p.oid, 'EXECUTE') as anon_cannot_execute
  from pg_proc as p
  join pg_namespace as n on n.oid = p.pronamespace
 where n.nspname = 'public'
   and p.proname = 'my_ops_work'
   and pg_get_function_identity_arguments(p.oid) = 'p_scope text'
 order by 1, 2;

select pg_get_functiondef(p.oid) as function_definition
  from pg_proc as p
  join pg_namespace as n on n.oid = p.pronamespace
 where n.nspname = 'public'
   and p.proname = 'my_ops_work'
   and pg_get_function_identity_arguments(p.oid) = 'p_scope text'
 order by 1;
