import { formatMoney } from '@shared/money.ts';
import { PAYMENT_STATUS_LABEL } from '@shared/payments.ts';
import { formatDateTime } from '@/lib/dates';
import type { AdminOrder } from './orders';

const esc = (v: string) => v.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/**
 * Comanda para impresora térmica (58 u 80 mm) o impresora normal. Se imprime
 * desde un iframe oculto para no sacar al usuario del panel.
 */
export function printOrder(o: AdminOrder, restaurant: { name: string; timezone: string }) {
  const items = o.order_items
    .map((i) => {
      const extras = [
        ...i.order_item_options.map((x) => esc(x.value_name)),
        ...i.removed_ingredients.map((r) => `Sin ${esc(r.toLowerCase())}`),
      ];
      return `<tr><td class="q">${i.quantity}×</td><td><b>${esc(i.product_name)}</b>${extras.length ? `<div class="sub">${extras.join(' · ')}</div>` : ''}${i.notes ? `<div class="note">» ${esc(i.notes)}</div>` : ''}</td><td class="r">${formatMoney(i.line_total)}</td></tr>`;
    })
    .join('');
  const a = o.addresses;
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Pedido #${o.order_number}</title><style>
    @page { size: 80mm auto; margin: 4mm; }
    * { box-sizing: border-box; }
    body { font: 13px/1.35 ui-monospace, Menlo, Consolas, monospace; color: #000; margin: 0; width: 72mm; }
    h1 { font-size: 26px; margin: 0; } h2 { font-size: 13px; margin: 0 0 2px; text-transform: uppercase; }
    .c { text-align: center; } .r { text-align: right; white-space: nowrap; vertical-align: top; } .q { vertical-align: top; padding-right: 4px; font-weight: bold; }
    .big { font-size: 16px; font-weight: bold; } .sub { font-size: 12px; } .note { font-size: 13px; font-weight: bold; }
    hr { border: 0; border-top: 1px dashed #000; margin: 6px 0; } table { width: 100%; border-collapse: collapse; } td { padding: 2px 0; }
    .tot td { font-weight: bold; font-size: 15px; } .box { border: 1px solid #000; padding: 4px; margin-top: 4px; }
  </style></head><body>
    <div class="c"><h2>${esc(restaurant.name)}</h2><h1>#${o.order_number}</h1>
    <div class="big">${o.fulfillment === 'pickup' ? 'PARA RECOGER' : 'A DOMICILIO'}</div>
    <div>${formatDateTime(o.created_at, restaurant.timezone)}</div></div><hr>
    <div><b>${esc(o.customer_name)}</b> · ${esc(o.customer_phone)}</div>
    ${a ? `<div>${esc(a.street)}, ${esc(a.neighborhood)}${a.postal_code ? `, CP ${esc(a.postal_code)}` : ''}</div>${a.references ? `<div class="sub">Ref: ${esc(a.references)}</div>` : ''}` : ''}
    ${o.notes ? `<div class="box note">${esc(o.notes)}</div>` : ''}<hr>
    <table>${items}</table><hr>
    <table>
      <tr><td>Subtotal</td><td class="r">${formatMoney(o.subtotal)}</td></tr>
      ${o.delivery_fee ? `<tr><td>Envío</td><td class="r">${formatMoney(o.delivery_fee)}</td></tr>` : ''}
      ${o.discount ? `<tr><td>Descuento</td><td class="r">−${formatMoney(o.discount)}</td></tr>` : ''}
      <tr class="tot"><td>TOTAL</td><td class="r">${formatMoney(o.total)}</td></tr>
    </table>
    <div class="c box">Transferencia · ${PAYMENT_STATUS_LABEL[o.payment_status].toUpperCase()}</div>
  </body></html>`;

  const frame = document.createElement('iframe');
  Object.assign(frame.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0' });
  document.body.appendChild(frame);
  const doc = frame.contentDocument!;
  doc.open();
  doc.write(html);
  doc.close();
  frame.contentWindow!.focus();
  window.setTimeout(() => {
    frame.contentWindow!.print();
    window.setTimeout(() => frame.remove(), 1000);
  }, 150);
}
