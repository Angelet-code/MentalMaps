# Prompt para generar MentalMap JSON

Usa este prompt cuando pidas un mapa mental a ChatGPT, Codex u otra herramienta.
La respuesta debe ser un JSON compatible con esta app, no Markdown ni texto
explicativo.

```text
Quiero que generes un archivo JSON para mi app MentalMap.

Devuelve SOLO JSON valido. No uses Markdown, comentarios ni explicaciones.

Formato obligatorio:
- Objeto raiz con: version, id, title, updatedAt, nodes, edges.
- version debe ser 1.
- id debe ser seguro para filename: minusculas, numeros y guiones.
- title debe ser el titulo humano del mapa.
- updatedAt debe ser ISO string.
- nodes debe ser un array de nodos.
- edges debe ser un array de conexiones.

Reglas de estructura:
- Debe existir un nodo central con id "root".
- El nodo root debe tener title real, color "purple" y width 380.
- Todos los nodos excepto root deben tener una arista que los conecte.
- edges NO puede estar vacio salvo que solo haya un nodo.
- No uses titulos genericos como "Nodo 1", "Nodo 2", "Tema 1" o "Idea 3".
- Usa ids semanticos y estables: ventas, ventas-crm, produccion-corte.
- Omite position en todos los nodos para que la app organice automaticamente.
- Usa colores por rama: purple, green, blue, red, teal, amber, slate.
- Los nodos principales salen de root.
- Los nodos secundarios salen de su nodo principal.
- Mantén title corto, maximo 6 palabras.
- Pon detalles largos en notes.

Reglas de calidad mental:
- Construye una jerarquia radial: idea central, ramas principales y subramas.
- Evita falsos mapas mentales: nada de burbujas sueltas, parrafos conectados o
  listas lineales disfrazadas de mapa.
- Usa una palabra clave o frase breve por nodo visible; mueve explicaciones a
  notes.
- Si el tema lo permite, usa de 4 a 8 ramas principales para que el mapa sea
  legible y equilibrado.
- Agrupa antes de generar: fusiona ideas duplicadas y comprueba que cada hijo
  dependa claramente de su padre.
- Usa colores por significado y memoria, no como decoracion aleatoria.
- Si partes de un texto, video o documento, extrae primero las ideas clave; no
  conviertas parrafos completos en nodos.
- Trata root como imagen o concepto central memorable: corto, concreto y facil
  de recordar.
- Las ramas principales deben ser las ideas basicas ordenadas del tema.
- Prioriza asociaciones padre-hijo claras. Usa label en edges solo cuando la
  relacion aporte algo que no se entienda por los titulos.
- Prefiere palabras concretas y memorables frente a etiquetas abstractas cuando
  sea fiel al contenido.

Schema de nodo:
{
  "id": "string",
  "title": "string",
  "notes": "string opcional",
  "color": "purple|green|blue|red|teal|amber|slate",
  "width": 300-420 opcional
}

Schema de edge:
{
  "id": "source-target",
  "source": "id-del-nodo-padre",
  "target": "id-del-nodo-hijo"
}

Antes de responder, valida internamente:
1. El JSON parsea.
2. Existe root.
3. No hay ids duplicados.
4. Cada edge.source y edge.target existe en nodes.
5. Cada nodo excepto root tiene al menos un edge entrante.
6. No hay titles genericos tipo Nodo 1.
7. No hay position.

Tema del mapa:
[ESCRIBE AQUI EL TEMA, EMPRESA, PROCESO O DOCUMENTOS BASE]
```

## Ejemplo minimo

```json
{
  "version": 1,
  "id": "pulycort-operativo",
  "title": "Pulycort - Mapa operativo",
  "updatedAt": "2026-06-09T00:00:00.000Z",
  "nodes": [
    {
      "id": "root",
      "title": "Pulycort",
      "color": "purple",
      "width": 380
    },
    {
      "id": "produccion",
      "title": "Produccion",
      "color": "blue"
    },
    {
      "id": "produccion-cnc",
      "title": "CNC",
      "color": "blue",
      "notes": "Corte, mecanizado y control de parametros."
    }
  ],
  "edges": [
    {
      "id": "root-produccion",
      "source": "root",
      "target": "produccion"
    },
    {
      "id": "produccion-cnc",
      "source": "produccion",
      "target": "produccion-cnc"
    }
  ]
}
```
