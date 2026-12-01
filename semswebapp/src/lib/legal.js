// Enlaces a los terminos y condiciones publicados en la landing.
//
// El enunciado pide que esten en el footer de la landing y de las
// aplicaciones. Se enlaza a la misma pagina y no se copia el texto: dos copias
// de un contrato terminan diciendo cosas distintas.
const LANDING_URL = (import.meta.env.VITE_LANDING_URL || "https://sems-diseno-de-experimentos.github.io/SEMS-Landing-Page")
  .replace(/\/+$/, "");

export const TERMS_URL = `${LANDING_URL}/terms.html`;
export const PRIVACY_URL = `${LANDING_URL}/terms.html#privacy`;
