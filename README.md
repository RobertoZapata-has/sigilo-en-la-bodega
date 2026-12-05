# Sigilo en la bodega

Puzzle de sigilo por turnos, al estilo de Lara Croft GO / Hitman GO.
**Mendoza, 1974.** La noche antes de la Fiesta de la Vendimia, la banda del Zorro Funes roba la corona de la Reina. Elegís con quién la seguís: Pedro, el baquiano, o Clara, su sobrina cosechadora.

**Jugar:** https://robertozapata-has.github.io/sigilo-en-la-bodega/
Se puede instalar en el celular con el botón **Instalar** y después se juega sin internet.

## Capítulos

| # | Capítulo | Niveles | Mecánica nueva |
|---|----------|---------|----------------|
| 1 | La finca | El tapial · Por la espalda · La ronda · La acequia · El patio de la bodega · La bodega | vigías, serenos con ronda, barricas que tapan la vista |
| 2 | El Trasandino | La boletería · El andén · Las vías · Dentro del vagón · El techo del tren · El puente del río | guarda que gira, máquinas que pasan por las vías, puertas que se abren y se cierran, techos de los coches |
| 3 | La playa de camiones | La báscula · Cajones · Los perros · Una piedra · Faros · El galpón de la cooperativa | capataz con farol, cajones que se empujan, perros con cadena, piedras para distraer, faros de camión |
| 4 | La Vía Blanca | La calle San Martín · Reflectores · El carro alegórico · La plaza Independencia · Entre carros · La reina del carro | el público que esconde, torres con reflector que giran, carros alegóricos que te llevan (botón Quedarse) |
| 5 | El Teatro Griego | Los portones del Parque · Las graderías · El tablero de luces · Detrás del escenario · El rehén · El Zorro Funes | graderías (desde otra altura no te ven), palanca que apaga los reflectores, rehén para soltar y el Zorro, que solo se deja agarrar por la espalda |

## Cómo está hecho

- `src/` código fuente: `page.html` (interfaz), `logic.js` (reglas y resolvedor), `levels.js` (niveles), `characters.js`, `decor.js`, `trasandino.js` (escenarios de los capítulos 2 a 5) y `game.js` (Three.js).
- `python3 tools/build.py` arma `docs/index.html`, que es lo que publica GitHub Pages.
- `node tools/lab.js` comprueba que todos los niveles tengan solución y muestra el mínimo de movidas.
- `node tools/search2.js tools/casos/c9.js` busca dónde poner a los guardias en un mapa.
- `assets/modelos/` tiene los modelos de Blender: personajes, escenario de la bodega, el kit del Trasandino (`trasandino/`) el de la playa de camiones (`playa/`) el de la finca (`finca/`), el de la Vía Blanca (`via/`) y el del Teatro Griego (`teatro/`), cada uno con su `.blend`.
- `python3 tools/pack_kit.py assets/modelos/via docs/via_model.js KIT_VIA` empaqueta un kit de Blender para el juego.
- `assets/lugares/` tiene las ilustraciones de cada lugar, hechas con Canva (las de los capítulos 3 a 5 que no son de Canva son capturas del juego con filtro de pintura).

Sin frameworks: Three.js r128 desde cdnjs y un solo HTML.
