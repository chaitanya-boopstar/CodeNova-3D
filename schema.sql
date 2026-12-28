-- CodeNova 3D account and coin wallet schema
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  coins integer not null default 0 check (coins >= 0),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "Players can read own profile" on public.profiles;
create policy "Players can read own profile" on public.profiles for select to authenticated using (auth.uid() = id);

create table if not exists public.coin_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  amount integer not null,
  reason text not null,
  created_at timestamptz not null default now()
);
alter table public.coin_ledger enable row level security;
drop policy if exists "Players can read own coin history" on public.coin_ledger;
create policy "Players can read own coin history" on public.coin_ledger for select to authenticated using (auth.uid() = user_id);

create or replace function public.create_player_profile()
returns trigger language plpgsql security definer set search_path = public as $$
begin
 insert into public.profiles(id,coins) values(new.id,0) on conflict(id) do nothing;
 return new;
end; $$;
drop trigger if exists on_auth_user_created_codenova on auth.users;
create trigger on_auth_user_created_codenova after insert on auth.users
for each row execute procedure public.create_player_profile();

create or replace function public.claim_daily_login()
returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); last_claim timestamptz; new_balance integer;
begin
 if uid is null then raise exception 'Please sign in first'; end if;
 perform pg_advisory_xact_lock(hashtext(uid::text));
 select max(created_at) into last_claim from public.coin_ledger
 where user_id=uid and reason='daily_login';
 if last_claim is not null and last_claim::date = (now() at time zone 'UTC')::date then
   select coins into new_balance from public.profiles where id=uid;
   return json_build_object('message','Daily reward already claimed today.','coins',new_balance);
 end if;
 update public.profiles set coins=coins+5 where id=uid returning coins into new_balance;
 insert into public.coin_ledger(user_id,amount,reason) values(uid,5,'daily_login');
 return json_build_object('message','Daily login reward: +5 coins!','coins',new_balance);
end; $$;
revoke all on function public.claim_daily_login() from public;
grant execute on function public.claim_daily_login() to authenticated;

create or replace function public.buy_nova_item(item_name text)
returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); cost integer; new_balance integer;
begin
 if uid is null then raise exception 'Please sign in first'; end if;
 cost := case item_name when 'Neon theme' then 100 when 'Robot avatar' then 150 when 'Profile badge' then 250 else null end;
 if cost is null then raise exception 'Unknown shop item'; end if;
 update public.profiles set coins=coins-cost where id=uid and coins>=cost returning coins into new_balance;
 if new_balance is null then raise exception 'Not enough coins'; end if;
 insert into public.coin_ledger(user_id,amount,reason) values(uid,-cost,'shop:'||item_name);
 return json_build_object('message','Purchased '||item_name,'coins',new_balance);
end; $$;
revoke all on function public.buy_nova_item(text) from public;
grant execute on function public.buy_nova_item(text) to authenticated;

grant select on public.profiles to authenticated;
grant select on public.coin_ledger to authenticated;
