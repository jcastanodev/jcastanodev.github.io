# Cómo agregar algo al collage

1. Guarda la imagen en esta carpeta (ideal: `.webp` o `.jpg`, unos 900 px de ancho).
2. Añade un bloque al **principio** de [`data/collage.json`](../../data/collage.json):

```json
{
  "imagen": "/assets/collage/mi-hallazgo.webp",
  "ancho": 900,
  "alto": 1200,
  "de": "visto",
  "titulo": { "es": "Título", "en": "Title" },
  "nota": { "es": "Por qué me pareció interesante.", "en": "Why I found it interesting." },
  "credito": "Nombre del autor",
  "enlaces": [
    { "url": "https://ejemplo.com/original", "texto": { "es": "Ver original →", "en": "See original →" } },
    { "url": "https://ejemplo.com/otro", "texto": "Otro enlace →" }
  ]
},
```

- `de`: `visto` (lo vi por ahí) o `nuestro`.
- Obligatorios: `imagen`, `de`, `titulo`. Lo demás es opcional.
- `ancho` y `alto` (los de la imagen) evitan que el mosaico salte al cargar.
- Un texto igual en los dos idiomas puede ir sin `es`/`en`: `"titulo": "Roomies"`.
- Si la imagen es de otra persona, pon `credito` y un enlace al original.
- `enlaces` acepta todos los que quieras.
- El collage muestra 10 piezas y "Ver más" trae de a 8.
