-- Verificación automática de transferencias con el CEP de Banxico.
-- El cliente sube su comprobante + clave de rastreo; la función `verify-transfer`
-- consulta Banxico y, si la transferencia llegó a la CLABE del restaurante por el
-- monto exacto, aprueba el pago y el pedido entra a la sucursal.
alter table public.payments
  add column if not exists issuer_bank text,
  add column if not exists claimed_tracking_key text,
  add column if not exists cep_status text check (cep_status in ('verified', 'not_found', 'mismatch', 'used', 'error')),
  add column if not exists cep_data jsonb,
  add column if not exists cep_checked_at timestamptz,
  add column if not exists verify_attempts integer not null default 0;

comment on column public.payments.cep_status is 'Resultado de la última consulta al CEP de Banxico.';
comment on column public.payments.cep_data is 'Datos del CEP (ordenante, beneficiario, monto, fecha) cuando Banxico confirma la transferencia.';
