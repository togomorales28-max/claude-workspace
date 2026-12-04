// Bancos SPEI (códigos de Banxico) y utilidades de CLABE.
// La lista completa viene en vivo de Banxico (api.listBanks); esta es la de respaldo.

export const COMMON_BANKS = [
  ['40012', 'BBVA México'],
  ['40072', 'Banorte'],
  ['40014', 'Santander'],
  ['40002', 'Banamex'],
  ['40638', 'Nu México'],
  ['90722', 'Mercado Pago'],
  ['40127', 'Banco Azteca'],
  ['40137', 'BanCoppel'],
  ['40021', 'HSBC'],
  ['40044', 'Scotiabank'],
  ['90728', 'Spin by OXXO'],
  ['40167', 'Hey Banco'],
  ['40030', 'BanBajío'],
  ['40036', 'Inbursa'],
  ['40058', 'Banregio'],
  ['40138', 'Ualá'],
  ['90661', 'Klar'],
  ['90699', 'Fondeadora'],
  ['90710', 'NVIO'],
  ['90721', 'albo'],
  ['90646', 'STP'],
  ['40062', 'Afirme'],
  ['40130', 'Compartamos'],
];

export function bankName(code, list = COMMON_BANKS) {
  if (!code) return '';
  return list.find(([c]) => c === code)?.[1] ?? COMMON_BANKS.find(([c]) => c === code)?.[1] ?? code;
}

/** Valida una CLABE de 18 dígitos con su dígito verificador (pesos 3, 7, 1). */
export function isValidClabe(value) {
  const d = String(value ?? '').replace(/\D/g, '');
  if (d.length !== 18) return false;
  const w = [3, 7, 1];
  let sum = 0;
  for (let i = 0; i < 17; i++) sum += ((Number(d[i]) * w[i % 3]) % 10);
  return (10 - (sum % 10)) % 10 === Number(d[17]);
}

/** Banco de una CLABE a partir de sus 3 primeros dígitos (012 → BBVA). */
export function bankFromClabe(value) {
  const d = String(value ?? '').replace(/\D/g, '');
  if (d.length < 3) return null;
  const hit = COMMON_BANKS.find(([c]) => c.slice(-3) === d.slice(0, 3));
  return hit ? { code: hit[0], name: hit[1] } : null;
}

/** Convierte el comprobante a {type, base64} (fotos se comprimen; PDF tal cual, máx. 5 MB). */
export async function proofFromFile(file, compress) {
  const isPdf = file.type === 'application/pdf';
  if (!isPdf && !file.type.startsWith('image/')) throw new Error('El comprobante debe ser foto o PDF.');
  let blob = file;
  if (!isPdf && compress) {
    try {
      blob = await compress(file, { max: 1600, quality: 0.85 });
    } catch {
      blob = file;
    }
  }
  if (blob.size > 5 * 1024 * 1024) throw new Error('El comprobante pesa más de 5 MB.');
  const type = isPdf ? 'application/pdf' : ['image/jpeg', 'image/png', 'image/webp'].includes(blob.type) ? blob.type : 'image/jpeg';
  const base64 = await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '');
    r.onerror = () => reject(new Error('No pudimos leer el archivo.'));
    r.readAsDataURL(blob);
  });
  return { type, base64 };
}
