import type { RoutineMaterial } from "./routines";

// 14 materiales adicionales portados desde Teoría Musical 2 (con Biblioteca de fuentes) (1).html (renderRutinas)
export const EXTRA_HTML_ROUTINE_MATERIALS: RoutineMaterial[] = [
  {
    "id": "html_cla",
    "track": "voces",
    "titulo": "Tratados clásicos",
    "categoria": "Armonía clásica",
    "descripcion": "Regla de la octava, movimientos del bajo y primera especie de Fux.",
    "defaultActive": false,
    "levels": [
      {
        "level": 1,
        "label": "Regla de la octava en mayor",
        "criterion": "Las 12 mayores de memoria.",
        "bpm": 72
      },
      {
        "level": 2,
        "label": "Regla de la octava en menor",
        "criterion": "Las 12 menores de memoria.",
        "bpm": 78
      },
      {
        "level": 3,
        "label": "5–6 y quintas descendentes",
        "criterion": "6 tonalidades mayores y 6 menores.",
        "bpm": 84
      },
      {
        "level": 4,
        "label": "Romanesca y Monte",
        "criterion": "6 tonalidades.",
        "bpm": 90
      },
      {
        "level": 5,
        "label": "Primera especie",
        "criterion": "Cinco contrapuntos propios sin errores en tres tonalidades.",
        "bpm": 96
      },
      {
        "level": 6,
        "label": "Melodía y segunda voz (Goetschius)",
        "criterion": "Cinco melodías con segunda voz, sin errores, en tres tonalidades.",
        "bpm": 102
      },
      {
        "level": 7,
        "label": "El acorde terminado",
        "criterion": "La figura por las 12 y tres figuras propias transportadas.",
        "bpm": 108
      }
    ],
    "conceptIds": [],
    "sectionId": "cla",
    "practiceBase": {
      "tab": "progresiones",
      "progressionId": "ii_v_i_maj"
    }
  },
  {
    "id": "html_eje",
    "track": "voces",
    "titulo": "Escala y acordes (Harris)",
    "categoria": "Armonía clásica",
    "descripcion": "La escala grado por grado en terceras, tríadas y acordes, con semitono de entrada.",
    "defaultActive": false,
    "levels": [
      {
        "level": 1,
        "label": "Terceras y tríadas",
        "criterion": "Las 12 tonalidades a ♩=80 sin parar.",
        "bpm": 80
      },
      {
        "level": 2,
        "label": "Acordes",
        "criterion": "Las 12, nombrando los acordes.",
        "bpm": 78
      },
      {
        "level": 3,
        "label": "Con semitono de entrada",
        "criterion": "Los tres en 6 tonalidades.",
        "bpm": 84
      },
      {
        "level": 4,
        "label": "La escala dominante",
        "criterion": "Las 12 dominantes.",
        "bpm": 90
      },
      {
        "level": 5,
        "label": "Arpegio arriba, escala abajo; inversiones y pivote",
        "criterion": "Mayor y dominante por las 12.",
        "bpm": 96
      },
      {
        "level": 6,
        "label": "Las menores",
        "criterion": "Las tres menores en 6 tonalidades.",
        "bpm": 102
      }
    ],
    "conceptIds": [],
    "sectionId": "eje",
    "practiceBase": {
      "tab": "piano",
      "explorerMode": "escala",
      "presetId": "ionian"
    }
  },
  {
    "id": "html_inv",
    "track": "voces",
    "titulo": "Voces internas",
    "categoria": "Armonía clásica",
    "descripcion": "Una voz del medio que se mueve mientras bajo y melodía se quedan.",
    "defaultActive": false,
    "levels": [
      {
        "level": 1,
        "label": "5 – ♯5 – 6 en mayor",
        "criterion": "Las 12 por cuartas sin mirar.",
        "bpm": 72
      },
      {
        "level": 2,
        "label": "Línea cliché menor",
        "criterion": "Las 12, subiendo y bajando.",
        "bpm": 78
      },
      {
        "level": 3,
        "label": "Dominante: 4–3 y 13–♭13–5",
        "criterion": "Las 12, resolviendo cada una al I.",
        "bpm": 84
      },
      {
        "level": 4,
        "label": "Líneas del II–V–I",
        "criterion": "Las 12 tonalidades de memoria.",
        "bpm": 90
      },
      {
        "level": 5,
        "label": "Las otras líneas",
        "criterion": "Cada una en 6 tonalidades.",
        "bpm": 96
      },
      {
        "level": 6,
        "label": "Gospel: balanceo y amén",
        "criterion": "Las 12 tonalidades, ligando las voces internas.",
        "bpm": 102
      },
      {
        "level": 7,
        "label": "Gospel: llegar al IV",
        "criterion": "Las cuatro en 6 tonalidades.",
        "bpm": 108
      },
      {
        "level": 8,
        "label": "Gospel: disminuidos de paso y acordes pareja",
        "criterion": "6 tonalidades, y un himno entero con al menos cinco recursos.",
        "bpm": 114
      },
      {
        "level": 9,
        "label": "En un tema",
        "criterion": "El tema entero con al menos cuatro voces internas, de memoria.",
        "bpm": 120
      }
    ],
    "conceptIds": [],
    "sectionId": "inv",
    "practiceBase": {
      "tab": "progresiones",
      "progressionId": "ii_v_i_maj"
    }
  },
  {
    "id": "html_cte",
    "track": "lineas",
    "titulo": "Contrapunto con la escala",
    "categoria": "Armonía clásica",
    "descripcion": "La escala a dos voces y bajo + notas guía sobre los acordes.",
    "defaultActive": false,
    "levels": [
      {
        "level": 1,
        "label": "Terceras, sextas y décimas",
        "criterion": "Las 12 a ♩=70.",
        "bpm": 70
      },
      {
        "level": 2,
        "label": "Movimiento contrario",
        "criterion": "Las 12, sin mirar las manos.",
        "bpm": 78
      },
      {
        "level": 3,
        "label": "Pedales y décimas con pedal",
        "criterion": "6 tonalidades en mayor y en una menor.",
        "bpm": 84
      },
      {
        "level": 4,
        "label": "Canon y retardos 7–6",
        "criterion": "6 tonalidades.",
        "bpm": 90
      },
      {
        "level": 5,
        "label": "Bajo + notas guía",
        "criterion": "Las 12 de memoria.",
        "bpm": 96
      },
      {
        "level": 6,
        "label": "Notas guía adornadas",
        "criterion": "Los tres adornos en 6 tonalidades.",
        "bpm": 102
      },
      {
        "level": 7,
        "label": "Contrario mixto a dos voces",
        "criterion": "Los cinco en 6 tonalidades, sin mirar.",
        "bpm": 108
      },
      {
        "level": 8,
        "label": "Intercambio de voces 10–8–6",
        "criterion": "Las 12 tonalidades.",
        "bpm": 114
      },
      {
        "level": 9,
        "label": "Caer a un acorde mayor en contrario",
        "criterion": "Las tres formas en las 12 tonalidades.",
        "bpm": 120
      },
      {
        "level": 10,
        "label": "Caer a cualquier acorde",
        "criterion": "El recorrido con tríadas y con séptimas en 6 tonalidades.",
        "bpm": 126
      },
      {
        "level": 11,
        "label": "Ómnibus y sexta–disminuida",
        "criterion": "Las 12 tonalidades.",
        "bpm": 132
      },
      {
        "level": 12,
        "label": "Un estudio propio",
        "criterion": "Un coro entero a dos voces, escrito o de memoria.",
        "bpm": 138
      }
    ],
    "conceptIds": [],
    "sectionId": "cte",
    "practiceBase": {
      "tab": "progresiones",
      "progressionId": "ii_v_i_maj"
    }
  },
  {
    "id": "html_cad",
    "track": "voces",
    "titulo": "Cadencias",
    "categoria": "Cadencias",
    "descripcion": "Auténticas, plagales y semicadencias (Gabis), una familia por nivel, en las 12.",
    "defaultActive": false,
    "levels": [
      {
        "level": 1,
        "label": "Auténticas en mayor",
        "criterion": "Las 12 tonalidades seguidas, sin parar ni equivocarte, a ♩=72 en corcheas.",
        "bpm": 72
      },
      {
        "level": 2,
        "label": "Auténticas en menor",
        "criterion": "Las 12 tonalidades seguidas, sin parar ni equivocarte, a ♩=72 en corcheas.",
        "bpm": 72
      },
      {
        "level": 3,
        "label": "Plagales",
        "criterion": "Las 12 tonalidades seguidas, sin parar ni equivocarte, a ♩=72 en corcheas.",
        "bpm": 72
      },
      {
        "level": 4,
        "label": "Semicadencias",
        "criterion": "Las 12 tonalidades seguidas, sin parar ni equivocarte, a ♩=72 en corcheas.",
        "bpm": 72
      },
      {
        "level": 5,
        "label": "Notas guía por todas",
        "criterion": "Todas en 3 tonalidades al azar, sin mirar, a ♩=100.",
        "bpm": 100
      }
    ],
    "conceptIds": [],
    "sectionId": "cad",
    "practiceBase": {
      "tab": "progresiones",
      "progressionId": "ii_v_i_maj"
    }
  },
  {
    "id": "html_fun",
    "track": "voces",
    "titulo": "Ciclos de fundamentales",
    "categoria": "Cadencias",
    "descripcion": "Los tres ciclos de Persichetti (quintas, terceras alternadas, segundas alternadas) arpegiados por los doce sonidos.",
    "defaultActive": false,
    "levels": [
      {
        "level": 1,
        "label": "Ciclo de quintas · 7",
        "criterion": "Los doce seguidos a ♩=80, sin mirar.",
        "bpm": 80
      },
      {
        "level": 2,
        "label": "Terceras alternadas · Δ7",
        "criterion": "Los doce seguidos a ♩=80.",
        "bpm": 80
      },
      {
        "level": 3,
        "label": "Segundas alternadas · m7",
        "criterion": "Los doce seguidos a ♩=80.",
        "bpm": 80
      },
      {
        "level": 4,
        "label": "Conducido",
        "criterion": "Los tres ciclos a ♩=100.",
        "bpm": 100
      }
    ],
    "conceptIds": [],
    "sectionId": "fun",
    "practiceBase": {
      "tab": "progresiones",
      "progressionId": "turnaround"
    }
  },
  {
    "id": "html_frm",
    "track": "lineas",
    "titulo": "Modelos de frase",
    "categoria": "Fraseo & Color",
    "descripcion": "Reconocer y tocar los comienzos típicos de los standards (Terefenko).",
    "defaultActive": false,
    "levels": [
      {
        "level": 1,
        "label": "Modelos 1 a 4",
        "criterion": "Los cuatro en las 12, sin mirar.",
        "bpm": 72
      },
      {
        "level": 2,
        "label": "Modelos 5 a 8",
        "criterion": "Los cuatro en las 12.",
        "bpm": 78
      },
      {
        "level": 3,
        "label": "Modelos 9 a 13",
        "criterion": "Los cinco en las 12.",
        "bpm": 84
      },
      {
        "level": 4,
        "label": "Arpegios por el modelo",
        "criterion": "Todos los modelos en 3 tonalidades al azar, a ♩=100.",
        "bpm": 100
      },
      {
        "level": 5,
        "label": "Reconocer de oído",
        "criterion": "10 aciertos seguidos.",
        "bpm": 96
      }
    ],
    "conceptIds": [],
    "sectionId": "frm",
    "practiceBase": {
      "tab": "celulas",
      "cellId": "b1_1235"
    }
  },
  {
    "id": "html_esa",
    "track": "color",
    "titulo": "Escala para cada acorde",
    "categoria": "Fraseo & Color",
    "descripcion": "Recorrer el árbol: tocar cada escala sobre su acorde.",
    "defaultActive": false,
    "levels": [
      {
        "level": 1,
        "label": "Mayor con 7ª mayor",
        "criterion": "Decís la escala de un Δ7 dado y la tocás, en las 12 tonalidades.",
        "bpm": 72
      },
      {
        "level": 2,
        "label": "Dominantes sin alterar",
        "criterion": "Decís la escala de un 7 dado y la tocás, en las 12 tonalidades.",
        "bpm": 78
      },
      {
        "level": 3,
        "label": "Dominantes alterados",
        "criterion": "Decís la escala de un 7(♭9), un 7(♯9) y un 7alt dados y la tocás, en las 12 tonalidades.",
        "bpm": 84
      },
      {
        "level": 4,
        "label": "Menores",
        "criterion": "Decís la escala de un m7 y de un m(Δ7) dados y la tocás, en las 12 tonalidades.",
        "bpm": 90
      },
      {
        "level": 5,
        "label": "Semidisminuidos",
        "criterion": "Decís la escala de un ø7 dado y la tocás, en las 12 tonalidades.",
        "bpm": 96
      }
    ],
    "conceptIds": [],
    "sectionId": "esa",
    "practiceBase": {
      "tab": "piano",
      "explorerMode": "escala",
      "presetId": "lyddom"
    }
  },
  {
    "id": "html_mel",
    "track": "lineas",
    "titulo": "Melodía sobre acordes",
    "categoria": "Fraseo & Color",
    "descripcion": "Sonidos ajenos y notas guía sobre una progresión en loop.",
    "defaultActive": false,
    "levels": [
      {
        "level": 1,
        "label": "Notas guía",
        "criterion": "Seguís la voz guía de memoria, sin mirar, en dos tonalidades.",
        "bpm": 72
      },
      {
        "level": 2,
        "label": "Apoyaturas",
        "criterion": "Un minuto seguido en el que todas las apoyaturas resuelven bien, en 3 tonalidades.",
        "bpm": 78
      },
      {
        "level": 3,
        "label": "Retardos",
        "criterion": "Un minuto seguido en el que todos los retardos resuelven bien (bajando por grado), en 3 tonalidades.",
        "bpm": 84
      },
      {
        "level": 4,
        "label": "Notas de paso y bordaduras",
        "criterion": "Una melodía de 8 acordes que alguien podría cantar.",
        "bpm": 90
      },
      {
        "level": 5,
        "label": "Escapatorias y anticipaciones",
        "criterion": "Un minuto seguido con escapatorias y anticipaciones bien usadas, sobre el I–IV–V7–I en 3 tonalidades.",
        "bpm": 96
      },
      {
        "level": 6,
        "label": "Extensiones",
        "criterion": "Decís y tocás las extensiones disponibles de Δ7, 7, m7 y ø7 en 3 tonalidades.",
        "bpm": 102
      },
      {
        "level": 7,
        "label": "Cromatismo melódico",
        "criterion": "Un minuto seguido en 3 tonalidades, con al menos tres tipos de aproximación distintos.",
        "bpm": 108
      },
      {
        "level": 8,
        "label": "Una sola escala, armonía de afuera",
        "criterion": "La melodía no sale de la escala y no choca con ningún acorde.",
        "bpm": 114
      }
    ],
    "conceptIds": [],
    "sectionId": "mel",
    "practiceBase": {
      "tab": "celulas",
      "cellId": "b1_1235"
    }
  },
  {
    "id": "html_rit",
    "track": "lineas",
    "titulo": "Ritmo",
    "categoria": "Ritmo",
    "descripcion": "Síncopa, métrica cruzada y el lenguaje rítmico del jazz y el tango: lo que hasta ahora solo estaba para leer en Conceptos, ahora también para practicar todos los días.",
    "defaultActive": false,
    "levels": [
      {
        "level": 1,
        "label": "Corridas de notas consecutivas",
        "criterion": "Lo mismo arrancando desde cuatro puntos distintos del compás, sin perder el pulso.",
        "bpm": 72
      },
      {
        "level": 2,
        "label": "Síncopa simple, compuesta y múltiple",
        "criterion": "Los tres niveles, cuatro compases seguidos cada uno, sin perder el pulso.",
        "bpm": 78
      },
      {
        "level": 3,
        "label": "Métrica cruzada: hemiolas",
        "criterion": "Dos hemiolas distintas sin perder de vista dónde está el tiempo 1 real.",
        "bpm": 84
      },
      {
        "level": 4,
        "label": "Patrones rítmicos de Parker",
        "criterion": "Los cinco patrones reconocibles de oído, tocados en dos tonalidades.",
        "bpm": 90
      },
      {
        "level": 5,
        "label": "El motivo rítmico",
        "criterion": "Un desarrollo de 8 compases con al menos tres variaciones de la misma célula.",
        "bpm": 96
      },
      {
        "level": 6,
        "label": "Cuatro recursos rítmicos (Dean)",
        "criterion": "Los cuatro, reconocibles en una improvisación de un minuto.",
        "bpm": 102
      },
      {
        "level": 7,
        "label": "El lenguaje rítmico del tango",
        "criterion": "Los tres patrones reconocibles de oído y tocados en tu instrumento.",
        "bpm": 108
      }
    ],
    "conceptIds": [],
    "sectionId": "ritcon",
    "practiceBase": {
      "tab": "ritmo",
      "timeSig": 4
    }
  },
  {
    "id": "html_piavoc",
    "track": "acordes",
    "titulo": "Piano: vocabulario de acompañamiento",
    "categoria": "Piano",
    "descripcion": "Acordes con tensiones, cuartal, comping, block chord, mano izquierda, tango, clave, candombe y Oscar Peterson — todo lo que ya estaba citado para piano y nunca entraba a la rotación diaria.",
    "defaultActive": false,
    "levels": [
      {
        "level": 1,
        "label": "Tensiones: posiciones A y B",
        "criterion": "Las 12 tonalidades, posición A y B, sin mirar.",
        "bpm": 72
      },
      {
        "level": 2,
        "label": "Armonía cuartal",
        "criterion": "Las 12 tonalidades.",
        "bpm": 78
      },
      {
        "level": 3,
        "label": "Comping y bajo en dos",
        "criterion": "Un tema de 12 compases con comping y bajo en dos.",
        "bpm": 84
      },
      {
        "level": 4,
        "label": "Block chord paso a paso",
        "criterion": "Una melodía de 8 compases en block chord, en 2 tonalidades.",
        "bpm": 90
      },
      {
        "level": 5,
        "label": "Mano izquierda en 3/4 y 4/4",
        "criterion": "Una progresión de 8 compases con tres patrones distintos de mano izquierda.",
        "bpm": 96
      },
      {
        "level": 6,
        "label": "Piano tango: los recursos",
        "criterion": "Tres recursos distintos sobre la misma progresión, en 2 tonalidades.",
        "bpm": 102
      },
      {
        "level": 7,
        "label": "Clave, rumba, cha-cha-chá y bolero",
        "criterion": "Los cuatro estilos sin perder la clave.",
        "bpm": 108
      },
      {
        "level": 8,
        "label": "Candombe: patrones de piano",
        "criterion": "Los tres patrones sin perder el pulso del candombe.",
        "bpm": 114
      },
      {
        "level": 9,
        "label": "Oscar Peterson: ejercicios",
        "criterion": "Tres ejercicios distintos de la lista, a tempo cómodo.",
        "bpm": 120
      },
      {
        "level": 10,
        "label": "Neo soul: voicings y vocabulario",
        "criterion": "En las 12 tonalidades, de oído.",
        "bpm": 126
      },
      {
        "level": 11,
        "label": "Drop 2 y voces en bloque",
        "criterion": "Las 12 tonalidades, sin mirar.",
        "bpm": 132
      },
      {
        "level": 12,
        "label": "Inversiones de acordes cuartales",
        "criterion": "Los 7 grados del modo, en las 12 tonalidades.",
        "bpm": 138
      },
      {
        "level": 13,
        "label": "Contrapunto improvisado: bajo y melodía en las manos",
        "criterion": "Guía alto + bajo de memoria, en 2 tonalidades.",
        "bpm": 144
      }
    ],
    "conceptIds": [],
    "sectionId": "tecpia",
    "practiceBase": {
      "tab": "piano",
      "explorerMode": "acorde",
      "presetId": "m9"
    }
  },
  {
    "id": "html_gtvoc",
    "track": "acordes",
    "titulo": "Guitarra: vocabulario armónico",
    "categoria": "Guitarra",
    "descripcion": "Tríadas por set de cuerdas, drops en el diapasón, Barry Harris, Monk Moves y más — todo el vocabulario propio de guitarra que ya estaba citado y nunca entraba a la rotación diaria.",
    "defaultActive": false,
    "levels": [
      {
        "level": 1,
        "label": "Tríadas por set de cuerdas",
        "criterion": "Las 12 tonalidades en tres sets de cuerdas distintos.",
        "bpm": 72
      },
      {
        "level": 2,
        "label": "Guide-tone chords y tríadas sobre el bajo",
        "criterion": "Las 12, sin mirar.",
        "bpm": 78
      },
      {
        "level": 3,
        "label": "Armonización por tríadas de área",
        "criterion": "La misma melodía armonizada de tres formas, en 2 tonalidades.",
        "bpm": 84
      },
      {
        "level": 4,
        "label": "Drop 2, drop 3 e inversiones en el diapasón",
        "criterion": "Las tres calidades en drop 2 y drop 3, en las 12.",
        "bpm": 90
      },
      {
        "level": 5,
        "label": "Dominantes y sensibles secundarios",
        "criterion": "Las 12 tonalidades, sin mirar.",
        "bpm": 96
      },
      {
        "level": 6,
        "label": "Two-fives con voicings: sustitución por áreas",
        "criterion": "Un II–V–I en 2 tonalidades con la sustitución.",
        "bpm": 102
      },
      {
        "level": 7,
        "label": "Barry Harris en el diapasón",
        "criterion": "Las cuatro estructuras en drop 2 y drop 3.",
        "bpm": 108
      },
      {
        "level": 8,
        "label": "Monk Moves: pasos cromáticos entre terceras",
        "criterion": "Dos tonalidades, sin mirar.",
        "bpm": 114
      },
      {
        "level": 9,
        "label": "Modos de la escala mayor: acorde y diapasón",
        "criterion": "Los siete modos en una tonalidad, acorde y escala.",
        "bpm": 120
      },
      {
        "level": 10,
        "label": "Bebop en una cuerda y «3 a la ♭9»",
        "criterion": "Una línea de 8 compases, en 2 tonalidades.",
        "bpm": 126
      },
      {
        "level": 11,
        "label": "Líneas de bajo para comping",
        "criterion": "8 compases de bajo + comping, en 2 tonalidades.",
        "bpm": 132
      },
      {
        "level": 12,
        "label": "Comping percusivo: «finger click»",
        "criterion": "Dos patrones distintos sobre la misma progresión.",
        "bpm": 138
      },
      {
        "level": 13,
        "label": "Contrapunto en la guitarra: solo y a dúo",
        "criterion": "Un tipo de movimiento de memoria + el tema imitado, en 2 tonalidades.",
        "bpm": 144
      }
    ],
    "conceptIds": [],
    "sectionId": "gtcomp",
    "practiceBase": {
      "tab": "piano",
      "explorerMode": "acorde",
      "presetId": "maj7",
      "viewMode": "diapason"
    }
  },
  {
    "id": "html_bjovoc",
    "track": "acordes",
    "titulo": "Bajo: vocabulario y técnica",
    "categoria": "Bajo",
    "descripcion": "Mano derecha, arpegios con tensiones, tapping y bajos cromáticos — el vocabulario propio de bajo que ya estaba citado y nunca entraba a la rotación diaria.",
    "defaultActive": false,
    "levels": [
      {
        "level": 1,
        "label": "Técnica específica de bajo",
        "criterion": "Tres recursos distintos de la página, en 2 tonalidades.",
        "bpm": 72
      },
      {
        "level": 2,
        "label": "Arpegios de acorde y tensiones",
        "criterion": "Δ7, 7 y m7 con una tensión agregada, en las 12.",
        "bpm": 78
      },
      {
        "level": 3,
        "label": "Tapping a dos manos",
        "criterion": "Una frase de 4 compases con los tres recursos.",
        "bpm": 84
      },
      {
        "level": 4,
        "label": "Bajos cromáticos",
        "criterion": "4 compases de bajo cromático ascendente y 4 descendente.",
        "bpm": 90
      },
      {
        "level": 5,
        "label": "Tríadas por posición de mano",
        "criterion": "Mayor y menor, en dos posiciones distintas, en las 12.",
        "bpm": 96
      }
    ],
    "conceptIds": [],
    "sectionId": "bajcrom",
    "practiceBase": {
      "tab": "progresiones",
      "progressionId": "blues_jazz",
      "viewMode": "diapason"
    }
  },
  {
    "id": "html_trpvoc",
    "track": "acordes",
    "titulo": "Trompeta: transposición",
    "categoria": "Trompeta",
    "descripcion": "La trompeta transpone y la flauta dulce no: practicar de oído y de digitación el pasaje de la tonalidad en concierto a la tonalidad escrita.",
    "defaultActive": false,
    "levels": [
      {
        "level": 1,
        "label": "Transposición y digitación",
        "criterion": "Tocás la escala transportada de memoria, en 3 tonalidades en concierto distintas.",
        "bpm": 72
      }
    ],
    "conceptIds": [],
    "sectionId": "tectro",
    "practiceBase": {
      "tab": "piano",
      "explorerMode": "escala",
      "presetId": "ionian"
    }
  },
  {
    "id": "html_dsv",
    "track": "acordes",
    "titulo": "Disposición de las voces",
    "categoria": "Voicings",
    "descripcion": "Inversiones × disposiciones (cerrada, drop 2, drop 3, drop 2 y 4) a dos manos en el piano, en las 12 tonalidades.",
    "defaultActive": false,
    "levels": [
      { "level": 1, "label": "Tríadas cerradas por la nota de arriba", "criterion": "Las 12 tonalidades seguidas, sin parar ni equivocarte, a ♩=66 en corcheas.", "bpm": 66 },
      { "level": 2, "label": "Tríadas abiertas", "criterion": "Las 12 tonalidades seguidas, sin parar ni equivocarte, a ♩=66 en corcheas.", "bpm": 66 },
      { "level": 3, "label": "Cuatríadas cerradas", "criterion": "Las 12 tonalidades seguidas, sin parar ni equivocarte, a ♩=66 en corcheas.", "bpm": 66 },
      { "level": 4, "label": "Drop 2", "criterion": "Las 12 tonalidades seguidas, sin parar ni equivocarte, a ♩=72 en corcheas.", "bpm": 72 },
      { "level": 5, "label": "Drop 3 y drop 2 y 4", "criterion": "Las 12 tonalidades seguidas, sin parar ni equivocarte, a ♩=72 en corcheas.", "bpm": 72 },
      { "level": 6, "label": "Por la escala · paralelo", "criterion": "La escala completa en drop 2 en las 12 tonalidades, con dos notas en el bajo distintas.", "bpm": 72 },
      { "level": 7, "label": "Por la escala · conducido", "criterion": "Las tres escalas conducidas en 4 tonalidades, sin mirar.", "bpm": 72 },
      { "level": 8, "label": "Por ciclos", "criterion": "Los dos ciclos completos en drop 2 y drop 3, a ♩=60.", "bpm": 60 },
      { "level": 9, "label": "Disposiciones con nombre", "criterion": "Cada forma (Shearing, cáscara, A/B, So What, Kenny Barron) en las 12 tonalidades.", "bpm": 72 },
      { "level": 10, "label": "II–V–I conducido", "criterion": "El II–V–I en las 12 tonalidades, sin mirar, a ♩=60.", "bpm": 60 }
    ],
    "conceptIds": [],
    "practiceBase": { "tab": "piano", "explorerMode": "escala", "presetId": "ionian" }
  },
  {
    "id": "html_moo",
    "track": "voces",
    "titulo": "Armonizar sobre el bajo (piano)",
    "categoria": "Armonía / Piano",
    "descripcion": "La paleta de Moody: para cada grado del bajo, varios acordes a dos manos.",
    "defaultActive": false,
    "levels": [
      { "level": 1, "label": "Bajo en I y en IV", "criterion": "Elegís de memoria tres acordes distintos para el I y tres para el IV, en las 12 tonalidades.", "bpm": 72 },
      { "level": 2, "label": "Bajo en II y en V", "criterion": "Tres acordes de memoria para cada uno, en las 12.", "bpm": 72 },
      { "level": 3, "label": "Bajo en III y en VI", "criterion": "Tres acordes de memoria para cada uno, en las 12.", "bpm": 72 },
      { "level": 4, "label": "Bajo en ♭VII y en VII", "criterion": "Tres acordes de memoria para cada uno, en las 12.", "bpm": 72 },
      { "level": 5, "label": "Armonizar una melodía", "criterion": "Una melodía de 8 compases armonizada de dos maneras distintas, en 2 tonalidades.", "bpm": 66 }
    ],
    "conceptIds": [],
    "practiceBase": { "tab": "progresiones", "progressionId": "ii_v_i_maj" }
  },
  {
    "id": "html_tod",
    "track": "escalas",
    "titulo": "Todas las demás escalas",
    "categoria": "Escalas avanzadas",
    "descripcion": "Una por una, las 15 escalas que no están en los otros materiales: armónica mayor, doble armónica, húngaras, napolitanas, lidia dominante, alterada, simétricas y bebop.",
    "defaultActive": false,
    "levels": [
      { "level": 1, "label": "Mayor armónica", "criterion": "En las 12 tonalidades, de memoria, y dos minutos improvisando con ella sobre un bordón.", "bpm": 60 },
      { "level": 2, "label": "Doble armónica", "criterion": "En las 12 tonalidades, de memoria, y dos minutos improvisando con ella sobre un bordón.", "bpm": 60 },
      { "level": 3, "label": "Húngara menor", "criterion": "En las 12 tonalidades, de memoria, y dos minutos improvisando con ella sobre un bordón.", "bpm": 60 },
      { "level": 4, "label": "Húngara mayor", "criterion": "En las 12 tonalidades, de memoria, y dos minutos improvisando con ella sobre un bordón.", "bpm": 60 },
      { "level": 5, "label": "Napolitana menor", "criterion": "En las 12 tonalidades, de memoria, y dos minutos improvisando con ella sobre un bordón.", "bpm": 60 },
      { "level": 6, "label": "Napolitana mayor", "criterion": "En las 12 tonalidades, de memoria, y dos minutos improvisando con ella sobre un bordón.", "bpm": 60 },
      { "level": 7, "label": "Lidia dominante", "criterion": "En las 12 tonalidades, de memoria, y dos minutos improvisando con ella sobre un bordón.", "bpm": 60 },
      { "level": 8, "label": "Alterada", "criterion": "En las 12 tonalidades, de memoria, y dos minutos improvisando con ella sobre un bordón.", "bpm": 60 },
      { "level": 9, "label": "Frigia dominante", "criterion": "En las 12 tonalidades, de memoria, y dos minutos improvisando con ella sobre un bordón.", "bpm": 60 },
      { "level": 10, "label": "Tonos enteros", "criterion": "En las 12 tonalidades, de memoria, y dos minutos improvisando con ella sobre un bordón.", "bpm": 60 },
      { "level": 11, "label": "Disminuida", "criterion": "En las 12 tonalidades, de memoria, y dos minutos improvisando con ella sobre un bordón.", "bpm": 60 },
      { "level": 12, "label": "Aumentada", "criterion": "En las 12 tonalidades, de memoria, y dos minutos improvisando con ella sobre un bordón.", "bpm": 60 },
      { "level": 13, "label": "Bebop mayor", "criterion": "En las 12 tonalidades, de memoria, y dos minutos improvisando con ella sobre un bordón.", "bpm": 60 },
      { "level": 14, "label": "Bebop dominante", "criterion": "En las 12 tonalidades, de memoria, y dos minutos improvisando con ella sobre un bordón.", "bpm": 60 },
      { "level": 15, "label": "Bebop menor (dórica)", "criterion": "En las 12 tonalidades, de memoria, y dos minutos improvisando con ella sobre un bordón.", "bpm": 60 }
    ],
    "conceptIds": [],
    "practiceBase": { "tab": "piano", "explorerMode": "escala", "presetId": "altered" }
  },
  {
    "id": "html_cic",
    "track": "acordes",
    "titulo": "Acordes por los ciclos y el círculo",
    "categoria": "Ciclos armónicos",
    "descripcion": "Todo lo de acordes (cerradas, abiertas, drops y disposiciones con nombre) recorriendo los ciclos de la escala y el círculo en todas sus formas.",
    "defaultActive": false,
    "levels": [
      { "level": 1, "label": "Tríadas cerradas · escala por 2ª", "criterion": "La escala mayor por 2ª, las tres inversiones, en las 12 tonalidades.", "bpm": 60 },
      { "level": 2, "label": "Tríadas cerradas · escala por 4ª y por 5ª", "criterion": "Los dos ciclos conducidos en las 12 tonalidades.", "bpm": 60 },
      { "level": 3, "label": "Tríadas · el círculo", "criterion": "Los tres ciclos completos sin parar, a ♩=60.", "bpm": 60 },
      { "level": 4, "label": "Tríadas abiertas · escala y círculo", "criterion": "Escala y círculo en las 12, sin mirar.", "bpm": 66 },
      { "level": 5, "label": "Cuatríadas cerradas · escala", "criterion": "Escala mayor por 2ª y por 4ª (paralelo y conducido) en las 12 tonalidades.", "bpm": 66 },
      { "level": 6, "label": "Drop 2 · ciclos de la escala", "criterion": "Los tres ciclos en 6 tonalidades, conducido.", "bpm": 66 },
      { "level": 7, "label": "Drop 2 · el círculo", "criterion": "Los cuatro ciclos con dominantes, sin parar, a ♩=60.", "bpm": 60 },
      { "level": 8, "label": "Drop 2 · ciclos simétricos", "criterion": "Tonos, 3ª menores y 3ª mayores en conducido, sin parar.", "bpm": 66 },
      { "level": 9, "label": "Drop 3 · escala y círculo", "criterion": "Escala por 4ª y círculo de cuartas en las 12.", "bpm": 66 },
      { "level": 10, "label": "Drop 2 y 4 · escala y círculo", "criterion": "Escala por 4ª y círculo de cuartas en las 12.", "bpm": 66 },
      { "level": 11, "label": "II–V–I por cuartas y por tonos", "criterion": "Los dos recorridos completos sin parar, a ♩=80.", "bpm": 80 },
      { "level": 12, "label": "Notas guía y shells por el círculo", "criterion": "II–V–I por cuartas completo con notas guía y con shells, sin parar, a ♩=80.", "bpm": 80 },
      { "level": 13, "label": "Sin fundamental A/B por el círculo", "criterion": "II–V–I por cuartas y por tonos sin parar, a ♩=80.", "bpm": 80 },
      { "level": 14, "label": "Estructuras superiores, cuartas y clusters", "criterion": "Las tres por las 12, de memoria.", "bpm": 66 },
      { "level": 15, "label": "Coral a 4 voces y drop 2 y 3", "criterion": "La escala por 2ª y por 4ª en coral, y el círculo en drop 2 y 3, en 4 tonalidades.", "bpm": 66 },
      { "level": 16, "label": "Spread a dos manos (Bill Evans)", "criterion": "El II–V–I por cuartas completo en spread, sin parar, a ♩=60.", "bpm": 60 },
      { "level": 17, "label": "Estructuras superiores: el catálogo", "criterion": "Las cinco tríadas mayores del dominante (II, ♭III, ♭V, ♭VI, VI) por las 12, de memoria.", "bpm": 66 },
      { "level": 18, "label": "Harris: 6ª–disminuida", "criterion": "Las dos escalas en drop 2 en las 12 tonalidades, sin mirar.", "bpm": 66 },
      { "level": 19, "label": "Acorde «mu» y pentatónicas en cuartas", "criterion": "El mu tipo II por el círculo de cuartas y las 5 formas pentatónicas en 6 tonalidades.", "bpm": 66 },
      { "level": 20, "label": "Pasajes gospel", "criterion": "Los seis pasajes en las 12 tonalidades, sin mirar.", "bpm": 66 },
      { "level": 21, "label": "Poliacordes, Messiaen y Russell", "criterion": "Tocás los 12 poliacordes en orden y elegís de oído el más «adentro» y el más «afuera» de Russell.", "bpm": 66 },
      { "level": 22, "label": "Disposiciones con nombre por el círculo", "criterion": "Cada forma (Shearing, cáscara, A/B, So What, Kenny Barron) por las 12, de memoria.", "bpm": 72 }
    ],
    "conceptIds": [],
    "practiceBase": { "tab": "progresiones", "progressionId": "ii_v_i_maj" }
  },
  {
    "id": "html_ivs",
    "track": "acordes",
    "titulo": "Inversiones (estado fundamental e inversiones)",
    "categoria": "Acordes",
    "descripcion": "Los estados de un acorde: fundamental e inversiones. Primero tríadas enlazando I–IV–V con la más cercana; después séptimas.",
    "defaultActive": false,
    "levels": [
      { "level": 1, "label": "Tríada mayor", "criterion": "Las 12 tríadas mayores, subiendo y bajando, sin mirar.", "bpm": 66 },
      { "level": 2, "label": "Tríada menor", "criterion": "Las 12 tríadas menores, sin mirar.", "bpm": 66 },
      { "level": 3, "label": "Disminuida y aumentada", "criterion": "Las dos, en las 12, sin mirar.", "bpm": 66 },
      { "level": 4, "label": "I – IV – I – V – I en mayor", "criterion": "Los tres recorridos en las 12 tonalidades.", "bpm": 72 },
      { "level": 5, "label": "Im – IVm – Im – V – Im", "criterion": "Los tres recorridos en las 12 tonalidades.", "bpm": 72 },
      { "level": 6, "label": "Séptimas: Δ7 y 7", "criterion": "Δ7 y 7 en las 12, subiendo y bajando.", "bpm": 72 },
      { "level": 7, "label": "Séptimas: m7 y ø7", "criterion": "m7 y ø7 en las 12.", "bpm": 72 },
      { "level": 8, "label": "IΔ7 – IVΔ7 – IΔ7 – V7 – IΔ7", "criterion": "Los cuatro recorridos en las 12 tonalidades.", "bpm": 72 },
      { "level": 9, "label": "II – V – I con la más cercana", "criterion": "El II–V–I mayor y menor en las 12 tonalidades, sin mirar.", "bpm": 72 }
    ],
    "conceptIds": [],
    "practiceBase": { "tab": "progresiones", "progressionId": "ii_v_i_maj" }
  },
  {
    "id": "html_drp",
    "track": "acordes",
    "titulo": "Todos los drops (8 tríadas + 14 grupos V)",
    "categoria": "Voicings / Ted Greene",
    "descripcion": "Los 8 espaciados posibles en tríadas y los 14 grupos del sistema V de Ted Greene en cuatríadas, cada uno en todas sus inversiones.",
    "defaultActive": false,
    "levels": [
      { "level": 1, "label": "Tríadas · cerrada (huecos 0 0)", "criterion": "Mayor y menor, las tres inversiones, por las 12 sin mirar.", "bpm": 66 },
      { "level": 2, "label": "Tríadas · abierta, drop 2 (1 1)", "criterion": "Mayor y menor, las tres inversiones, por las 12 sin mirar.", "bpm": 66 },
      { "level": 3, "label": "Tríadas · drop 3 (3 0)", "criterion": "Mayor y menor, las tres inversiones, por las 12 sin mirar.", "bpm": 66 },
      { "level": 4, "label": "Tríadas · drop 2 y 3 (0 3)", "criterion": "Mayor y menor, las tres inversiones, por las 12 sin mirar.", "bpm": 66 },
      { "level": 5, "label": "Tríadas · abierta bajo octava abajo (4 1)", "criterion": "Mayor y menor, las tres inversiones, por las 12 sin mirar.", "bpm": 66 },
      { "level": 6, "label": "Tríadas · abierta arriba octava arriba (1 4)", "criterion": "Mayor y menor, las tres inversiones, por las 12 sin mirar.", "bpm": 66 },
      { "level": 7, "label": "Tríadas · una nota por octava (3 3)", "criterion": "Mayor y menor, las tres inversiones, por las 12 sin mirar.", "bpm": 66 },
      { "level": 8, "label": "Tríadas · abierta doble (4 4)", "criterion": "Mayor y menor, las tres inversiones, por las 12 sin mirar.", "bpm": 66 },
      { "level": 9, "label": "Cuatríadas · cerrada (V-1)", "criterion": "Δ7, 7, m7 y ø7, las cuatro inversiones, por las 12 sin mirar.", "bpm": 66 },
      { "level": 10, "label": "Cuatríadas · drop 2 (V-2)", "criterion": "Δ7, 7, m7 y ø7, las cuatro inversiones, por las 12 sin mirar.", "bpm": 66 },
      { "level": 11, "label": "Cuatríadas · drop 3 (V-4)", "criterion": "Δ7, 7, m7 y ø7, las cuatro inversiones, por las 12 sin mirar.", "bpm": 66 },
      { "level": 12, "label": "Cuatríadas · drop 2 y 4 (V-5)", "criterion": "Δ7, 7, m7 y ø7, las cuatro inversiones, por las 12 sin mirar.", "bpm": 66 },
      { "level": 13, "label": "Cuatríadas · drop 2 y 3 (V-3)", "criterion": "Δ7, 7, m7 y ø7, las cuatro inversiones, por las 12 sin mirar.", "bpm": 66 },
      { "level": 14, "label": "Cuatríadas · doble drop 2 / drop 3 (V-8)", "criterion": "Δ7, 7, m7 y ø7, las cuatro inversiones, por las 12 sin mirar.", "bpm": 66 },
      { "level": 15, "label": "Cuatríadas · drop 4 (V-6)", "criterion": "Δ7, 7, m7 y ø7, las cuatro inversiones, por las 12 sin mirar.", "bpm": 66 },
      { "level": 16, "label": "Cuatríadas · drop 3 y 4 (V-13)", "criterion": "Δ7, 7, m7 y ø7, las cuatro inversiones, por las 12 sin mirar.", "bpm": 66 },
      { "level": 17, "label": "Cuatríadas · drop 2, 3 y 4 (V-14)", "criterion": "Δ7, 7, m7 y ø7, las cuatro inversiones, por las 12 sin mirar.", "bpm": 66 },
      { "level": 18, "label": "Cuatríadas · V-7", "criterion": "Δ7, 7, m7 y ø7, las cuatro inversiones, por las 12 sin mirar.", "bpm": 66 },
      { "level": 19, "label": "Cuatríadas · V-9", "criterion": "Δ7, 7, m7 y ø7, las cuatro inversiones, por las 12 sin mirar.", "bpm": 66 },
      { "level": 20, "label": "Cuatríadas · V-10", "criterion": "Δ7, 7, m7 y ø7, las cuatro inversiones, por las 12 sin mirar.", "bpm": 66 },
      { "level": 21, "label": "Cuatríadas · V-11", "criterion": "Δ7, 7, m7 y ø7, las cuatro inversiones, por las 12 sin mirar.", "bpm": 66 },
      { "level": 22, "label": "Cuatríadas · V-12", "criterion": "Δ7, 7, m7 y ø7, las cuatro inversiones, por las 12 sin mirar.", "bpm": 66 },
      { "level": 23, "label": "Melodía arriba", "criterion": "Cada nota de arriba en cerrada, drop 2, drop 3 y drop 2 y 4, por las 12, sin mirar.", "bpm": 72 },
      { "level": 24, "label": "Con tensiones (9ª y 13ª/11ª)", "criterion": "Las dos tensiones en drop 2 y drop 3, por las 12.", "bpm": 72 },
      { "level": 25, "label": "Enlace entre disposiciones", "criterion": "El recorrido completo en Δ7, 7 y m7 en 6 tonalidades.", "bpm": 66 },
      { "level": 26, "label": "Tu melodía", "criterion": "Un tema entero armonizado en dos disposiciones, de memoria.", "bpm": 66 },
      { "level": 27, "label": "Sobre un tema", "criterion": "El blues y el ciclo de quintas en drop 2 y drop 3, en 6 tonalidades, sin mirar.", "bpm": 72 }
    ],
    "conceptIds": [],
    "practiceBase": { "tab": "progresiones", "progressionId": "ii_v_i_maj" }
  }
];
