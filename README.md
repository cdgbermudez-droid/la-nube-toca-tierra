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
| `fotos.json` | Fotos, créditos y parada de cada una |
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

## Fotografías

De Wikimedia Commons, reducidas de tamaño. Cada una conserva su licencia.

- [Piletas de evaporación de litio en el Salar de Atacama, vistas desde un satélite](https://commons.wikimedia.org/wiki/File:Salar_de_Atacama_-_Chile.jpg): Unión Europea, imágenes Copernicus Sentinel-2 · atribución
- [Bandejas de empalme de fibra óptica](https://commons.wikimedia.org/wiki/File:Fujikura_optic_fiber_at_Science_Museum.jpg): Syced · CC0
- [Monitores y computadoras en desuso apilados](https://commons.wikimedia.org/wiki/File:Ewaste-pile.jpg): AvWijk · dominio público
- [Racks de servidores en un centro de datos](https://commons.wikimedia.org/wiki/File:Datacenter_Server_Racks_(22370909788).jpg): Carl Lender · CC BY 2.0
- [Mapa mundial de los cables submarinos de telecomunicaciones](https://commons.wikimedia.org/wiki/File:Submarine_cable_map_umap.png): Greg Mahlknecht (datos) y colaboradores de OpenStreetMap · CC BY-SA 2.0
- [Salinas Grandes, entre Jujuy y Salta](https://commons.wikimedia.org/wiki/File:Salinas_Grandes_(Jujuy_and_Salta)_02.jpg): Bernard Gagnon · CC BY-SA 4.0
- [Celdas de batería de ion de litio](https://commons.wikimedia.org/wiki/File:18650_and_21700_lithium_ion_battery_cell.jpg): Sevenethics · CC0
