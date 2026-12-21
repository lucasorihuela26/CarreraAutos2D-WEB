# Full Throttle — Web Edition

Adaptación independiente del proyecto original CarreraAutos2D (C++ y SFML).
Esta versión para navegador corresponde a los pasos 111, 112 y 113.
El proyecto original de Code::Blocks no se modifica.

## Cómo jugar

1. Descomprimir todo el ZIP.
2. Abrir la carpeta Full_Throttle_Web.
3. Hacer doble clic en index.html para abrirlo en el navegador.
4. Elegir un vehículo y presionar JUGAR.

No requiere Code::Blocks, SFML, Node.js ni instalar una aplicación. En celular se
recomienda acceder por una URL HTTPS (ver publicación). La página se adapta a
pantallas en horizontal y vertical. Se recomienda horizontal para más comodidad.

## Controles

| Acción | PC | Celular |
|---|---|---|
| Dirección | Flechas izquierda y derecha / A y D | IZQ. / DER. |
| Acelerar | Flecha arriba / W | ACEL. (mantener) |
| Frenar | Flecha abajo / S | FRENO (mantener) |
| Nitro | Espacio (mantener) | NITRO (mantener) |
| Pausa | P o Escape | Pausa |
| Jugar de nuevo | R al finalizar, o botón | Volver a jugar |

El auto conserva su velocidad al soltar el acelerador. Se puede combinar
dirección con acelerador, freno o nitro usando varios dedos. Las partidas se
pausan cuando la ventana pierde el foco. El sonido empieza tras interactuar
con la página y se puede silenciar en cualquier momento.

## Contenido

- Modo infinito con cuatro vehículos seleccionables.
- Tráfico con distintas velocidades (autos, camionetas y camiones).
- Puntos por adelantamientos, roces sin choque y monedas.
- Nitro recargable, escudo y cierre temporal de cuatro a tres carriles.
- Cuatro escenarios en función de los puntos.
- Música y sonidos del proyecto original (música convertida a MP3).
- Récord individual guardado en el navegador cuando el almacenamiento está disponible.

El modo policía, rival, combustible y multijugador de la versión de escritorio
no están incluidos aún. Las físicas y la presentación se adaptaron para la
web; no es una compilación del ejecutable de Windows. Los récords web son
locales al navegador y no se sincronizan entre dispositivos.

## Publicar gratis con GitHub Pages

1. Crear un repositorio público, por ejemplo full-throttle-web.
2. Subir el contenido de esta carpeta al repositorio (index.html, styles.css,
   engine.js, game.js y la carpeta assets completa; README.md es opcional).
   index.html debe quedar directamente en la raíz, no dentro de una subcarpeta.
3. En Settings > Pages, en Build and deployment elegir Deploy from a branch.
4. Seleccionar main, / (root), y presionar Save.
5. Esperar la publicación y abrir el enlace que aparece en Pages.
   Compartir esa URL permite acceder desde el celular.

Documentación: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## Archivos

- index.html: menú, controles y estructura de pantalla.
- styles.css: diseño responsive.
- engine.js: simulación y colisiones.
- game.js: Canvas, interacción, HUD, audio y récord.
- assets/: sprites, escenarios, tipografía y audio reutilizados del juego.
- tests/engine.test.js: pruebas de lógica (solo desarrollo, no es necesario subirlas).

## Pruebas

Para desarrolladores con Node.js: ejecutar `node tests/engine.test.js`.
Se verificaron velocidad, diferentes modelos, dirección, nitro, adelantamientos,
roces, monedas, escudo, choque y cierre/reapertura de carriles.
También se ejecutó `node tests/ui-smoke.test.cjs` con un DOM simulado para
comprobar el menú, entradas, pausa y reinicio del estado.
La comprobación visual y el funcionamiento en teléfonos físicos quedan
pendientes: el entorno de prueba no contaba con un navegador ejecutable.
Al publicar, probar en el navegador del teléfono: menú, dirección y aceleración
simultáneas, nitro, pausa, sonido, reinicio y persistencia del récord.
