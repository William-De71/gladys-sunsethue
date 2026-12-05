# Gladys Sunsethue

[English](README.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · **Español**

[![Licencia: Apache-2.0](https://img.shields.io/badge/licencia-Apache--2.0-blue.svg)](LICENSE)
[![Última versión](https://img.shields.io/github/v/release/William-De71/gladys-sunsethue?sort=semver)](https://github.com/William-De71/gladys-sunsethue/releases)
[![CI](https://img.shields.io/github/actions/workflow/status/William-De71/gladys-sunsethue/release.yml?branch=main&label=CI)](https://github.com/William-De71/gladys-sunsethue/actions/workflows/release.yml)
[![Gladys](https://img.shields.io/badge/Gladys-%E2%89%A5%205.3.0-2f6fb5)](https://gladysassistant.com)

![Sunsethue para Gladys Assistant](cover.jpg)

Una integración externa para [Gladys Assistant](https://gladysassistant.com) que lleva las previsiones de [Sunsethue](https://sunsethue.com) a Gladys: lo bonitas que serán las próximas salidas y puestas de sol de sus lugares, con sus horas dorada y azul. Basta con una clave de API personal gratuita.

Documentación de usuario: [English](docs/en.md) · [Français](docs/fr.md) · [Deutsch](docs/de.md) · [Español](docs/es.md).

## Funciones

- Un **dispositivo por lugar** (una casa de Gladys o coordenadas, hasta tres): calidad de la próxima puesta y del próximo amanecer (%), la previsión en frases.
- **2 activadores de escena**: previsión cambiada (mejor, peor, evento siguiente; filtros por salida o puesta y calidad), empieza la hora dorada o azul.
- **1 acción de escena**: la previsión de una salida o puesta de sol, de hoy a pasado mañana, sin ningún crédito.
- **2 widgets**: la próxima puesta (indicador de calidad, horas dorada y azul, nubes, dirección), la previsión a 3 días.
- Lecturas al ritmo de los cálculos del modelo meteorológico, unos 120 créditos al día por lugar (1000 en el plan gratuito); inglés, francés, alemán y español en todas partes.

No afiliada a Sunsethue. Sus condiciones permiten un uso personal y no comercial y piden citar a Sunsethue allí donde se muestren sus datos: los widgets lo hacen.

![Los widgets Previsión del ocaso y Previsión a 3 días (ilustración generada, no una captura de pantalla)](docs/assets/widgets.es.png)

## Funcionamiento

![Arquitectura (ilustración)](docs/assets/architecture.svg)

```mermaid
flowchart LR
  G[Gladys<br/>dispositivos, escenas, widgets] <-- "REST + WebSocket<br/>/api/integration/v1/*" --> I[gladys-sunsethue<br/>contenedor Docker]
  I -- "HTTPS, x-api-key" --> S[API de Sunsethue<br/>previsiones de salidas y puestas]
```

```mermaid
sequenceDiagram
  participant U as Usuario
  participant G as Gladys
  participant I as Integración
  participant S as Sunsethue
  U->>G: pega la clave de API, elige una casa, guarda
  G->>I: configuración
  I->>S: /forecast (6 eventos, 3 días)
  I->>G: dispositivo descubierto «Sunsethue Casa»
  U->>G: añade el dispositivo (pestaña Descubrir)
  G->>I: dispositivo creado
  I->>G: estados (calidad de la puesta y la salida, previsión)
  Note over I: cada minuto: horas mágicas, en memoria
  I->>G: evento «Empieza la hora mágica»
  Note over I,S: tras cada cálculo del modelo (unos 4 al día)
  I->>S: /forecast
  I->>G: evento «Previsión cambiada»
```

Sunsethue calcula la calidad de cada salida y puesta de sol a partir del modelo ICON del DWD (rejilla de 0,25°, 72 horas de antelación, cuatro cálculos al día). La integración pide `/forecast` para cada lugar (30 créditos), la conserva hasta el `next_expected_update` de la respuesta más 15 minutos (entre 1 y 12 horas), y lee los créditos del día en `/usage`, gratuito. Los widgets, las acciones de escena y las horas mágicas nunca cuestan una petición. Una clave rechazada espera a una nueva configuración, la cuota diaria a la medianoche UTC.

### Transporte

Solo nube: la integración contacta con `api.sunsethue.com` y nada más, con su clave en la cabecera `x-api-key`. Las coordenadas de sus lugares, redondeadas a 1 km aproximadamente, se envían allí. El catálogo muestra la insignia «nube».

## Dispositivos y funciones

| Función                             | Categoría / tipo              | Valores                                                                      |
| ----------------------------------- | ----------------------------- | ---------------------------------------------------------------------------- |
| Calidad de la próxima puesta de sol | `level-sensor` / `decimal`, % | 0 a 100, la de esta tarde hasta que termina su hora azul, luego la siguiente |
| Calidad del próximo amanecer        | `level-sensor` / `decimal`, % | lo mismo, para la salida del sol                                             |
| Previsión                           | `text` / `text`               | las dos, en frases                                                           |

## Activadores, acciones y widgets

| Tipo      | Clave                | Uso                                                                              |
| --------- | -------------------- | -------------------------------------------------------------------------------- |
| Activador | `forecast_changed`   | La clase de la próxima salida o puesta cambió, o la siguiente tiene su previsión |
| Activador | `magic_hour_started` | Empieza una hora dorada o azul (filtros: tipo, salida o puesta, calidad)         |
| Acción    | `get_forecast`       | Salida o puesta, de hoy a pasado mañana: hora, calidad, horas mágicas, resumen   |
| Widget    | `next_event`         | La próxima puesta (o salida): indicador, hora, horas dorada y azul, nubes        |
| Widget    | `outlook`            | Las próximas salidas y puestas con su calidad                                    |

Ejemplos:

- Hora dorada de una puesta «muy bueno» o «excelente» → enviar `{{triggerEvent.data.summary}}`: saque la cámara.
- La puesta de esta tarde pasa a «muy bueno» → una notificación.
- Hora azul de la tarde → encender suavemente el salón.

## Requisitos

- Gladys Assistant **5.3.0** o posterior (selector de casa, palabras clave del catálogo, widgets y escenas de las integraciones externas). Las instancias más antiguas no pueden instalarla.
- Una cuenta gratuita de Sunsethue y su clave de API ([sunsethue.com/dev-api](https://sunsethue.com/dev-api)).
- Una casa ubicada en Gladys, o coordenadas; acceso a internet desde Gladys.

## Instalación

- **Desde la tienda**: Integraciones → buscar «Sunsethue» → Instalar.
- **Desde la URL del repositorio**: Integraciones → Instalar una integración → `https://github.com/William-De71/gladys-sunsethue`.
- **Modo desarrollador**: vea la documentación de Gladys sobre integraciones externas, y [Desarrollo](#desarrollo).

## Configuración

| Campo                | Descripción                                                                  |
| -------------------- | ---------------------------------------------------------------------------- |
| Clave de API         | La clave del portal de la API de Sunsethue (obligatoria, secreta)            |
| Casa (×3)            | Una casa de Gladys: se usa su ubicación                                      |
| O coordenadas (×3)   | «latitud, longitud», prioridad sobre la casa                                 |
| Idioma de los textos | Nombres de las funciones, textos de escenas y estado; automático por defecto |

La acción **Comprobar los lugares** lee Sunsethue ahora (unos 30 créditos por lugar) y muestra cada previsión y los créditos del día.

## Uso

1. Pegue la clave, configure los lugares y guarde.
2. En la pestaña **Descubrir**, añada los dispositivos «Sunsethue …».
3. Añada los widgets a un panel y cree escenas con los activadores y la acción. Los detalles están en la [documentación](docs/es.md).

## Desarrollo

```bash
npm install
npm test                       # node --test, nunca toca la red (formato de respuesta documentado)
npm run lint && npm run format:check
npx github:GladysAssistant/integration-store . --skip-image-check
scripts/build-cover.sh         # cover.jpg desde docs/assets/cover.svg
docs/illustrations/render.sh   # docs/assets/widgets.<lang>.png
node .github/scripts/release.mjs next
```

En local, el SDK lee `GLADYS_HOST_API_URL`, `GLADYS_INTEGRATION_TOKEN` y `GLADYS_INTEGRATION_SELECTOR`, y `TZ` fija la zona horaria de los días; `DEBUG=gladys-integration-sdk` muestra los registros del SDK. Las reglas del proyecto están en [CLAUDE.md](CLAUDE.md).

## Proceso de publicación

![Pipeline de publicación (ilustración)](docs/assets/release-pipeline.svg)

Cada fusión en `main` lanza la CI y luego calcula la versión a partir de los [Conventional Commits](https://www.conventionalcommits.org/) desde la última etiqueta: `feat` → menor, `fix` / `perf` → parche, `!` o `BREAKING CHANGE` → mayor (una menor antes de 1.0.0); `docs`, `chore`, `ci`, `test`, `style`, `refactor`, `build` solos no publican nada. Se genera la sección del changelog, se sube la etiqueta, se construye la imagen multiarquitectura, luego `main` recibe el commit de publicación, se crea la GitHub Release y un último job comprueba la imagen pública, el validador de la tienda y el topic.

- El título de la pull request se convierte en el commit squash y luego en la línea del changelog: escríbalo en inglés, para el usuario. Nunca edite `CHANGELOG.md` a mano.
- 1.0.0 es una decisión: Actions → Release → Run workflow con `release-as: 1.0.0`. `dry-run` muestra la versión y las notas sin publicar nada.
- **Rama protegida**: los rulesets exigen una pull request en `main` y bloquean las etiquetas `v*`; solo pasan el mantenedor y las deploy keys. La publicación sube con la deploy key del entorno `release` (secreto `RELEASE_DEPLOY_KEY`, solo `main`): una ejecución desde otra rama nunca la obtiene. `build.yml` y `github-release.yml` no arrancan con una etiqueta: la publicación los llama, o lánzelos a mano (Actions → Run workflow, con `version` para la imagen) para terminar una publicación.

## Solución de problemas

Vea la [documentación](docs/es.md#solución-de-problemas): sin clave o clave rechazada, créditos del día agotados, casa sin ubicación, sin previsión más allá de 70° N.

## Contribuir

Issues y pull requests bienvenidas. Ejecute `npm run format:check && npm run lint && npm test` antes de abrir una pull request, y nunca cambie una clave almacenada (identificadores externos, claves de activadores y acciones: vea [CLAUDE.md](CLAUDE.md)).

## Seguridad

Vea [SECURITY.md](SECURITY.md): informe de vulnerabilidades en privado. La clave de API es un secreto de la configuración, enviada solo a `api.sunsethue.com` en una cabecera, nunca registrada; la integración se ejecuta en solo lectura, sin derechos de root, en su contenedor.

## Capturas por venir

Capturas reales del dispositivo en Gladys (pestaña Descubrir, página del dispositivo) sustituirán a las ilustraciones generadas en cuanto la integración funcione en una instancia real con una clave real.

## Licencia

[Apache-2.0](LICENSE). Previsiones: Sunsethue (Tropoflow), con la clave propia de cada usuario, para uso personal: vea [NOTICE](NOTICE). No afiliada a Sunsethue.
