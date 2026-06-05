export const Normalizer = {
  // 1. Title Case: Para Nombres y Direcciones (Ej. "Marco Antonio Quispe")
  titleCase: (str: string | undefined) => {
    if (!str) return "";
    return str.toLowerCase().trim().replace(/\b\w/g, (char) => char.toUpperCase());
  },
  // 2. Lower Case: Estricto para correos electrónicos
  emailFormat: (str: string | undefined) => {
    if (!str) return "";
    return str.toLowerCase().trim();
  },
  // 3. Upper Case: Para DNI, Carnet, Códigos
  idFormat: (str: string | undefined) => {
    if (!str) return "";
    return str.toUpperCase().trim();
  },
  // 4. Sentence Case: Para Notas Clínicas y Motivos de Consulta
  sentenceCase: (str: string | undefined) => {
    if (!str) return "";
    const trimmed = str.trim();
    return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  }
};
