# Orquestar trabajadores DeepSeek

Para el Claude que reparte trabajo a DeepSeek (`opencode2`, `opencode-go/deepseek-v4.1-flash`) con Orca. Los comandos están en la skill `orchestration`; aquí va cómo repartir para que termine rápido y bien.

## Por qué tarda

Medido el 30 de diciembre de 2026 en 10 sesiones de Boquerón: cerca del 80 % del tiempo fue el modelo generando o por empezar a responder, y el 77 % de lo generado fue razonamiento. El disco, git y Windows no pesan. Un encargo pequeño y cerrado tardó unos 30 s; los grandes, de 25 a 50 minutos, con contextos de 300 a 500 mil tokens. Con más de 300 mil, la generación de un paso dura casi cinco veces lo que dura al empezar (4,8 s contra 1,0 s de mediana).

El tiempo se gana con **encargos pequeños, decisiones ya tomadas y sesiones nuevas**. Bajar el esfuerzo a `low` no aceleró una tarea corta (dos corridas por nivel); en tareas largas no está medido.

## Antes de encargar

1. **Decide tú.** Lee el código, elige el diseño o el algoritmo y resuelve las contradicciones. Todo lo que quede abierto, DeepSeek lo razona paso a paso. Listo cuando el encargo no deja ninguna decisión de diseño por tomar.
2. **Corta por resultado comprobable.** Un encargo es un cambio, en uno a tres archivos, con una comprobación. Si la lista de cambios tiene más de unos cinco puntos o mezcla lógica con aspecto visual, son varios encargos. Un cruce de vía, por ejemplo: calzada y bordes; luego islas y pintura; luego señales y vegetación.
3. **Prueba los límites numéricos.** Antes de exigir una cifra (latencia, traslape, costo), comprueba que se puede cumplir. Un límite imposible produce vueltas sin fin.
4. **Separa archivos.** En paralelo, cada trabajador toca archivos distintos. Lo compartido (`js/` en Boquerón) va primero y solo.

## El encargo

Escríbelo en un archivo y pásalo con `--spec-file`. Plantilla:

```markdown
# <Resultado en una línea>
Edita solo: <archivos>
Lee: <archivo:líneas o función>. Con eso basta.

## Cambio
<Qué queda distinto. Valores, coordenadas, firmas y algoritmo ya decididos.>

## Terminado cuando
- `<comando>` pasa
- <condición visible en una captura, con su vista exacta>

## Límites
- Máximo 2 rondas de corrección. Si algo no cumple, entrega lo mejor que tengas con las cifras.
- Si falta un dato o dos instrucciones chocan, pregunta con `ask` en vez de suponer.
- Commit: `<tipo: asunto>`, solo esos archivos, por nombre.
```

- Copia en el encargo el dato que necesita, en vez de mandarlo a leer una spec o un plan completos.
- Si hay trabajo visual en Boquerón, escribe la llamada exacta a `herramientas/captura.mjs` con todas sus vistas. DeepSeek la corre una vez por ronda, no una vez por ángulo.

## Durante y después

- **Corrección corta** (un dato, un error puntual) sobre una sesión de menos de unos 100 mil tokens: responde en la misma sesión.
- **Cambio de reglas, segunda ronda o sesión larga:** trabajador nuevo, con un encargo que diga el estado actual, qué falla y qué hacer. Seguir en el mismo chat fue lo que llevó una tarea a 508 mil tokens.
- **Dos rondas fallidas:** el problema es el encargo. Diagnostica tú y reescríbelo, o haz el cambio tú.
- **Revisa tú:** lee el diff, corre la comprobación y mira las capturas antes de aceptar. Las notas de la versión y la integración también son tuyas.
- Tres trabajadores a la vez como máximo si hacen capturas: comparten la tarjeta gráfica y la CPU.

Para saber en qué se fue el tiempo, `~/.local/share/opencode/opencode.db` (abrir en solo lectura): en `session_message`, `data.time` trae `created`, `firstToken`, `streamed` y `completed`, y `data.tokens` el contexto y el razonamiento de cada paso.
