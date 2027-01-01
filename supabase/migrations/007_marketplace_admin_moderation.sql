-- 007: Audited administrator moderation actions.
-- Cross-tenant administrators read listings but cannot directly write moderation
-- states through PostgREST. Moderation transitions use audited privileged RPCs.

drop policy if exists marketplace_admin_listings_all on public.marketplace_listings;
create policy marketplace_admin_listings_read on public.marketplace_listings for select to authenticated
using(public.marketplace_is_admin());

create schema if not exists private;
revoke all on schema private from public,anon;
grant usage on schema private to authenticated;

create or replace function private.marketplace_admin_moderate_listing(
 p_listing_id uuid,p_decision text,p_reviewer_note text default ''
) returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_listing public.marketplace_listings%rowtype; v_store_status text;
begin
 if auth.uid() is null or not public.marketplace_is_admin() then raise exception 'Marketplace administrator permission required' using errcode='42501'; end if;
 if p_decision not in('active','paused') then raise exception 'Unsupported listing decision' using errcode='22023'; end if;
 select * into v_listing from public.marketplace_listings where id=p_listing_id for update;
 if not found then raise exception 'Marketplace listing not found' using errcode='P0002'; end if;
 select status into v_store_status from public.marketplace_stores where id=v_listing.store_id;
 if p_decision='active' and v_store_status is distinct from 'active' then raise exception 'Only listings belonging to active stores can be published' using errcode='55000'; end if;
 update public.marketplace_listings set status=p_decision::public.marketplace_listing_status,updated_at=pg_catalog.now() where id=p_listing_id;
 insert into public.marketplace_audit_events(actor_user_id,action,resource_type,resource_id,details)
 values(auth.uid(),'listing.moderated','marketplace_listing',p_listing_id,pg_catalog.jsonb_build_object('decision',p_decision,'reviewer_note',coalesce(p_reviewer_note,''),'store_id',v_listing.store_id));
 return pg_catalog.jsonb_build_object('listing_id',p_listing_id,'status',p_decision);
end $$;
revoke all on function private.marketplace_admin_moderate_listing(uuid,text,text) from public,anon;
grant execute on function private.marketplace_admin_moderate_listing(uuid,text,text) to authenticated;
create or replace function public.marketplace_admin_moderate_listing(p_listing_id uuid,p_decision text,p_reviewer_note text default '')
returns jsonb language sql security invoker set search_path=''
as $$ select private.marketplace_admin_moderate_listing(p_listing_id,p_decision,p_reviewer_note) $$;
revoke all on function public.marketplace_admin_moderate_listing(uuid,text,text) from public,anon;
grant execute on function public.marketplace_admin_moderate_listing(uuid,text,text) to authenticated;

create or replace function private.marketplace_admin_review_dispute(
 p_dispute_id uuid,p_decision text,p_resolution text default ''
) returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_dispute public.marketplace_disputes%rowtype;
begin
 if auth.uid() is null or not public.marketplace_is_admin() then raise exception 'Marketplace administrator permission required' using errcode='42501'; end if;
 if p_decision not in('investigating','resolved','rejected') then raise exception 'Unsupported dispute decision' using errcode='22023'; end if;
 if p_decision='resolved' and length(pg_catalog.btrim(coalesce(p_resolution,'')))<3 then raise exception 'A resolution note is required' using errcode='22023'; end if;
 select * into v_dispute from public.marketplace_disputes where id=p_dispute_id for update;
 if not found then raise exception 'Marketplace dispute not found' using errcode='P0002'; end if;
 if v_dispute.status in('resolved','rejected') then raise exception 'Dispute is already finalized' using errcode='55000'; end if;
 update public.marketplace_disputes set status=p_decision,resolution=coalesce(p_resolution,''),updated_at=pg_catalog.now() where id=p_dispute_id;
 insert into public.marketplace_audit_events(actor_user_id,action,resource_type,resource_id,details)
 values(auth.uid(),'dispute.'||p_decision,'marketplace_dispute',p_dispute_id,pg_catalog.jsonb_build_object('order_id',v_dispute.order_id,'resolution',coalesce(p_resolution,'')));
 return pg_catalog.jsonb_build_object('dispute_id',p_dispute_id,'status',p_decision);
end $$;
revoke all on function private.marketplace_admin_review_dispute(uuid,text,text) from public,anon;
grant execute on function private.marketplace_admin_review_dispute(uuid,text,text) to authenticated;
create or replace function public.marketplace_admin_review_dispute(p_dispute_id uuid,p_decision text,p_resolution text default '')
returns jsonb language sql security invoker set search_path=''
as $$ select private.marketplace_admin_review_dispute(p_dispute_id,p_decision,p_resolution) $$;
revoke all on function public.marketplace_admin_review_dispute(uuid,text,text) from public,anon;
grant execute on function public.marketplace_admin_review_dispute(uuid,text,text) to authenticated;

create or replace function private.marketplace_admin_review_return_request(
 p_request_id uuid,p_decision text,p_resolution text default ''
) returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_return public.marketplace_return_requests%rowtype;
begin
 if auth.uid() is null or not public.marketplace_is_admin() then raise exception 'Marketplace administrator permission required' using errcode='42501'; end if;
 if p_decision not in('approved','rejected','item_received','closed') then raise exception 'Unsupported return decision' using errcode='22023'; end if;
 select * into v_return from public.marketplace_return_requests where id=p_request_id for update;
 if not found then raise exception 'Marketplace return request not found' using errcode='P0002'; end if;
 if v_return.status in('refunded','closed','rejected') then raise exception 'Return request is already finalized' using errcode='55000'; end if;
 update public.marketplace_return_requests set status=p_decision,resolution=coalesce(p_resolution,''),updated_at=pg_catalog.now() where id=p_request_id;
 insert into public.marketplace_audit_events(actor_user_id,action,resource_type,resource_id,details)
 values(auth.uid(),'return_request.'||p_decision,'marketplace_return_request',p_request_id,pg_catalog.jsonb_build_object('order_id',v_return.order_id,'resolution',coalesce(p_resolution,'')));
 return pg_catalog.jsonb_build_object('return_request_id',p_request_id,'status',p_decision);
end $$;
revoke all on function private.marketplace_admin_review_return_request(uuid,text,text) from public,anon;
grant execute on function private.marketplace_admin_review_return_request(uuid,text,text) to authenticated;
create or replace function public.marketplace_admin_review_return_request(p_request_id uuid,p_decision text,p_resolution text default '')
returns jsonb language sql security invoker set search_path=''
as $$ select private.marketplace_admin_review_return_request(p_request_id,p_decision,p_resolution) $$;
revoke all on function public.marketplace_admin_review_return_request(uuid,text,text) from public,anon;
grant execute on function public.marketplace_admin_review_return_request(uuid,text,text) to authenticated;
