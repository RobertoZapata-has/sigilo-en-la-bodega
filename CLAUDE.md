# Sigilo en la bodega

Juego de puzzle por turnos estilo Lara Croft GO / Hitman GO / Deus Ex GO, hecho por Rober (Mendoza, Argentina).
Se habla en español rioplatense. Rober no es programador profesional: explicale los pasos con palabras simples y avisale qué tiene que hacer él con sus manos (por ejemplo, en Blender o en Mixamo).

## La historia

Mendoza, 1974. La noche antes de la Fiesta de la Vendimia, la banda del Zorro Funes roba la corona de la Reina.
El jugador elige con quién va esa noche:

- **Pedro** (nuevo aspecto desde el 24/10/2026): explorador de unos 50 años. Pelo corto canoso peinado hacia atrás, barba corta canosa, campera de lona verde oliva abierta con cuatro bolsillos, remera azul marino, jean con botamanga doblada, borcegos marrones y mochila de lona verde con correas de cuero y aislante enrollado arriba. Color identificador: verde oliva (#8fa04f). (Antes era un viñatero con boina y bigote; esas referencias viejas siguen en `assets/referencias/` y en la página de prompts.)
- **Clara**: su sobrina, cosechadora de unos 22 años. Pañuelo azul petróleo en la cabeza, trenza oscura, camisa clara, overol azul petróleo, tacho de cosecha. Color identificador: azul petróleo (#4f9fc0).

La banda (todos en bordó):
- **Vigía**: poncho bordó y gorro de lana, se queda quieto mirando en una dirección.
- **Sereno**: saco bordó largo, gorra y farol de kerosene encendido; hace una ronda fija.
- **Zorro Funes**: el jefe. Aparece al lado de la salida en los finales de capítulo y es enemigo en el nivel 30 (solo se lo agarra por la espalda).

Capítulos: 1 La finca (hecho), 2 El Trasandino (hecho), 3 La playa de camiones (hecho), 4 La Vía Blanca (hecho), 5 El Teatro Griego (hecho). El juego está completo: 30 niveles.

## Reglas del juego (src/logic.js)

- El tablero es un grafo de puntos unidos por caminos. Por turno el jugador se mueve un punto; después actúan los enemigos.
- Cada enemigo "mira" un punto vecino (flecha roja). Si el jugador termina ahí, pierde.
- Si el jugador entra al punto de un enemigo por detrás o de costado, lo saca del tablero. Si entra de frente, pierde.
- El sereno avanza un paso por turno por su ruta (ida y vuelta, o en loop).
- `solve()` es un resolvedor por búsqueda en anchura: verifica que cada nivel tenga solución y da el mínimo de movidas. Usalo SIEMPRE al crear o cambiar niveles (`node tools/lab.js` muestra mínimo y movidas mortales; `tools/search.js` busca configuraciones de enemigos).

## Archivos

- `src/page.html`: HTML y CSS de la página, con marcadores `/*__LOGIC__*/`, `/*__LEVELS__*/`, `/*__GAME__*/`.
- `src/logic.js`: reglas y resolvedor (sin gráficos; también corre en Node).
- `src/levels.js`: niveles. El mapa es texto: posiciones pares = puntos (`o`, `S` inicio, `G` salida), `-` y `|` = caminos. Campos extra: `theme`, `pad` (borde en casilleros), `heights` (altura de un punto, ej. la pasarela), `chapter`, `zones` (tramos de cámara) y `finale` (dónde está el Zorro junto a la corona).
- `src/characters.js`: personajes. Muñecos articulados hechos en código (Pedro, Clara, vigía, sereno) con modos `idle`, `walk`, `push`, `surprised`, `cheer`, `down`. Si se carga un modelo GLB (`CHARS.loadModel`), lo usa en vez del muñeco: si el modelo trae un clip con el nombre del modo (`walk`, `idle`, `surprised`, `push`, `cheer`) lo reproduce; si no, cae en `walk`/`idle` y mueve el cuerpo por código. `surprised` y `push` se reproducen una vez y quedan en la pose final.
- `src/decor.js`: escenarios hechos en código (bloque de piedra, galpón, barricas, piletas con pasarela, viñedos, faroles).
- `src/entorno.js`: suelo, cielo, sierras y todo lo que rodea al tablero (`ENTORNO`).
- `src/game.js`: escena Three.js r128, cámara ortográfica isométrica, animaciones, controles, pantalla de elección de personaje.
- `tools/build.py`: arma `docs/index.html` y `docs/sw.js` (correr después de cada cambio). `docs/` es lo que publica GitHub Pages.
- `tools/glb_a_js.py`: convierte un `.glb` en `dist/pedro_model.js` (la página publicada en claude.ai no sirve archivos .glb, pero sí .js).
- `tools/fixrig.py`: script (Playwright + Three.js) que unió los 3 FBX de Mixamo en un GLB y corrigió los pesos de las piernas.
- `docs/`: la versión publicada (index.html, modelos `*_model.js`, `trasandino_model.js`, `lugares/*.jpg`, `manifest.json`, `sw.js`, `icons/`).
- `src/trasandino.js`: escenarios del capítulo 2 con el kit de Blender (`TREN.build(scene, ...)`, escenas boleteria, anden, vias, vagon, techo, puente).
- `assets/prompts_gemini.html`: página de prompts para Gemini con botón de copiar (a Rober le sirve más eso que bloques de código en el chat).
- `assets/referencias/`: imágenes de Gemini (Pedro de frente, giro, retratos, en el tablero, hoja de estilo, escenario de la bodega).
- `assets/modelos/`: `pedro_explorador.glb` (el Pedro actual, hecho en Blender) y, como historial, el Pedro viejo: modelo de Meshy, OBJ con textura, FBX de Mixamo y su GLB animado.

Librerías: Three.js r128 desde cdnjs; GLTFLoader y SkeletonUtils desde cdn.jsdelivr.net/npm/three@0.128.0/examples/js/.
Sin frameworks ni build complejo, a propósito.

## Pedro en 3D (hecho en Blender)

Camino: Gemini (frente y espalda en pose A, sin accesorios) → Hunyuan3D (imagen a 3D, malla sin color) → Blender.
En Blender (archivo `explorador.blend`, en `Documentos/3D Objects/explorador` de Rober):
- Malla escalada a 1,80 m, limpia y pintada proyectando las imágenes de frente y espalda (textura horneada).
- Esqueleto propio de 21 huesos (root, hips, spine, chest, neck, head; shoulder/upper_arm/forearm/hand y thigh/shin/foot/toe .L/.R) con pesos automáticos.
- Mochila aparte (también de Hunyuan3D), pintada proyectando su imagen y pegada al hueso `chest`.
- Clips hechos a mano: `idle`, `walk` (en el lugar), `surprised`, `push`, `cheer` y `wave` (saludo, no se usa todavía).
- Para el juego se exporta una versión liviana: ~8.000 triángulos el cuerpo + 2.200 la mochila, texturas JPG de 1024. Archivo: `assets/modelos/pedro_explorador.glb` → `dist/pedro_model.js`.
- Mira hacia +Z con los pies en Y=0; el juego lo escala a `MODEL_H`.

## Clara y la banda en 3D (hechos en Blender, 24/10/2026)

Mismo camino que Pedro, automatizado con `tools/pipe.py` (se ejecuta dentro de Blender con `exec(open(ruta).read())`): `importar`, `normalizar` (1,80 m, pies en 0, limpieza), `proyectar` (pinta con imágenes de frente y espalda y hornea la textura), `medir` + `esqueleto` (21 huesos ubicados según la forma del cuerpo, pesos automáticos), `animar` (clips), `enganchar` (objeto pegado a un hueso) y `exportar` (versión liviana para el juego).
Los .blend y las imágenes están en `Documentos/3D Objects/banda` de Rober.

- **Clara** (`assets/modelos/clara.glb` → `dist/clara_model.js`): idle, walk, surprised, push, cheer, down, wave. Tacho de cosecha colgado de la cadera izquierda (hueso `hips`).
- **Vigía** (`vigia.glb` → `dist/vigia_model.js`): idle (mira a los costados), walk, surprised, push, down. Hunyuan3D le dio la espalda negra; se repintó con la imagen de espalda.
- **Sereno** (`sereno.glb` → `dist/sereno_model.js`): idle, walk, surprised, push, down. Farol en la mano derecha (objeto `Farol`, hueso `hand.R`); el juego le pone una luz cálida y brillo al vidrio (characters.js, `buildModel`).
- **Zorro Funes** (`zorro.glb`) y **la corona** (`corona.glb`): listos pero todavía no se usan en el juego (no hay nivel con el Zorro).
- Cuando un modelo termina de cargar, `CHARS.onModel` (game.js) reemplaza al muñeco de bloques: el jugador, las figuras de la pantalla de elección y los guardias en el tablero.
- Los muñecos de bloques siguen como respaldo si un modelo no carga.

## Cámara estilo Lara Croft GO y pantalla acostada (25/10/2026)

Rober juega con el celular acostado. Primero se probó una cámara que saltaba por tramos; después, mirando un video de Lara Croft GO, pidió la cámara más baja y cerca. Quedó así:
- Cámara ortográfica baja (`CAM_EL` ≈ 31°) y con el tablero en diagonal (`CAM_AZ` = 45°).
- Sigue al jugador en cada movida (`followRect`): encuadra al jugador, sus vecinos y los guardias que lo pueden atrapar (`threatPoints`: los que están o miran a 1 casillero y los serenos que llegan en 3 pasos). Nunca muestra menos de `VIEW_H` de alto y no se pasa del borde de la maqueta.
- Al empezar un nivel se ve el mapa entero ~2 s y después se acerca. Botón "Ver mapa" / "Acercar" (tecla M).
- `zones` con nombre (solo la bodega: El galpón, Las piletas, La salida por la viña) ya no mueven la cámara: solo muestran el aviso con el nombre al entrar.
- Con la pantalla acostada (`orientation: landscape` y proporción ≥ 4:3) los botones van en una columna a la derecha y el título queda encima del tablero.
- Al final de la bodega, la corona gira sobre la salida y el Zorro Funes espera al lado; cuando ganás, se sorprende.
- Escenario en 3D (Gemini → Hunyuan3D → Blender), en `assets/modelos/escenario/` y empaquetado en `dist/escenario_model.js` (`window.PROPS_B64 = {nombre: base64}`):
  galpón, barrica, pileta, escalera, prensa y tramo de viña. `DECOR.loadProps` las carga; en `bodega()` cada pieza está en un "hueco" (`slot`) que muestra la versión de formas simples hasta que la pieza nueva carga (`applyProps`).
  La viña se arma repitiendo la pieza `vina` con instancias a lo largo de cada hilera. La pila de barricas se arma con 6 barricas (la pieza `pila.glb` de Hunyuan3D salió con la textura rota y no se usa). La pasarela de las piletas sigue hecha en código.
  Prompts de las piezas que faltan: página "Piezas 3D de la bodega" (portón, carreta, cajón, farol de poste, árbol seco, jarilla, tanque de agua).

## Campaña de 30 niveles (diseño acordado el 25/10/2026)

El diseño completo está en el doc "Sigilo en la bodega — Diseño de la campaña" (claude.ai/artifact/WYqQoznNhtx4Ns6Wh5N2C4): 5 capítulos de 6 niveles (La finca, El andén del Trasandino, La playa de camiones, La Vía Blanca, El Teatro Griego), una mecánica nueva por capítulo, cada nivel era una isla-maqueta flotando sobre Mendoza (desde el 27/12/2026 ya no flota: ver "Entorno completo").
Decisiones: en el final del capítulo 4 el Zorro se lleva como rehén al personaje que no elegiste; las viñetas de historia van con texto puesto por el juego (las imágenes de Gemini sin texto); los guardias noqueados quedan atados al costado.

Capítulo 1 (hecho el 25/10/2026):
- Niveles 1 a 5 con `theme: 'finca'`: `DECOR.finca` decora solo (hileras de viña en todo lo libre, faroles, barricas, prensa, jarilla) y cada nivel puede tener un `extra` ('tapial', 'acequia', 'galpon').
- `sky` por nivel ('tarde', 'anochecer', 'noche'): cambia el cielo (CSS `.stage[data-sky]`) y las luces. El capítulo va del atardecer (1-3) al anochecer (4-5) y la noche (6, la bodega).
- Reglas nuevas en logic.js: vigía con `range` (ve en línea recta varios puntos; se dibuja con el modelo del sereno, que lleva farol) y puntos `b` en el mapa = barricas: ahí no te ven y la vista del vigía no pasa. `sight(lv, e)` da los puntos que ve cada guardia. Nivel 5 "El patio de la bodega" enseña esto (`tools/search_cover.js` buscó la configuración).
- Guardias noqueados: clip `tied` (sentado, en vigía y sereno); quedan en una esquina del punto donde cayeron (`tiedSpot`), con soga y, el sereno, con el farol apagado.
- Prompts de lo que falta del capítulo (tapial, álamo, parral, acequia, portón, carreta, cajón, farol, jarilla, fondo y 3 viñetas): claude.ai/artifact/3dy6zvAggtKuL39aRfzTUQ

## Capítulo 2 e interfaz nueva (1/11/2026, desde el chat de claude.ai)

Se hizo en paralelo a lo de arriba y se fusionó a mano el 1/11 (fusión de tres vías: lo de Claude Code + lo del chat). Si algo de lo anterior falta, revisar contra esta versión.
- **Nivel 7 "El andén"** (`theme: 'anden'`, capítulo 2 · El Trasandino): estación con alero, andén con línea amarilla, vías, dos vagones con escaleras y una locomotora a vapor con humo animado (`DECOR.anden`, devuelve `update` para el humo). Hecho en código, sin modelos de Blender todavía.
  Los techos de los vagones son puntos con altura (`heights`) y `climb: [0.5, 0.66]` hace que el personaje camine hasta la escalera y suba en vertical.
- **Mecánica nueva: el guarda que gira** (`turn: ['E','S','W','N']`, `ti`): un vigía que rota la mirada cada turno, después de tu movida. `nextFacing(lv, e)` da hacia dónde va a mirar; se dibuja con anillo y flecha rosados claros. Se ve con el muñeco de bloques `guarda` (gorra, saco bordó, banderín rojo) porque no tiene modelo: **falta hacerlo en Blender** con clips idle, surprised, push, down y tied.
- **Interfaz nueva** (page.html), estética de etiqueta de vino de noche: Bodoni Moda + Barlow Condensed; el tablero ocupa toda la pantalla; arriba la etiqueta del nivel (`#hud`) y el sello de lacre con las movidas; abajo una botonera redonda flotante (`#dock`, ahora con 5 botones: Deshacer, Reiniciar, Pista, Mapa, Ruta); consejos en una nota de papel; victoria con etiqueta "Cosecha 1974" y 1 a 3 racimos; derrota con un sello; niveles como horario de trenes ("Hoja de ruta"); elección de personaje con boletos de tren; cartel de capítulo (`#chapBox`) en los niveles que tienen `intro`.
  `rectFor` (game.js) deja libre el alto de `#hud` arriba y de la nota y `#dock` abajo. Con el celular acostado la botonera se achica y la nota va a la derecha (ya no hay columna lateral de botones).
- `levelLabel(i)` arma el rótulo "Capítulo 1 · 3 de 7 · Pedro". Los capítulos se escriben "Capítulo N · Nombre" y el cartel usa el nombre.

## Capítulo 2 completo, GitHub e instalación (8/11/2026)

- Repositorio: github.com/RobertoZapata-has/sigilo-en-la-bodega (rama main). Página: robertozapata-has.github.io/sigilo-en-la-bodega/ (GitHub Pages desde `main` /docs).
- **Kit del Trasandino hecho en Blender** con código (`assets/modelos/trasandino/`, `trasandino_kit.blend`): locomotora, coche, furgón, estación, tanque, señal, álamo verde y dorado, rocas, cerro nevado, puente de hierro, túnel, Puente del Inca. Empaquetado en `docs/trasandino_model.js` (`window.KIT_B64`); `TREN.loadKit` lo carga y cada pieza tiene un "hueco" con la versión de formas simples hasta que carga. Los colores de Blender se pasan a sRGB al cargar.
  Convención: los trenes van en X con la trompa a +X; los edificios miran a +Z; ruedas en Y=0 (el juego las sube a `RAIL_Y` = 0,19, así el techo de un coche queda a 1,18).
- **Seis niveles del capítulo 2** (7 a 12): La boletería (enseña al guarda que gira), El andén (bancos y valijas `b` tapan), Las vías, Dentro del vagón, El techo del tren (en Uspallata) y El puente del río (final con `outro`).
- **Reglas nuevas** en logic.js: `trains: [{y, x0, x1, every, phase, dir}]` (la máquina pasa cuando `(t+phase) % every == 0`; si estás en esa vía, perdés) y `doors: [{a, b, every, open, phase}]` (camino abierto cuando `(t+phase) % every < open`; la vista de los guardias tampoco pasa). `lv.period` entra en la clave del resolvedor. Ojo con la paridad: el tablero es bipartito, así que una puerta con `every: 2` puede quedar imposible de cruzar.
- `tools/search2.js` + `tools/casos/c7..c12.js`: búsqueda de guardias por nivel.
- Carteles en el tablero (`badge` en game.js): turnos que faltan para el tren (rojo cuando falta 1) y estado de las puertas.
- **Ilustraciones de Canva** (`assets/lugares/`, `docs/lugares/`): finca, viña, patio, bodega, estación, andén, vías, vagón, Uspallata, puente. Están en el diseño de Canva "Álbum ilustrado de Mendoza 1974" (páginas 9 a 18). Cada nivel tiene `art` y `place`: se ven en la postal al empezar (`#postal`), de fondo en el cartel de capítulo y en la hoja de ruta.
- Cielos nuevos `luna` y `alba`. Los guardas que giran usan el modelo del vigía.
- **PWA:** `manifest.json`, `sw.js` (red primero para la página, caché para lo demás), íconos en `docs/icons/` (sello de lacre con corona), botón "Instalar" en la elección de personaje y en la hoja de ruta (en iPhone muestra los pasos).

## Capítulo 3: La playa de camiones (8/11/2026)

- Niveles 13 a 18 (`theme: 'playa'`, escenas `bascula`, `cajones`, `perros`, `piedra`, `faros`, `galpon` en `TREN.build` → `buildPlaya`). Cielos: `dia` (nuevo), `tarde`, `anochecer`, `noche`. El 18 tiene `outro` y `outroTitle` (la nota del Zorro: la corona va en un carro de la Vía Blanca).
- **Reglas nuevas** en logic.js (todas entran en `keyOf` y en el resolvedor):
  - Capataz con farol: patrulla con `range: 2` (ve su próximo paso y el siguiente en línea recta).
  - `crates: [[x,y]]`: cajones que se empujan caminando hacia ellos (no pasan a la salida, a una barrica, a otro cajón, a una piedra ni a un guardia). Tapan la vista y los faros, y frenan a patrullas y perros.
  - Perros `{t:'dog', at, leash, smell}`: si estás a `smell` pasos o menos te siguen un paso por turno, sin alejarse más de `leash` de la cucha; si no, vuelven. No se los puede sacar del medio: entrar a su punto o que te alcancen = perdés.
  - `stones: [[x,y]]` (y `carry: n`): piedras para juntar. Acción `'T:x,y'` (tirar hasta `throwRange`, 3 por defecto, en línea recta): los vigías a 2 casilleros o menos del ruido se dan vuelta a mirarlo (los que giran no) y los perros a 3 o menos corren hacia la piedra. `actions(lv, s)` da todas las acciones posibles.
  - `lights: [{from, dir, len, every, on, phase}]`: faros que iluminan una fila; con `every` parpadean. Quedar en la luz = perdés. Un cajón o una barrica cortan el haz.
- Interfaz: botón **Piedra** en la botonera (tecla P) con contador; en modo tirar se marcan en dorado los puntos posibles. Carteles "APAGA/PRENDE" sobre los faros que parpadean. Los puntos rosados alrededor del perro son hasta dónde huele; los aros, hasta dónde llega la cadena.
- Kit de Blender `assets/modelos/playa/` (+ `playa_kit.blend`) empaquetado en `docs/playa_model.js` como `window.KIT_PLAYA`: camión (la pintura `sk_camion_pintura` se recolorea en el juego), cajón (el que se empuja), pila de cajones, báscula, galpón de la cooperativa, poste de luz, tambores, cucha, alambrado, tranquera, surtidor y el perro con patas, cabeza y cola sueltas (`CHARS.build('perro')` lo anima por código).
- Ilustraciones: báscula y cajones son de Canva (álbum, páginas 19 y 20). Se terminaron los créditos de Canva: perros, piedra, faros y galpón por ahora son capturas del propio juego con filtro de pintura; reemplazarlas cuando haya créditos.
- `tools/casos/c13..c18.js` y `tools/play.js`-style: `search2.js` ahora conoce perros, cajones, piedras y faros.

## Capítulo 4: La Vía Blanca y perro nuevo (29/11/2026)

- Niveles 19 a 24 (`theme: 'via'`, `sky: 'fiesta'`, escenas `sanmartin`, `reflectores`, `carro`, `plaza`, `entrecarros`, `reina` en `TREN.build` → `buildVia`). El 24 tiene `finale` (el Zorro al lado de la salida) y `outro` con `{otro}`: el juego pone el nombre del personaje que no elegiste (el rehén).
- **Reglas nuevas** en logic.js:
  - `tower: true` en un vigía (con `turn` y `range`): torre con reflector. No se la puede sacar ni pisar; se dibuja con la pieza `reflector` y un haz de luz que se estira hasta donde ve (`TREN.reflectorTower`, `setBeam`).
  - `floats: [{route, start, dir, loop, queen}]`: carros alegóricos que avanzan un punto por turno (ida y vuelta) y te llevan si estás arriba; arriba no te ven. Frenan si adelante hay otro carro, un guardia, un cajón o el jugador a pie. Los serenos esperan si un carro les tapa el paso. Estado `s.fl = [{ri, rdir}]`, `floatPos`, `onFloat`.
  - Acción `'W'` (quedarse quieto) solo arriba de un carro: botón **Quedarse**, barra espaciadora o tocar tu propio punto. El resolvedor la usa (`actions`).
- Los cubiertos `b` en la Vía Blanca son público (`TREN.crowdSpot`, pieza `gente`). Los policías de punta de calle son vigías con `range: 4` (se ven con el modelo del sereno).
- Kit de Blender `assets/modelos/via/` (+ `via_kit.blend`) empaquetado con `tools/pack_kit.py` en `docs/via_model.js` (`window.KIT_VIA`): carro, carro_reina, reflector, tres fachadas (a, b, c; miran a +Z), plátano, tribuna, fuente, farola, gente y valla. El personaje se para a `TREN.FLOAT_Y` = 0,34 sobre el carro.
- Cielo `fiesta` (page.html): noche con resplandor de ciudad, reflectores que barren el cielo y fuegos artificiales (pseudo-elementos de `.stage`).
- **Perro rehecho en Blender** (modificador Skin + Subsurf): cuerpo, panza y hocico claros, collar con chapita, orejas; patas, cabeza y cola sueltas para animar. `assets/modelos/playa/perro.glb` → `docs/playa_model.js`.
- Ilustraciones del capítulo 4: capturas del juego con filtro de pintura (no hay créditos de Canva).
- El nivel 22 tenía al capataz y a un vigía en el mismo punto al empezar: se corrigió el `start` de la ronda (7).

## Interfaz nueva "moderna y simple" (29/11/2026; el aspecto cambió el 27/12, ver "Carteles en relieve")

Rober dijo que la portada, la interfaz y las letras se veían "muy IA" y eligió el estilo moderno simple, tipo Lara Croft GO. Reemplaza a la etiqueta de vino del 1/11:
- Una sola familia tipográfica: **Archivo** (Google Fonts, con eje de ancho `wdth`; el logo usa 125 y peso 900). Nada de mayúsculas espaciadas ni filetes dorados.
- Colores planos en `:root` (page.html): `--ink` #1f1b33 (paneles), `--bone` #f4eee2 (texto y botones claros), `--malbec` #9b2546 (acción principal), `--gold` #f2b431 (pista, racimos), `--alert` #e5574a.
- **Portada** (`#picker`, se muestra siempre al abrir): logo "SIGILO / en la bodega" con la flecha roja de la mirada, Pedro y Clara en 3D (tocás uno para elegir), botón grande **Jugar/Seguir** (`#pkPlay`), "Elegir nivel" e "Instalar". Con el celular acostado, logo y botón a la izquierda y los personajes a la derecha.
- Arriba en el nivel: número del nivel en un cuadrado (`#lvBadge`), nombre, "Capítulo N: Nombre" (`levelLabel`), movidas con "mínimo N" y botón de menú (`#bLevels`, abre los niveles).
- Abajo: botones redondos sólidos solo con ícono (Deshacer, Reiniciar, Pista dorada, Mapa); Piedra y Quedarse son píldoras bordó con nombre.
- Niveles: un bloque por capítulo con su ilustración y una ficha por nivel con los racimos ganados (`grapesFor`).
- Victoria: "¡Perfecto!" o "¡Pasaste!", racimos, tus movidas y el mínimo. Derrota: pantalla bordó con el ojo.

## Capítulo 5: El Teatro Griego (29/11/2026)

- Niveles 25 a 30 (`theme: 'teatro'`, escenas `portones`, `graderias`, `luces`, `bastidores`, `rehen`, `zorro` en `TREN.build` → `buildTeatro`). Cielos `noche`, `luna` y `alba` (el final, al amanecer). El 25 tiene `intro` y el 30 `outro`; el último botón dice "Fin · volver a la portada".
- Los textos (`intro`, `tip`, `outro`) aceptan `{otro}` (el personaje que no elegiste, el rehén) y `{yo}`; los reemplaza `story()` en game.js.
- **Reglas nuevas** en logic.js:
  - **Alturas**: un vigía no ve puntos de otra altura (`heights`; `heightOf`). Las filas de las graderías son escalones (`tierRows({fila: altura}, ancho)` en levels.js). Afecta también la bodega y el techo del tren, pero sus mínimos no cambiaron. Con `theme: 'teatro'` los caminos se dibujan arriba de cada escalón y `buildTeatro` pone escaleras entre filas; `climb: [0, 1]` hace que suban en diagonal.
  - **Tablero de luces**: `switch: [x, y]`; pisarlo cambia `s.dark`. Los reflectores con `power: true` y los faros (`lights`) con `power: true` no ven ni iluminan cuando está apagado. La palanca (`tablero_palanca` del kit) baja y sube; sobre el punto hay un cartel con un foquito.
  - **Rehén**: `hostage: [x, y]`; pasar por ahí lo suelta (`s.freed`). Sin soltarlo, la salida no cuenta (`goalOK`). En el tablero es el otro personaje atado a un poste; al soltarlo festeja al costado.
  - **El Zorro**: patrulla con `zorro: true`. Solo se lo saca entrando desde el punto que tiene detrás (`behindOf`); de costado o de frente, perdés. Con el Zorro en el nivel, también hay que sacarlo para ganar.
- Kit de Blender `assets/modelos/teatro/` (+ `teatro_kit.blend`) en `docs/teatro_model.js` (`window.KIT_TEATRO`): portón del Parque, columna, escenario (muro con telón), tablero de luces (con `tablero_palanca` aparte), camioneta del Zorro (F-100 bordó, trompa a +X), pino, Cerro de la Gloria y poste del rehén. Los reflectores, farolas y cajones vienen de los kits de la Vía Blanca y de la playa.
- Escondites `b` en el teatro: bancos y valijas (estilo `tren` de `DECOR.coverSpot`).
- Casos de búsqueda: `tools/casos/c25..c30.js`. `search2.js` ahora descarta guardias en el mismo punto y conoce `zorro` y `power`.
- Ilustraciones del capítulo 5: capturas del juego con filtro de pintura.

## Página de inicio y kit de la finca (5/12/2026)

- **Página de inicio** (`index.html` en la raíz del repo; antes solo redirigía a `docs/`): cuenta la historia, muestra a Pedro, Clara y la banda (`inicio/*.webp`, renders de los modelos del juego), los 5 capítulos con su ilustración, cómo se juega y botones **Jugar** que llevan a `docs/`. Misma identidad que el juego (Archivo, colores planos). La portada del juego tiene el enlace "La historia" (`#pkStory`, va a `../`).
- **Kit de la finca hecho en Blender** (`assets/modelos/finca/` + `finca_kit.blend`, empaquetado en `docs/finca_model.js` como `window.KIT_FINCA`): tapial de adobe con tejas y pilares, bodega con frontón escalonado y portón en arco (letrero "BODEGA"), casa de la finca con galería y parral, molino de viento con tanque australiano, tramo de acequia con piedra bola y puentecito de tablones.
  `DECOR.finca` y `DECOR.bodega` los usan con `TREN.piece` (ahora exportado); la versión de formas simples queda mientras carga. La bodega reemplaza al galpón de Hunyuan3D en el nivel 6 y en el patio (nivel 5). Los niveles con acequia llevan el molino y los demás (menos el del tapial) la casa en un rincón libre del fondo.
- `tools/kit_base.py`: utilidades de Blender para armar kits (se corre en Blender con `exec(open(ruta).read())`). Ojo: al exportar con un "Cube" en la escena "Scene", el GLB salía con dos escenas y la de por defecto era la del cubo; se corrigió dejando solo la escena `SigiloKit`.

## Personajes rehechos con MPFB y perro nuevo (19/12/2026)

- Rober pidió personajes más lindos usando **MPFB** (MakeHuman para Blender, ya instalado en su Blender 5.2). Vio la prueba de Pedro y eligió seguir con MPFB para los cinco aunque la cara sea más realista que la de los modelos de Hunyuan.
- Archivos de trabajo en `C:\Users\User\3D Objects\banda\mpfb\`: `pedro_mpfb.blend`, `clara_mpfb.blend`, `vigia_mpfb.blend`, `sereno_mpfb.blend`, `zorro_mpfb.blend`, `perro_nuevo.blend`, y las herramientas `mpfb_lib.py` (personajes) y `perro_nuevo.py` (perro). Se usan en Blender con `exec(open(ruta, encoding="utf-8").read())`. Importante: el MCP de Blender no guarda variables entre llamadas, así que hay que volver a cargar la librería en cada llamada.
- Cómo se arma cada uno (`mpfb_lib.py`):
  1. `crear()`: humano MPFB (sexo, edad, peso, etc.), cabeza un poco más grande, rig `game_engine`, piel MAKESKIN, ojos low-poly, cejas, pelo y ropa del catálogo de MakeHuman.
  2. `tenir()`: recolorea la textura de la ropa (por color, por función como `azulado`, o por zona de la textura).
  3. `armar()`: copia las piezas con las máscaras aplicadas, endereza los antebrazos (MPFB los trae doblados), achica cada pieza (el cuerpo a ~7.000 triángulos), junta todo en `Nombre_juego` a 1,80 m, agranda la cabeza ×1,25 y las manos ×1,12 (`cabezon`), pasa los pesos de los 53 huesos de MPFB a los 21 del juego (`MAPA`) y arma el `Rig` de siempre, con los mismos clips (`animar` de `pipe.py` + `tied.py`).
  4. Piezas hechas con código: `panuelo()` (pañuelo de Clara, gorro del vigía), `gorro()` con pompón, `poncho()` (tela que cae sobre los hombros siguiendo el cuerpo, con rayas), `angostar()` (la pollera larga del sereno se angosta y pasa por faldón de sobretodo).
  5. `exportar_juego()`: texturas de ropa a 512, piel a 1024, GLB a `banda\mpfb\nombre.glb`.
- Qué lleva cada uno: **Pedro** `male_casualsuit05` (campera teñida caqui), `toigo_ankle_boots_male`, pelo `short02` y barba `wdg_scruffy_beard` canosos, cejas `eyebrow009`, mochila vieja de `explorador.blend` en el hueso `chest`. **Clara** `male_worksuit01` (overol), `toigo_flats`, trenza `braid01`, pañuelo petróleo hecho con código, tacho de `clara.blend` en `hips`. **Vigía** `male_casualsuit03` gris y pantalón oscuro, `shoes03`, bigote `rehmanpolanski_moustache_viking`, gorro con pompón y poncho bordó con rayas hechos con código. **Sereno** viejo, `male_elegantsuit01` y `toigo_long_full_skirt` teñidos bordó (sobretodo), gorra `jujube_newsboy_cap`, bigote y barba canosos, farol de `sereno.blend` en `hand.R` (sigue llamándose `Farol`, el juego lo busca por nombre). **Zorro** `toigo_male_suit_3` con saco bordó, camisa y corbata negras, pelo `short04` engominado, bigote.
- Para el juego los GLB se achican con gltf-transform (`webp` para texturas y `quantize` para la malla; three r128 lo soporta) antes de pasarlos a `docs/*_model.js`: cada uno queda en ~0,9-1,6 MB. En `assets/modelos/` quedan los GLB de Blender sin achicar; los de Hunyuan quedaron en `assets/modelos/viejos/`.
- **Perro nuevo** (`perro_nuevo.py`): hecho con tubos y esferas suavizados, mismas piezas y pivotes que antes (`perro_cuerpo`, `perro_collar`, `perro_cabeza`, `perro_cola`, `perro_pata_dd/di/td/ti`), con hocico y panza claros, montura oscura en el lomo, orejas caídas, ojos con brillo, collar con chapita y lengüita. `assets/modelos/playa/perro.glb` → clave `perro` de `docs/playa_model.js`. Ojo: `playa_kit.blend` todavía tiene el perro viejo; el nuevo está en `banda\mpfb\perro_nuevo.blend`.
- Retratos de la página de inicio (`inicio/*.webp`) rehechos con los modelos nuevos.
- La versión de `docs/sw.js` la pone `tools/build.py`.

## Entorno completo, cámara a lo largo y anfiteatro (27/12/2026)

Rober dijo que le molestaba "que sea una plataforma que vuela en la pantalla", que se jugara a lo largo de la pantalla y que el último capítulo se viera como el anfiteatro. Se hizo todo desde el chat, sin la PC, partiendo de la versión de GitHub.
- **`src/entorno.js` (`ENTORNO`)**: reemplaza al bloque de piedra. `build` arma suelo que sigue hasta salirse de la pantalla (textura dibujada en canvas + colores por vértice), un telón pintado en canvas (cielo, sol o luna, estrellas, cordillera facetada, bruma) paralelo a la pantalla, matas de pasto y piedras. `decorar` pone lo propio de cada capítulo: viñedos y álamos (finca), postes y cerros (tren), alambrado y camiones (playa), manzanas enteras (Vía Blanca), pinos (Parque). `ajustes` define distancias y piso. El grupo está girado como la cámara y se rearma si se gira el celular (`buildEntorno` en game.js). Nada debe terminar en un borde a la vista: calles, vías, andenes, tapial y acequia llegan a ±`ENTORNO.FAR`.
- **Anfiteatro** (`ENTORNO.anfiteatro`): graderías en semicírculo (tramo recto + arcos), pasillos con escalones y luces, cerro con pinos y torres de luz, como el Teatro Griego Frank Romero Day. En el nivel 26 las filas del juego son las primeras de la gradería (`primeras`). El telón de fondo del kit ya no se usa porque las tapaba.
- **Cámara**: acostado, `AZ_WIDE` = 0,33 (casi de frente): el nivel entero entra en la pantalla y la cámara queda quieta (`nodesRect`, `MAX_H`, `VISTA_H`); parado, sigue en diagonal y acompaña al jugador. El botón Mapa solo aparece si hace falta (y en el Teatro, para ver el anfiteatro entero).
- **Controles acostado**: botones en columna a la derecha; Piedra y Quedarse muestran el nombre solo cuando se pueden usar. El toque elige el punto más cercano al dedo.
- **Colores**: las texturas de los GLB se dibujaban dos veces más oscuras (el juego no convierte la salida a sRGB). Ahora se cargan con `map.encoding = LinearEncoding` en characters.js, decor.js y trasandino.js. No sacarlo.
- Personajes 28% más grandes (`FIG` = 1,56). Lo que va delante de la última fila se corre solo hacia adelante (`add` en `TREN.build`) para no tapar puntos.
- **Público nuevo** de la Vía Blanca (`assets/modelos/entorno/gente*.glb`): poses quietas sacadas de los personajes, con ropa de colores, una sola malla por grupo. `vina_lejos.glb` es la viña liviana para lo lejano. Kit: `python3 tools/pack_kit.py assets/modelos/entorno docs/entorno_model.js KIT_ENTORNO`. La pieza `vina.glb` bajó de 3.000 a 1.690 triángulos.
- `TREN.scatter(nombre, lista)`: muchas copias de una pieza en una tanda de dibujo. Usarla para todo lo que se repite.
- Memoria y fluidez: `disposeGroup` suelta texturas y materiales del nivel anterior y `CHARS.release` las texturas de huesos (antes se acumulaban ~40 por nivel); `cuidarFluidez` baja la definición si el celular no llega.
- Ilustraciones de los niveles 15 a 30 rehechas con capturas nuevas y filtro de pintura.
- Prueba: se jugaron los 30 niveles tocando la pantalla con la solución del resolvedor, acostado y parado.

## Carteles en relieve, soga a medida y racimos (27/12/2026)

Rober pidió que los carteles y botones tuvieran relieve 3D "como el ludo", racimos más realistas al ganar, y avisó que la soga quedaba afuera del cuerpo y que Pedro se veía más chico. Reemplaza al aspecto plano del 29/11 (la tipografía Archivo y la ubicación de las cosas siguen igual).
- **Interfaz** (page.html, sección "relieve 3D"): los mismos materiales del Ludo Cuyano. Madera (`docs/ui/madera.jpg`) para carteles y botones, marco de oro (`--oro`, va en el borde con `border-box`) y malbec lustrado para la acción principal. Título y movidas son cartelitos; ganar, perder, capítulo y postal son carteles con marco. Los cartelitos del tablero (`badge` en game.js) son medallones con aro de oro.
- **Racimos**: `docs/ui/racimo.webp` y `racimo-chico.webp`, hechos en Blender con `tools/racimo.py` (corre sin abrir Blender: `pip install bpy`). El que no ganaste es el mismo racimo como hueco oscuro.
- **Altura de los personajes**: se mide por la altura de la cabeza (`HEAD_H` en characters.js, hueso `head`), no por la caja del modelo: la mochila agrandaba la caja y Pedro salía un 25% más chico.
- **Soga** (`CHARS.rope`): se calcula cortando el cuerpo a la altura del pecho y siguiendo ese contorno; cuelga del hueso `chest`. Hay una por personaje y pose (`tied` sentado, `idle` para el rehén con el poste). El Zorro ahora también queda sentado y atado.
- `tiedSpot`: busca una esquina sin faroles, barricas ni arbustos (`userData.obst`), fuera del agua en la acequia y a lo largo del escalón en las graderías.
- `vigia.glb`: había 40 puntos del poncho sin hueso (`neutral_bone`) que se estiraban como palitos al atarlo, y la camisa atravesaba el poncho. Corregido en `assets/modelos/` y en `docs/`; si se vuelve a exportar desde `vigia_mpfb.blend`, hay que revisar los pesos del cuello del poncho.

## Ideas pendientes

- Pantallas de capítulo con las imágenes de Gemini de fondo.
- Modelo propio del guarda en Blender (hoy usa el del vigía). Se puede hacer con `mpfb_lib.py` como los demás.
- Ilustraciones de Canva para los capítulos 3 a 5 (hoy son capturas con filtro).
