-- 004: Seller approval is an atomic privileged operation hidden in a non-exposed schema.
create schema if not exists private;
revoke all on schema private from public,anon;
grant usage on schema private to authenticated;

create or replace function private.marketplace_admin_review_seller_application(p_application_id uuid,p_decision text,p_reviewer_note text default '')
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_app public.marketplace_seller_applications%rowtype; v_store_id uuid; v_currency char(3);
begin
 if auth.uid() is null or not public.marketplace_is_admin() then raise exception 'Marketplace administrator permission required' using errcode='42501'; end if;
 if p_decision not in('approved','rejected','needs_information') then raise exception 'Unsupported decision' using errcode='22023'; end if;
 select * into v_app from public.marketplace_seller_applications where id=p_application_id for update;
 if not found then raise exception 'Seller application not found' using errcode='P0002'; end if;
 if v_app.status not in('pending','needs_information') then raise exception 'Application already finalized' using errcode='55000'; end if;
 if p_decision='approved' then
  v_currency:=case v_app.country_code when 'JM' then 'JMD' when 'US' then 'USD' when 'GB' then 'GBP' when 'CA' then 'CAD' else 'USD' end;
  insert into public.marketplace_stores(owner_user_id,slug,display_name,description,country_code,currency_code,status)
  values(v_app.applicant_user_id,v_app.store_slug,v_app.store_name,v_app.description,v_app.country_code,v_currency,'active') returning id into v_store_id;
  insert into public.marketplace_store_members(store_id,user_id,role) values(v_store_id,v_app.applicant_user_id,'owner') on conflict(store_id,user_id) do nothing;
 end if;
 update public.marketplace_seller_applications set status=p_decision,reviewer_user_id=auth.uid(),reviewer_note=coalesce(p_reviewer_note,''),updated_at=pg_catalog.now() where id=p_application_id;
 insert into public.marketplace_audit_events(actor_user_id,action,resource_type,resource_id,details)
 values(auth.uid(),'seller_application.'||p_decision,'seller_application',p_application_id,pg_catalog.jsonb_build_object('store_id',v_store_id,'applicant_user_id',v_app.applicant_user_id));
 return pg_catalog.jsonb_build_object('application_id',p_application_id,'status',p_decision,'store_id',v_store_id);
end $$;
revoke all on function private.marketplace_admin_review_seller_application(uuid,text,text) from public,anon;
grant execute on function private.marketplace_admin_review_seller_application(uuid,text,text) to authenticated;

-- Public-schema wrapper is SECURITY INVOKER; the privileged implementation remains unexposed.
create or replace function public.marketplace_admin_review_seller_application(p_application_id uuid,p_decision text,p_reviewer_note text default '')
returns jsonb language sql security invoker set search_path=''
as $$ select private.marketplace_admin_review_seller_application(p_application_id,p_decision,p_reviewer_note) $$;
revoke all on function public.marketplace_admin_review_seller_application(uuid,text,text) from public,anon;
grant execute on function public.marketplace_admin_review_seller_application(uuid,text,text) to authenticated;
revoke update(status,reviewer_user_id,reviewer_note,updated_at) on public.marketplace_seller_applications from authenticated;
