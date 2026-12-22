// Datas como texto 'AAAA-MM-DD', sempre no horário do celular da pessoa.
// Não usamos toISOString() porque ele converte para o horário de Londres:
// um treino às 22h no Brasil cairia no dia seguinte.

const dois = (n) => String(n).padStart(2, '0');

export const hojeLocal = (d = new Date()) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;

// Meio-dia evita erro em dias de mudança de horário.
export const paraDate = (data) => {
  const [a, m, d] = data.split('-').map(Number);
  return new Date(a, m - 1, d, 12);
};

export const somarDias = (data, n) => {
  const d = paraDate(data);
  d.setDate(d.getDate() + n);
  return hojeLocal(d);
};

export const diasEntre = (de, ate) => Math.round((paraDate(ate) - paraDate(de)) / 86_400_000);

export const segundaDaSemana = (data) => somarDias(data, -((paraDate(data).getDay() + 6) % 7));
