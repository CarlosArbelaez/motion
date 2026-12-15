# Copiloto de Reuniones

App de escritorio para Windows que te acompaña en reuniones en inglés (Teams, Meet, Zoom):

1. **Oye** la reunión y te muestra **subtítulos en español**.
2. Cuando te preguntan algo, **Claude te sugiere 2 o 3 respuestas** (en español, con su versión en inglés).
3. Tú eliges una, o escribes en español en **"Lo digo yo"**.
4. La app lo **dice en inglés** con una voz de ElevenLabs, por un micrófono virtual (VB-Cable) que la reunión usa como tu micrófono.
5. Opcional: un **avatar** de HeyGen LiveAvatar (modo LITE) mueve los labios con esa voz y sale por la cámara virtual de OBS.

Por ahora usa una **voz genérica masculina ("Eric")** y un **avatar genérico masculino ("Wayne")**. Cuando tengas tu voz clonada y tu avatar, solo se cambian dos datos en Configuración: el **ID de la voz** y el **ID del avatar**.

---

## Reglas de seguridad (vienen activadas)

- **Tú decides qué se dice.** Las sugerencias no se dicen solas.
- **Modo automático** (apagado por defecto): solo responde solo en los **temas que tú autorices** (por ejemplo "saludo"), y espera 15 segundos entre respuestas.
- **Nunca compromete fechas, dinero ni decisiones.** Si una frase toca eso, el modo automático no la dice, y si tú la eliges, la app te pide confirmar.
- **Nunca inventa.** Claude solo usa lo que escribas en "Sobre mí" y lo dicho en la reunión. Si falta información, propone pedir tiempo ("Let me check and get back to you").
- **Botón "Avisar que uso IA"**: dice una frase corta avisando que usas un asistente. Te recomiendo usarlo al empezar cada reunión.

---

## Cuánto cuesta (precios confirmados el 15 de diciembre de 2026)

| Servicio | Para qué | Precio |
|---|---|---|
| ElevenLabs – Scribe v2 Realtime | Oír la reunión | US$0.22 por hora |
| ElevenLabs – voz Flash | Decir tus frases | US$0.04 por cada 1.000 letras |
| Claude Opus 5.5 | Traducir y sugerir | US$4 por millón de tokens que lee y US$20 por millón que escribe (1 token ≈ ¾ de palabra) |
| HeyGen LiveAvatar – modo LITE | Avatar | 1 crédito por minuto (≈ US$0.09). Plan Essential: US$99/mes con 1.100 créditos |

**Estimado para 1 hora de reunión:**

- Sin avatar, con Claude Opus 5.5: **≈ US$1.50 a 2.00** (lo que más pesa es Claude traduciendo cada frase).
- Sin avatar, con Claude Haiku 5.5 (se cambia en Configuración > Claude): **≈ US$0.40**.
- Con avatar encendido toda la hora: suma **≈ US$5.50 a 5.70**.
- El **modo prueba del avatar es gratis** (sesiones de ~1 minuto, solo con Wayne).
- **Probar demo** no gasta nada.

La app muestra arriba a la derecha el **costo aproximado de la sesión**.

---

## Instalación paso a paso (Windows)

### 1. Instalar VB-Cable (micrófono virtual)
1. Entra a la página oficial de VB-Audio y descarga **VB-CABLE Driver**.
2. Descomprime el archivo, clic derecho en `VBCABLE_Setup_x64.exe` > **Ejecutar como administrador** > **Install Driver**.
3. Reinicia el computador.

### 2. Instalar OBS (solo si vas a usar el avatar)
1. Descarga **OBS Studio** desde su página oficial e instálalo.
2. OBS ya trae la **Cámara virtual**.

### 3. Conseguir la app
- **Opción fácil:** en GitHub, entra a la pestaña **Actions** del repositorio, abre la última ejecución de **"Copiloto - app para Windows"** y descarga **CopilotoReuniones-Windows**. Adentro está `CopilotoReuniones-0.1.0.exe`: ábrelo (no necesita instalación).
  - Windows puede mostrar "Windows protegió su PC" porque la app no está firmada: **Más información > Ejecutar de todas formas**.
- **Opción técnica:** con Node.js 22 instalado, en la carpeta `copiloto-reuniones`: `npm install` y luego `npm start`.

### 4. Poner las claves
Abre la app > **Configuración** > **1. Claves**:
- **Claude**: se crea en la consola de Claude (hay un enlace en la app).
- **ElevenLabs**: se crea en tu cuenta de ElevenLabs > Developers > API Keys.
- **LiveAvatar** (solo para el avatar): en tu cuenta de LiveAvatar.

Las claves se guardan **cifradas solo en tu computador**.

### 5. Configurar el sonido
En **Configuración > 2. Sonido**:
- **¿Qué escucha la app?** → *Sonido de la computadora (recomendado)*.
- **¿Por dónde sale tu voz en inglés?** → *CABLE Input (VB-Audio Virtual Cable)*.
- Si quieres oír lo que la app dice por ti, marca *Escucharme también en mis audífonos*.

En **Teams / Meet / Zoom** > Configuración de audio:
- **Micrófono:** `CABLE Output (VB-Audio Virtual Cable)`.
- **Altavoz:** tus audífonos de siempre.

> Usa audífonos: así la app oye la reunión sin eco.

### 6. Configurar el avatar en OBS (opcional, fase 2)
1. En la app, pulsa **Encender avatar**. Se abre la ventana **"Avatar - Copiloto"**.
2. En OBS: **Fuentes > + > Captura de ventana** > elige **[Copiloto de Reuniones] Avatar - Copiloto**.
3. Ajusta el tamaño para que llene la pantalla de OBS.
4. Pulsa **Iniciar cámara virtual**.
5. En Teams / Meet / Zoom elige la cámara **OBS Virtual Camera**.

Con el avatar encendido, el audio del avatar sale por VB-Cable, sincronizado con los labios.

---

## Cómo se usa en una reunión

1. Abre la app y pulsa **Empezar a escuchar**.
2. Pulsa **Avisar que uso IA** al comienzo.
3. Lee los subtítulos en español.
4. Cuando te pregunten algo, aparecen **Respuestas sugeridas**: pulsa **Decir** en la que quieras.
5. Para decir algo propio: escríbelo en **Lo digo yo**, pulsa **Traducir**, revisa y pulsa **Decir en inglés** (atajo: Ctrl + Enter para traducir).
6. **Detener voz** corta la frase si te arrepientes.

---

## Para cambiar a tu voz y tu cara (fases siguientes)

- **Voz (fase 1):** cuando tengas tu voz clonada en ElevenLabs, copia su **Voice ID** y pégalo en *Configuración > 2. Sonido > Voz*.
- **Cara (fase 2):** cuando tengas tu avatar en LiveAvatar, pega su **ID** en *Configuración > 4. Avatar* y desmarca *Modo prueba gratis* (el modo prueba solo funciona con Wayne).

---

## Para quien mantenga el código

```
copiloto-reuniones/
  src/main/        proceso principal (Node): servicios y reglas
    copilot.js     une todo: oído, Claude, voz y avatar
    scribe.js      ElevenLabs Scribe v2 Realtime (WebSocket, PCM 16 kHz)
    claude.js      Claude: traducir, sugerir (salida JSON con esquema), "lo digo yo"
    tts.js         ElevenLabs TTS en streaming (PCM 24 kHz)
    liveavatar.js  LiveAvatar modo LITE: token, inicio, WebSocket agent.speak
    guard.js       filtro de fechas / dinero / decisiones y reglas del modo automático
    settings.js    configuración (claves cifradas con safeStorage)
    prices.js      precios para el costo aproximado
    demo.js        reunión simulada
  src/preload.js   puente seguro (las claves nunca llegan a las ventanas)
  src/renderer/    ventanas: principal y avatar (LiveKit)
  test/            pruebas con servidores falsos (no gastan nada)
```

- `npm test` corre las pruebas.
- `npm run demo` abre la app con la reunión simulada.
- `npm run dist` crea el `.exe` portable (en Windows). GitHub Actions lo hace solo en cada cambio.
- El modelo de Claude por defecto es `claude-opus-5-5` con esfuerzo bajo y respaldo automático si el modelo se niega a responder (`fallbacks: "default"`).
