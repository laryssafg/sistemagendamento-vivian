/**
 * Formata uma string de CPF para o padrão 000.000.000-00
 */
export function formatCPF(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  return digits
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

/**
 * Remove caracteres não numéricos do CPF (normalização)
 */
export function normalizeCPF(value: string): string {
  return (value || '').replace(/\D/g, '');
}

/**
 * Alias de compatibilidade para normalizeCPF
 */
export const cleanCPF = normalizeCPF;

/**
 * Valida os 11 dígitos e os dígitos verificadores do CPF de acordo com o algoritmo oficial brasileiro
 */
export function validateCPF(cpfRaw: string): boolean {
  const cpf = cleanCPF(cpfRaw);

  if (cpf.length !== 11) return false;

  // Rejeita sequências de dígitos iguais (ex: 111.111.111-11)
  if (/^(\d)\1{10}$/.test(cpf)) return false;

  // Validação do 1º dígito verificador
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(cpf.charAt(i), 10) * (10 - i);
  }
  let rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(cpf.charAt(9), 10)) return false;

  // Validação do 2º dígito verificador
  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(cpf.charAt(i), 10) * (11 - i);
  }
  rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(cpf.charAt(10), 10)) return false;

  return true;
}
