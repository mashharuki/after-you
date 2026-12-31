-- Amplify が用意する役割と auth.uid() の代わり。このあとに migrations を流す
set client_min_messages = warning;
do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;
do $$ begin create role authenticator login noinherit; exception when duplicate_object then null; end $$;
alter role authenticator password :'password';
grant anon, authenticated to authenticator;
create schema auth;
create function auth.uid() returns text language sql stable as $$
  select nullif(current_setting('request.jwt.claims', true)::json->>'sub', '')
$$;
grant usage on schema auth, public to anon, authenticated;
