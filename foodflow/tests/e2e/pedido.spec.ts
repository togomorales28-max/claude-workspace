import { expect, test } from '@playwright/test';

/**
 * Flujo completo: el cliente pide desde el celular, el restaurante lo recibe
 * en tiempo real, confirma la transferencia y avanza el pedido; el cliente ve
 * cada cambio. Necesita el dueño de prueba:
 *   npm run user:create -- --email dueno@burgersteak.local --password 'local-dev-12345' --restaurant burger-steak --role owner
 * y que Burger Steak esté abierto (o el horario de prueba de 24 h).
 */
const OWNER = { email: process.env.E2E_OWNER_EMAIL ?? 'dueno@burgersteak.local', password: process.env.E2E_OWNER_PASSWORD ?? 'local-dev-12345' };

test('pedido por transferencia de punta a punta', async ({ page, browser }) => {
  // Panel del restaurante (escritorio)
  const panel = await (await browser.newContext({ viewport: { width: 1280, height: 820 }, locale: 'es-MX' })).newPage();
  await panel.goto('/admin');
  await panel.getByLabel('Correo').fill(OWNER.email);
  await panel.getByLabel('Contraseña').fill(OWNER.password);
  await panel.getByRole('button', { name: 'Entrar' }).click();
  await panel.waitForURL('**/pedidos');
  await expect(panel.getByRole('heading', { name: 'Pedidos' })).toBeVisible();

  // Cliente (celular)
  await page.goto('/r/burger-steak');
  await expect(page.getByRole('heading', { name: 'Burger Steak' })).toBeVisible();
  await page.getByRole('button', { name: /^Sencilla,/ }).first().click();
  await page.getByRole('button', { name: 'Agregar uno' }).click();
  await page.getByRole('button', { name: 'Agregar uno' }).click();
  await page.getByRole('button', { name: /^Agregar ·/ }).click();
  await page.getByRole('button', { name: /Ver pedido/ }).click();
  await expect(page.getByText('Promo 3 × $250 aplicada')).toBeVisible();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByLabel('Nombre').fill('Cliente E2E');
  await page.getByLabel('Teléfono (WhatsApp)').fill(`631${Math.floor(1000000 + Math.random() * 8999999)}`);
  await expect(page.getByRole('button', { name: /Confirmar pedido · \$250/ })).toBeVisible();
  await page.getByRole('button', { name: /Confirmar pedido/ }).click();
  await page.waitForURL('**/pedido/**');
  const number = (await page.locator('h1').innerText()).trim();
  await expect(page.getByText('Paga por transferencia')).toBeVisible();

  // El restaurante lo recibe (tiempo real, o el respaldo de 30 s si la conexión aún no estaba lista)
  await expect(panel.getByRole('button', { name: new RegExp(`^${number}`) }).first()).toBeVisible({ timeout: 45000 });
  await panel.getByRole('button', { name: new RegExp(`^${number}`) }).first().click();
  await panel.getByRole('button', { name: 'Aceptar pedido' }).click();
  await expect(panel.getByRole('button', { name: 'Empezar a preparar' })).toBeDisabled();
  await panel.getByRole('button', { name: 'Confirmar pago' }).click();
  await expect(panel.getByText('Pago confirmado').first()).toBeVisible();
  await panel.getByRole('button', { name: 'Empezar a preparar' }).click();
  await panel.getByRole('button', { name: 'Marcar como listo' }).click();
  await expect(panel.getByText('Pedido: Listo')).toBeVisible();

  // El cliente ve el cambio
  await page.reload();
  await expect(page.getByText('Tu pedido está listo para recoger.')).toBeVisible();
  await expect(page.getByText('Pago confirmado')).toBeVisible();
});
