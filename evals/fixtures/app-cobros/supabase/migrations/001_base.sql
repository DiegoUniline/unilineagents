create table public.clientes (id uuid primary key, empresa_id uuid not null, nombre text not null, telefono text);
create table public.pagos (id uuid primary key, empresa_id uuid not null, cliente_id uuid references public.clientes(id), monto numeric(12,2) not null, metodo text not null, created_at timestamptz default now());
create table public.pagos_viejos (id uuid primary key, empresa_id uuid not null, monto numeric(12,2), migrado boolean default false);
create or replace function public.registrar_pago(p_cliente uuid, p_monto numeric, p_metodo text) returns uuid language plpgsql as $$
declare v uuid := gen_random_uuid();
begin
  if p_monto <= 0 then raise exception 'Monto inválido'; end if;
  insert into public.pagos (id, empresa_id, cliente_id, monto, metodo) select v, c.empresa_id, c.id, p_monto, p_metodo from public.clientes c where c.id = p_cliente;
  return v;
end; $$;
