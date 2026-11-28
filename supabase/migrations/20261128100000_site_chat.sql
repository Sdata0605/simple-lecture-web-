-- Public "Ask SimpleLecture AI" (/ask-ai/) backend tables. NOT APPLIED automatically.
-- Idempotent: safe to run more than once.
--
-- site_chat_chunks : knowledge base built from website content (courses, subjects, blog posts,
--                    static page copy). Each chunk has an embedding (pgvector, 768 dims, same model
--                    as the AI teacher: openai/text-embedding-3-small via OpenRouter) AND a
--                    generated tsvector so retrieval still works when embeddings are missing.
-- site_chat_usage  : per-day question counter. bucket = "u:<user id>" for signed-in users, or
--                    "a:<sha256(ip + anonymous session id)>" for visitors.
-- search_site_chat_chunks : hybrid keyword + vector search merged with reciprocal-rank fusion.
--                    Pass p_query_embedding = null for keyword-only search.
-- site_chat_take   : atomically counts one question and returns the new count, or -1 when the
--                    daily limit is already reached.
--
-- Everything is service-role only (RLS on, no policies); the site-chat edge function is the only client.

create extension if not exists vector;

create table if not exists public.site_chat_chunks (
  id          uuid primary key default gen_random_uuid(),
  source_type text not null check (source_type in ('course', 'subject', 'blog', 'page')),
  source_id   text not null,
  chunk_index integer not null default 0,
  title       text not null default '',
  url         text,
  content     text not null,
  embedding   vector(768),
  fts         tsvector generated always as (
                setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
                setweight(to_tsvector('english', coalesce(content, '')), 'B')
              ) stored,
  updated_at  timestamptz not null default now(),
  unique (source_type, source_id, chunk_index)
);

create index if not exists site_chat_chunks_fts_idx on public.site_chat_chunks using gin (fts);
create index if not exists site_chat_chunks_embedding_idx
  on public.site_chat_chunks using hnsw (embedding vector_cosine_ops);

create table if not exists public.site_chat_usage (
  bucket     text not null,
  day        date not null default (now() at time zone 'Asia/Kolkata')::date,
  count      integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (bucket, day)
);

create index if not exists site_chat_usage_day_idx on public.site_chat_usage (day);

alter table public.site_chat_chunks enable row level security;
alter table public.site_chat_usage  enable row level security;

create or replace function public.search_site_chat_chunks(
  p_query_text      text,
  p_query_embedding vector(768) default null,
  p_match_count     integer default 6
)
returns table (
  id          uuid,
  source_type text,
  title       text,
  url         text,
  content     text,
  score       double precision
)
language sql
stable
as $$
  with q as (
    select replace(plainto_tsquery('english', p_query_text)::text, ' & ', ' | ')::tsquery as tsq
  ),
  kw as (
    select c.id,
           row_number() over (order by ts_rank_cd(c.fts, q.tsq) desc) as rnk
    from public.site_chat_chunks c, q
    where q.tsq is not null and c.fts @@ q.tsq
    order by ts_rank_cd(c.fts, q.tsq) desc
    limit 30
  ),
  vec as (
    select c.id,
           row_number() over (order by c.embedding <=> p_query_embedding) as rnk
    from public.site_chat_chunks c
    where p_query_embedding is not null and c.embedding is not null
    order by c.embedding <=> p_query_embedding
    limit 30
  )
  select c.id, c.source_type, c.title, c.url, c.content,
         (coalesce(1.0 / (60 + kw.rnk), 0) + coalesce(1.0 / (60 + vec.rnk), 0))::double precision as score
  from kw
  full outer join vec on vec.id = kw.id
  join public.site_chat_chunks c on c.id = coalesce(kw.id, vec.id)
  order by score desc
  limit p_match_count;
$$;

create or replace function public.site_chat_take(p_bucket text, p_limit integer default 100)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_day   date := (now() at time zone 'Asia/Kolkata')::date;
  v_count integer;
begin
  insert into public.site_chat_usage as u (bucket, day, count, updated_at)
  values (p_bucket, v_day, 1, now())
  on conflict (bucket, day) do update
    set count = u.count + 1, updated_at = now()
    where u.count < p_limit
  returning u.count into v_count;

  if v_count is null then
    return -1; -- limit already reached; row not updated
  end if;

  -- Light housekeeping: keep a week of history.
  if random() < 0.01 then
    delete from public.site_chat_usage where day < v_day - 7;
  end if;
  return v_count;
end;
$$;

revoke all on function public.search_site_chat_chunks(text, vector, integer) from public, anon, authenticated;
grant execute on function public.search_site_chat_chunks(text, vector, integer) to service_role;
revoke all on function public.site_chat_take(text, integer) from public, anon, authenticated;
grant execute on function public.site_chat_take(text, integer) to service_role;
