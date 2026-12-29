do $$
declare v_count integer; v_rls integer;
begin
 if has_table_privilege('anon','public.marketplace_orders','SELECT') then raise exception 'Anonymous users must not read orders'; end if;
 if has_table_privilege('anon','public.marketplace_buyer_addresses','SELECT') then raise exception 'Anonymous users must not read buyer addresses'; end if;
 if has_table_privilege('anon','public.marketplace_refund_requests','SELECT') then raise exception 'Anonymous users must not read refund records'; end if;
 if has_table_privilege('anon','public.marketplace_listings','INSERT') then raise exception 'Anonymous users must not create listings'; end if;
 if not has_table_privilege('anon','public.marketplace_listings','SELECT') then raise exception 'Public catalog read must remain available'; end if;
 if has_table_privilege('authenticated','public.marketplace_shipments','INSERT') then raise exception 'Browser users must not forge shipments'; end if;
 if has_table_privilege('authenticated','public.marketplace_shipment_events','INSERT') then raise exception 'Browser users must not forge tracking events'; end if;
 if has_table_privilege('authenticated','public.marketplace_refund_requests','INSERT') then raise exception 'Browser users must not create refund execution records'; end if;
 if has_column_privilege('authenticated','public.marketplace_stores','status','UPDATE') then raise exception 'Browser users must not directly change store approval status'; end if;
 if not has_column_privilege('authenticated','public.marketplace_stores','display_name','UPDATE') then raise exception 'Seller storefront profile editing must remain available'; end if;
 if has_function_privilege('anon','public.marketplace_admin_moderate_listing(uuid,text,text)','EXECUTE') then raise exception 'Anonymous users must not invoke listing moderation'; end if;
 if has_function_privilege('anon','public.marketplace_admin_set_store_status(uuid,text,text)','EXECUTE') then raise exception 'Anonymous users must not change storefront status'; end if;
 if not has_function_privilege('authenticated','public.marketplace_admin_set_store_status(uuid,text,text)','EXECUTE') then raise exception 'Authenticated administrator storefront control wrapper missing'; end if;
 if not has_function_privilege('authenticated','public.marketplace_admin_moderate_listing(uuid,text,text)','EXECUTE') then raise exception 'Authenticated administrator RPC wrapper missing'; end if;
 select count(*),count(*) filter(where c.relrowsecurity) into v_count,v_rls
 from pg_class c join pg_namespace n on n.oid=c.relnamespace
 where n.nspname='public' and c.relname like 'marketplace_%' and c.relkind='r';
 if v_count<>24 or v_rls<>v_count then raise exception 'Expected RLS on all 24 Marketplace tables; found % tables and % with RLS',v_count,v_rls; end if;
end $$;
