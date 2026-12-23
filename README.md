# La nube toca tierra

Juego de acción en pixel art 3D para el taller «Cultura Digital y Educación Ambiental Integral: desafíos de la materialidad de la inteligencia artificial».

Vera o Teo recorren tres encuentros, juntan gente, desarman mitos y derriten a cinco magnates con preguntas. Los magnates son caricaturas ficticias: lo que dicen es parte del juego y no son citas de nadie.

## Jugar

Alcanza con abrir `index.html` en un navegador. No necesita servidor ni conexión, salvo para los enlaces a los recursos.

## Editar

| Archivo | Contenido |
| --- | --- |
| `datos.js` | Consignas, preguntas, mitos y personajes |
| `arte.js` | Dibujos en píxeles |
| `mundo.js` | Escenario, luces y cámara |
| `juego.js` | Reglas, controles e interfaz |
| `plantilla.html` | Página y estilos |

`index.html` se genera a partir de esos archivos. Después de un cambio:

```bash
npm install
```

```bash
python3 armar.py node_modules
```

## Componentes de terceros

[Three.js](https://threejs.org) (MIT), [Jersey 15](https://fonts.google.com/specimen/Jersey+15) y [Atkinson Hyperlegible](https://fonts.google.com/specimen/Atkinson+Hyperlegible) (SIL OFL 1.1).
