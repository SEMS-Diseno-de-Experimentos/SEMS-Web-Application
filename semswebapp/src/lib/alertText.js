// Texto de una alerta en el idioma de la interfaz.
//
// El backend redacta la alerta al llegar la lectura, sin saber en que idioma
// la va a leer la persona, asi que guarda dos versiones: title/message (ingles)
// y title_es/message_es. Las alertas creadas antes de eso solo traen ingles;
// para las de demanda con el texto de siempre (variante A), la frase en
// espanol se puede rehacer con las cifras que la alerta trae aparte.

const kw = (n) => Number(Number(n).toFixed(2));

/** Version en espanol de una alerta tal como llega del backend, o null. */
export function espanolDe(raw) {
  if (raw.title_es && raw.message_es) {
    return { title: raw.title_es, message: raw.message_es };
  }
  const esDemandaClasica =
    String(raw.alert_type ?? "").toUpperCase() === "DEMAND" &&
    String(raw.title ?? "").startsWith("Demand") &&
    raw.measured_kw != null &&
    raw.contracted_kw != null;
  if (!esDemandaClasica) return null;

  const medido = kw(raw.measured_kw);
  const contratado = kw(raw.contracted_kw);
  if (String(raw.severity ?? "").toUpperCase() === "CRITICAL") {
    return {
      title: "Demanda por encima de lo contratado",
      message:
        `El local llegó a ${medido} kW, ${kw(medido - contratado)} kW por encima de los ` +
        `${contratado} kW contratados. El cargo por exceso de potencia se aplica a todo el mes.`,
    };
  }
  return {
    title: "Demanda cerca del límite contratado",
    message:
      `El local está en ${medido} kW de ${contratado} kW contratados. ` +
      `Quedan ${kw(contratado - medido)} kW de margen.`,
  };
}

/** Titulo y mensaje para mostrar segun el idioma elegido. */
export function textoEn(alerta, lang) {
  if (lang === "es" && alerta.es) return alerta.es;
  return { title: alerta.title, message: alerta.message };
}
