// O projeto do Firebase, o servidor do Google que guarda os grupos. Estes dois dados são públicos por natureza:
// quem protege os grupos são as regras em servidor/firestore.rules.
// Enquanto for null, a aba Grupo não aparece no site nem no APK. No localhost ela usa um servidor de mentira.
export const FIREBASE = null; // { projeto: 'nome-do-projeto', chave: 'AIza...' }

/** Onde o convite abre. O APK não tem endereço próprio na internet, então o link leva para o site. */
export const SITE = 'https://gabrielhenriqueaf.github.io/primeiro-treino/';
