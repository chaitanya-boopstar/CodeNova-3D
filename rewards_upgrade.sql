-- Run after the earlier account/wallet schema in Supabase SQL Editor.
create table if not exists public.challenge_awards (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  challenge_id text not null,
  coins_awarded integer not null,
  created_at timestamptz not null default now(),
  unique(user_id, challenge_id)
);
alter table public.challenge_awards enable row level security;
create policy "Users read own challenge awards" on public.challenge_awards
 for select to authenticated using (auth.uid()=user_id);

create or replace function public.award_verified_challenge(p_challenge_id text, p_coins integer)
returns json language plpgsql security definer set search_path=public as $$
declare uid uuid:=auth.uid(); new_balance integer;
begin
 if uid is null then raise exception 'Authentication required'; end if;
 if p_challenge_id not in ('hello','sum-two','array-sum') then raise exception 'Unknown challenge'; end if;
 if p_coins not in (10,20,30) then raise exception 'Invalid reward'; end if;
 insert into public.challenge_awards(user_id,challenge_id,coins_awarded)
 values(uid,p_challenge_id,p_coins) on conflict(user_id,challenge_id) do nothing;
 if not found then
   select coins into new_balance from public.profiles where id=uid;
   return json_build_object('awarded',false,'coins',new_balance,'message','Challenge reward already claimed.');
 end if;
 update public.profiles set coins=coins+p_coins where id=uid returning coins into new_balance;
 insert into public.coin_ledger(user_id,amount,reason) values(uid,p_coins,'challenge:'||p_challenge_id);
 return json_build_object('awarded',true,'coins',new_balance,'coins_awarded',p_coins);
end; $$;
revoke all on function public.award_verified_challenge(text,integer) from public;
grant execute on function public.award_verified_challenge(text,integer) to service_role;

create table if not exists public.mission_awards (
 id bigint generated always as identity primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 mission_id text not null,
 created_at timestamptz not null default now(),
 unique(user_id,mission_id)
);
alter table public.mission_awards enable row level security;
create policy "Users read own mission awards" on public.mission_awards
 for select to authenticated using (auth.uid()=user_id);
