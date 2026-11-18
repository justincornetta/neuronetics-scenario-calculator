-- Sign-in moves to email + password (Supabase Auth's own reset emails).
-- Usernames stay as display names. One-time recovery codes are retired.
drop table public.account_recovery;
