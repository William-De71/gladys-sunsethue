# Sunsethue

## Presentación

[Sunsethue](https://sunsethue.com) prevé lo bonita que será una salida o una puesta de sol: los colores que el sol bajo encenderá en las nubes, con un modelo que sigue sus rayos a través de las nubes del modelo meteorológico ICON. Para cada uno de sus lugares (hasta tres), hasta tres días antes:

- la **calidad** de cada salida y puesta de sol, de 0 a 100 %, en cinco clases: pobre, regular, bueno, muy bueno, excelente;
- la **hora dorada** y la **hora azul**, por la mañana y por la tarde;
- la **nubosidad** en ese momento y la **dirección** del sol.

Sunsethue necesita su propia clave de API gratuita. Las previsiones se actualizan cuatro veces al día, entre 55° S y 70° N.

![Los widgets Previsión del ocaso y Previsión a 3 días de una casa en París, con una previsión inventada (ilustración generada, no una captura de pantalla)](https://raw.githubusercontent.com/William-De71/gladys-sunsethue/main/docs/assets/widgets.es.png)

## Requisitos

- Gladys Assistant 5.3.0 o posterior.
- Una cuenta gratuita de Sunsethue y su clave de API: regístrese en [sunsethue.com/dev-api](https://sunsethue.com/dev-api), abra el portal de la API y genere una clave. Solo se muestra una vez, y una cuenta tiene una clave: una nueva sustituye a la anterior.
- Una casa ubicada en Gladys (Ajustes > Casas), o las coordenadas del lugar (un mirador, una segunda residencia).
- Acceso a internet desde Gladys.

El plan gratuito da 1000 créditos al día, para uso personal y no comercial. Una previsión cuesta 5 créditos por evento, 30 para los seis eventos de tres días. La integración lee un lugar unas cuatro veces al día, cuando sale un nuevo cálculo del modelo: unos 120 créditos al día por lugar, 360 para tres lugares. El estado de la integración muestra los créditos usados hoy.

## Configuración

1. Instale la integración desde **Integraciones** (Sunsethue).
2. Pegue su **clave de API**.
3. Para cada lugar, elija una **Casa**, o escriba **coordenadas** («43.2965, 5.3698»; tienen prioridad sobre la casa), y guarde. **Comprobar los lugares** lee Sunsethue ahora y muestra cada previsión y los créditos del día.
4. En la pestaña **Descubrir**, añada los dispositivos que quiera.

| Campo                | Por defecto | Función                                                                         |
| -------------------- | ----------- | ------------------------------------------------------------------------------- |
| Clave de API         |             | La clave del portal de la API de Sunsethue (obligatoria).                       |
| Casa                 |             | Una casa de Gladys: se usa su ubicación.                                        |
| O coordenadas        |             | Latitud, longitud: un mirador, una segunda residencia. Prioridad sobre la casa. |
| Idioma de los textos | Automático  | Nombres de las funciones, textos de escenas y estado.                           |

Solo las coordenadas, redondeadas a 1 km aproximadamente, se envían a Sunsethue, con su clave.

## Uso

### Dispositivos

Un dispositivo por lugar, «Sunsethue <lugar>», de solo lectura:

- **Calidad de la próxima puesta de sol**: la calidad de la puesta de esta tarde, en %, hasta que termina su hora azul; luego la de mañana.
- **Calidad del próximo amanecer**: lo mismo para la salida del sol.
- **Previsión**: las dos, en frases («Esta tarde, puesta de sol a las 16:53: bueno (52 %).»).

Una condición de escena compara una calidad: desde 41 % es «bueno», desde 61 % «muy bueno», desde 81 % «excelente». Un valor sin previsión (más allá de 70° N, un hueco del modelo) no se publica.

### Escenas

Activadores:

- **Sunsethue: previsión cambiada**: la clase de la próxima salida o puesta de sol cambió con un nuevo cálculo del modelo (mejor o peor), o la siguiente ocupó su lugar, con su primera previsión. Filtros: dispositivo, salida o puesta, calidades, cambio. Variables: día, hora, calidad, clase, nubosidad, dirección, horas dorada y azul, resumen.
- **Sunsethue: empieza la hora mágica**: empieza una hora dorada o una hora azul. Filtros: dispositivo, hora dorada o azul, salida o puesta, calidades del evento. Variables: inicio y fin, calidad, resumen.

La primera lectura tras un arranque sirve de referencia: ningún activador repite una previsión ya conocida.

Acción **Obtener la previsión del ocaso** (salida o puesta, hoy, mañana o pasado mañana): hora, calidad, clase, nubes, dirección, horas dorada y azul, y una frase de resumen. Lee la previsión en memoria y no cuesta ningún crédito.

Ejemplos:

- «Empieza la hora mágica», hora dorada, puesta, calidades «muy bueno» y «excelente» → enviar «{{triggerEvent.data.summary}}»: hora de sacar la cámara.
- «Previsión cambiada», puesta, calidades «muy bueno» y «excelente» → notificar «{{triggerEvent.data.summary}}».
- «Empieza la hora mágica», hora azul, puesta → encender suavemente el salón.

### Widgets

- **Previsión del ocaso**: la próxima puesta (o salida, o la próxima de las dos, ajuste «Evento»): calidad en indicador, hora, inicio de las horas dorada y azul, nubes, dirección.
- **Previsión a 3 días**: las próximas salidas y puestas de sol con su calidad, la mejor en el título.

Ambos citan a Sunsethue, como piden sus condiciones.

## Solución de problemas

- **«Escriba su clave de API de Sunsethue»**: pegue la clave del portal de la API en la configuración.
- **«Sunsethue rechaza la clave de API»**: la clave está mal copiada, borrada o sustituida por una nueva (una clave por cuenta). Pegue la clave actual.
- **«Los créditos de Sunsethue del día se han agotado»**: la integración espera a la medianoche UTC. Reduzca el número de lugares, o evite pulsar a menudo «Comprobar los lugares» (unos 30 créditos por lugar cada vez).
- **«La casa no tiene ubicación»**: ubique la casa en Ajustes > Casas, o escriba coordenadas.
- **«Sin previsión para este lugar»**: Sunsethue cubre las latitudes de 55° S a 70° N; en otros lugares solo se conocen las horas y las horas mágicas.
- Registros: la pestaña **Registros** de la integración. En modo desarrollador, `DEBUG=gladys-integration-sdk` añade los registros del SDK.
