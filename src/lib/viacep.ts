export interface ViaCepAddress {
  street: string;
  neighborhood: string;
}

/** API pública, sem chave — chamada direto do browser. Nunca lança: erro/CEP inválido só não preenche nada. */
export async function lookupCep(cep: string): Promise<ViaCepAddress | null> {
  const digits = cep.replace(/\D/g, "");
  if (digits.length !== 8) return null;

  try {
    const res = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
    if (!res.ok) return null;
    const data = await res.json();
    if (data.erro) return null;
    return { street: data.logradouro ?? "", neighborhood: data.bairro ?? "" };
  } catch {
    return null;
  }
}
