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
  }
];
