# Reglas del proyecto

## Commits

- Tras terminar cada unidad de trabajo (feature, fix, refactor, docs, style, chore), hacer commit de inmediato, sin esperar a que el usuario lo pida.
- Un commit por cambio lógico. No mezclar cambios no relacionados en el mismo commit; agregar archivos por nombre, no con `git add -A`.
- Formato Conventional Commits: `tipo: descripción corta en imperativo` (`feat`, `fix`, `refactor`, `docs`, `style`, `chore`). Asunto de 50 caracteres o menos, en inglés. Cuerpo solo si el porqué no es obvio.
- No hacer `push` ni reescribir historial (amend, rebase, force) sin que el usuario lo pida.
- Si el árbol de trabajo tiene cambios previos ajenos a la tarea, no incluirlos en el commit.

## Orquestar con DeepSeek

- Antes de encargar o corregir trabajo de un DeepSeek (opencode), leer `docs/orquestar-deepseek.md`: cómo cortar la tarea, plantilla del encargo y cuándo abrir una sesión nueva.

## Boquerón (`features/boqueron/`)

- Las capturas se toman con `features/boqueron/herramientas/captura.mjs`, todas las vistas en una sola llamada (sección "Capturas" del README).

- Todo cambio en esta feature se agrega a las notas de la versión (`features/boqueron/notas/versiones.js`), con capturas de lo que se ve.
- La versión cambia en cada publicación a `master`. Antes de publicar (merge o push a `master`), comprobar que la versión es mayor que la publicada y que `fecha` es la de esta publicación.
- Los pasos están en "Versiones y notas" de `features/boqueron/README.md`. Leerlos antes de tocar la feature.
