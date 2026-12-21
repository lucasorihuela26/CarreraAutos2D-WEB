# Full Throttle — Web Edition 2.0

Adaptación independiente del proyecto CarreraAutos2D (C++ y SFML), con HTML,
CSS, JavaScript y Canvas. Incluye cuatro modalidades: infinito, persecución
policial, carrera contra IA y combustible. La versión web no modifica el
proyecto original de Code::Blocks. El multijugador no se incluye por decisión
del autor.

## Cómo jugar

1. Descomprimir el ZIP y entrar a la carpeta Full_Throttle_Web_2.0.
2. Abrir index.html en el navegador.
3. Elegir modo de juego y vehículo, y presionar JUGAR.

No requiere Code::Blocks, SFML, Node.js ni instalar una aplicación. En celular
se recomienda usar la página publicada por HTTPS y jugar en horizontal.

| Acción | PC | Celular |
|---|---|---|
| Dirección | ← → / A y D | IZQ. / DER. |
| Acelerar | ↑ / W | ACEL. (mantener) |
| Frenar | ↓ / S | FRENO (mantener) |
| Nitro | Espacio (mantener) | NITRO (mantener) |
| Pausa | P o Escape | Pausa |
| Jugar de nuevo | R al finalizar | Volver a jugar |

El auto conserva su velocidad al soltar el acelerador. Se pueden combinar
dirección, pedales y nitro. El sonido comienza al interactuar con la página.
Al salir del foco, la carrera se pausa.

## Modos

- Infinito: sobrevivir al tráfico y superar el récord de puntos.
- Persecución policial: escapar durante 5 km, evitando el peligro de captura
  y las púas. Los patrulleros se acercan, pueden ser golpeados, tienen
  resistencia y reciben refuerzos en 1,5 y 3,5 km.
- Carrera contra IA: competir por llegar primero a la meta de 5 km. La IA
  elige un vehículo distinto al jugador y al rival anterior, busca espacio
  entre el tráfico y ajusta su velocidad. Los choques restan velocidad sin
  eliminar al jugador.
- Combustible: recorrer la mayor distancia. La velocidad y el nitro afectan
  al consumo, los bidones recargan 25 puntos porcentuales y el motor pierde
  velocidad al agotarse el tanque.

Se conservan las mecánicas comunes de tráfico variado, nitro, monedas,
roces, escudo, estrechamiento de carriles y escenarios. Se reutilizan los
sprites y sonidos originales; policía y rival tienen música propia.
Combustible utiliza la música de infinito (igual recurso disponible).
Cada modo guarda su mejor marca por separado en el navegador: puntos,
mejor tiempo de escape, mejor tiempo de victoria y distancia recorrida.
El récord previo de infinito es compatible con esta actualización.

## Actualizar la página existente en GitHub

1. Entrar al repositorio CarreraAutos2D-WEB.
2. Descomprimir el ZIP. Entrar en la carpeta Full_Throttle_Web_2.0.
3. Subir los archivos index.html, styles.css, engine.js y game.js, la carpeta
   assets completa y README.md, reemplazando los archivos anteriores. Subir
   el contenido de la carpeta, no la carpeta contenedora como subdirectorio.
   La carpeta tests es opcional.
4. Confirmar los cambios en la rama main (Commit changes).
5. Esperar a que el despliegue de GitHub Pages termine. Abrir el mismo enlace:
   https://lucasorihuela26.github.io/CarreraAutos2D-WEB/
   Si aparece el menú anterior, recargar sin caché o probar en una pestaña
   privada. No hace falta recrear el repositorio ni cambiar la URL.

Archivos nuevos dentro de assets:
- imagenes/patrullero.png e imagenes/bidon.png
- musica/policia.mp3 y musica/rival.mp3
- sonidos/alerta_fuel.wav, recarga_fuel.wav, sirena.wav y explosion.wav

## Pruebas realizadas

Ejecutar, si se dispone de Node.js (no requerido para jugar):
- node tests/engine.test.js
- node tests/modes.test.js
- node tests/ui-smoke.test.cjs

Se comprobaron las mecánicas compartidas, consumo de combustible y recarga,
pérdida de velocidad y final por combustible, refuerzos, choques,
captura y escape, IA, rotación de vehículo, colisiones no eliminatorias,
meta, victoria y derrota. Se probaron también selección de modos, HUD,
resultados y persistencia de marcas mediante DOM simulado.

Las pruebas no sustituyen una prueba visual y táctil real. El navegador
ejecutable del entorno no estaba disponible; verificar los cuatro modos
en PC y celular después de actualizar GitHub. Esta adaptación implementa
las mecánicas principales y no es una copia exacta de todas las físicas
y efectos del juego C++.
