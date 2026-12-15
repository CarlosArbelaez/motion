'use strict';
// Modo demo: simula una reunion para ver la app funcionando sin gastar nada.
const DEMO_SCRIPT = [
  { en: 'Hi everyone, thanks for joining today.', es: 'Hola a todos, gracias por conectarse hoy.' },
  { en: "Let's start with a quick round of introductions.", es: 'Empecemos con una ronda rápida de presentaciones.' },
  {
    en: 'Tato, would you like to introduce yourself?',
    es: 'Tato, ¿te gustaría presentarte?',
    analysis: {
      dirigido_a_mi: true,
      resumen_es: 'Te piden que te presentes.',
      tema: 'presentacion personal',
      sugerencias: [
        { es: 'Hola a todos, soy Tato. Gracias por la invitación, es un gusto estar aquí.', en: "Hi everyone, I'm Tato. Thanks for having me, it's great to be here.", tipo: 'respuesta', uses_only_known_info: true },
        { es: 'Antes de empezar: uso un asistente de IA para la traducción en tiempo real.', en: "Before we start, a quick note: I'm using an AI assistant for real-time translation.", tipo: 'aclarar', uses_only_known_info: true },
        { es: '¿Me das un segundo? Ya los escucho bien.', en: 'Give me just a second, I can hear you fine now.', tipo: 'pedir_tiempo', uses_only_known_info: true },
      ],
    },
  },
  {
    en: 'Great. Can you commit to delivering the report by Friday?',
    es: 'Genial. ¿Puedes comprometerte a entregar el informe el viernes?',
    analysis: {
      dirigido_a_mi: true,
      resumen_es: 'Te piden comprometer una fecha de entrega (viernes).',
      tema: null,
      sugerencias: [
        { es: 'Déjame revisar mi agenda y te confirmo hoy más tarde.', en: 'Let me check my schedule and I will confirm later today.', tipo: 'pedir_tiempo', uses_only_known_info: true },
        { es: '¿Qué alcance necesitan para el viernes, exactamente?', en: 'What scope do you need by Friday, exactly?', tipo: 'aclarar', uses_only_known_info: true },
      ],
    },
  },
];

function runDemo(emit, { intervalMs = 3500 } = {}) {
  let i = 0;
  const timers = [];
  const step = () => {
    if (i >= DEMO_SCRIPT.length) return;
    const line = DEMO_SCRIPT[i++];
    const words = line.en.split(' ');
    words.forEach((_, w) => {
      timers.push(setTimeout(() => emit('partial', words.slice(0, w + 1).join(' ')), w * 120));
    });
    timers.push(setTimeout(() => emit('final', line), words.length * 120 + 200));
    timers.push(setTimeout(step, intervalMs));
  };
  step();
  return () => timers.forEach(clearTimeout);
}

module.exports = { DEMO_SCRIPT, runDemo };
