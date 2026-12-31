-- 009: Audited administrator controls for seller storefront status.
create or replace function private.marketplace_admin_set_store_status(
 p_store_id uuid,p_decision text,p_reviewer_note text default ''
) returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_store public.marketplace_stores%rowtype;
begin
 if auth.uid() is null or not public.marketplace_is_admin() then raise exception 'Marketplace administrator permission required' using errcode='42501'; end if;
 if p_decision not in('active','suspended','closed') then raise exception 'Unsupported storefront decision' using errcode='22023'; end if;
 select * into v_store from public.marketplace_stores where id=p_store_id for update;
 if not found then raise exception 'Marketplace storefront not found' using errcode='P0002'; end if;
 if v_store.status='closed' and p_decision<>'closed' then raise exception 'Closed storefronts cannot be reactivated' using errcode='55000'; end if;
 if p_decision='active' and not exists(
  select 1 from public.marketplace_seller_applications a
  where a.applicant_user_id=v_store.owner_user_id and a.status='approved'
 ) then raise exception 'Storefront owner must have an approved seller application before activation' using errcode='55000'; end if;
 update public.marketplace_stores set status=p_decision,updated_at=pg_catalog.now() where id=p_store_id;
 insert into public.marketplace_audit_events(actor_user_id,action,resource_type,resource_id,details)
 values(auth.uid(),'storefront.'||p_decision,'marketplace_store',p_store_id,pg_catalog.jsonb_build_object('owner_user_id',v_store.owner_user_id,'reviewer_note',coalesce(p_reviewer_note,'')));
 return pg_catalog.jsonb_build_object('store_id',p_store_id,'status',p_decision);
end $$;
revoke all on function private.marketplace_admin_set_store_status(uuid,text,text) from public,anon;
grant execute on function private.marketplace_admin_set_store_status(uuid,text,text) to authenticated;
create or replace function public.marketplace_admin_set_store_status(p_store_id uuid,p_decision text,p_reviewer_note text default '')
returns jsonb language sql security invoker set search_path=''
as $$ select private.marketplace_admin_set_store_status(p_store_id,p_decision,p_reviewer_note) $$;
revoke all on function public.marketplace_admin_set_store_status(uuid,text,text) from public,anon;
grant execute on function public.marketplace_admin_set_store_status(uuid,text,text) to authenticated;
