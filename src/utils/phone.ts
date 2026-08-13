/**
 * Formata um telefone no padrão brasileiro: (11) 98765-4321 ou (11) 3333-4444
 */
export function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 10) {
    return digits
      .replace(/(\d{2})(\d)/, '($1) $2')
      .replace(/(\d{4})(\d)/, '$1-$2');
  }
  return digits
    .replace(/(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{5})(\d)/, '$1-$2');
}

/**
 * Remove caracteres não numéricos do telefone (normalização)
 */
export function normalizePhone(value: string): string {
  return (value || '').replace(/\D/g, '');
}

/**
 * Alias de compatibilidade para normalizePhone
 */
export const cleanPhone = normalizePhone;

/**
 * Valida se é um telefone brasileiro válido (10 ou 11 dígitos)
 */
export function validatePhone(phoneRaw: string): boolean {
  const cleaned = cleanPhone(phoneRaw);
  return cleaned.length >= 10 && cleaned.length <= 11;
}
