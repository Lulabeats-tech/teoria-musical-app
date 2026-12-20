# Teoría Musical — export completo de contenidos

Extracción íntegra y literal de la app "Teoría Musical" (single-file HTML): estructura por instrumento, todas las secciones, el glosario completo de conceptos con su definición, y la bibliografía citada sección por sección. Pensado para que otra IA lo use como base de contenido al diseñar una aplicación nueva. Nada de esto es inventado: cada libro/autor listado está citado en el código fuente real de la app.

---

## 1. Estructura por instrumento (módulos y categorías)

### Piano


**Técnica básica (Hanon)**
- `tecpia` — Técnica básica de piano (Hanon)

**Técnica: Czerny (intermedio)**
- `tecpia2` — Técnica de piano: velocidad y agilidad (Czerny)

**Técnica: Piano Armónico (Soria, en orden)**
- `ten` — Tensiones: posiciones A y B (Soria)
- `cmp` — Comping y bajo en dos (Soria)
- `cua` — Armonía cuartal (Soria)
- `bpp` — Block chord paso a paso (Soria)
- `izq` — Recursos de mano izquierda (Soria)

**Técnica general**
- `tec` — Técnica: piano y guitarra

**Armonía: fundamentos**
- `seriearm` — La serie armónica y los acordes perfectos
- `func` — Análisis funcional: Tónica, Subdominante, Dominante
- `cad` — Cadencias
- `fun` — Movimiento de fundamentales
- `menorpor` — Por qué existen la armónica y la melódica
- `ciclomenor` — El ciclo de las 4 escalas menores
- `men14` — El tono menor: 14 acordes y su preparación
- `dimp` — Acordes disminuidos: el sistema de preparación
- `dimesc` — La escala diminuta: un disminuido, cuatro puertas
- `circroto` — El círculo roto: por qué la armonía menor no cierra
- `realirreal` — Acordes y tonalidades reales e irreales
- `crk` — El mapa de las tonalidades cercanas
- `moo` — Armonizar sobre el bajo
- `cif` — Detective de cifrados

**Armonía modal y escalas**
- `im` — Intercambio modal
- `metgr` — El color de cada grado: catálogo de acordes posibles (III a VII)
- `cadmod` — Cadencias modales: qué acorde tira hacia la tónica
- `nordb` — Modos folclóricos: nordestino, blues, y un acorde por modo
- `modcrom` — Los doce modos cromáticos
- `dorcent` — Alteraciones dorio-céntricas
- `modarbol` — El árbol de escalas por simetría radial
- `modquart` — Acordes cuartales
- `cuainv` — Inversiones de acordes cuartales (Pease)
- `modtetra` — Armar escalas con tetracordes
- `tetra` — Modos a partir de combinar dos tetracordios
- `modgloss` — Glosario de términos propios
- `fns` — Escalas de cuatro notas
- `enc` — Escalas encadenadas
- `cubocrom` — El cubo cromático: 8 escalas de 3 alteraciones
- `mm` — Menor melódica: sustitutos del V7
- `mmx` — Arriazu: otras escalas y grados
- `ar2` — Arriazu, clase 2: dominantes ocultos de la menor melódica
- `pentraiz` — Tendencias de raíz en la pentatónica mayor
- `pentmenor` — Las tres cadencias desde la pentatónica menor
- `pen` — Pentatónicas
- `tpe` — Sistema pentatónico

**Armonía modal: Concepto Lidio-Cromático (G. Russell)**
- `rusly` — Los siete modos de la escala lidia madre
- `rusgrav` — El orden de gravedad tonal y las siete escalas principales

**Armonía modal: composición (R. Miller)**
- `rmsis` — Los cuatro grupos armónicos, y los tres modales
- `rmnom` — Acordes no modales: el sus que viene de una cadencia que no se resolvió
- `rmcont` — Contorno armónico: reposo, transición y el punto de clímax
- `rmpent` — Construir una pentatónica: borrar el tritono, o combinar dos tricordios

**Armonía politonal (E. De Cosmo)**
- `dcpook` — POOK: el orden politonal de las tonalidades

**Escala aumentada (Weiskopf–Ricker)**
- `wrik` — La escala aumentada: tres entradas simétricas

**Rearmonización: conceptos base**
- `ext` — Arpegios extendidos
- `piv` — Nota pivote
- `ec` — Estructuras constantes
- `dcont` — Dominantes contiguos y progresiones patrón
- `dgint` — Líneas por salto fijo: diseños interválicos
- `bgsin` — Diseños melódicos por combinación de intervalos
- `bgmot` — Secuenciar un motivo a través del modo

**Ritmo: diseño rítmico (Bergonzi)**
- `ritcon` — Corridas de notas consecutivas
- `ritmet` — Métrica cruzada: hemiolas y polirritmos de compás

**Ritmo: niveles y síncopa (Mehegan)**
- `mehl1` — Niveles de tiempo y superposición rítmica
- `mehl2` — Síncopa simple, compuesta y múltiple

**Técnica: sistema de décimas (Mehegan)**
- `mehw` — Décimas de escala-tono: el sistema de bajo swing

**Armonía: acorde y escala (Mehegan)**
- `mehp60` — Las sesenta tríadas: un acorde por cada combinación
- `mehpkc` — El centro tonal temporario de cada acorde

**Mano izquierda de jazz piano (Mehegan)**
- `mehtat` — Bajo caminante hacia el acorde pivote: tres caminos
- `mehpow` — Fragmentación armónica: cáscaras hacia el acorde pivote

**Técnica: articulación y agrupamientos (Mehegan)**
- `mehsil` — Agrupamientos irregulares: igualar la fuerza de los cinco dedos

**Voicing en bloque: Shearing (Mehegan)**
- `mehshe` — Acordes en bloque: la melodía en octavas + tres voces internas

**Práctica: una escala-acorde en las 12 tonalidades (Lefkowitz-Brown)**
- `lfbsc` — Una escala-acorde, doce tonalidades: el estudio técnico

**Improvisación: acercamientos y un II–V–I (Lefkowitz-Brown)**
- `lfban` — Encierros y notas de aproximación: frases por calidad y largo
- `lfbph` — Cinco acercamientos a un mismo II–V–I mayor

**Rearmonización: técnicas**
- `rmod` — Rearmonización modal
- `decept` — Resoluciones decepcionantes y final armónico extendido
- `sus` — Técnicas de sustitución
- `lvr` — Rearmonizar según la melodía
- `rmy` — Rearmonizá tu melodía
- `rfo` — Rearmonizar en el folklore
- `rsr` — Serie de rearmonización y voicings (hojas)
- `frm` — Fascio: rearmonización
- `analreilly` — Análisis armónico a la manera de Jack Reilly: frase, región y dominante secundaria
- `domext` — Guest: dominantes extendidos

**Voicings y estructuras**
- `sla` — Acordes con barra
- `ust` — Estructuras superiores
- `tsu` — Tríadas superpuestas
- `par` — Cuartas y pares de tríadas
- `armiv` — Armonía por intervalos: cuartas, segundas y clusters
- `d2` — Drop 2 y bloque
- `mnu` — El menú de voicings
- `vx` — Voicings y escalas: explorador
- `pvc` — Disposición en el piano
- `aprx` — Aproximación armónica en bloque
- `nomec` — Técnicas no-mecánicas en bloque: cuartas, cluster, TES
- `hextri` — Hexatónicas: pares de tríadas sin notas en común
- `rel` — Relativos ampliados

**Contrapunto**
- `cpt` — Contrapunto
- `pnocpt` — Contrapunto improvisado al piano: bajo y melodía en las dos manos (Olmstead)
- `cte` — Contrapunto con la escala
- `cla` — Tratados clásicos
- `kic` — Contrapunto invertible: la tabla de inversión
- `inv` — Voces internas
- `txt` — Construir el acompañamiento: bajo y plano intermedio

**Rearmonización: notación (A. Jaffe)**
- `jba` — El sistema de corchetes y flechas

**Improvisación: líneas y patrones**
- `eje` — Ejercicios de escala y acordes
- `apx` — Aproximaciones
- `iiv` — Patrones sobre II–V–I
- `esa` — Escala para cada acorde

**Improvisación: Barry Harris**
- `bh` — Barry Harris
- `bhm` — Harris: escala y acorde
- `bto` — Una estructura, muchos acordes
- `bbp` — Bebop: escalas y lenguaje

**Improvisación: Bergonzi (Jazz Line)**
- `bgst` — Empezar por una nota ajena: acercamiento cromático doble
- `bgcbl` — Cruzar el compás sin cortar la dirección
- `bgsos` — Escala ajena: el color por sustitución

**Práctica: tres niveles de los cambios (D. Baker)**
- `bk3niv` — Tres niveles de especificidad para improvisar sobre los cambios

**Práctica: armar la rutina diaria (Coker)**
- `cokhtp` — Armar la rutina diaria: las 18 actividades de Coker

**Fraseo: tiempo hacia adelante (Galper)**
- `galfm` — El pickup hacia la nota meta

**Estilo: Charlie Parker y John Coltrane (D. Baker)**
- `bkpksub` — Sustituir el II–V7 entero: tritono y 3ª menor
- `bkpkrit` — Cinco patrones rítmicos característicos de Parker
- `bkcopref` — Coltrane: tonalidades, métrica y el arranque del blues

**Improvisación: S. Berg (Goal-Note Method)**
- `gnm` — El método de la nota meta (Shelton Berg)

**Improvisación: B. Ligon (Jazz Theory Resources)**
- `turn` — Ligon: la escalera de los turnarounds
- `endtag` — Ligon: finales y extensiones de tag
- `outl` — Ligon: los tres outlines melódicos básicos
- `odev` — Ligon: dispositivos para adornar los outlines
- `trsp` — Ligon: superposición de tríadas
- `linimp` — Ligon: líneas implícitas de la armonía
- `hexopc` — Ligon: opciones hexatónicas
- `bln` — Ligon: diez patrones básicos para líneas de bajo
- `dig` — Coker: patrones digitales en las 12 tonalidades

**Improvisación: melodía y acorde**
- `mel` — Melodía y acorde
- `aje` — Reales, extensiones y ajenos · melodía y acorde
- `ims` — Serie de improvisación (hojas)
- `spi` — Recursos spinetteanos

**Improvisación: Fascio (método)**
- `fas` — Fascio: II–V–I y bloques
- `fvo` — Fascio: voicings
- `mtx` — Matrix Key

**Improvisación: ornamentación**
- `orn3` — Ornamentación en 3 pasos (Schlesinger)

**Forma, motivo y desarrollo**
- `mot` — Motivo y su desarrollo
- `motrit` — El motivo rítmico: contrapunto rítmico y variación
- `bgson` — Catálogo de matices: cómo tocar lo que tocás
- `celtem` — Células temáticas: 13 maneras de desarrollar una idea
- `pregresp` — Pregunta, respuesta y enunciado
- `formasolo` — Planificar la forma de un solo
- `frascic` — Frasear sobre una base cíclica: cuándo empezar y terminar
- `phm` — Modelos de frase
- `prg` — Armar una progresión
- `markinlm` — Frases preparadas y leitmotivs desplazados

**Forma: D. Baker**
- `bakdram` — Recursos dramáticos para improvisar
- `baktens` — Psicología de la tensión en la improvisación
- `bakav` — Conceptos avanzados para el improvisador moderno

**Forma: Dean**
- `deanjazz` — Cuatro recursos para improvisar sobre jazz
- `deantec` — Tres técnicas generales de improvisación
- `deanrit` — Cuatro recursos rítmicos
- `deanresp` — Copiar, complementar, contrastar
- `deantimbre` — Cuando el ritmo se vuelve altura
- `deangrupo` — Grupo, dirección y partituras-marco

**Estilos y repertorio**
- `cme` — Chord melody en el piano
- `gen` — Géneros en el piano
- `gx` — Más géneros (blues, rock, samba, candombe…)
- `lib` — Biblioteca: estudios completos
- `mez` — Género + melodía
- `fmz` — Formas completas
- `neo` — Neo soul (Kellman)
- `osc` — Oscar Peterson: ejercicios
- `bgw` — Boogie-woogie: bajo y mano derecha

**Estilos: Tango**
- `tgo` — Piano tango: los recursos (De Elia–Trepiana)
- `armtg` — Armonía del tango: progresiones, intercambio modal y acordes alterados
- `ritmtg` — El lenguaje rítmico del tango: marcatos, síncopas y 3-3-2
- `frastg` — Fraseo del tango: cerrado, abierto y extendido
- `tan` — Tango: piano y guitarra

**Estilos: Folklore y Latinoamérica**
- `fk` — Folklore en el piano (todas las especies)
- `fla` — Flamenco al piano: compás, modo y cadencia
- `brp` — Piano brasileño: historia y la célula del garfo
- `sal` — Salsa y timba: clave, montuno y tumbao
- `cdb` — Candombe: patrones de piano

**Oído y recursos**
- `oid` — Ejercicios de oído
- `rec` — Otros recursos

### Guitarra


**Técnica básica (Leavitt)**
- `tecgui` — Técnica básica de guitarra (Leavitt)

**Técnica: Carcassi (intermedio)**
- `tecgui2` — Técnica de guitarra: mano derecha e izquierda clásicas (Carcassi)

**Técnica: diapasón y tríadas**
- `diapason` — Diapasón: dónde está cada nota de la escala
- `gts` — Tríadas de guitarra por set de cuerdas
- `gtgt` — Guide-tone chords y tríadas sobre el bajo (guitarra)
- `gtarea` — Armonización por tríadas de área (guitarra)
- `gtdrp` — Drop 2, drop 3 e inversiones en el diapasón (guitarra)
- `ras` — Rasguidos de guitarra

**Armonía aplicada (Ozán)**
- `gtdom` — Dominantes y sensibles secundarios en el diapasón (guitarra)
- `gtsub` — Two-fives con voicings: sustitución por áreas (guitarra)

**Armonía aplicada (Barry Harris)**
- `gtbhd` — Barry Harris en el diapasón: drop voicings de las 4 estructuras (guitarra)
- `gtmonk` — Monk Moves: pasos cromáticos entre terceras (guitarra)

**Armonía aplicada (Malosetti)**
- `gtmodos` — Modos de la escala mayor: acorde y diapasón (guitarra)

**Lenguaje bebop (Christiansen)**
- `gtbbp` — Bebop en una cuerda y «3 a la ♭9» (guitarra)

**Técnica y comping (Beato)**
- `gtbassline` — Líneas de bajo para comping: acercamiento diatónico y cromático (guitarra)
- `gtcomp` — Comping percusivo: patrones «finger click» (guitarra)

**Contrapunto en la guitarra**
- `gtcpt` — Contrapunto en la guitarra: solo (con los dedos) y a dos guitarras

**Armonía: tango**
- `ritmgt` — Ritmos de acompañamiento en la guitarra de tango
- `bordgt` — Bordoneos y rellenos en la guitarra de tango
- `girosgt` — Giros armónicos de la guitarra de tango
- `bajoacgt` — Bajo caminante combinado con acordes en la guitarra de tango

### Bajo


**Técnica básica (Hal Leonard)**
- `tecbaj` — Técnica básica de bajo (Hal Leonard Bass Method)

**Técnica: específica**
- `bjo` — Bajo: técnica específica
- `bjoac` — Bajo: arpegios de acorde y tensiones (Appleman/Viola)
- `bjotap` — Tapping a dos manos: martillo y ligado (bajo, EMPA)

**Tríadas por posición (Guin)**
- `bjtri` — Tríadas en el bajo por posición de mano (Guin)

**Armonía**
- `acbajo` — Acordes en el contrabajo: dobles, omisiones y afinaciones alternativas
- `bajcrom` — Bajos cromáticos: armonizar con bajo ascendente/descendente

### Vientos


**Técnica básica: trompeta (Arban)**
- `tectrp` — Técnica básica de trompeta (Arban)

**Técnica: Clarke (intermedio)**
- `tectrp2` — Técnica de trompeta: resistencia y flexibilidad (Clarke)

**Técnica básica: flauta dulce contralto (Videla)**
- `tecflt` — Técnica básica de flauta dulce contralto (Videla)

**Técnica: orquestación**
- `wnd` — Instrumentos melódicos: trompeta y saxo
- `sxi` — Inflexión y efectos en el saxo
- `valv` — Metales naturales y con válvulas: cómo se completa la serie armónica
- `fammet` — La familia de los metales: de la trompeta a la tuba
- `metsor` — Metales: sordinas y otros recursos de color
- `carld` — El carácter expresivo de los instrumentos de lengüeta doble
- `claracus` — Por qué el clarinete sube una 12ª (y no una octava)
- `lenged` — La lengüeta doble: cómo se hace, y qué significan sus variantes
- `acusv` — Por qué cada viento "rompe" distinto: tubo abierto vs. cerrado, cónico vs. cilíndrico

### Cuerdas (arco)


**Técnica**
- `cuetec` — Cuerdas: técnica de arco, pizzicato y efectos
- `armon` — Armónicos naturales y artificiales
- `lut` — Cómo amplifica el cuerpo del violín: puente, alma, efes y arco

**Técnica: tango**
- `vioeftg` — Efectos de percusión del violín en el tango

### Percusión


**Técnica**
- `timb` — Timbales: afinación, enlaces y el problema de los acordes
- `percot` — Las demás percusiones: de altura fija y de altura indefinida
- `batest` — Batería: patrones básicos por estilo

**Armonía: clave**
- `clv` — Clave contra instrumentos (Campos, Marchand)

**Técnica: tango**
- `batertg` — La batería en el tango moderno: del octeto electrónico al ride de jazz

### Arreglos y orquesta


**Arreglo: forma y plan**
- `arrp` — Forma y plan de un arreglo
- `arrb` — Escribir para la base: cifrado y batería
- `basejd` — Cómo anotar la base en un arreglo de jazz: piano, bajo y batería
- `arrm` — Análisis melódico: función de cada nota
- `pnocrd` — Del piano a las cuerdas: figuración pianística

**Escritura a varias voces**
- `sol` — Solis: arreglo en bloque a 2 y 3 voces
- `nge` — Notas guía, enlaces y spread
- `dosvocd` — Escribir para dos voces: armonización, homofonía y contrapunto
- `tresvd` — Escribir para tres voces: tríada, cuartal o cluster
- `armmeld` — Armonizar una melodía: paralelismo diatónico, cromático y tonicización

**Armonía para el arreglo: bitonalidad (D. Baker)**
- `bkar` — Bitonalidad: qué tríada o acorde va arriba de cada acorde

**Análisis de textura orquestal (W. Piston)**
- `pstex` — Reducir la textura a sus líneas funcionales

**Orquestar una línea: protagonista o acompañamiento (A. Blatter)**
- `bllin` — Orquestar una línea: protagonista o acompañamiento

**Equilibrio de sonoridades (Ch. Koechlin)**
- `koevol` — Volumen e intensidad no son lo mismo

**Reglas de legibilidad y aproximación disminuida (G. Lindsay)**
- `lndapr` — La regla de la 9ª♭, límites graves y aproximación disminuida

**Arreglo flexible para número variable de instrumentos (R. Alchourrón)**
- `alcmult` — Arreglo comodín: escribir para un número variable de instrumentos

**Orquestación**
- `orq` — Instrumentos de la orquesta: clasificación y transposición
- `balan` — Balance orquestal: cuánto pesa cada instrumento
- `salaorq` — La sala y el tamaño de la orquesta
- `direc` — Dirección orquestal: la técnica de la batuta
- `espart` — Espejo perfecto de partituras

---

## 2. Glosario de conceptos

176 conceptos, cada uno con su definición de una línea tal como está en la app:

- **acordenomodal**: Un sus o un acorde con nota eliminada, nacido de una cadencia tonal que no llegó a resolver o de una nota de calidad quitada a propósito
- **acordepivote**: El acorde pivote: preservar la armonía básica en los compases impares y conectarlos por quintas, por grado o cromáticamente
- **acordesbarra**: Acordes con barra (slash chords)
- **acordesporgrado**: Catálogo de acordes posibles por grado (Metcalf)
- **acusticaviento**: Acústica de los instrumentos de viento (tubo/lengüeta)
- **agrupairreg**: Agrupar en cantidades que no son múltiplos parejos para que el acento del golpe rote por todos los dedos
- **analisisarmonico**: Análisis armónico de un tema (frase/región/dominante)
- **analisisfuncional**: Análisis funcional (tónica/subdominante/dominante)
- **analisismel**: Qué función cumple cada nota de una melodía frente al acorde: de acorde, de tensión, de aproximación, u omitible
- **anticipacion**: Anticipación armónica / rítmica
- **aproximaciones**: Notas de aproximación (diatónicas/cromáticas)
- **armarprogresion**: Armar y escuchar una progresión propia
- **armonianofuncional**: Armonía no funcional / acordes ambiguos
- **armoniatango**: Armonía del tango (análisis de repertorio)
- **armonicos**: Armónicos naturales y artificiales
- **armonizacionmelodia**: Armonizar una melodía
- **armonizarbajo**: Armonizar a partir del bajo
- **arpegioacorde**: Recorrer el acorde en arpegio, nota por nota
- **arpegioextendido**: Arpegios extendidos (9ª, 11ª, 13ª)
- **arrflex**: Un mismo arreglo que sirve para distinto número de instrumentos, duplicando notas del acorde en vez de agregar notas nuevas
- **aumentada**: La escala aumentada: dos tríadas aumentadas a 3ª menor, con sus tres entradas simétricas
- **bajoacerc**: Líneas de bajo por nota de acercamiento (diatónica/cromática)
- **bajoelectrico**: Técnica de bajo eléctrico
- **balanceorquestal**: Balance y equivalencias entre grupos orquestales
- **barryharris**: Método de Barry Harris (semitono, escalas, talleres)
- **base-arreglo**: Anotar la base (piano/bajo/batería) en un arreglo
- **bateriatango**: Batería en el tango (moderno y acústico)
- **bebop**: Escalas y lenguaje bebop
- **bigband**: Escritura para big band: voicings de sección y técnicas de arreglo a cuatro o más voces
- **binternario**: Sensación binaria vs. ternaria
- **bitonalidad**: Bitonalidad: superponer una estructura completa sobre otra
- **blockchord**: Block chords
- **bloqueshearing**: Melodía doblada a la octava + tres voces internas elegidas por calidad de acorde (fundamental/3ª/7ª, o fundamental/5ª/7ª en semidisminuido y disminuido)
- **boogiewoogie**: Boogie-woogie: bajo fijo y mano derecha
- **cadenciamodal**: Fuerza cadencial en armonía modal
- **cadencias**: Cadencias armónicas
- **candombe**: Candombe (patrones rítmicos)
- **celulamotivica**: Desarrollo de células/motivos melódicos
- **centrotonal**: Todo acorde dominante o menor implica, por sí solo, la tonalidad de otro lugar
- **chordmelody**: Chord melody (melodía en distintas voces)
- **clarinete**: Acústica del clarinete (tubo cerrado)
- **clave**: Clave y organización rítmica
- **comping**: Comping de piano
- **compperc**: Comping percusivo (golpes apagados, sin rasgueo)
- **contornoarmonico**: Organizar varios acordes modales como una curva con forma: reposo y transición, áreas cadenciales, punto de clímax y relación entre primer y último acorde
- **contrabajoacordes**: Acordes y afinaciones alternativas en el contrabajo
- **contracanto**: Contracanto (pasivo/activo, armonizado)
- **contrapunto**: Contrapunto especie a especie
- **contrapuntoinvertible**: Contrapunto invertible: una voz transportada una octava, décima o docena, con la tabla aritmética de qué intervalo se vuelve cuál
- **corchetesflechas**: El sistema Berklee de corchetes y flechas: anotar dominantes y ii–7 de acercamiento que no tienen número romano razonable
- **cpguit**: Contrapunto de dos voces específico de la guitarra: movimiento, cuerdas no adyacentes
- **cpopia**: Contrapunto improvisado al piano: repartir bajo y melodía entre las dos manos
- **cuartal**: Armonía cuartal
- **cuartalinv**: Inversiones de una pila cuartal: qué nota queda en el bajo
- **cuerdasarco**: Familia de cuerdas frotadas (violín a contrabajo)
- **deanimprov**: Recursos de improvisación de R. T. Dean
- **decimasswing**: Una 3ra desplazada una octava: el sistema de bajo abierto de Teddy Wilson, con posiciones permitidas según la calidad del acorde
- **desplazamiento**: Desplazamiento rítmico / cruce de acentos
- **diapasoninteractivo**: Diapasón: ubicar notas y escalas en el mástil
- **digitacionbajo**: Digitación y posición en el diapasón (bajo)
- **direccion**: Dirección orquestal
- **disenointervalico**: Líneas melódicas armadas a partir de intervalos de salto
- **disminuidopreparacion**: Disminuidos como preparación/dominante sin fundamental
- **disposicionacordes**: Disposición de acordes en el teclado
- **dominanteoculto**: Dominante encubierto (menor melódica)
- **dominantescontiguos**: Dominantes contiguos y progresiones patrón
- **domsecundario**: Dominantes y sensibles secundarios
- **doriocentrico**: Alteraciones dorio-céntricas
- **drop2**: Drop 2 y voicings cerrados
- **efectospercusionviolin**: Efectos de percusión del violín en el tango
- **enlaceacordes**: Enlace de acordes (fuerte/débil/superfuerte)
- **escala4notas**: Escalas de cuatro notas
- **escaladisminuta**: Escala diminuta
- **escalaporacorde**: Escala para cada tipo de acorde
- **escalasencadenadas**: Escalas encadenadas sin volver a la fundamental
- **escalasmenores**: Por qué existen las variantes de la escala menor
- **escrituravoces**: Escribir para varias voces/instrumentos
- **espejopartitura**: Espejo de partituras (invertir la mano de la melodía)
- **estructurasconstantes**: Estructuras constantes y división simétrica
- **estructurasuperior**: Estructuras superiores (TES / upper structures)
- **figuracionpianistica**: Traducir figuración pianística a cuerdas
- **finalesjazz**: Finales y extensiones de tag
- **flamenco**: Flamenco: compás, modo y cadencia
- **folkloreargentino**: Folklore argentino (piano)
- **formaarreglo**: Forma y plan de un arreglo (etapas de planeamiento)
- **formasolo**: Planificar la forma de un solo (curva de intensidad)
- **funcionmelodica**: Función de cada nota de la melodía (óbvia/tensión/aproximación)
- **genealogia**: Genealogía de géneros / células rítmicas compartidas
- **generosiiv**: El II–V–I en distintos géneros
- **goalnote**: Método de la nota-meta (Goal-Note Method)
- **grupoarmonico**: Clasificar un tema por cómo se organiza su sucesión de acordes: tonal, modal, cromático o no modal, y las tres variantes de lo modal (vertical, plateau, linear) según ritmo armónico, bajo y tonalidad de casa
- **gtstriada**: Tríadas de guitarra (sets de cuerdas, superposición)
- **guidetone**: Guide-tone chords (notas guía: 3ª y 7ª)
- **guitarratango**: Guitarra de tango: recursos de acompañamiento
- **hexatonica**: Escalas hexatónicas como atajo entre dos opciones
- **inflexionsax**: Inflexión y efectos en el saxo
- **intercambiomodal**: Intercambio modal (préstamo de acordes del modo paralelo)
- **inversionacordes**: Inversiones de acordes como recurso de enlace
- **lecturacifrado**: Lectura crítica de cifrados
- **lengueta**: Lengüetas simples y dobles
- **lenguetadoble**: Instrumentos de lengüeta doble
- **lidiocromatico**: Nombrar una escala de 7 notas por su tónica lidia (apilando quintas) en vez de por su tónica mayor, y ver el acorde como el modo de esa escala madre que arranca en su fundamental
- **manouche**: Jazz gitano: escala-acorde sobre el acorde mayor
- **masgeneros**: Patrones básicos de géneros populares
- **matizsonoro**: Matices de ejecución: articulación, vibrato, ataque y ubicación rítmica
- **matrixkey**: Matrix Key: una nota en sus siete tonalidades
- **menuvoicings**: Menú de voicings por grado de la melodía
- **metales**: Acústica y afinación de los metales
- **metalesorq**: Metales orquestales
- **modalogyglosario**: Glosario de términos de Modalogy
- **modelosfrase**: Modelos de frase (Terefenko)
- **modoscromaticos**: Los doce modos cromáticos
- **modosfolkloricos**: Modos folclóricos (nordestino, blues)
- **modosmayor**: Modos de la escala mayor y su acorde
- **motivo**: El motivo y su desarrollo
- **movfundamentales**: Movimiento de fundamentales
- **neosoul**: Neo soul: voicings y vocabulario
- **nivelesarmonicos**: Pensar un pasaje de acordes con más o menos detalle según haga falta: una sola escala para toda la zona, el II–V alternado, o el color exacto del V
- **nivelestiempo**: Melodía, armonía y ritmo como tres capas de pulso a distinta velocidad, y su superposición
- **notaevitada**: Notas evitadas sobre un acorde
- **notameta**: Sincronizar las notas del acorde con los tiempos fuertes del compás, y frasear en pickups que llegan a una nota meta en "1" o "3"
- **notapivote**: Nota pivote entre tonalidades
- **notasajenas**: Notas ajenas / sonidos reales y ajenos
- **ornamentacion**: Ornamentación rítmica y melódica
- **orquestacion**: Orquestación: timbre y balance
- **outlinemelodico**: Outlines melódicos comunes (arpegio + nota de aproximación)
- **pardostriadas**: Pares de tríadas
- **patronesbateria**: Patrones básicos de batería por estilo
- **patronesjazz**: Patrones de jazz (digital patterns)
- **pentatonica**: Escalas pentatónicas aplicadas al jazz
- **pentgen**: Generar una pentatónica a partir de un modo de 7 notas o de un par de tricordios, en vez de memorizarla suelta
- **percusionorq**: Percusión orquestal
- **pianobrasileno**: Estilos de piano brasileño
- **pianojazzjoven**: Método de piano jazz para jóvenes (Peterson)
- **pianotango**: Piano en el tango (fraseo y melodía)
- **pook**: El mismo grupo de 7 acordes fijos en el pentagrama, reinterpretado bajo una armadura distinta en cada una de las 13 tonalidades del orden POOK
- **preferenciascoltrane**: Preferencias estilísticas de Coltrane
- **preguntarespuesta**: Pregunta, respuesta y enunciado melódico
- **rasguidos**: Rasguidos de guitarra (folklore)
- **realirreal**: Acordes/tonalidades reales e irreales
- **rearmonizacionmodal**: Rearmonización modal
- **rearmonizarfolklore**: Rearmonización en el folklore
- **rearmonizarmelodia**: Rearmonizar respetando la melodía
- **recursosdramaticos**: Recursos dramáticos para improvisar (D. Baker)
- **relativosampliados**: Relativos en sentido ampliado (7 centros posibles por armadura)
- **resoluciondecept**: Resolución decepcionante
- **ritmobebop**: Patrones rítmicos del bebop
- **ritmomelodico**: Dónde ubicar un grupo de notas dentro del compás: corridas, catálogo combinatorio, hemiolas y polirritmos
- **ritmotango**: Ritmo del tango (marcatos, síncopas, pesantes)
- **rutinapractica**: Cómo repartir el tiempo de práctica entre entrada en calor, habilidades puntuales y trabajo creativo sobre temas
- **salsapiano**: Piano de salsa/timba (montuno, cifrado, mano izquierda)
- **secuenciamodal**: Correr un motivo grado por grado a través de un modo
- **seriearmonica**: Serie armónica como origen de los acordes
- **sesentaacordes**: Toda la armonía reducida a 5 calidades de acorde × 12 fundamentales
- **simetriaradial**: Simetría radial entre escalas
- **sincopajazz**: El acento que interrumpe el pulso esperado, en sus niveles rítmico, melódico, compuesto y múltiple
- **soli**: Soli (armonización a varias voces)
- **sordinasmetales**: Sordinas y recursos de color en los metales
- **spreadvientos**: Spread a 5 voces para vientos (estilo big-band)
- **sustitucion**: Sustitución armónica
- **sweep**: Barrido continuo (sweep picking)
- **tangoinstrumentos**: Rol de cada instrumento en el tango
- **tappingbajo**: Tapping a dos manos (hammer-on, pull-off, tap) en el bajo
- **tecbasica**: Técnica básica del instrumento
- **tecnicapiano**: Técnica de piano y guitarra (ejercicios clásicos)
- **tecnicaviento**: Técnica de instrumentos de viento
- **tensiones**: Acordes con tensiones (posiciones A/B)
- **tetracordios**: Armar escalas combinando tetracordios
- **textura**: Textura de la canción popular
- **texturafuncional**: Separar una textura orquestal densa en pocas líneas funcionales, más allá de cuántos instrumentos toque cada una
- **tonalidadescercanas**: Mapa de tonalidades cercanas
- **tonomenor**: El tono menor y sus 14 acordes
- **triadasarea**: Tríadas de área armónica (tónica/subdominante/dominante)
- **triadasbajo**: Tríadas sobre el bajo (slash chords)
- **vocesinternas**: Voces internas / voice leading
- **volintens**: Volumen (masa) e intensidad (penetración) de un instrumento son dos cosas distintas, y a veces van en direcciones opuestas

---

## 3. Fuentes y citas, sección por sección

### Acordes con barra  `(sla)`

**Libros/fuentes citados en esta sección:**
- A. Jaffe — Jazz Harmony
- M. Levine — The Jazz Theory Book

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Acordes con barra» — M. Levine, *The Jazz Theory Book* (cap. 5 «Slash chords») [acordesbarra]
- «(coincide con patrón dinámico)» — A. Jaffe, *Jazz Harmony* (cap. 14 «Slash Chords and Hybrid Chord Voicings», p. 175 PDF (impresa p. 173)) [acordesbarra]

### Acordes cuartales  `(modquart)`

**Libros/fuentes citados en esta sección:**
- J. Brent — Modalogy
- J. Brent (pról. R. Rawlins) — Modalogy: Scales, Modes & Chords
- Modalogy

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Acordes cuartales» — J. Brent, *Modalogy* (sección «Quartals») [cuartal]
- «(coincide con patrón dinámico)» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (p. 200 impreso (cap. «Quartals» — estructura de 3 notas apiladas en 4as)) [cuartal]
- «(coincide con patrón dinámico)» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (p. 200 impreso (cap. «Quartals»)) [cuartal]
- «(coincide con patrón dinámico)» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (p. 200 impreso (cap. «Quartals»)) [cuartal]

### Acordes disminuidos: el sistema de preparación  `(dimp)`

**Libros/fuentes citados en esta sección:**
- Armonía funcional aplicada a la guitarra
- Harmonia, método prático
- I. Guest — Harmonia, método prático Vol. 1
- R. Felts — Techniques of Rearmonization

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Acordes disminuidos: el sistema de preparación» — I. Guest, *Harmonia, método prático Vol. 1* (sección «Preparação diminuta») [disminuidopreparacion]
- «(coincide con patrón dinámico)» — R. Felts, *Techniques of Rearmonization* (cap. 12 «Diminished Seventh Chords», p. 112 PDF (impresa p. 113) — el °7 como V7(♭9) sin fundamental) [disminuidopreparacion]

### Acordes en bloque: la melodía en octavas + tres voces internas  `(mehshe)`

**Libros/fuentes citados en esta sección:**
- J. Mehegan (inspiración, no transcripción) — Jazz Improvisation 3: Swing and Early Progressive Piano Style

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Acordes en bloque: la melodía en octavas + tres voces internas» — J. Mehegan (inspiración, no transcripción), *Jazz Improvisation 3: Swing and Early Progressive Piano Style* (Sección IV (George Shearing), Lecciones 45 «The Five Qualities» (p. 129 del PDF reparado, impresa p. 130), 46 «The Melodic Positions» (p. 142, impresa p. 143) y 47 «Chromatic Melodic Positions» (p. 148, impresa p. 149)) [bloqueshearing]

### Acordes en el contrabajo: dobles, omisiones y afinaciones alternativas  `(acbajo)`

**Libros/fuentes citados en esta sección:**
- Acordes para contrabaixo
- S. Pereira — Acordes para contrabaixo

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Acordes en el contrabajo: dobles, omisiones y afinaciones alternativas» — S. Pereira, *Acordes para contrabaixo* (secciones «Transposição», «Dobras e notas omitidas» y «Recursos de afinação») [contrabajoacordes]

### Acordes no modales: el sus que viene de una cadencia que no se resolvió  `(rmnom)`

**Libros/fuentes citados en esta sección:**
- R. Miller — Modal Jazz Composition and Harmony, Vol. 1

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Acordes no modales: el sus que viene de una cadencia que no se resolvió» — R. Miller, *Modal Jazz Composition and Harmony, Vol. 1* (cap. VI «Non-Modal Chords», PDF pp. 42-43 (impresas pp. 38-39)) [acordenomodal]

### Acordes y tonalidades reales e irreales  `(realirreal)`

**Libros/fuentes citados en esta sección:**
- J. Brent (pról. R. Rawlins) — Modalogy: Scales, Modes & Chords
- Modalogy: Scales, Modes & Chords — The Primordial Building Blocks of Music

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Acorde real» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (pp. 97-98 («Harmonic Environments»: Real/Unreal Chords y Keys)) [realirreal]
- «Acorde irreal» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (pp. 97-98 («Harmonic Environments»: Real/Unreal Chords y Keys)) [realirreal]
- «Tonalidad real» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (pp. 97-98 («Harmonic Environments»: Real/Unreal Chords y Keys)) [realirreal]
- «Tonalidad irreal» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (pp. 97-98 («Harmonic Environments»: Real/Unreal Chords y Keys)) [realirreal]

### Agrupamientos irregulares: igualar la fuerza de los cinco dedos  `(mehsil)`

**Libros/fuentes citados en esta sección:**
- J. Mehegan (inspiración, no transcripción) — Jazz Improvisation 3: Swing and Early Progressive Piano Style

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Agrupamientos irregulares: igualar la fuerza de los cinco dedos» — J. Mehegan (inspiración, no transcripción), *Jazz Improvisation 3: Swing and Early Progressive Piano Style* (Sección V (Horace Silver), Lección 55 «Technique», pp. 169-170 del PDF reparado (impresa: pp. 169-170)) [agrupairreg]

### Alteraciones dorio-céntricas  `(dorcent)`

**Libros/fuentes citados en esta sección:**
- J. Brent y A. Barkley — Modalogy: Scales, Modes & Chords
- Modalogy: Scales, Modes & Chords — The Primordial Building Blocks of Music

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Alteraciones dorio-céntricas» — J. Brent y A. Barkley, *Modalogy: Scales, Modes & Chords* (sección «Dorian Centric Alterations») [doriocentrico]

### Análisis armónico a la manera de Jack Reilly: frase, región y dominante secundaria  `(analreilly)`

**Libros/fuentes citados en esta sección:**
- J. Reilly — The Harmony of Bill Evans
- Teoría de la armonía
- The Harmony of Bill Evans

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Análisis armónico a la manera de Jack Reilly: frase, región y dominante secundaria» — J. Reilly, *The Harmony of Bill Evans* (análisis de «Peri's Scope») [analisisarmonico]

### Análisis funcional: Tónica, Subdominante, Dominante  `(func)`

**Libros/fuentes citados en esta sección:**
- Harmonia, método prático
- I. Guest — Harmonia, método prático Vol. 2
- R. Felts — Techniques of Rearmonization

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Análisis funcional: Tónica, Subdominante, Dominante» — I. Guest, *Harmonia, método prático Vol. 2* (3ª parte «Harmonia funcional») [analisisfuncional]
- «(coincide con patrón dinámico)» — R. Felts, *Techniques of Rearmonization* (cap. 1 «Simple Substitution», p. 6 PDF (impresa p. 7) — las tres familias funcionales (T/SD/D) de los acordes diatónicos) [analisisfuncional]

### Análisis melódico: función de cada nota  `(arrm)`

**Libros/fuentes citados en esta sección:**
- Arranjo, método prático
- I. Guest — Arranjo, método prático Vol. 1
- R. Alchourrón — Composición y arreglos de música popular

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Análisis melódico: qué función cumple cada nota» — I. Guest, *Arranjo, método prático Vol. 1* (sección «Análise melódica») [funcionmelodica]
- «(coincide con patrón dinámico)» — R. Alchourrón, *Composición y arreglos de música popular* (3ª parte «Arreglos», lección 10 «Formaciones instrumentales» (metales) y lección 5 (cuerdas), «Armonización de notas ajenas al acorde» — acordes incompletos, p. 94 PDF (impresa p. 92)) [analisismel]

### Aproximación armónica en bloque  `(aprx)`

**Libros/fuentes citados en esta sección:**
- Arranjo, método prático
- I. Guest — Arranjo, método prático Vol. 2

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Aproximación armónica en bloque» — I. Guest, *Arranjo, método prático Vol. 2* (sección «Aproximação harmônica») [aproximaciones]

### Aproximaciones  `(apx)`

**Libros/fuentes citados en esta sección:**
- B. Ligon — Jazz Theory Resources
- Jazz Improvisation Using Simple Melodic Embellishment
- Jazz Theory Resources
- M. Titlebaum — Jazz Improvisation Using Simple Melodic Embellishment
- Сборник упражнений по мелодической фигурации джаза

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Diatónica o cromática: qué cambia» — B. Ligon, *Jazz Theory Resources* (cap. 4 «Triadic Generalization», p. 71 (passing tones diatonicos y cromaticos)) [aproximaciones]
- «Por qué sobre notas reales» — B. Ligon, *Jazz Theory Resources* (cap. 4 «Triadic Generalization», pp. 69-70) [aproximaciones]
- «Cómo practicarlo» — M. Titlebaum, *Jazz Improvisation Using Simple Melodic Embellishment* (vecinas diatonicas y cromaticas, encierros) [aproximaciones]

### Armar escalas con tetracordes  `(modtetra)`

**Libros/fuentes citados en esta sección:**
- J. Brent (pról. R. Rawlins) — Modalogy: Scales, Modes & Chords
- J. Brent y A. Barkley — Modalogy
- Modalogy

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Armar escalas combinando 2 tetracordes» — J. Brent y A. Barkley, *Modalogy* («Descriptive Tetrachord Nomenclature») [tetracordios]
- «(coincide con patrón dinámico)» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (pp. 183-186 impreso (cap. Altered Scale / dim-WT, dos tetracordios)) [hexatonica]
- «(coincide con patrón dinámico)» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (pp. 183-186 impreso (cap. Altered Scale / dim-WT)) [hexatonica]

### Armar la rutina diaria: las 18 actividades de Coker  `(cokhtp)`

**Libros/fuentes citados en esta sección:**
- J. Coker — How To Practice Jazz

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Armar la rutina diaria: las 18 actividades de Coker» — J. Coker, *How To Practice Jazz* (cap. 3 «Structuring Your Practice Time», PDF pp. 51-56 (impresas pp. 38-43); descripciones de cap. 2, PDF pp. 34-35 y 40 (impresas pp. 22-23 y 28)) [rutinapractica]

### Armar una progresión  `(prg)`

### Armonía cuartal (Soria)  `(cua)`

**Libros/fuentes citados en esta sección:**
- G. Soria — Piano Armonico II
- Piano Armónico II
- R. Alchourrón — Composición y arreglos de música popular

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Qué es» — G. Soria, *Piano Armonico II* (clases 7 y 8 — acordes y escalas armonizadas por cuartas (3 y 5 notas), «planing») [cuartal]
- «Combinarlo con tensiones» — G. Soria, *Piano Armonico II* (clases 7 y 8 — comping cuartal sobre vamp modal combinado con acordes con tensiones) [cuartal]
- «(coincide con patrón dinámico)» — R. Alchourrón, *Composición y arreglos de música popular* (3ª parte «Arreglos», lección 13 «Otras técnicas», «Armonización en cuartas», p. 95 PDF (impresa p. 93)) [cuartal]

### Armonía del tango: progresiones, intercambio modal y acordes alterados  `(armtg)`

**Libros/fuentes citados en esta sección:**
- La armonía en el tango. Un estudio desde el análisis armónico
- P. Martin Vidal y C. Púa Reyes — La armonía en el tango. Un estudio desde el análisis armónico

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Por 2das (la más común)» — P. Martin Vidal y C. Púa Reyes, *La armonía en el tango. Un estudio desde el análisis armónico* (pp. 81-86 (cap. 2, Progresión armónica por grados conjuntos)) [armoniatango]
- «Por 3ras y por 4tas» — P. Martin Vidal y C. Púa Reyes, *La armonía en el tango. Un estudio desde el análisis armónico* (pp. 86-88 (cap. 2, Progresión armónica por grados conjuntos)) [armoniatango]
- «IVm: el más frecuente» — P. Martin Vidal y C. Púa Reyes, *La armonía en el tango. Un estudio desde el análisis armónico* (pp. 92-96 (cap. 3, Intercambio modal)) [armoniatango, intercambiomodal]
- «Cambio de modo entre estrofa y estribillo» — P. Martin Vidal y C. Púa Reyes, *La armonía en el tango. Un estudio desde el análisis armónico* (pp. 99-101 (cap. 3, Intercambio modal)) [armoniatango, intercambiomodal]
- «V menor: color sin cambiar de tono» — P. Martin Vidal y C. Púa Reyes, *La armonía en el tango. Un estudio desde el análisis armónico* (pp. 89-91 (cap. 3, Intercambio modal)) [armoniatango, intercambiomodal]
- «Sextas aumentadas: 3 sabores» — P. Martin Vidal y C. Púa Reyes, *La armonía en el tango. Un estudio desde el análisis armónico* (pp. 111-124 (sexta aumentada)) [armoniatango]
- «Cómo cambia la velocidad de cambio de acorde» — P. Martin Vidal y C. Púa Reyes, *La armonía en el tango. Un estudio desde el análisis armónico* (pp. 133-137 (ritmo armónico)) [armoniatango]

### Armonía por intervalos: cuartas, segundas y clusters  `(armiv)`

**Libros/fuentes citados en esta sección:**
- D. Cope — Techniques of the Contemporary Composer
- Techniques of the Contemporary Composer

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Armonía por intervalos: cuartas, segundas y clusters» — D. Cope, *Techniques of the Contemporary Composer* (cap. 5 «Interval Exploration») [cuartal]

### Armónicos naturales y artificiales  `(armon)`

**Libros/fuentes citados en esta sección:**
- S. Adler — The Study of Orchestration
- The Study of Orchestration

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Armónicos naturales y artificiales» — S. Adler, *The Study of Orchestration* (cap. 2, sección «Harmonics») [armonicos]

### Armonización por tríadas de área (guitarra)  `(gtarea)`

**Libros/fuentes citados en esta sección:**
- P. Bellora — «Armonización con tríadas» (pedrobellora.com.ar)

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Cómo practicarlo (según el autor)» — P. Bellora, *«Armonización con tríadas» (pedrobellora.com.ar)* (documento completo, 6 p.) [triadasarea]
- «El caso de la tríada disminuida (grado 7)» — P. Bellora, *«Armonización con tríadas» (pedrobellora.com.ar)* (documento completo, 6 p.) [triadasarea]

### Armonizar sobre el bajo  `(moo)`

**Libros/fuentes citados en esta sección:**
- G. Moody — Handbook of Harmony Substitutions and Passing Chords

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Armonizar sobre el bajo» — G. Moody, *Handbook of Harmony Substitutions and Passing Chords* [armonizarbajo]

### Armonizar una melodía: paralelismo diatónico, cromático y tonicización  `(armmeld)`

**Libros/fuentes citados en esta sección:**
- B. Dobbins — Jazz Arranging and Composing: A Linear Approach
- Jazz Arranging and Composing: A Linear Approach

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Paralelismo diatónico» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 12-16 (cap. 1, Melody Harmonization)) [armonizacionmelodia]
- «Paralelismo cromático» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 12-16 (cap. 1, Melody Harmonization)) [armonizacionmelodia]
- «Tonicización» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 12-16 (cap. 1, Melody Harmonization)) [armonizacionmelodia]
- «El mismo tramo, con las tres técnicas» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 12-16 (cap. 1, Melody Harmonization)) [armonizacionmelodia]
- «El enfoque lineal» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 12-16 (cap. 1, Melody Harmonization)) [armonizacionmelodia]
- «Primero las notas de acorde, después las de paso» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 12-16 (cap. 1, Melody Harmonization)) [armonizacionmelodia]
- «6ta. o 7ma. en el acorde menor: según su función» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 12-16 (cap. 1, Melody Harmonization)) [armonizacionmelodia]

### Arpegios extendidos  `(ext)`

**Libros/fuentes citados en esta sección:**
- M. Arriazu — libro de Armonía

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Arpegios extendidos» — M. Arriazu, *libro de Armonía* (cap. 1) [arpegioextendido]

### Arreglo comodín: escribir para un número variable de instrumentos  `(alcmult)`

**Libros/fuentes citados en esta sección:**
- R. Alchourrón — Composición y arreglos de música popular

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Arreglo comodín: escribir para un número variable de instrumentos» — R. Alchourrón, *Composición y arreglos de música popular* (3ª parte «Arreglos», lección 13 «Sugerencias y comentarios», sección «Arreglo múltiple (comodín)», p. 93 PDF (impresa p. 91)) [arrflex]

### Arriazu, clase 2: dominantes ocultos de la menor melódica  `(ar2)`

**Libros/fuentes citados en esta sección:**
- M. Arriazu — Curso de Rearmonización

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Arriazu, clase 2: dominantes ocultos de la menor melódica» — M. Arriazu, *Curso de Rearmonización* (clase 2 (2026)) [dominanteoculto]

### Arriazu: otras escalas y grados  `(mmx)`

**Libros/fuentes citados en esta sección:**
- M. Arriazu — Curso de Rearmonización

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «El concepto de Arriazu con otras escalas y otros grados» — M. Arriazu, *Curso de Rearmonización* (clase 2 (2026)) [sustitucion, dominanteoculto]

### Bajo caminante combinado con acordes en la guitarra de tango  `(bajoacgt)`

**Libros/fuentes citados en esta sección:**
- J. Graciano — Método de guitarra tango
- Método de guitarra tango

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Cuatro patrones para combinar bajo y acorde» — J. Graciano, *Método de guitarra tango* (pp. 51-56 (cap. 6, Bajo caminante combinado con acordes)) [guitarratango]
- «Voces económicas para cada tipo de acorde» — J. Graciano, *Método de guitarra tango* (pp. 51-56 (cap. 6, Bajo caminante combinado con acordes)) [guitarratango]
- «Patrones de notas para el bajo marcatto» — J. Graciano, *Método de guitarra tango* (pp. 51-56 (cap. 6, Bajo caminante combinado con acordes)) [guitarratango]
- «Casos especiales de aproximación al bajo» — J. Graciano, *Método de guitarra tango* (pp. 51-56 (cap. 6, Bajo caminante combinado con acordes)) [guitarratango]

### Bajo caminante hacia el acorde pivote: tres caminos  `(mehtat)`

**Libros/fuentes citados en esta sección:**
- J. Mehegan (inspiración, no transcripción) — Jazz Improvisation 3: Swing and Early Progressive Piano Style

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Bajo caminante hacia el acorde pivote: tres caminos» — J. Mehegan (inspiración, no transcripción), *Jazz Improvisation 3: Swing and Early Progressive Piano Style* (Sección II (Art Tatum), Lección 34 «Walking — Bass Lines», pp. 106-110 del PDF reparado (impresa: p. 107 en adelante)) [acordepivote]

### Bajo: arpegios de acorde y tensiones (Appleman/Viola)  `(bjoac)`

**Libros/fuentes citados en esta sección:**
- R. Appleman y J. Viola — Chord Studies for Electric Bass

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Paso A: 1–3–5 y 1–3–5–7» — R. Appleman y J. Viola, *Chord Studies for Electric Bass* (Berklee Press, 1981) [arpegioacorde]
- «Paso B: agregar tensiones de a una (sólo dominante)» — R. Appleman y J. Viola, *Chord Studies for Electric Bass* (Berklee Press, 1981) [arpegioacorde, tensiones]
- «Cómo elegir la posición (Foreword, p. 3)» — R. Appleman y J. Viola, *Chord Studies for Electric Bass* (Foreword, p. 3) [digitacionbajo]
- «El sistema de dedos del libro» — R. Appleman y J. Viola, *Chord Studies for Electric Bass* (Foreword, p. 3) [digitacionbajo]
- «Practicá así (p. 5, Practice Procedures)» — R. Appleman y J. Viola, *Chord Studies for Electric Bass* («Practice Procedures», p. 5) [digitacionbajo, arpegioacorde]

### Bajo: técnica específica  `(bjo)`

**Libros/fuentes citados en esta sección:**
- 101 Bass Tips
- Acorde en el Bajo
- Arranjo, método prático
- Bass: escalas y arpegios
- C. Del Puerto y S. Vergara — The True Cuban Bass
- Classic Funk and R&amp;B Grooves for Bass
- D. Gazmuri — Método de Bajo eléctrico (Nivel Básico y Intermedio)
- De Bajo Candombe
- E. Friedland — Slap Bass: The Ultimate Guide
- G. Willis — 101 Bass Tips
- I. Guest — Arranjo, método prático Vol. 1
- J. des Prés — Classic Funk and R&B Grooves for Bass
- Jaco Pastorius / J. Jemmott — Modern Electric Bass
- M. Rodriguez — De Bajo Candombe
- Manual de arpegios
- Método de Bajo eléctrico
- Modern Electric Bass
- S. Pereira — Acorde en el Bajo
- Simplified Sight-Reading for Bass
- Slap Bass: The Ultimate Guide
- The True Cuban Bass

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «El árbol genealógico del bajo cubano (Del Puerto/Vergara)» — C. Del Puerto y S. Vergara, *The True Cuban Bass* (pp. 10-11 (taxonomía genealógica)) [genealogia, anticipacion]
- «Tres ideas sueltas de Gary Willis» — G. Willis, *101 Bass Tips* (pp. 5, 9-10 y 51 (Take the 5th; oido con hi-hat; digitacion imaginaria en armonicos falsos)) [bajoelectrico]
- «Candombe: el tumbado (Máximo Rodríguez)» — M. Rodriguez, *De Bajo Candombe* (pp. 2-11 (el tumbado y sus variantes)) [bajoelectrico]
- «Acordes en el bajo de 4 cuerdas (Sergio Pereira)» — S. Pereira, *Acorde en el Bajo* (pp. 8-9 (braçadeira, simetria de disminuidos y aumentados)) [bajoelectrico]
- «Vocabulario del slap (Ed Friedland)» — E. Friedland, *Slap Bass: The Ultimate Guide* (pp. 9-10 del PDF («The Hammer», «The Pressure Roll»)) [bajoelectrico]
- «Pensar rápido, no tocar rápido (Jaco Pastorius / J. Jemmott)» — Jaco Pastorius / J. Jemmott, *Modern Electric Bass* (prefacio de Jemmott (p. 3 del PDF): «think fast, as opposed to playing fast») [bajoelectrico]
- «Walking bass: la estructura mínima» — D. Gazmuri, *Método de Bajo eléctrico (Nivel Básico y Intermedio)* (estructura general del método (walking bass)) [bajoelectrico]
- ««Contrabajo» = «contracanto bajo» (Ian Guest)» — I. Guest, *Arranjo, método prático Vol. 1* (etimología de «contrabaixo»; la línea del bajo como contracanto) [bajoelectrico]
- «Muteo y «rake» de cuerdas (Josquin des Prés)» — J. des Prés, *Classic Funk and R&B Grooves for Bass* (p. 2 del PDF («String Muting and Raking»)) [bajoelectrico]

### Bajos cromáticos: armonizar con bajo ascendente/descendente  `(bajcrom)`

**Libros/fuentes citados en esta sección:**
- Cátedra de Lenguaje Musical III — Música Popular (FBA-UNLP) — «Bajos Cromáticos» (consigna de cátedra)

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Por qué entra justo ahí» — Cátedra de Lenguaje Musical III — Música Popular (FBA-UNLP), *«Bajos Cromáticos» (consigna de cátedra)* [domsecundario, inversionacordes]
- «Qué grados no se completan acá» — Cátedra de Lenguaje Musical III — Música Popular (FBA-UNLP), *«Bajos Cromáticos» (consigna de cátedra)* [domsecundario]

### Balance orquestal: cuánto pesa cada instrumento  `(balan)`

**Libros/fuentes citados en esta sección:**
- N. Rimsky-Korsakov — Principles of Orchestration
- Principles of Orchestration

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Equivalencias en forte» — N. Rimsky-Korsakov, *Principles of Orchestration* (cap. I, Comparación de resonancia entre grupos orquestales) [balanceorquestal]
- «En piano, casi todo se empareja» — N. Rimsky-Korsakov, *Principles of Orchestration* (cap. I, Comparación de resonancia entre grupos orquestales) [balanceorquestal]
- «Lo que no entra en la tabla» — N. Rimsky-Korsakov, *Principles of Orchestration* (cap. I, Comparación de resonancia entre grupos orquestales) [balanceorquestal]
- «La madera como puente universal» — N. Rimsky-Korsakov, *Principles of Orchestration* (cap. I, Comparación de resonancia entre grupos orquestales) [balanceorquestal]
- «Puntos de contacto concretos» — N. Rimsky-Korsakov, *Principles of Orchestration* (cap. I, Comparación de resonancia entre grupos orquestales) [balanceorquestal]
- «Una regla y una advertencia» — N. Rimsky-Korsakov, *Principles of Orchestration* (cap. I, Comparación de resonancia entre grupos orquestales) [balanceorquestal]
- «Orden de expresividad y de resistencia al oído» — N. Rimsky-Korsakov, *Principles of Orchestration* (cap. I, Comparación de resonancia entre grupos orquestales) [balanceorquestal]
- «Economía de color» — N. Rimsky-Korsakov, *Principles of Orchestration* (cap. I, Comparación de resonancia entre grupos orquestales) [balanceorquestal]

### Barry Harris  `(bh)`

**Libros/fuentes citados en esta sección:**
- transcripción de R. Clavell — clínica de Barry Harris en Buenos Aires (2017)

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Barry Harris» — transcripción de R. Clavell, *clínica de Barry Harris en Buenos Aires (2017)* [barryharris]

### Barry Harris en el diapasón: drop voicings de las 4 estructuras (guitarra)  `(gtbhd)`

**Libros/fuentes citados en esta sección:**
- A. Kingstone — The Barry Harris Harmonic Method for Guitar

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Por qué solo estas 4 estructuras» — A. Kingstone, *The Barry Harris Harmonic Method for Guitar* (cap. 1, §§1.1-1.3 (pp. 2-5)) [barryharris]
- «Drop 2 y drop 3, lado a lado» — A. Kingstone, *The Barry Harris Harmonic Method for Guitar* (cap. 1, apéndice (pp. 88-100)) [barryharris]

### Batería: patrones básicos por estilo  `(batest)`

### Bebop en una cuerda y «3 a la ♭9» (guitarra)  `(gtbbp)`

**Libros/fuentes citados en esta sección:**
- C. Christiansen — Essential Jazz Lines in the Style of Charlie Parker — Guitar Edition
- J. Coker — Elements of the Jazz Language for the Developing Improvisor

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Salto directo: 3ª → ♭9ª» — C. Christiansen, *Essential Jazz Lines in the Style of Charlie Parker — Guitar Edition* (p. 10 «3 to ♭9») [bebop]
- «Por el arpegio disminuido: 3ª–5ª–♭7ª–♭9ª» — C. Christiansen, *Essential Jazz Lines in the Style of Charlie Parker — Guitar Edition* (p. 10 «3 to ♭9») [bebop]
- «(coincide con patrón dinámico)» — J. Coker, *Elements of the Jazz Language for the Developing Improvisor* (cap. 4 «3-♭9», PDF pp. 37-38 (impresas pp. 26-27) — el mismo salto de 3ª a ♭9ª sobre un dominante, con y sin notas de relleno intermedias) [patronesjazz]

### Bebop: escalas y lenguaje  `(bbp)`

**Libros/fuentes citados en esta sección:**
- D. Baker — How to Play Bebop, Vol. 1
- D. Baker — How to Play Bebop, Vol. 2
- D. Baker — How to Play Bebop, Vol. 3
- Improvising with the Diminished Scale
- J. Coker — Elements of the Jazz Language for the Developing Improvisor

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Notas guía (Baker)» — D. Baker, *How to Play Bebop, Vol. 3* (cap. 2 «A Technique for Learning Tunes», p. 5 (guide tones)) [patronesjazz]
- «Pasos para aprender un tema» — D. Baker, *How to Play Bebop, Vol. 3* (cap. 2 «A Technique for Learning Tunes», p. 5) [patronesjazz]
- «Contrafactos y «piggyback»» — D. Baker, *How to Play Bebop, Vol. 3* (cap. 1 «The Contrafact», p. 1 y cap. 6 «Piggyback Technique», p. 36) [patronesjazz]
- ««Spins» (giros subiendo)» — D. Baker, *How to Play Bebop, Vol. 1* (p. 25 («More Exercises for Internalizing the Bebop Scales» — «Spins from a chord tone»)) [patronesjazz]
- «Por el círculo» — D. Baker, *How to Play Bebop, Vol. 1* (p. 23 («More Exercises for Internalizing the Bebop Scales» — uso del ciclo, 2 compases por acorde)) [patronesjazz]
- «En terceras, tríadas y tresillos» — D. Baker, *How to Play Bebop, Vol. 1* (pp. 15-20 («Internalizing the Bebop Scales: Some Exercises» — broken 3rds, broken triads, triplets)) [patronesjazz]
- «II–V menor» — D. Baker, *How to Play Bebop, Vol. 2* (cap. 4, p. 33 («The II V7 Progression in Minor»)) [patronesjazz]
- «El ciclo de dominantes» — D. Baker, *How to Play Bebop, Vol. 2* (cap. 5, p. 44 («The Cycle in Bebop»)) [patronesjazz]
- «Turnbacks» — D. Baker, *How to Play Bebop, Vol. 2* (cap. 6, p. 50 («The Use of the Turnback in Bebop»)) [patronesjazz]
- «Practicar líneas de II–V» — D. Baker, *How to Play Bebop, Vol. 2* (cap. 1, p. 1 («The Use of the II V7 Progression in Bebop»)) [patronesjazz]
- «(coincide con patrón dinámico)» — J. Coker, *Elements of the Jazz Language for the Developing Improvisor* (cap. 3 «7-3 Resolution», PDF pp. 30-31 (impresas pp. 19-20) — la ♭7ª del IIm7 resolviendo por semitono a la 3ª del V7 (o la 3ª del V7 a la 3ª del I), una sola nota por acorde en vez de arpegiar todo el acorde) [patronesjazz]

### Bitonalidad: qué tríada o acorde va arriba de cada acorde  `(bkar)`

**Libros/fuentes citados en esta sección:**
- D. Baker (inspiración, no transcripción) — Arranging & Composing for the Small Ensemble

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Bitonalidad: qué tríada o acorde va arriba de cada acorde» — D. Baker (inspiración, no transcripción), *Arranging & Composing for the Small Ensemble* (cap. XVII «Bitonal Writing», pp. 125-127 del PDF) [bitonalidad]

### Block chord paso a paso (Soria)  `(bpp)`

**Libros/fuentes citados en esta sección:**
- Armonía II
- G. Soria — Armonia II (clase 7) / Piano Armonico II (clases 5 y 6)
- Piano Armónico II

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Las cuatro etapas» — G. Soria, *Armonia II (clase 7) / Piano Armonico II (clases 5 y 6)* (block chord: melodia en octavas, armonizacion diatonica, sexta disminuida de Barry Harris, drop 2) [blockchord]

### Boogie-woogie: bajo y mano derecha  `(bgw)`

**Libros/fuentes citados en esta sección:**
- C. Davey y F. Poloney — Learn Boogie-Woogie Piano
- Learn Boogie-Woogie Piano: The Artistry of Albert Ammons, Pete Johnson and Meade Lux Lewis

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Boogie-woogie: bajo y figuras de mano derecha» — C. Davey y F. Poloney, *Learn Boogie-Woogie Piano* [boogiewoogie]

### Bordoneos y rellenos en la guitarra de tango  `(bordgt)`

**Libros/fuentes citados en esta sección:**
- J. Graciano — Método de guitarra tango
- Método de guitarra tango

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Como apoyatura (doble, triple, cuádruple)» — J. Graciano, *Método de guitarra tango* (pp. 21-34 (cap. 2-3, Bordoneos y Rellenos)) [guitarratango]
- «Como frase melódica (hacia la tónica o la dominante)» — J. Graciano, *Método de guitarra tango* (pp. 21-34 (cap. 2-3, Bordoneos y Rellenos)) [guitarratango]
- «Como frase para cerrar la obra, o como levare» — J. Graciano, *Método de guitarra tango* (pp. 21-34 (cap. 2-3, Bordoneos y Rellenos)) [guitarratango]
- «Como inversión de bajos (a la 3ª o a la 7ª)» — J. Graciano, *Método de guitarra tango* (pp. 21-34 (cap. 2-3, Bordoneos y Rellenos)) [guitarratango]
- «Relleno escalar y relleno en patrón» — J. Graciano, *Método de guitarra tango* (pp. 21-34 (cap. 2-3, Bordoneos y Rellenos)) [guitarratango]
- ««Campanitas» (Di Sarli / Ubaldo de Lío)» — J. Graciano, *Método de guitarra tango* (pp. 21-34 (cap. 2-3, Bordoneos y Rellenos)) [guitarratango]
- «Rellenos en décimas (Francisco De Caro)» — J. Graciano, *Método de guitarra tango* (pp. 21-34 (cap. 2-3, Bordoneos y Rellenos)) [guitarratango]

### Cadencias  `(cad)`

**Libros/fuentes citados en esta sección:**
- C. Gabis — Armonía funcional

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Cadencias» — C. Gabis, *Armonía funcional* (cap. 11 «Cadencias») [cadencias]

### Cadencias modales: qué acorde tira hacia la tónica  `(cadmod)`

**Libros/fuentes citados en esta sección:**
- J. Brent (pról. R. Rawlins) — Modalogy: Scales, Modes & Chords
- Modalogy: Scales, Modes & Chords — The Primordial Building Blocks of Music
- R. Felts — Techniques of Rearmonization
- R. Schneider — Modern Harmony Step by Step

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «1 · Cercanía de la fundamental» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (pp. 36-38 («determining cadential strength», los 4 factores)) [cadenciamodal]
- «2 · Calidad del acorde» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (pp. 36-38 («determining cadential strength», los 4 factores)) [cadenciamodal]
- «3 · Nota característica» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (pp. 36-38 («determining cadential strength», los 4 factores)) [cadenciamodal]
- «4 · Evitar la tríada disminuida» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (pp. 36-38 («determining cadential strength», los 4 factores)) [cadenciamodal]
- «(coincide con patrón dinámico)» — R. Felts, *Techniques of Rearmonization* (cap. 13 «Modal Reharmonization», p. 122 PDF (impresa p. 123)) [cadenciamodal]
- «(coincide con patrón dinámico)» — R. Schneider, *Modern Harmony Step by Step* (ebook sin paginación fija — cap. IV «Scales and More Scales», sección «Modal Scales», «The characteristic note»: mismo concepto (la nota que no está en los otros modos de la misma familia y define su sonido), con nota característica secundaria para completar el tritono) [cadenciamodal]

### Candombe: patrones de piano  `(cdb)`

**Libros/fuentes citados en esta sección:**
- Catedra de Lenguaje Musical III — Musica Popular (FBA-UNLP) — «Patrones ritmicos de acompanamiento para candombe» (apunte)

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Cómo se arma» — Catedra de Lenguaje Musical III — Musica Popular (FBA-UNLP), *«Patrones ritmicos de acompanamiento para candombe» (apunte)* (nueve patrones de piano para candombe, del basico al desarrollo melodico) [candombe]

### Catálogo de matices: cómo tocar lo que tocás  `(bgson)`

**Libros/fuentes citados en esta sección:**
- J. Bergonzi (paráfrasis, no transcripción) — Inside Improvisation Series, Vol. 6: Desarrollo del Lenguaje del Jazz

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Catálogo de matices: cómo tocar lo que tocás» — J. Bergonzi (paráfrasis, no transcripción), *Inside Improvisation Series, Vol. 6: Desarrollo del Lenguaje del Jazz* (cap. «Sonic Devices or Nuances», pp. 168-169) [matizsonoro]

### Células temáticas: 13 maneras de desarrollar una idea  `(celtem)`

**Libros/fuentes citados en esta sección:**
- R. Ruggieri — Ten Approaches to (Jazz) Improvisation
- Ten Approaches to (Jazz) Improvisation

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Qué buscar» — R. Ruggieri, *Ten Approaches to (Jazz) Improvisation* (pp. 35-36 (Improvising with Thematic Cells)) [celulamotivica]
- «Si cuesta arrancar» — R. Ruggieri, *Ten Approaches to (Jazz) Improvisation* (p. 37 (Improvising with Thematic Cells)) [celulamotivica]
- «La «idea básica»» — R. Ruggieri, *Ten Approaches to (Jazz) Improvisation* (p. 37 (Improvising with Thematic Cells)) [celulamotivica]

### Chord melody en el piano  `(cme)`

**Libros/fuentes citados en esta sección:**
- práctica habitual del piano solo y del chord melody

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Chord melody en el piano · la melodía en distintas voces» — (sin autor registrado), *práctica habitual del piano solo y del chord melody* [chordmelody]

### Cinco acercamientos a un mismo II–V–I mayor  `(lfbph)`

**Libros/fuentes citados en esta sección:**
- C. Lefkowitz-Brown (inspiración, no transcripción) — 50 Major II-V-I Phrases

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Cinco acercamientos a un mismo II–V–I mayor» — C. Lefkowitz-Brown (inspiración, no transcripción), *50 Major II-V-I Phrases* (cinco familias de 10 frases cada una sobre un II–V–I mayor: Diatonic/Voice-Leading p. 4, Approach Note p. 24, Bebop p. 44, Substitutions p. 69, Ultra Modern p. 89 (verificado contra el PDF)) [patronesjazz]

### Cinco patrones rítmicos característicos de Parker  `(bkpkrit)`

**Libros/fuentes citados en esta sección:**
- D. Baker — The Jazz Style of Charlie Parker

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «1 · El más frecuente» — D. Baker, *The Jazz Style of Charlie Parker* (sección «Rhythmic Patterns», p. 16 PDF (impresa p. 14)) [ritmobebop]
- «2 · Anacrusa larga» — D. Baker, *The Jazz Style of Charlie Parker* (sección «Rhythmic Patterns», p. 16 PDF (impresa p. 14)) [ritmobebop]
- «3 · Negra + corchea con silencio, dos veces» — D. Baker, *The Jazz Style of Charlie Parker* (sección «Rhythmic Patterns», p. 16 PDF (impresa p. 14)) [ritmobebop]
- «4 · Negra + tres síncopas» — D. Baker, *The Jazz Style of Charlie Parker* (sección «Rhythmic Patterns», p. 16 PDF (impresa p. 14)) [ritmobebop]
- «5 · Tresillos entre dos anacrusas» — D. Baker, *The Jazz Style of Charlie Parker* (sección «Rhythmic Patterns», p. 16 PDF (impresa p. 14)) [ritmobebop]

### Clave contra instrumentos (Campos, Marchand)  `(clv)`

**Libros/fuentes citados en esta sección:**
- C. Campos — Salsa and Afro-Cuban Montunos for Piano
- D. Marchand — Salsa Piano: Methode d'accompagnement (14 grands standards)
- Salsa and Afro-Cuban Montunos for Piano
- Salsa Piano

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Cifrado de los acordes de salsa (Marchand)» — D. Marchand, *Salsa Piano: Methode d'accompagnement (14 grands standards)* (pp. 19-20 (Chiffrage des accords)) [salsapiano]
- «El ejercicio de Campos» — C. Campos, *Salsa and Afro-Cuban Montunos for Piano* (clave con una mano + patron de percusion con la otra (cascara, campana, conga, bajo), clave son/rumba 2-3 y 3-2) [salsapiano]

### Coker: patrones digitales en las 12 tonalidades  `(dig)`

**Libros/fuentes citados en esta sección:**
- J. Coker, J. Casale, G. Campbell y J. Greene — Patterns for Jazz (Studio P/R, 1970)
- Patterns for Jazz

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Por qué «digital»» — J. Coker, J. Casale, G. Campbell y J. Greene, *Patterns for Jazz (Studio P/R, 1970)* (seccion «Digital Patterns in Major», patrones 44 a 59) [patronesjazz]
- «El compuesto (5-8-6-4 + 2-5-3-1)» — J. Coker, J. Casale, G. Campbell y J. Greene, *Patterns for Jazz (Studio P/R, 1970)* (seccion «Digital Patterns in Major», fragmentos 1-2-3-5, 5-3-2-1, 1-3-5-3, 5-3-1-3, 3-5-2-1 y el compuesto 5-8-6-4/2-5-3-1) [patronesjazz]

### Coltrane: tonalidades, métrica y el arranque del blues  `(bkcopref)`

**Libros/fuentes citados en esta sección:**
- D. Baker — The Jazz Style of John Coltrane

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Tonalidades» — D. Baker, *The Jazz Style of John Coltrane* (sección «Preferred keys», p. 17 PDF (impresa p. 16)) [preferenciascoltrane]
- «Métrica preferida» — D. Baker, *The Jazz Style of John Coltrane* (sección «Preferred meters», p. 17 PDF (impresa p. 16)) [preferenciascoltrane]
- «Escalas preferidas» — D. Baker, *The Jazz Style of John Coltrane* (sección «Scale preferences», p. 17 PDF (impresa p. 16)) [preferenciascoltrane]
- «Arrancar el blues por 2–1» — D. Baker, *The Jazz Style of John Coltrane* (p. 17 PDF (impresa p. 16) — cita «Blue Train») [preferenciascoltrane]

### Cómo amplifica el cuerpo del violín: puente, alma, efes y arco  `(lut)`

**Libros/fuentes citados en esta sección:**
- M. Pagliaro — The Musical Instrument Desk Reference
- The Musical Instrument Desk Reference

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «El violín es el "perfecto"; el resto, cada vez menos» — M. Pagliaro, *The Musical Instrument Desk Reference* (caps. 12-14, Non-fretted String Instruments) [cuerdasarco]
- «La viola: una 5ª más grave, pero sólo un séptimo más grande» — M. Pagliaro, *The Musical Instrument Desk Reference* (caps. 12-14, Non-fretted String Instruments) [cuerdasarco]
- «El chelo compensa con profundidad, no con largo» — M. Pagliaro, *The Musical Instrument Desk Reference* (caps. 12-14, Non-fretted String Instruments) [cuerdasarco]
- «El contrabajo: la excepción mecánica y de forma» — M. Pagliaro, *The Musical Instrument Desk Reference* (caps. 12-14, Non-fretted String Instruments) [cuerdasarco]
- «El puente: de vaivén lateral a "pisada" vertical» — M. Pagliaro, *The Musical Instrument Desk Reference* (caps. 12-14, Non-fretted String Instruments) [cuerdasarco]
- «El alma: sostén y transmisor hacia el fondo» — M. Pagliaro, *The Musical Instrument Desk Reference* (caps. 12-14, Non-fretted String Instruments) [cuerdasarco]
- «La barra armónica: refuerzo y reparto de los graves» — M. Pagliaro, *The Musical Instrument Desk Reference* (caps. 12-14, Non-fretted String Instruments) [cuerdasarco]
- «Las efes y el filete: no son sólo decoración» — M. Pagliaro, *The Musical Instrument Desk Reference* (caps. 12-14, Non-fretted String Instruments) [cuerdasarco]
- «Madera blanda arriba, dura atrás y a los costados» — M. Pagliaro, *The Musical Instrument Desk Reference* (caps. 12-14, Non-fretted String Instruments) [cuerdasarco]
- «La cerda no es lisa: por eso agarra» — M. Pagliaro, *The Musical Instrument Desk Reference* (caps. 12-14, Non-fretted String Instruments) [cuerdasarco]
- «El arco no "resbala": agarra, suelta y vuelve a agarrar» — M. Pagliaro, *The Musical Instrument Desk Reference* (caps. 12-14, Non-fretted String Instruments) [cuerdasarco]
- «Qué cambia según el material de la cuerda» — M. Pagliaro, *The Musical Instrument Desk Reference* (caps. 12-14, Non-fretted String Instruments) [cuerdasarco]

### Cómo anotar la base en un arreglo de jazz: piano, bajo y batería  `(basejd)`

**Libros/fuentes citados en esta sección:**
- B. Dobbins — Jazz Arranging and Composing: A Linear Approach
- Jazz Arranging and Composing: A Linear Approach

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Piano: cuatro niveles de detalle» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 37-40 (cap. 3, Writing for the Rhythm Section)) [base-arreglo]
- «Bajo: notación exacta vs. cifrado con líneas» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 37-40 (cap. 3, Writing for the Rhythm Section)) [base-arreglo]
- «Los tres «feels» del bajo» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 37-40 (cap. 3, Writing for the Rhythm Section)) [base-arreglo]
- ««Lo menos posible»» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 37-40 (cap. 3, Writing for the Rhythm Section)) [base-arreglo]
- «La batería casi no se escribe» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 37-40 (cap. 3, Writing for the Rhythm Section)) [base-arreglo]
- «Dos patrones históricos con nombre propio» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 37-40 (cap. 3, Writing for the Rhythm Section)) [base-arreglo]
- «Guitarra y vibráfono: según cuántos armónicos haya» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 37-40 (cap. 3, Writing for the Rhythm Section)) [base-arreglo]

### Comping percusivo: patrones «finger click» (guitarra)  `(gtcomp)`

**Libros/fuentes citados en esta sección:**
- R. Beato — The Beato Book (edición guitarra)

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Célula básica (ejercicio propio)» — R. Beato, *The Beato Book (edición guitarra)* (p. 282 «"Finger Click" Comping Patterns», Ex. 235 (concepto; célula propia)) [compperc]

### Comping y bajo en dos (Soria)  `(cmp)`

**Libros/fuentes citados en esta sección:**
- Acompañamientos
- G. Soria — Acompanamientos parte IV / Piano Armonico II
- Piano Armónico II

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Dos situaciones» — G. Soria, *Acompanamientos parte IV / Piano Armonico II* (clase 4 — con seccion ritmica vs. piano solista; ritmos de comping (Charleston, anticipado, en 2 y 4, contratiempos)) [comping]

### Conceptos avanzados para el improvisador moderno  `(bakav)`

**Libros/fuentes citados en esta sección:**
- D. Baker — Jazz Improvisation: A Comprehensive Method for All Musicians
- Jazz Improvisation: A Comprehensive Method for All Musicians

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «1 · Tocar por intervalos (intervallic playing)» — D. Baker, *Jazz Improvisation: A Comprehensive Method for All Musicians* (pp. 123-128 (cap. XX, Some Advanced Concepts in Jazz Playing)) [recursosdramaticos]
- «2 · Tocar por direcciones (directional playing)» — D. Baker, *Jazz Improvisation: A Comprehensive Method for All Musicians* (pp. 123-128 (cap. XX, Some Advanced Concepts in Jazz Playing)) [recursosdramaticos]
- «3 · Melodía pura o polimodal» — D. Baker, *Jazz Improvisation: A Comprehensive Method for All Musicians* (pp. 123-128 (cap. XX, Some Advanced Concepts in Jazz Playing)) [recursosdramaticos]
- «4 · Color sobre color» — D. Baker, *Jazz Improvisation: A Comprehensive Method for All Musicians* (pp. 123-128 (cap. XX, Some Advanced Concepts in Jazz Playing)) [recursosdramaticos]
- «5 · Angularidad extrema» — D. Baker, *Jazz Improvisation: A Comprehensive Method for All Musicians* (pp. 123-128 (cap. XX, Some Advanced Concepts in Jazz Playing)) [recursosdramaticos]
- «1 · Sustitución funcional» — D. Baker, *Jazz Improvisation: A Comprehensive Method for All Musicians* (pp. 123-128 (cap. XX, Some Advanced Concepts in Jazz Playing)) [recursosdramaticos]
- «2 · Cromatismo desde la tónica del acorde» — D. Baker, *Jazz Improvisation: A Comprehensive Method for All Musicians* (pp. 123-128 (cap. XX, Some Advanced Concepts in Jazz Playing)) [recursosdramaticos]
- «1 · Reagrupar dentro de la forma» — D. Baker, *Jazz Improvisation: A Comprehensive Method for All Musicians* (pp. 123-128 (cap. XX, Some Advanced Concepts in Jazz Playing)) [recursosdramaticos]
- «2 · Tiempo libre contra tiempo estable» — D. Baker, *Jazz Improvisation: A Comprehensive Method for All Musicians* (pp. 123-128 (cap. XX, Some Advanced Concepts in Jazz Playing)) [recursosdramaticos]
- «3 a 6 · Nueve combinaciones de tiempo libre entre solista y base» — D. Baker, *Jazz Improvisation: A Comprehensive Method for All Musicians* (pp. 123-128 (cap. XX, Some Advanced Concepts in Jazz Playing)) [recursosdramaticos]
- «7 · Doble tiempo y otras subdivisiones estables» — D. Baker, *Jazz Improvisation: A Comprehensive Method for All Musicians* (pp. 123-128 (cap. XX, Some Advanced Concepts in Jazz Playing)) [recursosdramaticos]

### Construir el acompañamiento: bajo y plano intermedio  `(txt)`

**Libros/fuentes citados en esta sección:**
- Armonía
- F. Arreseygor, V. Wagner, K. Alvarez, R. Palma y N. Ciocchini — La textura en la cancion popular latinoamericana (libro de catedra, UNLP, 2024)
- La textura en la canción popular latinoamericana
- Tratado de armonía

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «De dónde sale esta idea» — F. Arreseygor, V. Wagner, K. Alvarez, R. Palma y N. Ciocchini, *La textura en la cancion popular latinoamericana (libro de catedra, UNLP, 2024)* (los tres comportamientos del plano de bajo) [textura]
- «Por qué importa para melodía y bajo» — F. Arreseygor, V. Wagner, K. Alvarez, R. Palma y N. Ciocchini, *La textura en la cancion popular latinoamericana (libro de catedra, UNLP, 2024)* (dos principios de conduccion de voces del plano intermedio (cita a Piston y Schoenberg)) [textura]

### Construir una pentatónica: borrar el tritono, o combinar dos tricordios  `(rmpent)`

**Libros/fuentes citados en esta sección:**
- R. Miller — Modal Jazz Composition and Harmony, Vol. 2

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «(coincide con patrón dinámico)» — R. Miller, *Modal Jazz Composition and Harmony, Vol. 2* (cap. III «Pentatonics», «The Delete Note Method», pp. 87-88 PDF (impresas pp. 89-90); listado de pentatónicas de uso común, p. 92 PDF (impresa p. 94)) [pentgen]
- «(coincide con patrón dinámico)» — R. Miller, *Modal Jazz Composition and Harmony, Vol. 2* (cap. III «Pentatonics», «The Tritonic Combination Method», p. 89 PDF (impresa p. 91)) [pentgen]

### Contorno armónico: reposo, transición y el punto de clímax  `(rmcont)`

**Libros/fuentes citados en esta sección:**
- R. Miller — Modal Jazz Composition and Harmony, Vol. 1

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Contorno armónico: reposo, transición y el punto de clímax» — R. Miller, *Modal Jazz Composition and Harmony, Vol. 1* (cap. XI «Harmonic Contour», PDF p. 70 (impresa p. 66)) [contornoarmonico]

### Contrapunto  `(cpt)`

**Libros/fuentes citados en esta sección:**
- B. Pilkington — Counterpoint in Jazz Arranging

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Contrapunto por especies» — B. Pilkington, *Counterpoint in Jazz Arranging* (partes I-III) [contrapunto]

### Contrapunto con la escala  `(cte)`

**Libros/fuentes citados en esta sección:**
- Arranjo, método prático
- C. Donnelly — «Jazz Counterpoint – Improvising Melody & Bass at the Piano» (articulo web)
- Catedra de Lenguaje Musical III — Musica Popular (FBA-UNLP) — ejercicio «Contracanto pasivo en Luna Tucumana»
- D. Terefenko / C. Donnelly — Jazz Theory: From Basic to Advanced Study / «Jazz Counterpoint – Improvising Melody & Bass at the Piano»
- I. Guest — Arranjo, metodo pratico Vol. 1 y 2
- Jazz Theory

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Contracanto pasivo vs. activo (Lenguaje Musical III, UNLP)» — Catedra de Lenguaje Musical III — Musica Popular (FBA-UNLP), *ejercicio «Contracanto pasivo en Luna Tucumana»* (distincion contracanto pasivo/activo) [contracanto]
- «Contracanto harmonizado: la «cortina armónica» (I. Guest)» — I. Guest, *Arranjo, metodo pratico Vol. 1 y 2* (seccion «Contracanto harmonizado» — combinaciones unisono/bloque, «cortina armonica») [contracanto]
- «Por qué no alcanza con Bach» — C. Donnelly, *«Jazz Counterpoint – Improvising Melody & Bass at the Piano» (articulo web)* (por que el contrapunto clasico solo no alcanza para improvisar: hace falta ademas practica repetitiva de gestos concretos) [contrapunto]
- «Los cuatro movimientos» — D. Terefenko / C. Donnelly, *Jazz Theory: From Basic to Advanced Study / «Jazz Counterpoint – Improvising Melody & Bass at the Piano»* (reglas de contrapunto de jazz y plan de estudio) [contrapunto]
- «Qué evitar y qué buscar» — D. Terefenko / C. Donnelly, *Jazz Theory: From Basic to Advanced Study / «Jazz Counterpoint – Improvising Melody & Bass at the Piano»* (reglas de contrapunto de jazz y plan de estudio) [contrapunto]
- «Antes de esto» — D. Terefenko / C. Donnelly, *Jazz Theory: From Basic to Advanced Study / «Jazz Counterpoint – Improvising Melody & Bass at the Piano»* (reglas de contrapunto de jazz y plan de estudio) [contrapunto]
- «Orden de estudio» — D. Terefenko / C. Donnelly, *Jazz Theory: From Basic to Advanced Study / «Jazz Counterpoint – Improvising Melody & Bass at the Piano»* (reglas de contrapunto de jazz y plan de estudio) [contrapunto]
- «Plan de práctica» — D. Terefenko / C. Donnelly, *Jazz Theory: From Basic to Advanced Study / «Jazz Counterpoint – Improvising Melody & Bass at the Piano»* (reglas de contrapunto de jazz y plan de estudio) [contrapunto]
- «Tres voces en el piano» — C. Donnelly, *«Jazz Counterpoint – Improvising Melody & Bass at the Piano» (articulo web)* (contrapunto a tres voces en el piano) [contrapunto]

### Contrapunto en la guitarra: solo (con los dedos) y a dos guitarras  `(gtcpt)`

**Libros/fuentes citados en esta sección:**
- Bach to the Beach! (Premier Guitar)
- D. Niedt — Tips on Playing Bach's Bourree, BWV 996
- G. Assis-Brasil — The Guitarist's Guide to Counterpoint
- M. Marshall — Bach to the Beach!
- The Guitarist's Guide to Counterpoint (Premier Guitar)
- Varios (Wikipedia, teoria.com) — Bourrée en Mi menor, BWV 996

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Por qué cuerdas no adyacentes» — G. Assis-Brasil, *The Guitarist's Guide to Counterpoint* (Premier Guitar) [cpguit, contrapunto]
- «Volumen parejo» — G. Assis-Brasil, *The Guitarist's Guide to Counterpoint* (Premier Guitar) [cpguit, contrapunto]
- «Intervalos que se pueden cantar» — M. Marshall, *Bach to the Beach!* (Premier Guitar) [cpguit, contrapunto]
- «Qué evitar entre las dos guitarras» — M. Marshall, *Bach to the Beach!* (Premier Guitar) [cpguit, contrapunto]
- «Armonía libre o contratema» — M. Marshall, *Bach to the Beach!* (Premier Guitar) [cpguit, contrapunto]
- «Su forma» — Varios (Wikipedia, teoria.com), *Bourrée en Mi menor, BWV 996* (J.S. Bach, Suite en Mi menor, 5º mov.) [cpguit, contrapunto]
- «Cómo practicarla (consejo real, no inventado)» — D. Niedt, *Tips on Playing Bach's Bourree, BWV 996* (douglasniedt.com) [cpguit, contrapunto]

### Contrapunto improvisado al piano: bajo y melodía en las dos manos (Olmstead)  `(pnocpt)`

**Libros/fuentes citados en esta sección:**
- N. Olmstead — Solo Jazz Piano: The Linear Approach
- Solo Jazz Piano: The Linear Approach

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Los 7 pasos de Olmstead» — N. Olmstead, *Solo Jazz Piano: The Linear Approach* (Berklee Press) [cpopia, contrapunto]
- «Temas sugeridos por Olmstead» — N. Olmstead, *Solo Jazz Piano: The Linear Approach* (Berklee Press) [cpopia, contrapunto]

### Contrapunto invertible: la tabla de inversión  `(kic)`

**Libros/fuentes citados en esta sección:**
- K. Kennan — Counterpoint (4ª ed.)

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Ejemplo con notas (en la tonalidad elegida arriba)» — K. Kennan, *Counterpoint (4ª ed.)* (cap. 9 «Invertible Counterpoint», Ex. 1-7, pp. 65-68 PDF (impresas pp. 115-120)) [contrapuntoinvertible]
- «La separación máxima: cuándo NO hay inversión» — K. Kennan, *Counterpoint (4ª ed.)* (cap. 9 «Invertible Counterpoint», «General Principles Involved in Writing Invertible Counterpoint», p. 69 PDF (impresa p. 121)) [contrapuntoinvertible]
- «Contrapunto triple: seis arreglos posibles» — K. Kennan, *Counterpoint (4ª ed.)* (cap. 9, «Invertible Counterpoint Involving Three or More Voices», p. 69 PDF (impresa p. 123), Ex. 10) [contrapuntoinvertible]

### Copiar, complementar, contrastar  `(deanresp)`

**Libros/fuentes citados en esta sección:**
- Creative Improvisation: Jazz, Contemporary Music and Beyond
- R. T. Dean — Creative Improvisation: Jazz, Contemporary Music and Beyond

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Copiar, complementar, contrastar» — R. T. Dean, *Creative Improvisation: Jazz, Contemporary Music and Beyond* (cap. 5 «Combining and responding») [deanimprov]

### Corridas de notas consecutivas  `(ritcon)`

**Libros/fuentes citados en esta sección:**
- J. Bergonzi (inspiración, no transcripción) — Inside Improvisation Series, Vol. 4: Ritmos Melódicos

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Corridas de notas consecutivas» — J. Bergonzi (inspiración, no transcripción), *Inside Improvisation Series, Vol. 4: Ritmos Melódicos* (caps. 1-2 (pp. 10, 15-16) y 4-15 (pp. 29-65): notas por compás, 22 ritmos, y corridas de notas consecutivas) [ritmomelodico]

### Cruzar el compás sin cortar la dirección  `(bgcbl)`

**Libros/fuentes citados en esta sección:**
- J. Bergonzi (inspiración, no transcripción) — Inside Improvisation Series, Vol. 3: Jazz Line

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Cruzar el compás sin cortar la dirección» — J. Bergonzi (inspiración, no transcripción), *Inside Improvisation Series, Vol. 3: Jazz Line* (caps. 10 y 15 (pp. 64 y 91)) [bebop]

### Cuando el ritmo se vuelve altura  `(deantimbre)`

**Libros/fuentes citados en esta sección:**
- Creative Improvisation: Jazz, Contemporary Music and Beyond
- R. T. Dean — Creative Improvisation: Jazz, Contemporary Music and Beyond

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Cuando el ritmo se vuelve altura» — R. T. Dean, *Creative Improvisation: Jazz, Contemporary Music and Beyond* (cap. 4 «Timbres and textures for improvising») [deanimprov]

### Cuartas y pares de tríadas  `(par)`

**Libros/fuentes citados en esta sección:**
- M. Arriazu — libro de Armonía

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Cuartas y pares de tríadas» — M. Arriazu, *libro de Armonía* (cap. 4) [pardostriadas, cuartal]

### Cuatro recursos para improvisar sobre jazz  `(deanjazz)`

**Libros/fuentes citados en esta sección:**
- Creative Improvisation: Jazz, Contemporary Music and Beyond
- R. T. Dean — Creative Improvisation: Jazz, Contemporary Music and Beyond

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Cuatro recursos para improvisar sobre una base de jazz» — R. T. Dean, *Creative Improvisation: Jazz, Contemporary Music and Beyond* (cap. 11 «Improvising within the jazz environment») [deanimprov]

### Cuatro recursos rítmicos  `(deanrit)`

**Libros/fuentes citados en esta sección:**
- Creative Improvisation: Jazz, Contemporary Music and Beyond
- R. T. Dean — Creative Improvisation: Jazz, Contemporary Music and Beyond

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Cuatro recursos rítmicos» — R. T. Dean, *Creative Improvisation: Jazz, Contemporary Music and Beyond* (cap. 3 «Improvising on rhythms») [deanimprov]

### Cuerdas: técnica de arco, pizzicato y efectos  `(cuetec)`

**Libros/fuentes citados en esta sección:**
- S. Adler — The Study of Orchestration
- The Study of Orchestration

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Cuerdas: técnica de arco, pizzicato y efectos» — S. Adler, *The Study of Orchestration* (cap. 2 «Bowed String Instruments») [cuerdasarco]

### Décimas de escala-tono: el sistema de bajo swing  `(mehw)`

**Libros/fuentes citados en esta sección:**
- J. Mehegan (inspiración, no transcripción) — Jazz Improvisation 3: Swing and Early Progressive Piano Style

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Décimas de escala-tono: el sistema de bajo swing» — J. Mehegan (inspiración, no transcripción), *Jazz Improvisation 3: Swing and Early Progressive Piano Style* (Sección I (Teddy Wilson), Lecciones 1-4, pp. 15, 20-21, 23, 25 (numeración impresa, PDF reparado)) [decimasswing]

### Del piano a las cuerdas: figuración pianística  `(pnocrd)`

**Libros/fuentes citados en esta sección:**
- A. E. Heacox y J. Wagner / P. L. Alexander — Project Lessons in Orchestration / Professional Orchestration
- Holberg Suite
- Professional Orchestration: A Practical Handbook — From Piano to Strings
- Project Lessons in Orchestration

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Del piano a las cuerdas: traducir la figuración pianística» — A. E. Heacox y J. Wagner / P. L. Alexander, *Project Lessons in Orchestration / Professional Orchestration* (caps. 1-5) [figuracionpianistica]

### Detective de cifrados  `(cif)`

**Libros/fuentes citados en esta sección:**
- M. Levine — The Jazz Theory Book

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Detective de cifrados» — M. Levine, *The Jazz Theory Book* (cap. 18 «Reading a Lead Sheet») [lecturacifrado]

### Diapasón: dónde está cada nota de la escala  `(diapason)`

### Dirección orquestal: la técnica de la batuta  `(direc)`

**Libros/fuentes citados en esta sección:**
- H. Berlioz y R. Strauss — Treatise on Instrumentation
- Treatise on Instrumentation

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «La batuta» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «On Conducting») [direccion]
- «Por qué subdividir» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «On Conducting») [direccion]
- «2 (y el compás de 1)» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «On Conducting») [direccion]
- «4» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «On Conducting») [direccion]
- «3» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «On Conducting») [direccion]
- «5 y 7 (compuestos de simples)» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «On Conducting») [direccion]
- «Tempo muy rápido: menos gestos, no más» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «On Conducting») [direccion]
- «Tempo muy lento: subdividir cada tiempo» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «On Conducting») [direccion]
- «Compases compuestos (6/8, 9/8, 12/8)» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «On Conducting») [direccion]
- «No marcar la síncopa como si fuera el compás real» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «On Conducting») [direccion]
- «Cuando dos ritmos chocan (binario contra ternario)» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «On Conducting») [direccion]

### Diseños melódicos por combinación de intervalos  `(bgsin)`

**Libros/fuentes citados en esta sección:**
- J. Bergonzi (inspiración, no transcripción) — Inside Improvisation Series, Vol. 5: Thesaurus of Intervallic Melodies

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Diseños melódicos por combinación de intervalos» — J. Bergonzi (inspiración, no transcripción), *Inside Improvisation Series, Vol. 5: Thesaurus of Intervallic Melodies* (pp. 7 y 11 («4-Interval Melodies»: 16 direcciones y 24 permutaciones)) [disenointervalico]

### Disposición en el piano  `(pvc)`

**Libros/fuentes citados en esta sección:**
- M. Levine — The Jazz Piano Book

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Disposición de acordes en el piano» — M. Levine, *The Jazz Piano Book* (cap. 16 «Voicings, Voicings, Voicings») [disposicionacordes]

### Dominantes contiguos y progresiones patrón  `(dcont)`

**Libros/fuentes citados en esta sección:**
- B. Nettles & R. Graf — The Chord Scale Theory & Jazz Harmony
- R. Felts — Techniques of Rearmonization

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Dominantes contiguos y progresiones patrón» — B. Nettles & R. Graf, *The Chord Scale Theory & Jazz Harmony* (cap. 12 «Non-Functional Harmony», pp. 166-168 y 170-171) [dominantescontiguos]
- «(coincide con patrón dinámico)» — R. Felts, *Techniques of Rearmonization* (cap. 3 «Extended Dominant Seventh Chords», p. 27 PDF (impresa p. 28)) [dominantescontiguos]

### Dominantes y sensibles secundarios en el diapasón (guitarra)  `(gtdom)`

**Libros/fuentes citados en esta sección:**
- A. Jaffe — Jazz Harmony
- R. Ozán — Armonía funcional aplicada a la guitarra

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Por qué suenan parecido» — R. Ozán, *Armonía funcional aplicada a la guitarra* (cap. V, pp. 61-63) [domsecundario]
- «Qué grados quedan afuera» — R. Ozán, *Armonía funcional aplicada a la guitarra* (cap. V, p. 61) [domsecundario]
- «(coincide con patrón dinámico)» — A. Jaffe, *Jazz Harmony* (cap. 5 «Secondary Dominant Chords», p. 59 PDF (impresa p. 57); «Secondary Dominant Sevenths Defined», p. 63 PDF (impresa p. 61) — mismo listado de los cinco dominantes secundarios de la tonalidad mayor (V7/IV, V7/V, V7/vi, V7/ii, V7/iii)) [domsecundario]

### Drop 2 y bloque  `(d2)`

**Libros/fuentes citados en esta sección:**
- G. Lindsay — Jazz Arranging Techniques: From Quartet to Big Band
- Harmonia e Arranjo
- M. Levine — The Drop 2 Book
- M. Levine — The Jazz Piano Book
- S. Nestico — The Complete Arranger
- The Drop 2 Book
- The Jazz Piano Book

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Las cuatro distribuciones» — M. Levine, *The Drop 2 Book* (4 voces cerradas, Shearing, drop 2) [drop2]
- «Retoques (tweaks)» — M. Levine, *The Drop 2 Book* (retoques de mayor, dominante, menor y disminuido) [drop2]
- «Reglas prácticas» — M. Levine, *The Drop 2 Book* (regla acorde/disminuido, II vs. menor de tonica) [drop2]
- «Para tu instrumento» — M. Levine, *The Jazz Piano Book* (cap. 19 (block chords)) [drop2]
- «(coincide con patrón dinámico)» — G. Lindsay, *Jazz Arranging Techniques: From Quartet to Big Band* (cap. 10 «Harmonization Techniques: 4 Way Close», p. 98 PDF (impresa p. 83) — mismo «4 Way Close» (voces cerradas) y «4 Way Close Double Lead» (ligado a la técnica «Super Sax») que drop 2/Shearing) [bigband]
- «(coincide con patrón dinámico)» — G. Lindsay, *Jazz Arranging Techniques: From Quartet to Big Band* (cap. 10 «Available Tension Chart», p. 100 PDF (impresa p. 85) — mismo sistema de sustitución por nota, organizado como tabla por categoría de acorde en vez de en prosa) [bigband]
- «(coincide con patrón dinámico)» — S. Nestico, *The Complete Arranger* (cap. 2 «The Saxophones» — «Close [Block] Voicing» y «Semi-Open Voicing», p. 26 PDF (impresa p. 24) — la sección de saxos en bloque (AATTB) y su apertura parcial bajando una voz una octava, mismo mecanismo que el drop 2/Shearing pero aplicado a 5 saxos) [bigband]
- «(coincide con patrón dinámico)» — S. Nestico, *The Complete Arranger* (cap. 2 «The Saxophones» — «Open Voicing», p. 30 PDF (impresa p. 28) — la distribución abierta aplicada a la sección de saxos, para baladas, con las voces internas libres para moverse) [bigband]

### Drop 2, drop 3 e inversiones en el diapasón (guitarra)  `(gtdrp)`

**Libros/fuentes citados en esta sección:**
- P. Bellora — «Drops con inversiones» (pedrobellora.com.ar)
- P. Bellora — «Inversions vs Drops» (pedrobellora.com.ar)
- P. Bellora y chordmelodyguitar.blogspot.com — «Drops con inversiones» / «Gráficas drop 2 y drop 3»

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Inversiones vs. drops» — P. Bellora, *«Inversions vs Drops» (pedrobellora.com.ar)* (documento completo) [drop2]
- «Por qué el drop 2 es el más usado en guitarra» — P. Bellora y chordmelodyguitar.blogspot.com, *«Drops con inversiones» / «Gráficas drop 2 y drop 3»* (sets de cuerdas 5-4-3-2 y 6-4-3-2) [drop2]
- «Dónde cae la voz más aguda (soprano)» — P. Bellora, *«Drops con inversiones» (pedrobellora.com.ar)* (documento completo) [drop2]

### Efectos de percusión del violín en el tango  `(vioeftg)`

**Libros/fuentes citados en esta sección:**
- El violín en el tango
- R. Gallo — El violín en el tango

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Efectos de percusión del violín en el tango» — R. Gallo, *El violín en el tango* (capítulo «Efectos de percusión») [efectospercusionviolin]

### Ejercicios de escala y acordes  `(eje)`

**Libros/fuentes citados en esta sección:**
- F. Galliano — «Notes on the method of Barry Harris» (articulo online + hilo de jazzguitar.be)
- G. Campbell — Expansions
- guitar9.com — «Diatonic Harmony, part 2» (articulo web)

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Orden de estudio» — F. Galliano, *«Notes on the method of Barry Harris» (articulo online + hilo de jazzguitar.be)* (orden de los ejercicios de escala de los talleres de Barry Harris) [barryharris]
- «Tríadas importantes del dominante» — F. Galliano, *«Notes on the method of Barry Harris» (articulo online + hilo de jazzguitar.be)* (triadas importantes del dominante) [barryharris]
- «Para qué sirve» — F. Galliano, *«Notes on the method of Barry Harris» (articulo online + hilo de jazzguitar.be)* (terceras, triadas, acordes y los tres con semitono de entrada) [barryharris]
- «Guitarra y melódicos» — guitar9.com, *«Diatonic Harmony, part 2» (articulo web)* (arpegio arriba y escala abajo) [barryharris]
- «(coincide con patrón dinámico)» — G. Campbell, *Expansions* (cap. 3 «Triad Variations», p. 12 PDF/impresa — mismo recurso (tríadas diatónicas en orden fijo, grado a grado, asc. y desc.) con dos «schemes» propios (3ª-5ª-3ª-fundamental y 3ª-fundamental-3ª-5ª) y la instrucción explícita de aplicarlo además sobre la menor armónica, la melódica, la mayor armónica y las escalas simétricas (disminuida y aumentada), p. 12 PDF/impresa) [barryharris]
- «(coincide con patrón dinámico)» — G. Campbell, *Expansions* (cap. 4 «Lower Neighbor Tones», p. 19 PDF/impresa — mismo recurso del paso 4 («los tres con semitono de entrada», acá llamado L.N.T.) aplicado además a 4tas diatónicas (no sólo 3ª/tríada/acorde) y a la menor armónica, no sólo a la mayor) [barryharris]
- «(coincide con patrón dinámico)» — G. Campbell, *Expansions* (cap. 7 «Chord/Scale Exercise», p. 43 PDF/impresa — mismo recurso de alternar arpegio (acorde) y escala grado a grado, con una regla propia para el «giro» entre la subida y la bajada: en vez de seguir un acorde con la forma de escala, seguirlo con el acorde del grado vecino de abajo antes de retomar la escala) [barryharris]

### El árbol de escalas por simetría radial  `(modarbol)`

**Libros/fuentes citados en esta sección:**
- J. Brent (pról. R. Rawlins) — Modalogy: Scales, Modes & Chords
- Modalogy: Scales, Modes & Chords — The Primordial Building Blocks of Music

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Nivel 1 · 3 notas» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (pp. 73-74 («The Derivation of Radially Symmetrical Altered Scales», Level 1-3)) [simetriaradial]
- «Nivel 2 · 5 notas» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (pp. 73-74 («The Derivation of Radially Symmetrical Altered Scales», Level 1-3)) [simetriaradial]
- «Nivel 3 · 7 notas» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (pp. 73-74 («The Derivation of Radially Symmetrical Altered Scales», Level 1-3)) [simetriaradial]

### El carácter expresivo de los instrumentos de lengüeta doble  `(carld)`

**Libros/fuentes citados en esta sección:**
- H. Berlioz y R. Strauss — Treatise on Instrumentation
- Treatise on Instrumentation

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Oboe: lo pastoral, no lo heroico» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «Reed Instruments» (Oboe, Corno inglés, Fagot)) [lenguetadoble]
- «Corno inglés: la nostalgia, no el lamento agudo» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «Reed Instruments» (Oboe, Corno inglés, Fagot)) [lenguetadoble]
- «Fagot: lo grotesco y lo sufriente» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «Reed Instruments» (Oboe, Corno inglés, Fagot)) [lenguetadoble]
- «El tutti es la excepción» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «Reed Instruments» (Oboe, Corno inglés, Fagot)) [lenguetadoble]
- «Combinaciones que cambian el carácter» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «Reed Instruments» (Oboe, Corno inglés, Fagot)) [lenguetadoble]

### El centro tonal temporario de cada acorde  `(mehpkc)`

**Libros/fuentes citados en esta sección:**
- J. Mehegan (inspiración, no transcripción) — Jazz Improvisation 1: Tonal and Rhythmic Principles

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «El centro tonal temporario de cada acorde» — J. Mehegan (inspiración, no transcripción), *Jazz Improvisation 1: Tonal and Rhythmic Principles* (Lecciones 43-44 «The Dominant Scale»/«The Minor Scale», pp. 43-45 del PDF (impresa: pp. 84, 86-89)) [centrotonal]

### El ciclo de las 4 escalas menores  `(ciclomenor)`

**Libros/fuentes citados en esta sección:**
- J. Brent y A. Barkley — Modalogy: Scales, Modes & Chords
- Modalogy: Scales, Modes & Chords — The Primordial Building Blocks of Music

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «El ciclo de las 4 escalas menores» — J. Brent y A. Barkley, *Modalogy: Scales, Modes & Chords* (sección «The Minor Scales») [escalasmenores]

### El círculo roto: por qué la armonía menor no cierra  `(circroto)`

**Libros/fuentes citados en esta sección:**
- J. Brent (pról. R. Rawlins) — Modalogy: Scales, Modes & Chords
- Modalogy: Scales, Modes & Chords — The Primordial Building Blocks of Music

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Sustituto de tritono en vez de seguir el círculo» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (pp. 94-95 («The Broken Circle»)) [sustitucion, cadenciamodal]
- «La función de dominante: dos opciones» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (pp. 94-95 («The Broken Circle»)) [sustitucion, cadenciamodal]

### El color de cada grado: catálogo de acordes posibles (III a VII)  `(metgr)`

**Libros/fuentes citados en esta sección:**
- C. Metcalf — Jazz Harmony From The Bottom Up

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «El color de cada grado: catálogo de acordes posibles (III a VII)» — C. Metcalf, *Jazz Harmony From The Bottom Up* (pp. 226-229) [acordesporgrado]

### El cubo cromático: 8 escalas de 3 alteraciones  `(cubocrom)`

**Libros/fuentes citados en esta sección:**
- J. Brent (pról. R. Rawlins) — Modalogy: Scales, Modes & Chords
- Modalogy: Scales, Modes & Chords — The Primordial Building Blocks of Music

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Familia roja (tónica subida)» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (p. 163 (familias por color: red/yellow/blue)) [simetriaradial]
- «Familia amarilla (3ª bajada)» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (p. 163 (familias por color: red/yellow/blue)) [simetriaradial]
- «Familia azul (6ª bemol agregada)» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (p. 163 (familias por color: red/yellow/blue)) [simetriaradial]

### El lenguaje rítmico del tango: marcatos, síncopas y 3-3-2  `(ritmtg)`

**Libros/fuentes citados en esta sección:**
- A. Colli (UNLP) — Clase 4 · La idea de clave — Milonga
- Conversaciones en clave
- Curso de Tango
- Herramientas fundamentales del tango
- P. Fain — Herramientas fundamentales del tango

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «La clave como principio organizador» — A. Colli (UNLP), *Clase 4 · La idea de clave — Milonga* (pp. 1-2) [clave, genealogia]
- «Dos lógicas para construir contra la clave» — A. Colli (UNLP), *Clase 4 · La idea de clave — Milonga* (pp. 5-6) [clave, desplazamiento]
- «Entre lo binario y lo ternario» — A. Colli (UNLP), *Clase 4 · La idea de clave — Milonga* (pp. 3-4) [binternario, anticipacion]
- «Melodía rítmica» — P. Fain, *Herramientas fundamentales del tango* (p. 9) [ritmotango]
- «Melodía expresiva y el «fraseo»» — P. Fain, *Herramientas fundamentales del tango* (p. 11) [ritmotango]
- «Marcato en 4» — P. Fain, *Herramientas fundamentales del tango* (p. 15 (Modelos de marcación)) [ritmotango]
- «Marcato en 2 (o «en 1 y 3»)» — P. Fain, *Herramientas fundamentales del tango* (p. 13 (Modelos de marcación)) [ritmotango]
- «Marcatos especiales» — P. Fain, *Herramientas fundamentales del tango* (p. 17) [ritmotango]
- «El yumbeado (yumba) de Pugliese» — P. Fain, *Herramientas fundamentales del tango* (p. 13 (Modelos de marcación — yumba)) [ritmotango]
- «Pesante en 4 y pesante en 2» — P. Fain, *Herramientas fundamentales del tango* (p. 19) [ritmotango]
- «Síncopa anticipada (el «arrastre»)» — P. Fain, *Herramientas fundamentales del tango* (p. 21) [ritmotango]
- «Síncopa a tierra» — P. Fain, *Herramientas fundamentales del tango* (p. 21) [ritmotango]
- «Síncopas sucesivas» — P. Fain, *Herramientas fundamentales del tango* (p. 21) [ritmotango]
- «3-3-2» — P. Fain, *Herramientas fundamentales del tango* (p. 26) [ritmotango]
- «Polirritmias» — P. Fain, *Herramientas fundamentales del tango* (p. 27) [ritmotango]
- «Umpa-umpa (Salgán / Quinteto Real)» — P. Fain, *Herramientas fundamentales del tango* (p. 29) [ritmotango]
- «Bordoneos (guitarra)» — P. Fain, *Herramientas fundamentales del tango* (p. 30) [ritmotango, guitarratango]
- «Tango Rítmico vs. Tango Melódico» — P. Fain, *Herramientas fundamentales del tango* (pp. 39-42 (Los estilos — cuadro comparativo de orquestas)) [ritmotango]

### El mapa de las tonalidades cercanas  `(crk)`

**Libros/fuentes citados en esta sección:**
- B. Ligon — Jazz Theory Resources
- Jazz Theory Resources

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «El mapa de las tonalidades cercanas» — B. Ligon, *Jazz Theory Resources* (cap. 6 «Harmonic Progressions») [tonalidadescercanas]

### El menú de voicings  `(mnu)`

**Libros/fuentes citados en esta sección:**
- M. Levine — How To Voice Standards at the Piano – The Menu

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «El menú de voicings» — M. Levine, *How To Voice Standards at the Piano – The Menu* (cap. 1) [menuvoicings]

### El método de la nota meta (Shelton Berg)  `(gnm)`

**Libros/fuentes citados en esta sección:**
- Jazz Improvisation: The Goal-Note Method
- S. Berg — Jazz Improvisation: The Goal-Note Method

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Hacia y desde dónde se salta» — S. Berg, *Jazz Improvisation: The Goal-Note Method* (pp. 16-19 (cap. 2, The Goal Note Method — Consonance)) [goalnote]
- «Saltos sucesivos a notas ajenas» — S. Berg, *Jazz Improvisation: The Goal-Note Method* (pp. 16-19 (cap. 2, The Goal Note Method — Consonance)) [goalnote]
- «La última nota pesa más que ninguna» — S. Berg, *Jazz Improvisation: The Goal-Note Method* (pp. 16-19 (cap. 2, The Goal Note Method — Consonance)) [goalnote]
- «Los siete pasos» — S. Berg, *Jazz Improvisation: The Goal-Note Method* (p. 20 (cap. 3, Practice Sheet Method)) [goalnote]
- «Dos acordes por compás» — S. Berg, *Jazz Improvisation: The Goal-Note Method* (p. 22 (cap. 3, Two Chords per Measure)) [goalnote]
- «(coincide con patrón dinámico)» — S. Berg, *Jazz Improvisation: The Goal-Note Method* (cap. 2 («Consonance») y cap. 3 (arpegio-escala combinado para dos acordes por compás)) [goalnote]
- «(coincide con patrón dinámico)» — S. Berg, *Jazz Improvisation: The Goal-Note Method* (cap. 2 («Consonance») — reglas del salto melódico) [goalnote]
- «(coincide con patrón dinámico)» — S. Berg, *Jazz Improvisation: The Goal-Note Method* (cap. 3 — «arpegiación suave» (invertir el 2º acorde)) [goalnote]

### El motivo rítmico: contrapunto rítmico y variación  `(motrit)`

**Libros/fuentes citados en esta sección:**
- A. Colli — El motivo rítmico en la música latinoamericana (2º Congreso Internacional de Música Popular, FBA-UNLP, 2018)

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «El motivo rítmico: contrapunto rítmico y variación» — A. Colli, *El motivo rítmico en la música latinoamericana (2º Congreso Internacional de Música Popular, FBA-UNLP, 2018)* [motivo]

### El orden de gravedad tonal y las siete escalas principales  `(rusgrav)`

**Libros/fuentes citados en esta sección:**
- G. Russell — The Lydian Chromatic Concept of Tonal Organization, Vol. 1

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «El orden de gravedad tonal y las siete escalas principales» — G. Russell, *The Lydian Chromatic Concept of Tonal Organization, Vol. 1* (cap. II «The Lydian Chromatic Scale»: orden de las 12 notas, Example II:1, p. 20 PDF (impresa p. 12); nombres de nota y las siete escalas principales, Example II:2, p. 21 PDF (impresa p. 13)) [lidiocromatico]

### El pickup hacia la nota meta  `(galfm)`

**Libros/fuentes citados en esta sección:**
- H. Galper — Forward Motion

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «El pickup hacia la nota meta» — H. Galper, *Forward Motion* (cap. 2 «Rhythmic Forward Motion», pp. 46-48 PDF/impresas; cap. 3 «Scalar Forward Motion», p. 65 PDF/impresa; cap. 10 «How To Practice Forward Motion», p. 167 PDF/impresa) [notameta]

### El sistema de corchetes y flechas  `(jba)`

**Libros/fuentes citados en esta sección:**
- A. Jaffe — Jazz Harmony

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Por qué hace falta este sistema» — A. Jaffe, *Jazz Harmony* (cap. 6 «Substitute Dominant Seventh Chords and Tritone Substitution», «The Brackets-and-Arrows System», p. 76 PDF (impresa p. 74)) [corchetesflechas]
- «Las cuatro combinaciones, todas calculadas» — A. Jaffe, *Jazz Harmony* (cap. 6, Ex. 6.10a/6.10b (flecha sólida), Ex. 6.11a/6.11b (corchete sólido/punteado) y Ex. 6.12 (subV7 + corchete y flecha punteados), pp. 76-77 PDF (impresas pp. 74-75)) [corchetesflechas]

### El tono menor: 14 acordes y su preparación  `(men14)`

**Libros/fuentes citados en esta sección:**
- Harmonia, método prático
- I. Guest — Harmonia, método prático Vol. 1

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «El tono menor: 14 acordes y su preparación» — I. Guest, *Harmonia, método prático Vol. 1* (sección «Tom menor») [tonomenor]

### Empezar por una nota ajena: acercamiento cromático doble  `(bgst)`

**Libros/fuentes citados en esta sección:**
- J. Bergonzi (inspiración, no transcripción) — Inside Improvisation Series, Vol. 3: Jazz Line

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Empezar por una nota ajena: acercamiento cromático doble» — J. Bergonzi (inspiración, no transcripción), *Inside Improvisation Series, Vol. 3: Jazz Line* (caps. 1, 3 y 7-9 (pp. 9, 21, 41, 48, 54)) [bebop]

### Encierros y notas de aproximación: frases por calidad y largo  `(lfban)`

**Libros/fuentes citados en esta sección:**
- C. Lefkowitz-Brown (inspiración, no transcripción) — Approach Note & Enclosure Phrase Workouts · 15 Approach Note and Enclosure Exercises

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Encierros y notas de aproximación: frases por calidad y largo» — C. Lefkowitz-Brown (inspiración, no transcripción), *Approach Note & Enclosure Phrase Workouts · 15 Approach Note and Enclosure Exercises* (Workouts: organización por calidad (Δ7, 7, m7) y largo de frase (corta/media/larga), pp. 3-110; Exercises: frases largas y continuas por acercamiento, pp. 1-62 (verificado contra el PDF)) [patronesjazz]

### Escala ajena: el color por sustitución  `(bgsos)`

**Libros/fuentes citados en esta sección:**
- C. Alexander — Advanced Jazz Improvisation (MasterClass workbook)
- J. Bergonzi (inspiración, no transcripción) — Inside Improvisation Series, Vol. 3: Jazz Line

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Escala ajena: el color por sustitución» — J. Bergonzi (inspiración, no transcripción), *Inside Improvisation Series, Vol. 3: Jazz Line* (cap. 16 «Scale on Scale» (p. 98)) [bebop]
- «(coincide con patrón dinámico)» — C. Alexander, *Advanced Jazz Improvisation (MasterClass workbook)* (cap. «4. Minor II–V–I», p. 35 PDF — elección de Bb Dominant Bebop Scale sobre Dø7 y G Dominant Altered Bebop Scale sobre G7alt) [bebop]

### Escala para cada acorde  `(esa)`

**Libros/fuentes citados en esta sección:**
- Cátedra de Recursos Compositivos (UNLP) — apunte de cátedra

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Escala para cada acorde» — Cátedra de Recursos Compositivos (UNLP), *apunte de cátedra* [escalaporacorde]

### Escalas de cuatro notas  `(fns)`

**Libros/fuentes citados en esta sección:**
- M. Levine — The Jazz Piano Book

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Escalas de cuatro notas» — M. Levine, *The Jazz Piano Book* (cap. 18 «Four-Note Scales») [escala4notas]

### Escalas encadenadas  `(enc)`

**Libros/fuentes citados en esta sección:**
- M. Levine — El libro del jazz piano

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Escalas encadenadas» — M. Levine, *El libro del jazz piano* (caps. 10-11) [escalasencadenadas]

### Escribir para dos voces: armonización, homofonía y contrapunto  `(dosvocd)`

**Libros/fuentes citados en esta sección:**
- B. Dobbins — Jazz Arranging and Composing: A Linear Approach
- Jazz Arranging and Composing: A Linear Approach
- S. Nestico — The Complete Arranger

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Armonización» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 21-26 (cap. 2, Writing for Two Horns)) [escrituravoces]
- «Homofonía» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 21-26 (cap. 2, Writing for Two Horns)) [escrituravoces]
- «Contrapunto» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 21-26 (cap. 2, Writing for Two Horns)) [escrituravoces]
- «La 3ª es el intervalo más seguro» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 21-26 (cap. 2, Writing for Two Horns)) [escrituravoces]
- «Por qué evitar la 4ª paralela» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 21-26 (cap. 2, Writing for Two Horns)) [escrituravoces]
- «Cuándo conviene una 4ª o una 6ª en su lugar» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 21-26 (cap. 2, Writing for Two Horns)) [escrituravoces]
- «Movimiento contrario y oblicuo» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 21-26 (cap. 2, Writing for Two Horns)) [escrituravoces]
- «Preparar cromáticamente la nota final» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 21-26 (cap. 2, Writing for Two Horns)) [escrituravoces]
- «(coincide con patrón dinámico)» — S. Nestico, *The Complete Arranger* (cap. 2 «The Saxophones» — sección «Duets», p. 22 PDF (impresa p. 20) — dúo de saxos armonizado en 3ras, 6tas y tritonos, con cita a las bandas de Glenn Miller y Billy May; y p. 24 PDF (impresa p. 22), donde el mismo dúo se dobla con trompetas y trombones introducido por contrapunto doble) [escrituravoces]
- «(coincide con patrón dinámico)» — S. Nestico, *The Complete Arranger* (cap. 9 «Writing an Arrangement», pp. 153-159 PDF (impresas pp. 157-163) — escribir primero la parte vocal completa, dejar que su movimiento (o quietud) indique dónde y cuánto escribir, y hacer que la contralínea complemente sin interferir con la melodía) [escrituravoces]

### Escribir para la base: cifrado y batería  `(arrb)`

**Libros/fuentes citados en esta sección:**
- Arranjo, método prático
- I. Guest — Arranjo, método prático Vol. 1

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Escribir para la base: cifrado y batería» — I. Guest, *Arranjo, método prático Vol. 1* (sección «Base rítmico-harmônica») [base-arreglo]

### Escribir para tres voces: tríada, cuartal o cluster  `(tresvd)`

**Libros/fuentes citados en esta sección:**
- B. Dobbins — Jazz Arranging and Composing: A Linear Approach
- Jazz Arranging and Composing: A Linear Approach
- R. Alchourrón — Composición y arreglos de música popular

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Qué notas priorizar» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 50-54 (cap. Writing for Three Horns)) [escrituravoces]
- «Tríada tertiana» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 50-54 (cap. Writing for Three Horns)) [escrituravoces]
- «Tríada cuartal» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 50-54 (cap. Writing for Three Horns)) [escrituravoces]
- «Voicing «cluster» (3ª + 2da.)» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 50-54 (cap. Writing for Three Horns)) [escrituravoces]
- «El sonido tríada: Art Blakey & the Jazz Messengers» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 50-54 (cap. Writing for Three Horns)) [escrituravoces]
- «El sonido cluster: Horace Silver, Oliver Nelson, Gil Evans» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 50-54 (cap. Writing for Three Horns)) [escrituravoces]
- «Un detalle práctico: evitar que el bajo duplique la melodía» — B. Dobbins, *Jazz Arranging and Composing: A Linear Approach* (pp. 50-54 (cap. Writing for Three Horns)) [escrituravoces]
- «(coincide con patrón dinámico)» — R. Alchourrón, *Composición y arreglos de música popular* (3ª parte «Arreglos», lección 13 «Otras técnicas», «Clusters (racimos)», p. 95 PDF (impresa p. 93)) [escrituravoces]

### Espejo perfecto de partituras  `(espart)`

### Estructuras constantes  `(ec)`

**Libros/fuentes citados en esta sección:**
- M. Arriazu — libro de Armonía
- R. Felts — Techniques of Rearmonization

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Estructuras constantes» — M. Arriazu, *libro de Armonía* (cap. 3) [estructurasconstantes]
- «(coincide con patrón dinámico)» — R. Felts, *Techniques of Rearmonization* (cap. 15 «Constant Structure Patterns», p. 154 PDF (impresa p. 155)) [estructurasconstantes]

### Estructuras superiores  `(ust)`

**Libros/fuentes citados en esta sección:**
- D. Terefenko — Jazz Theory: From Basic to Advanced Study
- M. Levine — El libro del jazz piano

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Estructuras superiores» — M. Levine, *El libro del jazz piano* (cap. 14 «Estructuras superiores») [estructurasuperior]
- «(coincide con patrón dinámico)» — D. Terefenko, *Jazz Theory: From Basic to Advanced Study* (cap. 14 «Voicings», «Dominant Aggregate», p. 295 PDF (impresa p. 281) — mismo recurso de montar tríadas mayores/menores sobre el tritono de un dominante, presentado como armonización de la escala cromática de 10 notas (sin 4ª ni 7ª natural) en vez de por número romano) [estructurasuperior]

### Fascio: II–V–I y bloques  `(fas)`

**Libros/fuentes citados en esta sección:**
- D. Fascio — Armonía contemporánea en el jazz y otras músicas

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Fascio · II–V–I con colores y acordes en bloque» — D. Fascio, *Armonía contemporánea en el jazz y otras músicas* [blockchord]

### Fascio: rearmonización  `(frm)`

**Libros/fuentes citados en esta sección:**
- D. Fascio — Armonía contemporánea en el jazz y otras músicas
- Teoría Musical y Armonía Moderna

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Fascio · rearmonización» — D. Fascio, *Armonía contemporánea en el jazz y otras músicas* (parte V) [sustitucion]

### Fascio: voicings  `(fvo)`

**Libros/fuentes citados en esta sección:**
- D. Fascio — Armonía contemporánea en el jazz y otras músicas

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Fascio · voicings de intervalos» — D. Fascio, *Armonía contemporánea en el jazz y otras músicas* (parte IV) [cuartal]

### Flamenco al piano: compás, modo y cadencia  `(fla)`

**Libros/fuentes citados en esta sección:**
- Flamenco al Piano 1: Soleá
- Flamenco al Piano 2: Tangos
- Flamenco al Piano 5: Seguiriya
- L. Fernandez Marin — Flamenco al Piano 1: Solea (Oscar Herrero Ediciones, 2015)
- L. Fernandez Marin — Flamenco al Piano 1: Solea / Flamenco al Piano 2: Tangos (Oscar Herrero Ediciones, 2015)
- Rythmes Espagnols pour Piano
- Teoría Musical del Flamenco: ritmo, armonía, melodía y forma

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «El compás de doce» — L. Fernandez Marin, *Flamenco al Piano 1: Solea (Oscar Herrero Ediciones, 2015)* (compas de doce y sus acentos) [flamenco]
- «Modo flamenco» — L. Fernandez Marin, *Flamenco al Piano 1: Solea (Oscar Herrero Ediciones, 2015)* (modo frigio y frigio mayorizado, modo armonico («modo de Mi»)) [flamenco]
- «Cadencia flamenca» — L. Fernandez Marin, *Flamenco al Piano 1: Solea / Flamenco al Piano 2: Tangos (Oscar Herrero Ediciones, 2015)* (cadencia flamenca con dominantes secundarias dilatada a ocho compases) [flamenco]

### Folklore en el piano (todas las especies)  `(fk)`

**Libros/fuentes citados en esta sección:**
- Á. Garay — Aproximación en el piano: gato, chacarera, zamba, canción del litoral, huayno (ISM-UNL)
- G. Paulucci — El piano en la musica argentina: Zamba (El Cirko, 2021)
- Hnos. Ábalos — 1er Álbum para piano
- M. del C. Aguilar — Folklore para armar (1991)

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «La zamba (Paulucci)» — G. Paulucci, *El piano en la musica argentina: Zamba (El Cirko, 2021)* (cuadernillo completo (metodo monografico sobre la zamba)) [folkloreargentino]
- «Guitarra» — Á. Garay, *Aproximación en el piano: gato, chacarera, zamba, canción del litoral, huayno (ISM-UNL)* (relación entre la técnica de piano y la de guitarra/bombo en el folklore) [folkloreargentino]
- «Familias rítmicas (Aguilar)» — M. del C. Aguilar, *Folklore para armar (1991)* (clasificacion de familias ritmicas del folklore argentino) [folkloreargentino]
- «El «don-tres» (Hermanos Ábalos)» — Hnos. Ábalos, *1er Álbum para piano* (el don-tres y los golpes del bombo) [folkloreargentino]
- «Los cinco golpes del bombo» — Hnos. Ábalos, *1er Álbum para piano* (los golpes del bombo) [folkloreargentino]

### Forma y plan de un arreglo  `(arrp)`

**Libros/fuentes citados en esta sección:**
- Arranjo, método prático
- I. Guest — Arranjo, método prático Vol. 1

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Forma y plan de un arreglo» — I. Guest, *Arranjo, método prático Vol. 1* (forma de la canción, el chorus como unidad de planeamiento) [formaarreglo]

### Formas completas  `(fmz)`

**Libros/fuentes citados en esta sección:**
- M. Arriazu — Curso de Rearmonización

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Formas completas» — M. Arriazu, *Curso de Rearmonización* (clase 1 (2026)) [sustitucion]

### Fragmentación armónica: cáscaras hacia el acorde pivote  `(mehpow)`

**Libros/fuentes citados en esta sección:**
- J. Mehegan (inspiración, no transcripción) — Jazz Improvisation 3: Swing and Early Progressive Piano Style

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Fragmentación armónica: cáscaras hacia el acorde pivote» — J. Mehegan (inspiración, no transcripción), *Jazz Improvisation 3: Swing and Early Progressive Piano Style* (Sección III (Bud Powell), Lección 36 «Harmonic Fragmentation — Circles of Fifths», desde p. 111 del PDF reparado (impresa: p. 111 en adelante)) [acordepivote]

### Frasear sobre una base cíclica: cuándo empezar y terminar  `(frascic)`

**Libros/fuentes citados en esta sección:**
- A. Colli — apuntes de la cátedra de Recursos Compositivos (UNLP)

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Frasear sobre una base cíclica: cuándo empezar y terminar» — A. Colli, *apuntes de la cátedra de Recursos Compositivos (UNLP)* [formasolo]

### Fraseo del tango: cerrado, abierto y extendido  `(frastg)`

**Libros/fuentes citados en esta sección:**
- C. García — El piano en el tango
- Curso de Tango
- El piano en el tango
- El piano en el Tango

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Melodía rítmica» — C. García, *El piano en el tango* (p. 11) [pianotango]
- «Melodía expresiva» — C. García, *El piano en el tango* (pp. 13-14) [pianotango]
- «Fraseo cerrado» — C. García, *El piano en el tango* (p. 14) [pianotango]
- «Fraseo abierto» — C. García, *El piano en el tango* (p. 14) [pianotango]
- «Fraseo extendido» — C. García, *El piano en el tango* (p. 15) [pianotango]
- «Milonga ciudadana» — C. García, *El piano en el tango* (p. 9) [pianotango]
- «Milonga campera o sureña» — C. García, *El piano en el tango* (pp. 7 y 11) [pianotango]

### Frases preparadas y leitmotivs desplazados  `(markinlm)`

**Libros/fuentes citados en esta sección:**
- Yu. I. Markin — Школа джазовой импровизации
- Школа джазовой импровизации

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Frases preparadas y leitmotivs desplazados» — Yu. I. Markin, *Школа джазовой импровизации* (parte 1, lección 14) [celulamotivica]

### Género + melodía  `(mez)`

### Géneros en el piano  `(gen)`

**Libros/fuentes citados en esta sección:**
- D. Fascio — Libro de práctica de Armonía contemporánea

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Géneros en el piano · el II–V–I en distintos estilos» — D. Fascio, *Libro de práctica de Armonía contemporánea* [generosiiv]

### Giros armónicos de la guitarra de tango  `(girosgt)`

**Libros/fuentes citados en esta sección:**
- J. Graciano — Método de guitarra tango
- Método de guitarra tango

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Conexión del Im al IVm» — J. Graciano, *Método de guitarra tango* (pp. 41-50 (cap. 5, Giros Armónicos)) [guitarratango, sustitucion]
- «Conexión del Im al V7» — J. Graciano, *Método de guitarra tango* (pp. 41-50 (cap. 5, Giros Armónicos)) [guitarratango, sustitucion]
- «Círculo de 5tas. como enriquecimiento» — J. Graciano, *Método de guitarra tango* (pp. 41-50 (cap. 5, Giros Armónicos)) [guitarratango, sustitucion]
- «Sustituto tritonal del V7» — J. Graciano, *Método de guitarra tango* (pp. 41-50 (cap. 5, Giros Armónicos)) [guitarratango, sustitucion]
- «Reemplazo por acordes disminuidos» — J. Graciano, *Método de guitarra tango* (pp. 41-50 (cap. 5, Giros Armónicos)) [guitarratango, sustitucion]
- «Línea cliché» — J. Graciano, *Método de guitarra tango* (pp. 41-50 (cap. 5, Giros Armónicos)) [guitarratango, sustitucion]
- «Cómo se construyen las cuatro posibilidades» — J. Graciano, *Método de guitarra tango* (pp. 41-50 (cap. 5, Giros Armónicos)) [guitarratango, sustitucion]

### Glosario de términos propios  `(modgloss)`

**Libros/fuentes citados en esta sección:**
- J. Brent y A. Barkley — Modalogy: Scales, Modes & Chords
- Modalogy: Scales, Modes & Chords — The Primordial Building Blocks of Music

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Glosario de términos propios» — J. Brent y A. Barkley, *Modalogy: Scales, Modes & Chords* («Glossary of Terms») [modalogyglosario]

### Grupo, dirección y partituras-marco  `(deangrupo)`

**Libros/fuentes citados en esta sección:**
- Creative Improvisation: Jazz, Contemporary Music and Beyond
- R. T. Dean — Creative Improvisation: Jazz, Contemporary Music and Beyond

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Grupo, dirección y partituras-marco» — R. T. Dean, *Creative Improvisation: Jazz, Contemporary Music and Beyond* (caps. 6-7) [deanimprov]

### Guest: dominantes extendidos  `(domext)`

**Libros/fuentes citados en esta sección:**
- Harmonia, método prático
- I. Guest — Harmonia, método prático Vol. 1

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Dominantes extendidos» — I. Guest, *Harmonia, método prático Vol. 1* (sección C «Dominantes estendidos») [sustitucion]

### Guide-tone chords y tríadas sobre el bajo (guitarra)  `(gtgt)`

**Libros/fuentes citados en esta sección:**
- M. Goodrick — The Advancing Guitarist
- R. Peckham — The Berklee Jazz Guitar Chord Dictionary

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Por qué conviene reducir a 3 notas» — R. Peckham, *The Berklee Jazz Guitar Chord Dictionary* (cap. 3 «Guide Tone Chords», pp. 13-15) [guidetone]
- «Cómo se practica» — R. Peckham, *The Berklee Jazz Guitar Chord Dictionary* (cap. 3 «Guide Tone Chords», pp. 13-15) [guidetone]
- «Posición cerrada» — M. Goodrick, *The Advancing Guitarist* («Triads Over Bass Notes: II», p. 75) [triadasbajo]
- «Posición abierta (spread)» — M. Goodrick, *The Advancing Guitarist* («Triads Over Bass Notes: II», p. 75) [triadasbajo]
- «La nota de bajo no tiene por qué ser la más grave» — M. Goodrick, *The Advancing Guitarist* («Triads Over Bass Notes: II», p. 75) [triadasbajo]
- «Para disimular la repetición: sistemas tonales simétricos» — M. Goodrick, *The Advancing Guitarist* («Triads Over Bass Notes: II», p. 75) [triadasbajo]

### Harris: escala y acorde  `(bhm)`

**Libros/fuentes citados en esta sección:**
- H. Rees / F. Galliano / Chris Parks / M. Tovar / M. Davalos — El metodo del semitono de Barry Harris (varios articulos y apuntes web: «Barry Harris Workshop Video», «Notes on the method of Barry Harris», «Half-Step Rules», «Lineas basado en la metodologia de Barry Harris», «Genesis musical de Barry Harris»)

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Con qué nota se elige la regla» — H. Rees / F. Galliano / Chris Parks / M. Tovar / M. Davalos, *El metodo del semitono de Barry Harris (varios articulos y apuntes web: «Barry Harris Workshop Video», «Notes on the method of Barry Harris», «Half-Step Rules», «Lineas basado en la metodologia de Barry Harris», «Genesis musical de Barry Harris»)* (reglas de semitono para dominante/mayor/menor, cuadro cromatico, dominantes relacionados) [barryharris]
- «La regla «miscelánea»» — H. Rees / F. Galliano / Chris Parks / M. Tovar / M. Davalos, *El metodo del semitono de Barry Harris (varios articulos y apuntes web: «Barry Harris Workshop Video», «Notes on the method of Barry Harris», «Half-Step Rules», «Lineas basado en la metodologia de Barry Harris», «Genesis musical de Barry Harris»)* (reglas de semitono para dominante/mayor/menor, cuadro cromatico, dominantes relacionados) [barryharris]
- «El semidisminuido y el «menor importante»» — H. Rees / F. Galliano / Chris Parks / M. Tovar / M. Davalos, *El metodo del semitono de Barry Harris (varios articulos y apuntes web: «Barry Harris Workshop Video», «Notes on the method of Barry Harris», «Half-Step Rules», «Lineas basado en la metodologia de Barry Harris», «Genesis musical de Barry Harris»)* (reglas de semitono para dominante/mayor/menor, cuadro cromatico, dominantes relacionados) [barryharris]
- «Frases para salir de problemas» — H. Rees / F. Galliano / Chris Parks / M. Tovar / M. Davalos, *El metodo del semitono de Barry Harris (varios articulos y apuntes web: «Barry Harris Workshop Video», «Notes on the method of Barry Harris», «Half-Step Rules», «Lineas basado en la metodologia de Barry Harris», «Genesis musical de Barry Harris»)* (reglas de semitono para dominante/mayor/menor, cuadro cromatico, dominantes relacionados) [barryharris]
- «Qué escala va en cada caso» — H. Rees / F. Galliano / Chris Parks / M. Tovar / M. Davalos, *El metodo del semitono de Barry Harris (varios articulos y apuntes web: «Barry Harris Workshop Video», «Notes on the method of Barry Harris», «Half-Step Rules», «Lineas basado en la metodologia de Barry Harris», «Genesis musical de Barry Harris»)* (reglas de semitono para dominante/mayor/menor, cuadro cromatico, dominantes relacionados) [barryharris]
- «Hacia un acorde menor» — H. Rees / F. Galliano / Chris Parks / M. Tovar / M. Davalos, *El metodo del semitono de Barry Harris (varios articulos y apuntes web: «Barry Harris Workshop Video», «Notes on the method of Barry Harris», «Half-Step Rules», «Lineas basado en la metodologia de Barry Harris», «Genesis musical de Barry Harris»)* (reglas de semitono para dominante/mayor/menor, cuadro cromatico, dominantes relacionados) [barryharris]
- «La «menor del tritono» = alterado» — H. Rees / F. Galliano / Chris Parks / M. Tovar / M. Davalos, *El metodo del semitono de Barry Harris (varios articulos y apuntes web: «Barry Harris Workshop Video», «Notes on the method of Barry Harris», «Half-Step Rules», «Lineas basado en la metodologia de Barry Harris», «Genesis musical de Barry Harris»)* (reglas de semitono para dominante/mayor/menor, cuadro cromatico, dominantes relacionados) [barryharris]
- «El m7 tiene adentro una tríada mayor» — H. Rees / F. Galliano / Chris Parks / M. Tovar / M. Davalos, *El metodo del semitono de Barry Harris (varios articulos y apuntes web: «Barry Harris Workshop Video», «Notes on the method of Barry Harris», «Half-Step Rules», «Lineas basado en la metodologia de Barry Harris», «Genesis musical de Barry Harris»)* (reglas de semitono para dominante/mayor/menor, cuadro cromatico, dominantes relacionados) [barryharris]
- «La sexta en la quinta» — H. Rees / F. Galliano / Chris Parks / M. Tovar / M. Davalos, *El metodo del semitono de Barry Harris (varios articulos y apuntes web: «Barry Harris Workshop Video», «Notes on the method of Barry Harris», «Half-Step Rules», «Lineas basado en la metodologia de Barry Harris», «Genesis musical de Barry Harris»)* (reglas de semitono para dominante/mayor/menor, cuadro cromatico, dominantes relacionados) [barryharris]
- «Dos menores sexta sobre el dominante» — H. Rees / F. Galliano / Chris Parks / M. Tovar / M. Davalos, *El metodo del semitono de Barry Harris (varios articulos y apuntes web: «Barry Harris Workshop Video», «Notes on the method of Barry Harris», «Half-Step Rules», «Lineas basado en la metodologia de Barry Harris», «Genesis musical de Barry Harris»)* (reglas de semitono para dominante/mayor/menor, cuadro cromatico, dominantes relacionados) [barryharris]
- «Mayor → menor → menor con la 6ª en el bajo» — H. Rees / F. Galliano / Chris Parks / M. Tovar / M. Davalos, *El metodo del semitono de Barry Harris (varios articulos y apuntes web: «Barry Harris Workshop Video», «Notes on the method of Barry Harris», «Half-Step Rules», «Lineas basado en la metodologia de Barry Harris», «Genesis musical de Barry Harris»)* (reglas de semitono para dominante/mayor/menor, cuadro cromatico, dominantes relacionados) [barryharris]
- «Casa y afuera» — H. Rees / F. Galliano / Chris Parks / M. Tovar / M. Davalos, *El metodo del semitono de Barry Harris (varios articulos y apuntes web: «Barry Harris Workshop Video», «Notes on the method of Barry Harris», «Half-Step Rules», «Lineas basado en la metodologia de Barry Harris», «Genesis musical de Barry Harris»)* (reglas de semitono para dominante/mayor/menor, cuadro cromatico, dominantes relacionados) [barryharris]

### Hexatónicas: pares de tríadas sin notas en común  `(hextri)`

**Libros/fuentes citados en esta sección:**
- G. Campbell — Expansions
- Inside Improvisation Series, Vol. 7: Hexatonics
- J. Bergonzi — Inside Improvisation Series, Vol. 7: Hexatonics

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Hexatónicas: pares de tríadas sin notas en común» — J. Bergonzi, *Inside Improvisation Series, Vol. 7: Hexatonics* [hexatonica, pardostriadas]
- «(coincide con patrón dinámico)» — G. Campbell, *Expansions* («Tritone Scale», p. 11, y cap. 3 «Triad Pairs», p. 15 PDF/impresas — casos particulares de esta misma hexatónica (dos tríadas mayores a distancia de tritono, de tono entero, de semitono, o una mayor más una menor un tono por debajo) que el autor nombra y trata aparte, con acordes de aplicación nombrados para cada combinación (ej. la del tritono como sustituto del disminuido, 3 tritonos en vez de 4; la de tono entero da Maj♯11/Dom7♯11, sus4(9na), etc.)) [hexatonica]

### Inflexión y efectos en el saxo  `(sxi)`

**Libros/fuentes citados en esta sección:**
- Improvisación en Saxo
- J. Polanuer — Improvisación en Saxo

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Inflexión y efectos en el saxo» — J. Polanuer, *Improvisación en Saxo* [inflexionsax]

### Instrumentos de la orquesta: clasificación y transposición  `(orq)`

**Libros/fuentes citados en esta sección:**
- Arranjo, método prático
- I. Guest — Arranjo, método prático Vol. 1

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Instrumentos de la orquesta: clasificación y transposición» — I. Guest, *Arranjo, método prático Vol. 1* (sección «Instrumentos») [orquestacion]

### Instrumentos melódicos: trompeta y saxo  `(wnd)`

**Libros/fuentes citados en esta sección:**
- J. Dorsey — Método para saxofón: una escuela de ejecución rítmica moderna
- Método para saxofón

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Respiración y ataque (Dorsey)» — J. Dorsey, *Método para saxofón: una escuela de ejecución rítmica moderna* (p. 9 (Respiración)) [tecnicaviento]
- «Golpe de lengua doble y triple (Dorsey)» — J. Dorsey, *Método para saxofón: una escuela de ejecución rítmica moderna* (pp. 28-29 (Golpe de lengua doble y triple)) [tecnicaviento]

### Intercambio modal  `(im)`

**Libros/fuentes citados en esta sección:**
- A. Jaffe — Jazz Harmony
- M. Arriazu — (libro de armonía, cap. 5)
- R. Felts — Techniques of Rearmonization
- R. Schneider — How to Improvise in Modern Music

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Intercambio modal y relativos» — M. Arriazu, *(libro de armonía, cap. 5)* (cap. 5) [intercambiomodal]
- «(coincide con patrón dinámico)» — R. Felts, *Techniques of Rearmonization* (cap. 5 «Modal Interchange», p. 44 PDF (impresa p. 45)) [intercambiomodal]
- «(coincide con patrón dinámico)» — A. Jaffe, *Jazz Harmony* (cap. 7 «Minor Key Harmony, Modal Interchange and Minor Blues», Table 7.1 y «Common Modal Interchange Chord Progressions», p. 92 PDF (impresa p. 90) — mismo préstamo de acordes de los modos paralelos (eólico, frigio, dórico, etc.), con progresiones armadas) [intercambiomodal]
- «(coincide con patrón dinámico)» — R. Schneider, *How to Improvise in Modern Music* (ebook sin paginación fija — cap. V «Cadences», sección «Non-Diatonic Notes», «Phantom chords»: pensar la escala de un cambio armónico que en los cifrados no llega a pasar, por analogía explícita del propio autor con el intercambio modal) [intercambiomodal]

### Inversiones de acordes cuartales (Pease)  `(cuainv)`

**Libros/fuentes citados en esta sección:**
- Jazz Composition: Theory and Practice
- T. Pease — Jazz Composition: Theory and Practice

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Para qué sirve invertir (Pease)» — T. Pease, *Jazz Composition: Theory and Practice* (cap. de armonía modal (Berklee Press)) [cuartalinv]
- «El bajo manda la función» — T. Pease, *Jazz Composition: Theory and Practice* (cap. de armonía modal (Berklee Press)) [cuartalinv]

### La batería en el tango moderno: del octeto electrónico al ride de jazz  `(batertg)`

**Libros/fuentes citados en esta sección:**
- D. "Pipi" Piazzolla — La batería en el tango moderno
- La batería en el tango moderno

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Grave lento, agudo rápido» — D. "Pipi" Piazzolla, *La batería en el tango moderno* (p. 12 (Clave 3-3-2)) [bateriatango]
- «Por qué el ride (y no el hi-hat) para el tango acústico» — D. "Pipi" Piazzolla, *La batería en el tango moderno* (pp. 12 y 22 (contraste acústico/moderno)) [bateriatango]
- «De la serie «Shaft» al tango» — D. "Pipi" Piazzolla, *La batería en el tango moderno* (p. 22) [bateriatango]
- «Tres bateristas, un linaje» — D. "Pipi" Piazzolla, *La batería en el tango moderno* (p. 22) [bateriatango]
- «El silencio como recurso: la mano izquierda a lo Tony Williams» — D. "Pipi" Piazzolla, *La batería en el tango moderno* (pp. 31-37) [bateriatango]

### La escala aumentada: tres entradas simétricas  `(wrik)`

**Libros/fuentes citados en esta sección:**
- W. Weiskopf y R. Ricker — The Augmented Scale in Jazz

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «La escala aumentada: tres entradas simétricas» — W. Weiskopf y R. Ricker, *The Augmented Scale in Jazz* (pp. 3, 13 PDF (impresas pp. 3, 13)) [aumentada]

### La escala diminuta: un disminuido, cuatro puertas  `(dimesc)`

**Libros/fuentes citados en esta sección:**
- D. Terefenko — Jazz Theory: From Basic to Advanced Study
- Harmonia, método prático
- I. Guest — Harmonia, método prático Vol. 2
- K. Wyatt — Musicians Institute: Harmony and Theory
- S. Berg — Essentials of Jazz Theory, Book 3

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «La escala diminuta: un disminuido, cuatro puertas» — I. Guest, *Harmonia, método prático Vol. 2* (sección «Resoluções do trítono») [escaladisminuta]
- «(coincide con patrón dinámico)» — S. Berg, *Essentials of Jazz Theory, Book 3* (Lección 69 «Diminished Scale for Dominant Chords & Altered Dominant Cell», p. 30 PDF (impresa p. 109)) [escaladisminuta]
- «(coincide con patrón dinámico)» — K. Wyatt, *Musicians Institute: Harmony and Theory* (cap. 26 «Symmetrical Scale Summary», p. 128 PDF (impresa p. 127) — escala disminuta half-whole sobre dominante con 9ª alterada) [escaladisminuta]
- «(coincide con patrón dinámico)» — D. Terefenko, *Jazz Theory: From Basic to Advanced Study* (cap. 16 «Octatonic Scales», p. 346 PDF (impresa p. 332) — mismas escalas (half-whole «1/2» para el dominante, whole-half «2/1» para el disminuido 7), con el agregado de que por simetría cada familia tiene sólo 3 transposiciones realmente distintas) [escaladisminuta]

### La familia de los metales: de la trompeta a la tuba  `(fammet)`

**Libros/fuentes citados en esta sección:**
- M. Pagliaro — The Musical Instrument Desk Reference
- The Musical Instrument Desk Reference

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Tubo cónico vs. cilíndrico» — M. Pagliaro, *The Musical Instrument Desk Reference* (cap. 11, Brass Instruments — Functioning) [metales]
- «Pistones vs. válvulas rotativas» — M. Pagliaro, *The Musical Instrument Desk Reference* (cap. 11, Brass Instruments — Functioning) [metales]
- «Por qué el trombón afina mejor que cualquier metal con válvulas» — M. Pagliaro, *The Musical Instrument Desk Reference* (cap. 11, Brass Instruments — Functioning) [metales]
- «Cada válvula está calibrada para usarse sola» — M. Pagliaro, *The Musical Instrument Desk Reference* (cap. 11, Brass Instruments — Functioning) [metales]
- «Los dos fabricantes compensan, pero no eliminan, el problema» — M. Pagliaro, *The Musical Instrument Desk Reference* (cap. 11, Brass Instruments — Functioning) [metales]
- «El otro problema: escala justa contra escala temperada» — M. Pagliaro, *The Musical Instrument Desk Reference* (cap. 11, Brass Instruments — Functioning) [metales]
- «Trompeta, cornetín y fliscorno» — M. Pagliaro, *The Musical Instrument Desk Reference* (cap. 11, Brass Instruments — Functioning) [metales]
- «Trompa (corno) y melófono» — M. Pagliaro, *The Musical Instrument Desk Reference* (cap. 11, Brass Instruments — Functioning) [metales]
- «Trombón (de vara y de válvulas)» — M. Pagliaro, *The Musical Instrument Desk Reference* (cap. 11, Brass Instruments — Functioning) [metales]
- «La familia grave: corno alto, tenor, barítono, eufonio y tuba» — M. Pagliaro, *The Musical Instrument Desk Reference* (cap. 11, Brass Instruments — Functioning) [metales]

### La lengüeta doble: cómo se hace, y qué significan sus variantes  `(lenged)`

**Libros/fuentes citados en esta sección:**
- M. Pagliaro — The Musical Instrument Desk Reference
- The Musical Instrument Desk Reference

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Qué es, físicamente» — M. Pagliaro, *The Musical Instrument Desk Reference* (caps. 4, 6 y 7 (Clarinet, Oboe, Bassoon — lengüeta simple y doble)) [lengueta]
- «Por qué cada lengüeta suena distinto» — M. Pagliaro, *The Musical Instrument Desk Reference* (caps. 4, 6 y 7 (Clarinet, Oboe, Bassoon — lengüeta simple y doble)) [lengueta]
- «La boquilla de lengüeta simple: el "atajo"» — M. Pagliaro, *The Musical Instrument Desk Reference* (caps. 4, 6 y 7 (Clarinet, Oboe, Bassoon — lengüeta simple y doble)) [lengueta]
- «La diferencia está en el "corazón" de la lengüeta» — M. Pagliaro, *The Musical Instrument Desk Reference* (caps. 4, 6 y 7 (Clarinet, Oboe, Bassoon — lengüeta simple y doble)) [lengueta]
- «Lo que cambia en el sonido» — M. Pagliaro, *The Musical Instrument Desk Reference* (caps. 4, 6 y 7 (Clarinet, Oboe, Bassoon — lengüeta simple y doble)) [lengueta]
- «Francia vs. Alemania, también en las llaves» — M. Pagliaro, *The Musical Instrument Desk Reference* (caps. 4, 6 y 7 (Clarinet, Oboe, Bassoon — lengüeta simple y doble)) [lengueta]
- «Un siglo y medio de prueba y error» — M. Pagliaro, *The Musical Instrument Desk Reference* (caps. 4, 6 y 7 (Clarinet, Oboe, Bassoon — lengüeta simple y doble)) [lengueta]
- «Por qué conviene llevarlo a un técnico» — M. Pagliaro, *The Musical Instrument Desk Reference* (caps. 4, 6 y 7 (Clarinet, Oboe, Bassoon — lengüeta simple y doble)) [lengueta]

### La regla de la 9ª♭, límites graves y aproximación disminuida  `(lndapr)`

**Libros/fuentes citados en esta sección:**
- G. Lindsay — Jazz Arranging Techniques: From Quartet to Big Band

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «La regla de la 9ª♭, límites graves y aproximación disminuida» — G. Lindsay, *Jazz Arranging Techniques: From Quartet to Big Band* (cap. 12 «The ♭9 Rule, Low Interval Limits, Adjacent 2nds Separated Rule», pp. 91-94 PDF (impresas pp. 91-94); cap. 13 «Approach Techniques», pp. 99-100 y 105 PDF (impresas pp. 99-100 y 105)) [bigband]

### La sala y el tamaño de la orquesta  `(salaorq)`

**Libros/fuentes citados en esta sección:**
- H. Berlioz y R. Strauss — Treatise on Instrumentation
- Treatise on Instrumentation

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- ««No existe la música al aire libre»» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «The Orchestra») [orquestacion]
- «Cómo ubicar a la orquesta» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «The Orchestra») [orquestacion]
- «El problema de la ópera» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «The Orchestra») [orquestacion]
- «Cuerda e viento» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «The Orchestra») [orquestacion]
- «Metal y percusión» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «The Orchestra») [orquestacion]
- «El principio detrás del número» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «The Orchestra») [orquestacion]
- «Diálogo entre grupos» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «The Orchestra») [orquestacion]
- «Percusión antifonal» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «The Orchestra») [orquestacion]
- «Orquestas «satélite»» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «The Orchestra») [orquestacion]

### La serie armónica y los acordes perfectos  `(seriearm)`

**Libros/fuentes citados en esta sección:**
- J. Brent y A. Barkley — Modalogy: Scales, Modes & Chords
- Modalogy: Scales, Modes & Chords — The Primordial Building Blocks of Music

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «La serie armónica y los acordes perfectos» — J. Brent y A. Barkley, *Modalogy: Scales, Modes & Chords* (sección «The Harmonic Series and the Search for Perfect Chords») [seriearmonica]

### Las demás percusiones: de altura fija y de altura indefinida  `(percot)`

**Libros/fuentes citados en esta sección:**
- H. Berlioz y R. Strauss — Treatise on Instrumentation
- Treatise on Instrumentation

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Campanas» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «Percussion Instruments» (campanas, platillos, bombo, gong, pandereta/caja/tambor, triángulo)) [percusionorq]
- «Glockenspiel y celesta» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «Percussion Instruments» (campanas, platillos, bombo, gong, pandereta/caja/tambor, triángulo)) [percusionorq]
- «Platillos antiguos y armónica de teclado» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «Percussion Instruments» (campanas, platillos, bombo, gong, pandereta/caja/tambor, triángulo)) [percusionorq]
- «Bombo (bass drum)» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «Percussion Instruments» (campanas, platillos, bombo, gong, pandereta/caja/tambor, triángulo)) [percusionorq]
- «Platillos» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «Percussion Instruments» (campanas, platillos, bombo, gong, pandereta/caja/tambor, triángulo)) [percusionorq]
- «Gong (tam-tam)» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «Percussion Instruments» (campanas, platillos, bombo, gong, pandereta/caja/tambor, triángulo)) [percusionorq]
- «Pandereta, caja y tambor tenor» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «Percussion Instruments» (campanas, platillos, bombo, gong, pandereta/caja/tambor, triángulo)) [percusionorq]
- «Triángulo y creciente» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «Percussion Instruments» (campanas, platillos, bombo, gong, pandereta/caja/tambor, triángulo)) [percusionorq]

### Las sesenta tríadas: un acorde por cada combinación  `(mehp60)`

**Libros/fuentes citados en esta sección:**
- J. Mehegan (inspiración, no transcripción) — Jazz Improvisation 1: Tonal and Rhythmic Principles

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Las sesenta tríadas: un acorde por cada combinación» — J. Mehegan (inspiración, no transcripción), *Jazz Improvisation 1: Tonal and Rhythmic Principles* (Lección 6 «The Sixty Chords», p. 11 del PDF (impresa: pp. 20-21)) [sesentaacordes]

### Las tres cadencias desde la pentatónica menor  `(pentmenor)`

**Libros/fuentes citados en esta sección:**
- J. Brent (pról. R. Rawlins) — Modalogy: Scales, Modes & Chords
- Modalogy: Scales, Modes & Chords — The Primordial Building Blocks of Music

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Alfa · V–i» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (pp. 13-15 (cadencias V-i, IV-i, ♭VII-i de la pentatónica menor)) [pentatonica]
- «Beta · IV–i» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (pp. 13-15 (cadencias V-i, IV-i, ♭VII-i de la pentatónica menor)) [pentatonica]
- «Gamma · ♭VII–i» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (pp. 13-15 (cadencias V-i, IV-i, ♭VII-i de la pentatónica menor)) [pentatonica]

### Ligon: diez patrones básicos para líneas de bajo  `(bln)`

**Libros/fuentes citados en esta sección:**
- B. Ligon — Jazz Theory Resources
- Jazz Theory Resources

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Diez patrones básicos para líneas de bajo» — B. Ligon, *Jazz Theory Resources* (cap. 9 «Harmonic Specificity») [patronesjazz]

### Ligon: dispositivos para adornar los outlines  `(odev)`

**Libros/fuentes citados en esta sección:**
- B. Ligon — Connecting Chords with Linear Harmony
- Connecting Chords with Linear Harmony

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Dispositivos para adornar los outlines» — B. Ligon, *Connecting Chords with Linear Harmony* (cap. 3 «Embellishing Devices») [outlinemelodico]

### Ligon: finales y extensiones de tag  `(endtag)`

**Libros/fuentes citados en esta sección:**
- B. Ligon — Jazz Theory Resources
- D. Terefenko — Jazz Theory: From Basic to Advanced Study
- Jazz Theory Resources

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Finales y extensiones de tag» — B. Ligon, *Jazz Theory Resources* (apéndice III «Endings») [finalesjazz]
- «(coincide con patrón dinámico)» — D. Terefenko, *Jazz Theory: From Basic to Advanced Study* (cap. 13, «Tag Endings», p. 271 PDF (impresa p. 257) — iii7–vi7–ii7–V7 con «dominant saturation» y «ii7–V7 diminution» para duplicar el ritmo armónico) [finalesjazz]

### Ligon: la escalera de los turnarounds  `(turn)`

**Libros/fuentes citados en esta sección:**
- B. Ligon — Jazz Theory Resources
- D. Terefenko — Jazz Theory: From Basic to Advanced Study
- Jazz Theory Resources
- R. Felts — Techniques of Rearmonization
- The Jazz Theory Book

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «La escalera de los turnarounds» — B. Ligon, *Jazz Theory Resources* (cap. 8 «Harmonic Substitutions & Turnarounds») [sustitucion]
- «(coincide con patrón dinámico)» — R. Felts, *Techniques of Rearmonization* (cap. 8 «Turnarounds», p. 72 PDF (impresa p. 73)) [sustitucion]
- «(coincide con patrón dinámico)» — D. Terefenko, *Jazz Theory: From Basic to Advanced Study* (cap. 13 «Idiomatic Jazz Progressions», «Turnarounds», Fig. 13.4, p. 269 PDF (impresa p. 255) — Imaj7–vi7–ii7–V7 con el vi7 como prolongación de la tónica) [sustitucion]
- «(coincide con patrón dinámico)» — R. Felts, *Techniques of Rearmonization* (cap. 4 «Displacement», p. 36 PDF (impresa p. 37), Figs. 4.1-4.2 — correr la llegada de un acorde unos tiempos más tarde y llenar el hueco que deja con su ii-7 relacionado o con el mismo acorde en otra calidad (ej. Bb6 antes de Bb-6); el mismo principio estructural de insertar acordes de aproximación antes de un acorde que ya estaba en la progresión) [sustitucion]

### Ligon: líneas implícitas de la armonía  `(linimp)`

**Libros/fuentes citados en esta sección:**
- B. Ligon — Comprehensive Technique for Jazz Musicians
- Comprehensive Technique for Jazz Musicians

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Líneas implícitas de la armonía» — B. Ligon, *Comprehensive Technique for Jazz Musicians* (cap. 9 «Linear Implications of Harmony») [vocesinternas]

### Ligon: los tres outlines melódicos básicos  `(outl)`

**Libros/fuentes citados en esta sección:**
- B. Ligon — Jazz Theory Resources
- Jazz Theory Resources

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Outline 1» — B. Ligon, *Jazz Theory Resources* (pp. 224-233 impreso (cap. 10, Common Melodic Outlines)) [outlinemelodico]
- «Outline 2» — B. Ligon, *Jazz Theory Resources* (pp. 224-233 impreso (cap. 10, Common Melodic Outlines)) [outlinemelodico]
- «Outline 3» — B. Ligon, *Jazz Theory Resources* (pp. 224-233 impreso (cap. 10, Common Melodic Outlines)) [outlinemelodico]

### Ligon: opciones hexatónicas  `(hexopc)`

**Libros/fuentes citados en esta sección:**
- B. Ligon — Jazz Theory Resources
- Jazz Theory Resources

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «En la opción A» — B. Ligon, *Jazz Theory Resources* (p. 358 impreso (cap. 14, Other Scales & Colors — Hexatonic Options)) [hexatonica]
- «En la opción B» — B. Ligon, *Jazz Theory Resources* (p. 358 impreso (cap. 14, Other Scales & Colors — Hexatonic Options)) [hexatonica]
- «Escala segura de 6 notas» — B. Ligon, *Jazz Theory Resources* (p. 358 impreso (cap. 14, Other Scales & Colors — Hexatonic Options)) [hexatonica]

### Ligon: superposición de tríadas  `(trsp)`

**Libros/fuentes citados en esta sección:**
- B. Ligon — Comprehensive Technique for Jazz Musicians
- Comprehensive Technique for Jazz Musicians

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Superposición de tríadas» — B. Ligon, *Comprehensive Technique for Jazz Musicians* (cap. 8 «Triadic Superimposition») [pardostriadas]

### Líneas de bajo para comping: acercamiento diatónico y cromático (guitarra)  `(gtbassline)`

**Libros/fuentes citados en esta sección:**
- R. Beato — The Beato Book (edición guitarra)

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Vecina diatónica» — R. Beato, *The Beato Book (edición guitarra)* (p. 283 «Bass Lines», Ex. 236) [bajoacerc]
- «Vecina cromática» — R. Beato, *The Beato Book (edición guitarra)* (p. 283 «Bass Lines», Ex. 237) [bajoacerc]

### Líneas por salto fijo: diseños interválicos  `(dgint)`

**Libros/fuentes citados en esta sección:**
- J. Diorio (inspiración, no transcripción) — 21st Century Intervallic Designs

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Líneas por salto fijo: diseños interválicos» — J. Diorio (inspiración, no transcripción), *21st Century Intervallic Designs* (p. 42 «Designs of the Perfect 5th Interval») [disenointervalico]

### Los cuatro grupos armónicos, y los tres modales  `(rmsis)`

**Libros/fuentes citados en esta sección:**
- R. Miller — Modal Jazz Composition and Harmony, Vol. 1

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Los cuatro grupos armónicos, y los tres modales» — R. Miller, *Modal Jazz Composition and Harmony, Vol. 1* (cap. I «Jazz Harmonic Systems», PDF pp. 16-17 (impresas pp. 12-13)) [grupoarmonico]

### Los doce modos cromáticos  `(modcrom)`

**Libros/fuentes citados en esta sección:**
- J. Brent y A. Barkley — Modalogy: Scales, Modes & Chords
- Modalogy: Scales, Modes & Chords — The Primordial Building Blocks of Music

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Los doce modos cromáticos» — J. Brent y A. Barkley, *Modalogy: Scales, Modes & Chords* (sección «The Chromatic Modes») [modoscromaticos]

### Los siete modos de la escala lidia madre  `(rusly)`

**Libros/fuentes citados en esta sección:**
- G. Russell — The Lydian Chromatic Concept of Tonal Organization, Vol. 1

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Los siete modos de la escala lidia madre» — G. Russell, *The Lydian Chromatic Concept of Tonal Organization, Vol. 1* (tónica lidia por seis quintas: cap. I, p. 9 PDF (impresa p. 1); "chordmode" y grado VI verificado: cap. III, Example III:1, p. 28 PDF (impresa p. 20); grado VII verificado: Example III:9, p. 36 PDF (impresa p. 28)) [lidiocromatico]

### Más géneros (blues, rock, samba, candombe…)  `(gx)`

**Libros/fuentes citados en esta sección:**
- práctica habitual del piano solo

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Más géneros: piano y guitarra» — (sin autor registrado), *práctica habitual del piano solo* [masgeneros]

### Matrix Key  `(mtx)`

**Libros/fuentes citados en esta sección:**
- A. Jaffe — Jazz Harmony
- D. Fascio — «Matrix Key» (Abstract Harmony, 2020)
- D. Terefenko — Jazz Theory: From Basic to Advanced Study

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Matrix Key · una nota en sus siete tonalidades» — D. Fascio, *«Matrix Key» (Abstract Harmony, 2020)* [matrixkey]
- «(coincide con patrón dinámico)» — D. Terefenko, *Jazz Theory: From Basic to Advanced Study* (cap. 13, «"Coltrane" Substitutions», Fig. 13.10 «The "Countdown" Progression» y Fig. 13.11 «Giant Steps», pp. 276-277 PDF (impresas pp. 262-263) — mismo ciclo de terceras mayores que divide la octava en tres centros tonales equidistantes) [matrixkey]
- «(coincide con patrón dinámico)» — A. Jaffe, *Jazz Harmony* (cap. 13 «Coltrane's Three-Tonic System», p. 165 PDF (impresa p. 163) — la división de la octava en tres centros tonales a distancia de 3ª mayor (Giant Steps) ya está cubierta en Matrix Key (Fascio) y en Herrera dentro de esta misma sección) [matrixkey]

### Melodía y acorde  `(mel)`

**Libros/fuentes citados en esta sección:**
- A. Colli (UNLP) — apuntes de catedra (cromatismo melodico)
- A.L. Rodriguez — Lenguaje Musical III (UNLP, apunte de catedra)
- ILMT (catedra, Castro, Pissinis, Stoppani y Mesa) — Introduccion al Lenguaje Musical Tonal (apunte, 2024)

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Tensionantes» — ILMT (catedra, Castro, Pissinis, Stoppani y Mesa), *Introduccion al Lenguaje Musical Tonal (apunte, 2024)* (clasificacion y cifrado de sonidos ajenos) [notasajenas]
- «Dinamizantes» — ILMT (catedra, Castro, Pissinis, Stoppani y Mesa), *Introduccion al Lenguaje Musical Tonal (apunte, 2024)* (clasificacion y cifrado de sonidos ajenos) [notasajenas]
- «Bordadura y apoyatura: superior o inferior» — A.L. Rodriguez, *Lenguaje Musical III (UNLP, apunte de catedra)* (distincion superior/inferior de bordaduras y apoyaturas) [notasajenas]
- «Más formas de retardo» — A.L. Rodriguez, *Lenguaje Musical III (UNLP, apunte de catedra)* (formas adicionales de retardo) [notasajenas]
- «Escapatoria: el orden de los dos movimientos» — A.L. Rodriguez, *Lenguaje Musical III (UNLP, apunte de catedra)* (orden de los dos movimientos de la escapatoria) [notasajenas]
- «Notas libres y mezclas» — A.L. Rodriguez, *Lenguaje Musical III (UNLP, apunte de catedra)* (concepto de notas libres) [notasajenas]
- «Nota jerarquizada» — A. Colli (UNLP), *apuntes de catedra (cromatismo melodico)* (concepto de nota jerarquizada) [notasajenas]

### Menor melódica: sustitutos del V7  `(mm)`

**Libros/fuentes citados en esta sección:**
- M. Arriazu — Curso de Rearmonización

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Menor melódica: sustitutos del V7» — M. Arriazu, *Curso de Rearmonización* (clase 1 (2026)) [sustitucion]

### Metales naturales y con válvulas: cómo se completa la serie armónica  `(valv)`

**Libros/fuentes citados en esta sección:**
- H. Berlioz y R. Strauss — Treatise on Instrumentation
- Treatise on Instrumentation

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Antes de las válvulas: tapar la campana» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «Brass Instruments with Mouthpiece» (French Horn / Valve Horn)) [metalesorq]
- «La solución moderna: tres válvulas (o pistones)» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «Brass Instruments with Mouthpiece» (French Horn / Valve Horn)) [metalesorq]
- «Por qué basta con bajar 6 semitonos» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «Brass Instruments with Mouthpiece» (French Horn / Valve Horn)) [metalesorq]
- «El fingering alternativo de "−3" y el problema de la afinación» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «Brass Instruments with Mouthpiece» (French Horn / Valve Horn)) [metalesorq]
- «El trombón no tiene este problema» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «Brass Instruments with Mouthpiece» (French Horn / Valve Horn)) [metalesorq]

### Metales: sordinas y otros recursos de color  `(metsor)`

**Libros/fuentes citados en esta sección:**
- S. Adler — The Study of Orchestration
- The Study of Orchestration

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Metales: sordinas y otros recursos de color» — S. Adler, *The Study of Orchestration* (cap. 9, secciones «Mutes») [sordinasmetales, metales]

### Métrica cruzada: hemiolas y polirritmos de compás  `(ritmet)`

**Libros/fuentes citados en esta sección:**
- J. Bergonzi (inspiración, no transcripción) — Inside Improvisation Series, Vol. 4: Ritmos Melódicos

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Métrica cruzada: hemiolas y polirritmos de compás» — J. Bergonzi (inspiración, no transcripción), *Inside Improvisation Series, Vol. 4: Ritmos Melódicos* (caps. 16-22 (pp. 66-87): hemiolas, N/4 sobre 4/4, in the pocket y half-time feel) [ritmomelodico]

### Modelos de frase  `(phm)`

**Libros/fuentes citados en esta sección:**
- D. Terefenko — Jazz Theory: From Basic to Advanced Study

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Modelos de frase» — D. Terefenko, *Jazz Theory: From Basic to Advanced Study* (cap. 21 «Phrase Models») [modelosfrase]

### Modos a partir de combinar dos tetracordios  `(tetra)`

**Libros/fuentes citados en esta sección:**
- apunte de cátedra (Armonía / Recursos Compositivos, UNLP)

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Modos a partir de combinar dos tetracordios» — (sin autor registrado), *apunte de cátedra (Armonía / Recursos Compositivos, UNLP)* [tetracordios]

### Modos de la escala mayor: acorde y diapasón (guitarra)  `(gtmodos)`

**Libros/fuentes citados en esta sección:**
- W. Malosetti — Guitarra Jazz

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Cómo estudiarlo» — W. Malosetti, *Guitarra Jazz* (p. 13 «Acordes y Escalas que surgen de la Escala Mayor») [modosmayor]

### Modos folclóricos: nordestino, blues, y un acorde por modo  `(nordb)`

**Libros/fuentes citados en esta sección:**
- Harmonia, método prático
- I. Guest — Harmonia, método prático Vol. 3

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Modos folclóricos: nordestino, blues, y un acorde por modo» — I. Guest, *Harmonia, método prático Vol. 3* (5ª parte «Harmonia modal») [modosfolkloricos]

### Monk Moves: pasos cromáticos entre terceras (guitarra)  `(gtmonk)`

**Libros/fuentes citados en esta sección:**
- A. Kingstone — The Barry Harris Harmonic Method for Guitar

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «La regla en una línea» — A. Kingstone, *The Barry Harris Harmonic Method for Guitar* (cap. 2, §2.9 «Major Scale Monk Moves» (p. 47)) [barryharris]
- «Qué significa este cálculo» — A. Kingstone, *The Barry Harris Harmonic Method for Guitar* (cap. 2, §2.9 «Monk Moves» (p. 46, principio verbal verificado) + cap. 1 (catálogo de voicings, reconstrucción propia)) [barryharris]

### Motivo y su desarrollo  `(mot)`

**Libros/fuentes citados en esta sección:**
- A.L. Rodriguez — Lenguaje Musical III (UNLP), clase «El motivo y su desarrollo»
- M. Moguilevsky y F. Codino — Lenguaje Musical IV (UNLP), «Procedimientos compositivos»

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Repetición: textual vs. ajustada» — A.L. Rodriguez, *Lenguaje Musical III (UNLP), clase «El motivo y su desarrollo»* (repeticion textual/ajustada, elementos en oposicion) [motivo]
- «Segmentación» — A.L. Rodriguez, *Lenguaje Musical III (UNLP), clase «El motivo y su desarrollo»* (segmentacion, condensacion/ampliacion) [motivo]
- «De la unidad a la multiplicidad» — M. Moguilevsky y F. Codino, *Lenguaje Musical IV (UNLP), «Procedimientos compositivos»* (traslacion, progresion, inversion, aumentacion/disminucion (sobre «El Silbador» de Cuchi Leguizamon)) [motivo]

### Movimiento de fundamentales  `(fun)`

**Libros/fuentes citados en esta sección:**
- V. Persichetti — Armonía del siglo XX

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Movimiento de fundamentales» — V. Persichetti, *Armonía del siglo XX* (cap. 9 «Dirección armónica») [movfundamentales]

### Neo soul (Kellman)  `(neo)`

**Libros/fuentes citados en esta sección:**
- N. Kellman — 20 Neo Soul Improv Exercises (Jazz Piano Concepts)

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Neo soul: voicings y vocabulario» — N. Kellman, *20 Neo Soul Improv Exercises (Jazz Piano Concepts)* [neosoul]

### Niveles de tiempo y superposición rítmica  `(mehl1)`

**Libros/fuentes citados en esta sección:**
- J. Mehegan (inspiración, no transcripción) — Jazz Improvisation 2: Jazz Rhythm and the Improvised Line

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Niveles de tiempo y superposición rítmica» — J. Mehegan (inspiración, no transcripción), *Jazz Improvisation 2: Jazz Rhythm and the Improvised Line* (Lección 1 «General», p. 17 (tabla de unidades) y pp. 18-20 («Rhythmic Superimposition»)) [nivelestiempo]

### Nota pivote  `(piv)`

**Libros/fuentes citados en esta sección:**
- M. Arriazu — libro de Armonía

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Nota pivote» — M. Arriazu, *libro de Armonía* (cap. 2) [notapivote]

### Notas guía, enlaces y spread  `(nge)`

**Libros/fuentes citados en esta sección:**
- Arranging for Large Jazz Ensemble
- C. Chaves Hernández — Uso y características de la armonización en spread para grupos de 5 vientos a big-band (tesis, Universidad INCCA de Colombia, 2010)
- Catedra de Lenguaje Musical III (UNLP) — «Mirada 2» (apunte de catedra)
- K. Pullig y D. Lowell (vía C. Chaves Hernández) — Arranging for Large Jazz Ensemble, Berklee Press 2001
- Modern Jazz Voicings
- Uso y características de la armonización en spread para grupos de 5 vientos a big-band

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «En enlaces fuertes» — Catedra de Lenguaje Musical III (UNLP), *«Mirada 2» (apunte de catedra)* (tipos de enlace por distancia de fundamentales) [enlaceacordes]
- «En enlaces débiles» — Catedra de Lenguaje Musical III (UNLP), *«Mirada 2» (apunte de catedra)* (tipos de enlace por distancia de fundamentales) [enlaceacordes]
- «En enlaces superfuertes» — Catedra de Lenguaje Musical III (UNLP), *«Mirada 2» (apunte de catedra)* (tipos de enlace por distancia de fundamentales) [enlaceacordes]
- «Para qué sirve cada caso» — C. Chaves Hernández, *Uso y características de la armonización en spread para grupos de 5 vientos a big-band (tesis, Universidad INCCA de Colombia, 2010)* (cap. 1.2, p. 6-8 (usos del spread)) [spreadvientos, escrituravoces]
- «Qué tan abierto o cerrado suena» — K. Pullig y D. Lowell (vía C. Chaves Hernández), *Arranging for Large Jazz Ensemble, Berklee Press 2001* (p. 63-70 (citado en la tesis de Chaves Hernández, cap. 1.3)) [spreadvientos, escrituravoces]
- «Spread a 4 voces y spread triádico» — C. Chaves Hernández, *Uso y características de la armonización en spread para grupos de 5 vientos a big-band (tesis, Universidad INCCA de Colombia, 2010)* (cap. 2 y 3, p. 15-29 (spread a 4 voces y spread triádico, citando «Arranging 2», Berklee Press)) [spreadvientos, escrituravoces]

### Ornamentación en 3 pasos (Schlesinger)  `(orn3)`

**Libros/fuentes citados en esta sección:**
- Improvisación en 3 pasos
- P. Schlesinger — Improvisacion en 3 pasos
- P. Schlesinger — Improvisación en 3 pasos

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Original (en el tiempo)» — P. Schlesinger, *Improvisación en 3 pasos* (pp. 9-15 (Ornamentación rítmica y melódica)) [ornamentacion]
- «Anticipación» — P. Schlesinger, *Improvisación en 3 pasos* (pp. 9-15 (Ornamentación rítmica y melódica)) [ornamentacion]
- «Retardo» — P. Schlesinger, *Improvisación en 3 pasos* (pp. 9-15 (Ornamentación rítmica y melódica)) [ornamentacion]
- «Notas de paso · dos notas a 3ª, unidas por grado conjunto» — P. Schlesinger, *Improvisación en 3 pasos* (pp. 9-15 (Ornamentación rítmica y melódica)) [ornamentacion]
- «Cromatismo · dos notas a 2ª mayor, unidas por semitono» — P. Schlesinger, *Improvisación en 3 pasos* (pp. 9-15 (Ornamentación rítmica y melódica)) [ornamentacion]
- «Doble cromatismo · dos notas a 3ª menor, unidas por 2 semitonos» — P. Schlesinger, *Improvisación en 3 pasos* (pp. 9-15 (Ornamentación rítmica y melódica)) [ornamentacion]
- «Appoggiatura (ciaccatura) · ataque medio tono debajo» — P. Schlesinger, *Improvisación en 3 pasos* (pp. 9-15 (Ornamentación rítmica y melódica)) [ornamentacion]
- «La nota ornamental nunca pesa más que la real» — P. Schlesinger, *Improvisación en 3 pasos* (pp. 9-15 (Ornamentación rítmica y melódica)) [ornamentacion]
- «Partir de un tema "sin ornamentar"» — P. Schlesinger, *Improvisacion en 3 pasos* (p. 29 («Aplicacion sobre un tema o cancion», version basica vs. ornamentada sobre Autumn Leaves)) [ornamentacion]
- «La proporción que funciona» — P. Schlesinger, *Improvisación en 3 pasos* (pp. 9-15 (Ornamentación rítmica y melódica)) [ornamentacion]

### Orquestar una línea: protagonista o acompañamiento  `(bllin)`

**Libros/fuentes citados en esta sección:**
- A. Blatter — Instrumentation and Orchestration

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Orquestar una línea: protagonista o acompañamiento» — A. Blatter, *Instrumentation and Orchestration* (cap. 8 «Scoring Musical Elements», «Scoring Prominent Lines», Ex. 8.4-8.11, pp. 175-177 PDF (impresas pp. 331-335); «Scoring Subordinate Lines», Ex. 8.12-8.15, pp. 177-178 PDF (impresas pp. 335-337)) [texturafuncional]

### Oscar Peterson: ejercicios  `(osc)`

**Libros/fuentes citados en esta sección:**
- Jazz Exercises, Minuets, Etudes and Pieces for the Young Pianist
- O. Peterson — Jazz Exercises, Minuets, Etudes and Pieces for the Young Pianist
- O. Peterson — Oscar Peterson Complete Jazz for the Young Pianist
- Oscar Peterson Complete Jazz for the Young Pianist

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «La idea de Peterson» — O. Peterson, *Jazz Exercises, Minuets, Etudes and Pieces for the Young Pianist* (Parte 1 — lista de habilidades del metodo (acentos, independencia de manos, dedos debiles, blues, walking bass, boogie-woogie, stop-and-go, etc.)) [pianojazzjoven]
- «Partes 2 y 3: tres habilidades más avanzadas» — O. Peterson, *Oscar Peterson Complete Jazz for the Young Pianist* (Partes 2 y 3 — stride (Etudes), Exercise No. 2 de la Parte 3 (tresillos insertados), Exercise No. 4 de la Parte 3 (carrera cromatica)) [pianojazzjoven]

### Patrones sobre II–V–I  `(iiv)`

**Libros/fuentes citados en esta sección:**
- A Practical Method of Playing Changes
- Bebop Bible
- Bebop Cookbook
- Bebop Scales
- Chromatic Transposition of ii-V-I Bebop Lines
- D. Baker / J.-K. Chang / W. Escoffery — How to Play Bebop / Chromatic Transposition of ii-V-I Bebop Lines / A Practical Method of Playing Changes
- D. Baker / L. Wise / J. Riposo — How to Play Bebop / Bebop Bible / Bebop Scales
- How to Play Bebop
- Improvisational Patterns: The Bebop Era
- Jazz Improvisation 2: Bebop
- L. Dunlap — The II-V-I Progression
- Mastering the Dominant Bebop Scale

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Cómo practicarlo» — D. Baker / J.-K. Chang / W. Escoffery, *How to Play Bebop / Chromatic Transposition of ii-V-I Bebop Lines / A Practical Method of Playing Changes* (idea de base: una célula fija movida por cada acorde, con su propia escala) [patronesjazz]
- «Recursos para que suene a bebop» — D. Baker / L. Wise / J. Riposo, *How to Play Bebop / Bebop Bible / Bebop Scales* (encierros, aproximaciones cromáticas y transposición a las 12 tonalidades) [patronesjazz]
- «(coincide con patrón dinámico)» — L. Dunlap, *The II-V-I Progression* («Pattern 3-2», p. 20 PDF/impresa — células de notas guía (3ª y 7ª) sobre II–V–I mayor recorriendo las 12 tonalidades por ciclo de quintas; ver también «Condensed II–V–I Progression and Other Time Signatures», p. 36 PDF/impresa, sobre repartir los mismos tiempos del II–V–I en distintos compases) [bebop]

### Pentatónicas  `(pen)`

**Libros/fuentes citados en esta sección:**
- C. Gabis — Las escalas pentatónicas y sus escalas afines
- C. Lefkowitz-Brown — Pentatonic Patterns for Jazz Improvisation
- E. De Cosmo — The Path to Jazz Improvisation
- E. Herrera — Teoría Musical y Armonía Moderna, Vol. II
- Expansive Pentatonic
- G. Campbell — Connecting Jazz Theory
- G. Campbell — Expansions
- Inside Improvisation
- M. Levine — The Jazz Theory Book
- Mastering Pentatonic Tension &amp; Release
- Pentatonic Etudes on Jazz Standards
- Pentatonic Patterns for Jazz Improvisation
- R. Ricker — Escalas pentatónicas para improvisación de jazz
- Teoría Musical y Armonía Moderna

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Una pentatónica por calidad (Lefkowitz-Brown)» — C. Lefkowitz-Brown, *Pentatonic Patterns for Jazz Improvisation* (p. 1-3 (18 patrones x 3 calidades — mayor, dominante, menor — por tonalidad)) [pentatonica]
- «La pentatónica como escala base (Herrera)» — E. Herrera, *Teoría Musical y Armonía Moderna, Vol. II* (cap. XVIII, 18.4 (límite de la armonía por terceras, el acorde (2,4), falta de nota característica)) [pentatonica]
- «En la menor melódica y otras de cinco notas (Levine)» — M. Levine, *The Jazz Theory Book* (pp. 212-213 (cap. 9 — pentatónica a distancia de tritono sobre acordes alt, de la 7ª menor melódica; escala In-sen y otras de 5 notas)) [pentatonica]
- «(coincide con patrón dinámico)» — M. Levine, *The Jazz Theory Book* (p. 197 (cap. 9 «Pentatonic Scales» — «The I, IV, and V Pentatonic Scales on II-V-I Chords», fig. 9-8 a 9-11)) [pentatonica]
- «(coincide con patrón dinámico)» — E. De Cosmo, *The Path to Jazz Improvisation* (cap. 6 «The Authentic Minor Pentatonic Scale», pp. 41-42 PDF (impresas pp. 41-42)) [pentatonica]
- «(coincide con patrón dinámico)» — G. Campbell, *Connecting Jazz Theory* («Pentatonic Flat-3», p. 48 PDF (impresa p. 47) — mismo conjunto 1-2-♭3-5-6, bajando la 3ª de la pentatónica mayor; el mismo libro nombra también, con otro vocabulario, la «mayor ♭6» de Bergonzi («Pentatonic Flat-6», p. 49 PDF/impresa 48) y la «dominante» («Dominant Seventh Pentatonic», p. 51 PDF/impresa 50), ya cubiertas arriba) [pentatonica]
- «(coincide con patrón dinámico)» — G. Campbell, *Connecting Jazz Theory* («1-2-3-5-6 Pentatonic Scales» y «1-2-3-5-7 Pentatonic Scales», pp. 48-56 PDF (impresas pp. 47-55)) [pentatonica]
- «(coincide con patrón dinámico)» — C. Gabis, *Las escalas pentatónicas y sus escalas afines* («Combinación de pentatónicas en el blues», pp. 33-34 PDF (impresas pp. 33-34)) [pentatonica]
- «(coincide con patrón dinámico)» — C. Gabis, *Las escalas pentatónicas y sus escalas afines* («Grados de consonancia/disonancia de las pentatónicas» y «momento dominante» (side-slip de medio tono arriba), pp. 34-35 PDF (impresas pp. 34-35) — mismo principio de ordenar pentatónicas vecinas por notas en común que ya calcula esta tabla) [pentatonica]
- «(coincide con patrón dinámico)» — R. Ricker, *Escalas pentatónicas para improvisación de jazz* (pp. 5-6 (las doce pentatónicas mayores, cada una con sus cinco rotaciones modales numeradas, tabla cruzada p. 47) — mismo mecanismo de sacar la pentatónica de la escala-madre según el modo, ya calculado arriba) [pentatonica]
- «(coincide con patrón dinámico)» — G. Campbell, *Expansions* (cap. 6 «Diatonic Intervals and Chords from Scales Containing Fewer than Seven Tones», p. 40 PDF/impresa — misma observación de Herrera (armar 3ªs/tríadas apiladas con las notas propias de la pentatónica, no con las de una escala mayor de 7 notas prestada) formalizada como regla general («tomar una nota de cada dos» dentro de la escala, aplicable a cualquier escala de menos de 7 notas) y aplicada también a la pentatónica ♭3) [pentatonica]

### Piano brasileño: historia y la célula del garfo  `(brp)`

**Libros/fuentes citados en esta sección:**
- Brazilian Piano Styles
- J. Santos Neto — Brazilian Piano Styles

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «1808–1860 · Lundu y modinha» — J. Santos Neto, *Brazilian Piano Styles* (pp. 1-2) [pianobrasileno]
- «1860–1930 · Polcas, maxixe y choro» — J. Santos Neto, *Brazilian Piano Styles* (pp. 2-4) [pianobrasileno]
- «1930–1958 · Samba-canção y baião» — J. Santos Neto, *Brazilian Piano Styles* (pp. 4-5) [pianobrasileno]
- «1958–1973 · Bossa nova y MPB» — J. Santos Neto, *Brazilian Piano Styles* (p. 6) [pianobrasileno]
- «1973–2000 · Música instrumental brasileña» — J. Santos Neto, *Brazilian Piano Styles* (p. 7) [pianobrasileno]
- «Polca: ritmo parejo» — J. Santos Neto, *Brazilian Piano Styles* (pp. 2-3) [pianobrasileno]
- «Habanera: media síncopa» — J. Santos Neto, *Brazilian Piano Styles* (pp. 2-3) [pianobrasileno]

### Piano tango: los recursos (De Elia–Trepiana)  `(tgo)`

**Libros/fuentes citados en esta sección:**
- Acompañamientos
- Método progresivo de piano tango
- O. De Elia y J. Trepiana / G. Soria — Metodo progresivo de piano tango Vol.1 / Acompanamientos parte III

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Cómo lo ordena el método» — O. De Elia y J. Trepiana / G. Soria, *Metodo progresivo de piano tango Vol.1 / Acompanamientos parte III* (doce recursos ritmicos del piano de tango y orden pedagogico del metodo) [pianotango]

### Planificar la forma de un solo  `(formasolo)`

**Libros/fuentes citados en esta sección:**
- B. Kane — Constructing Melodic Jazz Improvisation
- Constructing Melodic Jazz Improvisation

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Planificar la forma de un solo» — B. Kane, *Constructing Melodic Jazz Improvisation* (cap. 6 «Developing Melodic Solos») [formasolo]

### POOK: el orden politonal de las tonalidades  `(dcpook)`

**Libros/fuentes citados en esta sección:**
- E. De Cosmo — The Path To Jazz Improvisation

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «POOK: el orden politonal de las tonalidades» — E. De Cosmo, *The Path To Jazz Improvisation* (cap. 12 «How Chords Change a "Chording" to POOK!», pp. 91-93 PDF (impresas pp. 91-93)) [pook]

### Por qué cada viento "rompe" distinto: tubo abierto vs. cerrado, cónico vs. cilíndrico  `(acusv)`

**Libros/fuentes citados en esta sección:**
- M. Pagliaro — The Musical Instrument Desk Reference
- The Musical Instrument Desk Reference

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Por qué cada viento "rompe" distinto: tubo abierto vs. cerrado, cónico vs. cilíndrico» — M. Pagliaro, *The Musical Instrument Desk Reference* (caps. 3 y 6) [acusticaviento]

### Por qué el clarinete sube una 12ª (y no una octava)  `(claracus)`

**Libros/fuentes citados en esta sección:**
- M. Pagliaro — The Musical Instrument Desk Reference
- The Musical Instrument Desk Reference

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Tubo abierto en los dos extremos (flauta, oboe, fagot, sax)» — M. Pagliaro, *The Musical Instrument Desk Reference* (cap. 4, The Clarinet) [clarinete]
- «Tubo cerrado en un extremo (el clarinete)» — M. Pagliaro, *The Musical Instrument Desk Reference* (cap. 4, The Clarinet) [clarinete]
- «Una consecuencia audible: el timbre» — M. Pagliaro, *The Musical Instrument Desk Reference* (cap. 4, The Clarinet) [clarinete]
- «Chalumeau (grave)» — M. Pagliaro, *The Musical Instrument Desk Reference* (cap. 4, The Clarinet) [clarinete]
- «Clarín (medio-agudo)» — M. Pagliaro, *The Musical Instrument Desk Reference* (cap. 4, The Clarinet) [clarinete]
- «Sobreagudo / altíssimo» — M. Pagliaro, *The Musical Instrument Desk Reference* (cap. 4, The Clarinet) [clarinete]

### Por qué existen la armónica y la melódica  `(menorpor)`

**Libros/fuentes citados en esta sección:**
- J. Brent (pról. R. Rawlins) — Modalogy: Scales, Modes & Chords
- Modalogy: Scales, Modes & Chords — The Primordial Building Blocks of Music

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Eólico — cadencias débiles» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (p. 89 («Natural Minor Modes vs. Altered Minor Scales»)) [escalasmenores]
- «Armónica — agrega la sensible» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (p. 89 («Natural Minor Modes vs. Altered Minor Scales»)) [escalasmenores]
- «Melódica — suaviza el salto» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (p. 89 («Natural Minor Modes vs. Altered Minor Scales»)) [escalasmenores]

### Pregunta, respuesta y enunciado  `(pregresp)`

**Libros/fuentes citados en esta sección:**
- B. Kane — Constructing Melodic Jazz Improvisation
- Constructing Melodic Jazz Improvisation

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Pregunta, respuesta y enunciado» — B. Kane, *Constructing Melodic Jazz Improvisation* (cap. 4 «The Basic Language of Improvisation») [preguntarespuesta]

### Psicología de la tensión en la improvisación  `(baktens)`

**Libros/fuentes citados en esta sección:**
- A Realistic Philosophy of Music Education
- D. Baker — Jazz Improvisation: A Comprehensive Method for All Musicians
- Jazz Improvisation: A Comprehensive Method for All Musicians
- The Meaning of Music

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Psicología de la tensión en la improvisación» — D. Baker, *Jazz Improvisation: A Comprehensive Method for All Musicians* (cap. XIX) [recursosdramaticos]

### Rasguidos de guitarra  `(ras)`

### Reales, extensiones y ajenos · melodía y acorde  `(aje)`

**Libros/fuentes citados en esta sección:**
- ILMT (apunte teorico 2024) — Introduccion al Lenguaje Musical Tonal
- ILMT (catedra) / J. Bergonzi — Introduccion al Lenguaje Musical Tonal (apunte 2024) / Inside Improvisation vol. 2

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Tensionantes y dinamizantes» — ILMT (apunte teorico 2024), *Introduccion al Lenguaje Musical Tonal* (sonidos reales y ajenos, tensionantes y dinamizantes, cifrado) [notasajenas]
- «Dos miradas sobre lo mismo» — ILMT (catedra) / J. Bergonzi, *Introduccion al Lenguaje Musical Tonal (apunte 2024) / Inside Improvisation vol. 2* (sonidos reales y ajenos, tensionantes y dinamizantes; pentatonicas sobre acordes) [notasajenas]
- «Cómo practicarlo» — ILMT (catedra) / J. Bergonzi, *Introduccion al Lenguaje Musical Tonal (apunte 2024) / Inside Improvisation vol. 2* (sonidos reales y ajenos, tensionantes y dinamizantes; pentatonicas sobre acordes) [notasajenas]
- «Cómo leer cada nota» — ILMT (catedra) / J. Bergonzi, *Introduccion al Lenguaje Musical Tonal (apunte 2024) / Inside Improvisation vol. 2* (sonidos reales y ajenos, tensionantes y dinamizantes; pentatonicas sobre acordes) [notasajenas]
- «Diatónico, cromático o combinado» — ILMT (catedra) / J. Bergonzi, *Introduccion al Lenguaje Musical Tonal (apunte 2024) / Inside Improvisation vol. 2* (sonidos reales y ajenos, tensionantes y dinamizantes; pentatonicas sobre acordes) [notasajenas]
- «Orden sugerido» — ILMT (catedra) / J. Bergonzi, *Introduccion al Lenguaje Musical Tonal (apunte 2024) / Inside Improvisation vol. 2* (sonidos reales y ajenos, tensionantes y dinamizantes; pentatonicas sobre acordes) [notasajenas]

### Rearmonizá tu melodía  `(rmy)`

### Rearmonización modal  `(rmod)`

**Libros/fuentes citados en esta sección:**
- A rã
- Arranjo, método prático
- I. Guest — Arranjo, método prático Vol. 3
- Sonho de um carnaval

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Rearmonización modal» — I. Guest, *Arranjo, método prático Vol. 3* (sección «Rearmonização modal») [rearmonizacionmodal]

### Rearmonizar en el folklore  `(rfo)`

**Libros/fuentes citados en esta sección:**
- L. Bustos — Mis apuntes de guitarra

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Rearmonizar en el folklore» — L. Bustos, *Mis apuntes de guitarra* (5.3) [rearmonizarfolklore]

### Rearmonizar según la melodía  `(lvr)`

**Libros/fuentes citados en esta sección:**
- M. Levine — The Jazz Theory Book

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Rearmonizar según la melodía» — M. Levine, *The Jazz Theory Book* (caps. 13-14) [sustitucion, rearmonizarmelodia]

### Recursos de mano izquierda (Soria)  `(izq)`

**Libros/fuentes citados en esta sección:**
- Acompañamientos para piano en la música popular
- G. Soria — Acompanamientos para piano en la musica popular, parte II

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Qué hace cada recurso» — G. Soria, *Acompanamientos para piano en la musica popular, parte II* (doce recursos de mano izquierda (quebrado, desglosado, bajos alternados, aproximaciones, notas tenidas, arpegio, Alberti, stride, posicion abierta, a dos voces, bossa nova)) [comping]

### Recursos dramáticos para improvisar  `(bakdram)`

**Libros/fuentes citados en esta sección:**
- D. Baker — Jazz Improvisation: A Comprehensive Method for All Musicians
- Jazz Improvisation: A Comprehensive Method for All Musicians

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «1 · Dinámica» — D. Baker, *Jazz Improvisation: A Comprehensive Method for All Musicians* (pp. 19-22 (cap. III, The Use of Dramatic Devices)) [recursosdramaticos]
- «2 · Articulación» — D. Baker, *Jazz Improvisation: A Comprehensive Method for All Musicians* (pp. 19-22 (cap. III, The Use of Dramatic Devices)) [recursosdramaticos]
- «3 · Registro y tesitura» — D. Baker, *Jazz Improvisation: A Comprehensive Method for All Musicians* (pp. 19-22 (cap. III, The Use of Dramatic Devices)) [recursosdramaticos]
- «4 · Efectos dramáticos (ornamentos)» — D. Baker, *Jazz Improvisation: A Comprehensive Method for All Musicians* (pp. 19-22 (cap. III, The Use of Dramatic Devices)) [recursosdramaticos]

### Recursos spinetteanos  `(spi)`

**Libros/fuentes citados en esta sección:**
- A. Colli (UNLP) — investigación propia

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Recursos spinetteanos» — A. Colli (UNLP), *investigación propia* [armonianofuncional]

### Reducir la textura a sus líneas funcionales  `(pstex)`

**Libros/fuentes citados en esta sección:**
- W. Piston — Orchestration

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Reducir la textura a sus líneas funcionales» — W. Piston, *Orchestration* («Orchestral Unison», p. 182 PDF (impresa p. 362); «Types of Texture — Type V», Ex. 394-395, pp. 195-196 PDF (impresas pp. 388-391); «Complex Texture», Ex. 408, p. 206 PDF (impresa p. 411)) [texturafuncional]

### Relativos ampliados  `(rel)`

**Libros/fuentes citados en esta sección:**
- A. Colli — apunte teórico «Relativos en sentido ampliado»

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Relativos en sentido ampliado» — A. Colli, *apunte teórico «Relativos en sentido ampliado»* [relativosampliados]

### Resoluciones decepcionantes y final armónico extendido  `(decept)`

**Libros/fuentes citados en esta sección:**
- Harmonia, método prático
- I. Guest — Harmonia, metodo pratico Vol. 2

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Tres maneras de ser decepcionante» — I. Guest, *Harmonia, metodo pratico Vol. 2* (cap. «Resolucoes» — resolucion decepcionante del dominante primario/secundario, del sub V7, y de dominantes sin funcion dominante) [resoluciondecept]
- «Se repite → deja de sorprender» — I. Guest, *Harmonia, metodo pratico Vol. 2* (cap. «Resolucoes» — una resolucion repetida deja de ser decepcionante) [resoluciondecept]
- «Final armónico estendido» — I. Guest, *Harmonia, metodo pratico Vol. 2* (cap. «Resolucoes» — «Final harmonico estendido») [resoluciondecept]

### Ritmos de acompañamiento en la guitarra de tango  `(ritmgt)`

**Libros/fuentes citados en esta sección:**
- J. Graciano — Método de guitarra tango
- Método de guitarra tango

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Marcatto 2» — J. Graciano, *Método de guitarra tango* (pp. 11-20 (cap. 1, Acompañamiento rítmico)) [guitarratango]
- «Pesante» — J. Graciano, *Método de guitarra tango* (pp. 11-20 (cap. 1, Acompañamiento rítmico)) [guitarratango]
- «Yumbado (versión guitarra)» — J. Graciano, *Método de guitarra tango* (pp. 11-20 (cap. 1, Acompañamiento rítmico)) [guitarratango]
- «Sincopado y sincopado con arrastre» — J. Graciano, *Método de guitarra tango* (pp. 11-20 (cap. 1, Acompañamiento rítmico)) [guitarratango]
- «Doble síncopa (D’Arienzo) y contratiempo y síncopa» — J. Graciano, *Método de guitarra tango* (pp. 11-20 (cap. 1, Acompañamiento rítmico)) [guitarratango]

### Salsa y timba: clave, montuno y tumbao  `(sal)`

**Libros/fuentes citados en esta sección:**
- 101 Montunos
- R. E. Blanco — Ejercicios de timba para la mano izquierda
- R. E. Blanco — Ejercicios de Timba para la Mano Izquierda: un acercamiento al piano cubano moderno
- R. Mauleón — 101 Montunos
- R. Mauleón — Salsa Guidebook for Piano and Ensemble
- Salsa Guidebook for Piano and Ensemble

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «La izquierda en la timba (Blanco)» — R. E. Blanco, *Ejercicios de Timba para la Mano Izquierda: un acercamiento al piano cubano moderno* (pp. 2-5 (Introduccion)) [salsapiano]
- «La clave manda» — R. Mauleón, *Salsa Guidebook for Piano and Ensemble* (la clave como entidad binaria) [salsapiano]
- «La clave es una sola cosa (Mauleón)» — R. Mauleón, *Salsa Guidebook for Piano and Ensemble* (la clave de guaguanco) [salsapiano]
- «Qué es el montuno» — R. Mauleón, *101 Montunos* (etimologia de «montuno»/«guajeo») [salsapiano]
- «El tumbao del bajo» — R. Mauleón, *Salsa Guidebook for Piano and Ensemble* (etimologia de «tumbao») [salsapiano]
- «De dónde sale el montuno moderno (linaje)» — R. Mauleón, *Salsa Guidebook for Piano and Ensemble* (linaje danzon (Failde, 1879) -> mambo (hnos. Lopez, c.1938) -> cha-cha-cha) [salsapiano]
- «Cómo practicarlo» — R. E. Blanco, *Ejercicios de timba para la mano izquierda* (41 ejercicios) [salsapiano]

### Secuenciar un motivo a través del modo  `(bgmot)`

**Libros/fuentes citados en esta sección:**
- J. Bergonzi (inspiración, no transcripción) — Inside Improvisation Series, Vol. 6: Desarrollo del Lenguaje del Jazz

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Secuenciar un motivo a través del modo» — J. Bergonzi (inspiración, no transcripción), *Inside Improvisation Series, Vol. 6: Desarrollo del Lenguaje del Jazz* (p. 91 («6. Motivic Lines and Shapes»); listado también como ítem 26 de 43 Dispositivos Melódicos, p. 145) [secuenciamodal]

### Síncopa simple, compuesta y múltiple  `(mehl2)`

**Libros/fuentes citados en esta sección:**
- J. Mehegan (inspiración, no transcripción) — Jazz Improvisation 2: Jazz Rhythm and the Improvised Line

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Síncopa simple, compuesta y múltiple» — J. Mehegan (inspiración, no transcripción), *Jazz Improvisation 2: Jazz Rhythm and the Improvised Line* (Lección 5 «Syncopation», pp. 48-53) [sincopajazz]

### Sistema pentatónico  `(tpe)`

**Libros/fuentes citados en esta sección:**
- D. Terefenko — Jazz Theory: From Basic to Advanced Study

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Sistema pentatónico de Terefenko» — D. Terefenko, *Jazz Theory: From Basic to Advanced Study* (cap. 20 «Pentatonics and Hexatonics») [pentatonica]

### Solis: arreglo en bloque a 2 y 3 voces  `(sol)`

**Libros/fuentes citados en esta sección:**
- Arranjo
- Catedra de Lenguaje Musical III (UNLP) — apunte de catedra — Soli a 2 voces
- Catedra de Lenguaje Musical III (UNLP) — apunte de catedra — Soli a 3 voces
- D. Johansen — apunte EMC, «Unidad 5: Soli a 4 voces»

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Por qué 3ª o 6ª» — Catedra de Lenguaje Musical III (UNLP), *apunte de catedra — Soli a 2 voces* (3ras/6tas, ajustes, movimiento libre, dueto) [soli]
- «Ajustes» — Catedra de Lenguaje Musical III (UNLP), *apunte de catedra — Soli a 2 voces* (ajustes del soli a dos voces) [soli]
- «Reglas de armonización» — Catedra de Lenguaje Musical III (UNLP), *apunte de catedra — Soli a 2 voces* (reglas de armonizacion del soli) [soli]
- «Soli en dueto (a 3)» — Catedra de Lenguaje Musical III (UNLP), *apunte de catedra — Soli a 3 voces* (mundo triada cerrada/abierta, torre de 3ras) [soli]
- «Mundo tétrada (4 voces) y overlap» — Catedra de Lenguaje Musical III (UNLP), *apunte de catedra — Soli a 3 voces* (mundo tetrada y overlap) [soli]
- «Soli a 4: close y Drop 2» — D. Johansen, *apunte EMC, «Unidad 5: Soli a 4 voces»* (4-way close y drop 2 (termino «tecnica mecanica en bloque» de I. Guest, Arranjo)) [soli]

### Sustituir el II–V7 entero: tritono y 3ª menor  `(bkpksub)`

**Libros/fuentes citados en esta sección:**
- D. Baker — The Jazz Style of Charlie Parker

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Original» — D. Baker, *The Jazz Style of Charlie Parker* (sección «Substitution», p. 18 PDF (impresa p. 16)) [sustitucion]
- «Sustituto por tritono» — D. Baker, *The Jazz Style of Charlie Parker* (sección «Substitution», p. 18 PDF (impresa p. 16) — ejemplo real: Dmi7 G7 = A♭mi7 D♭7 en «Sippin' At Bells») [sustitucion]
- «Sustituto por 3ª menor (arriba)» — D. Baker, *The Jazz Style of Charlie Parker* (sección «Substitution», p. 18 PDF (impresa p. 16) — ejemplo real: Dmi7 G7 = Fmi7 B♭7 en «Half Nelson», «Lady Bird» y «Night And Day») [sustitucion]
- «(coincide con patrón dinámico)» — D. Baker, *The Jazz Style of Charlie Parker* (sección «Substitution», p. 18 PDF (impresa p. 16)) [sustitucion]

### Tango: piano y guitarra  `(tan)`

**Libros/fuentes citados en esta sección:**
- — — «Elementos técnicos de tango» (apunte)
- D. Mercado — El piano en el tango
- J. Graciano / M. Botto — Metodo de guitarra tango / Como tocar tango en guitarra

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Rítmico y expresivo» — —, *«Elementos técnicos de tango» (apunte)* (roles de cada instrumento, bajos de enlace) [tangoinstrumentos]
- «En el piano» — D. Mercado, *El piano en el tango* (panorama general del piano en el tango) [tangoinstrumentos]
- «En la guitarra» — J. Graciano / M. Botto, *Metodo de guitarra tango / Como tocar tango en guitarra* (panorama general de la guitarra en el tango) [tangoinstrumentos]

### Tapping a dos manos: martillo y ligado (bajo, EMPA)  `(bjotap)`

**Libros/fuentes citados en esta sección:**
- Bajo Eléctrico, Formación Básica III
- Escuela de Música Popular de Avellaneda (EMPA) — Bajo Eléctrico, Formación Básica III

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Por qué una sola cuerda» — Escuela de Música Popular de Avellaneda (EMPA), *Bajo Eléctrico, Formación Básica III* (unidad de técnica, p. 55 del archivo (pie de página "60")) [tappingbajo]
- «Qué más anota el método» — Escuela de Música Popular de Avellaneda (EMPA), *Bajo Eléctrico, Formación Básica III* (unidad de técnica, p. 55 del archivo (pie de página "60")) [tappingbajo]

### Técnica básica de bajo (Hal Leonard Bass Method)  `(tecbaj)`

**Libros/fuentes citados en esta sección:**
- E. Friedland — Hal Leonard Bass Method, Complete Edition

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Postura: de pie» — E. Friedland, *Hal Leonard Bass Method, Complete Edition* («Playing Positions: Standing») [tecbasica]
- «Postura: sentado» — E. Friedland, *Hal Leonard Bass Method, Complete Edition* («Playing Positions: Sitting») [tecbasica]
- «Mano derecha: con los dedos (fingerstyle)» — E. Friedland, *Hal Leonard Bass Method, Complete Edition* («Fingerstyle») [tecbasica]
- «Mano derecha: con púa» — E. Friedland, *Hal Leonard Bass Method, Complete Edition* («Pick Style») [tecbasica]
- «Mano izquierda: el sistema 1-2-4» — E. Friedland, *Hal Leonard Bass Method, Complete Edition* («1-2-4 Fingering System») [tecbasica]

### Técnica básica de flauta dulce contralto (Videla)  `(tecflt)`

**Libros/fuentes citados en esta sección:**
- M. Videla — Método completo para flauta dulce contralto, Tomo 1

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «El sistema de digitación por números (0 a 7)» — M. Videla, *Método completo para flauta dulce contralto, Tomo 1* («Indicaciones técnicas», p. 5) [tecbasica]
- «Cuando un número está tachado» — M. Videla, *Método completo para flauta dulce contralto, Tomo 1* («Indicaciones técnicas», p. 5) [tecbasica]
- «Digitación barroca vs. alemana (directa)» — M. Videla, *Método completo para flauta dulce contralto, Tomo 1* («Sugerencias generales», p. 6) [tecbasica]
- «Cuidado del instrumento (si es de madera)» — M. Videla, *Método completo para flauta dulce contralto, Tomo 1* («Cuidado del instrumento», p. 6) [tecbasica]
- «Entibiar la embocadura» — M. Videla, *Método completo para flauta dulce contralto, Tomo 1* («Cuidado del instrumento», p. 6) [tecbasica]

### Técnica básica de guitarra (Leavitt)  `(tecgui)`

**Libros/fuentes citados en esta sección:**
- W. Leavitt — A Modern Method for Guitar, Vol. 1

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Púa alternada (el principio base)» — W. Leavitt, *A Modern Method for Guitar, Vol. 1* («Púa alternada») [tecbasica]
- «Púa hacia abajo, para pasajes rápidos ascendentes» — W. Leavitt, *A Modern Method for Guitar, Vol. 1* («Púa, otra técnica») [tecbasica]
- «Rasgueo: el golpe "explosivo"» — W. Leavitt, *A Modern Method for Guitar, Vol. 1* («Acompañamiento rítmico: técnica de mano derecha») [tecbasica]
- «Puntos de presión y relajación» — W. Leavitt, *A Modern Method for Guitar, Vol. 1* («Acompañamiento rítmico: técnica de mano derecha») [tecbasica]

### Técnica básica de piano (Hanon)  `(tecpia)`

**Libros/fuentes citados en esta sección:**
- C. L. Hanon — El pianista virtuoso en 60 ejercicios

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Parte I: ejercicios 1 a 20» — C. L. Hanon, *El pianista virtuoso en 60 ejercicios* (Parte I, prefacio) [tecbasica]
- «Cómo tocarlos» — C. L. Hanon, *El pianista virtuoso en 60 ejercicios* (Parte I, encabezado de los ejercicios) [tecbasica]
- «A qué dedo apunta cada uno» — C. L. Hanon, *El pianista virtuoso en 60 ejercicios* (Parte I) [tecbasica]
- «Progresión diaria» — C. L. Hanon, *El pianista virtuoso en 60 ejercicios* (prefacio) [tecbasica]

### Técnica básica de trompeta (Arban)  `(tectrp)`

**Libros/fuentes citados en esta sección:**
- J. B. Arban — Complete Conservatory Method for Trumpet

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Dónde va la boquilla» — J. B. Arban, *Complete Conservatory Method for Trumpet* («Position of the Mouthpiece on the Lips», p. 6) [tecbasica]
- «Cómo se sube y se baja de registro» — J. B. Arban, *Complete Conservatory Method for Trumpet* («Position of the Mouthpiece on the Lips», p. 6-7) [tecbasica]
- «Respiración diafragmática» — J. B. Arban, *Complete Conservatory Method for Trumpet* («Method of Breathing», p. 7) [tecbasica]
- «Cómo atacar el sonido: la sílaba «tu»» — J. B. Arban, *Complete Conservatory Method for Trumpet* («Method of Striking or Commencing the Tone», p. 7) [tecbasica]
- «Para unir notas: la sílaba «du»» — J. B. Arban, *Complete Conservatory Method for Trumpet* («Method of Striking or Commencing the Tone», p. 7) [tecbasica]

### Técnica de guitarra: mano derecha e izquierda clásicas (Carcassi)  `(tecgui2)`

**Libros/fuentes citados en esta sección:**
- G. C. Krick (sobre M. Carcassi) — «The Carcassi Guitar Method», The Etude, vol. LIX n.º 9 (1941)
- M. Carcassi — Méthode complète pour la guitare, Op. 59

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Mano derecha: una convención de época (y por qué cambió)» — M. Carcassi, *Méthode complète pour la guitare, Op. 59* (Parte I, digitación de mano derecha (reseñas de la edición original)) [tecbasica]
- «El meñique apoyado: una costumbre que se abandonó» — G. C. Krick (sobre M. Carcassi), *«The Carcassi Guitar Method», The Etude, vol. LIX n.º 9 (1941)* (pp. 641-643) [tecbasica]
- «Qué agrega la Parte II: ligados, trinos, posiciones altas» — M. Carcassi, *Méthode complète pour la guitare, Op. 59* (Parte II: efectos especiales y posiciones 4ª, 5ª, 7ª y 9ª) [tecbasica]
- «Escalas en intervalos dobles» — M. Carcassi, *Méthode complète pour la guitare, Op. 59* (Parte II: escalas en terceras, sextas, octavas y décimas) [tecbasica]

### Técnica de piano: velocidad y agilidad (Czerny)  `(tecpia2)`

**Libros/fuentes citados en esta sección:**
- C. Czerny — The School of Velocity, Op. 299

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Para qué sirve, a diferencia de Hanon» — C. Czerny, *The School of Velocity, Op. 299* (Cuadernos 1-4, prefacio y comparación con Hanon) [tecbasica]
- «Organización en 4 cuadernos» — C. Czerny, *The School of Velocity, Op. 299* (Estructura: 40 estudios en 4 cuadernos (1833 y 1838)) [tecbasica]
- «Cómo practicarlos (igual que Hanon, un escalón más)» — C. Czerny, *The School of Velocity, Op. 299* (Metodología de estudio, por analogía con Hanon) [tecbasica]

### Técnica de trompeta: resistencia y flexibilidad (Clarke)  `(tectrp2)`

**Libros/fuentes citados en esta sección:**
- H. L. Clarke — Technical Studies for the Cornet (1912)

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «La idea central: tocar «en una sola respiración»» — H. L. Clarke, *Technical Studies for the Cornet (1912)* (Principios generales (vía purtle.com, «Then and Now»)) [tecbasica]
- «Cómo se practica cada estudio» — H. L. Clarke, *Technical Studies for the Cornet (1912)* (Estudios I-X, instrucciones de práctica (vía purtle.com)) [tecbasica]
- «De ligado a lengua simple, doble y triple» — H. L. Clarke, *Technical Studies for the Cornet (1912)* (Estudios II, III, VII y VIII (vía purtle.com)) [tecbasica]
- «Por qué conviene después de Arban, no antes» — H. L. Clarke, *Technical Studies for the Cornet (1912)* (Estudios V y IX, requisitos previos (vía purtle.com)) [tecbasica]

### Técnica: piano y guitarra  `(tec)`

**Libros/fuentes citados en esta sección:**
- 51 Exercises
- 8 Concert Etudes
- A. Cortot — Rational Principles of Pianoforte Technique (1928)
- Chopbuilder: The Ultimate Guitar Workout
- Clínica de Jazz Manouche: improvisando en el acorde mayor
- E. von Dohnányi — Essential Finger Exercises
- El pianista virtuoso
- Essential Finger Exercises
- Estudios técnicos
- F. Gambale — Chopbuilder: The Ultimate Guitar Workout
- F. Sor / D. Aguado / A. Segovia / F. Tárrega / A. Carlevaro / F. Gambale / S. Antik y D. Marchesin — recogidos en J.J. Bustos / Chopbuilder: The Ultimate Guitar Workout / Clinica de Jazz Manouche
- Guitar Etudes
- J. Pischna / F. Liszt / C.L. Hanon / J. Brahms / C. Czerny / R. Joseffy / M. Moszkowski / T. Kullak — Technical Studies / Estudios tecnicos / El pianista virtuoso / 51 Exercises / Op. 599-636-299-740 / School of Advanced Piano Playing / School of Double Notes / School of Octave-Playing
- Mikrokosmos
- Rational Principles of Pianoforte Technique
- S. Antik y D. Marchesin — Clínica de Jazz Manouche: improvisando en el acorde mayor
- School of Advanced Piano Playing
- School of Double Notes
- School of Octave-Playing
- Technical Studies

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Guitarra: barrido continuo (sweep picking, F. Gambale)» — F. Gambale, *Chopbuilder: The Ultimate Guitar Workout* (folleto, p. 1 (Round 8)) [sweep]
- «Jazz gitano (manouche): frasear sobre el acorde mayor (Antik / Marchesin)» — S. Antik y D. Marchesin, *Clínica de Jazz Manouche: improvisando en el acorde mayor* (p. 1) [manouche, notaevitada]
- «Cortot: organizar la rutina diaria» — A. Cortot, *Rational Principles of Pianoforte Technique (1928)* (esquema de categorias y la idea de rutina diaria) [tecnicapiano]
- «Cómo practicar» — E. von Dohnányi, *Essential Finger Exercises* (practicar poco y enfocado, en vez de mucho y disperso) [tecnicapiano]
- «De dónde sale cada uno» — J. Pischna / F. Liszt / C.L. Hanon / J. Brahms / C. Czerny / R. Joseffy / M. Moszkowski / T. Kullak, *Technical Studies / Estudios tecnicos / El pianista virtuoso / 51 Exercises / Op. 599-636-299-740 / School of Advanced Piano Playing / School of Double Notes / School of Octave-Playing* (panorama de los metodos clasicos de tecnica pianistica usados) [tecnicapiano]
- «Lo que no está» — F. Sor / D. Aguado / A. Segovia / F. Tárrega / A. Carlevaro / F. Gambale / S. Antik y D. Marchesin, *recogidos en J.J. Bustos / Chopbuilder: The Ultimate Guitar Workout / Clinica de Jazz Manouche* (tecnica de guitarra: escalas, arrastres, barrido continuo, sustitucion de acordes manouche) [tecnicapiano]

### Técnicas de sustitución  `(sus)`

**Libros/fuentes citados en esta sección:**
- A. LaVerne — Handbook of Chord Substitutions
- R. Felts — Techniques of Rearmonization
- W. Malosetti — Guitarra Jazz

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Técnicas de sustitución» — A. LaVerne, *Handbook of Chord Substitutions* [sustitucion]
- «(coincide con patrón dinámico)» — R. Felts, *Techniques of Rearmonization* (cap. 3 «Tritone Substitution», p. 27 PDF (impresa p. 28)) [sustitucion]
- «(coincide con patrón dinámico)» — W. Malosetti, *Guitarra Jazz* («Tabla de reemplazo de acordes», p. 58 PDF (impresa p. 58): mismo par C7(♭5)=Gb7(♭5) (acordes de dominante con 5ª alterada a distancia de tritono, que comparten 3ª y 7ª)) [sustitucion]

### Técnicas no-mecánicas en bloque: cuartas, cluster, TES  `(nomec)`

**Libros/fuentes citados en esta sección:**
- Arranjo, método prático
- I. Guest — Arranjo, método prático Vol. 3
- S. Nestico — The Complete Arranger

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Técnicas no-mecánicas en bloque» — I. Guest, *Arranjo, método prático Vol. 3* (sección «Técnicas não-mecânicas em bloco») [estructurasuperior]
- «(coincide con patrón dinámico)» — S. Nestico, *The Complete Arranger* (cap. 2 «The Saxophones» — «Cluster Voicing», p. 30 PDF (impresa p. 28) — cinco alturas distintas dentro de una octava en la sección de saxos; cita a la Tommy Dorsey Orchestra (últimos años) y a Thad Jones como referentes de este color) [estructurasuperior]

### Tendencias de raíz en la pentatónica mayor  `(pentraiz)`

**Libros/fuentes citados en esta sección:**
- J. Brent (pról. R. Rawlins) — Modalogy: Scales, Modes & Chords
- Modalogy: Scales, Modes & Chords — The Primordial Building Blocks of Music

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «II – V – I» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (pp. 17-18 («Root Tendencies in the Major Pentatonic Scale»)) [pentatonica]
- «VI – II – V – I» — J. Brent (pról. R. Rawlins), *Modalogy: Scales, Modes & Chords* (pp. 17-18 («Root Tendencies in the Major Pentatonic Scale»)) [pentatonica]

### Tensiones: posiciones A y B (Soria)  `(ten)`

**Libros/fuentes citados en esta sección:**
- G. Soria — Piano Armonico II
- Piano Armónico II

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Cómo funciona» — G. Soria, *Piano Armonico II* (clases 1 a 4 — posiciones A y B de cada tipo de acorde con tensiones, encadenamiento cromatico y por ciclo de 5tas, spread voicing a 5 voces) [tensiones]
- «Para practicar (Soria)» — G. Soria, *Piano Armonico II* (clases 1 a 4 — ejercicios de practica sugeridos por tipo de acorde sobre II-V-I mayor y menor) [tensiones]

### Timbales: afinación, enlaces y el problema de los acordes  `(timb)`

**Libros/fuentes citados en esta sección:**
- H. Berlioz y R. Strauss — Treatise on Instrumentation
- Treatise on Instrumentation

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Tónica y dominante: a veces 4ª, a veces 5ª» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «Percussion Instruments» › Kettledrums) [percusionorq]
- «Por qué conviene escribir las notas reales» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «Percussion Instruments» › Kettledrums) [percusionorq]
- «Cambiar la afinación a mitad de obra» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «Percussion Instruments» › Kettledrums) [percusionorq]
- «El límite de dos notas, y cómo se superó» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «Percussion Instruments» › Kettledrums) [percusionorq]
- «Reinterpretar las mismas notas con cambio de armadura» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «Percussion Instruments» › Kettledrums) [percusionorq]
- «El Réquiem de Berlioz: ocho pares, diez timbalistas» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «Percussion Instruments» › Kettledrums) [percusionorq]
- «Tres tipos de maza, tres sonidos distintos» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «Percussion Instruments» › Kettledrums) [percusionorq]
- «Timbales tapados (muffled)» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «Percussion Instruments» › Kettledrums) [percusionorq]
- «Golpe con una sola maza vs. redoble con las dos» — H. Berlioz y R. Strauss, *Treatise on Instrumentation* (cap. «Percussion Instruments» › Kettledrums) [percusionorq]

### Tratados clásicos  `(cla)`

**Libros/fuentes citados en esta sección:**
- Exercises in Elementary Counterpoint
- H. Martin — «The Evolution of Improvisation in Early Jazz Piano Pedagogy», Music Theory Online 31.3 (2025)
- Music Theory Online
- P. Goetschius — Exercises in Elementary Counterpoint (Schirmer, 1910; archive.org)

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Cómo estudiarla» — P. Goetschius, *Exercises in Elementary Counterpoint (Schirmer, 1910; archive.org)* (parrafos 6-20 y 36-57) [contrapunto]
- «Saltos» — P. Goetschius, *Exercises in Elementary Counterpoint (Schirmer, 1910; archive.org)* (parrafos 6-20 y 36-57) [contrapunto]
- «La segunda voz» — P. Goetschius, *Exercises in Elementary Counterpoint (Schirmer, 1910; archive.org)* (parrafos 6-20 y 36-57) [contrapunto]
- «Qué acorde sugiere» — P. Goetschius, *Exercises in Elementary Counterpoint (Schirmer, 1910; archive.org)* (parrafos 6-20 y 36-57) [contrapunto]
- «De qué están hechos» — P. Goetschius, *Exercises in Elementary Counterpoint (Schirmer, 1910; archive.org)* (parrafos 6-20 y 36-57) [contrapunto]
- «Voces internas» — P. Goetschius, *Exercises in Elementary Counterpoint (Schirmer, 1910; archive.org)* (parrafos 6-20 y 36-57) [contrapunto]
- «Para qué le sirve a un músico de jazz» — H. Martin, *«The Evolution of Improvisation in Early Jazz Piano Pedagogy», Music Theory Online 31.3 (2025)* (articulo academico) [contrapunto]
- «Sustituciones de la época» — H. Martin, *«The Evolution of Improvisation in Early Jazz Piano Pedagogy», Music Theory Online 31.3 (2025)* (el «acorde terminado» de V. Lopez (1933)) [contrapunto]

### Tres niveles de especificidad para improvisar sobre los cambios  `(bk3niv)`

**Libros/fuentes citados en esta sección:**
- D. Baker (inspiración, no transcripción) — A Creative Approach to Practicing Jazz

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Tres niveles de especificidad para improvisar sobre los cambios» — D. Baker (inspiración, no transcripción), *A Creative Approach to Practicing Jazz* (cap. VII «Practicing Changes on “Three Levels”», PDF pp. 34-35 (impresas pp. 31-32)) [nivelesarmonicos]

### Tres técnicas generales de improvisación  `(deantec)`

**Libros/fuentes citados en esta sección:**
- Creative Improvisation: Jazz, Contemporary Music and Beyond
- R. T. Dean — Creative Improvisation: Jazz, Contemporary Music and Beyond

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Tres técnicas generales de improvisación» — R. T. Dean, *Creative Improvisation: Jazz, Contemporary Music and Beyond* (caps. 1-2) [deanimprov]

### Tríadas de guitarra por set de cuerdas  `(gts)`

**Libros/fuentes citados en esta sección:**
- Acordes de Séptima
- Armonía aplicada a la guitarra 1
- N. Crespo — Triadas Abiertas 1 y 2 / Acordes de Septima (Serie 20&20)
- P. Valdez — Triadic Concepts for Guitar
- S. Abadie — Armonia aplicada a la guitarra 1
- Superposición de Tríadas
- Tríadas Abiertas 1 y 2
- Triadic Concepts for Guitar

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Cómo practicarlo» — N. Crespo, *Triadas Abiertas 1 y 2 / Acordes de Septima (Serie 20&20)* (sets de cuerdas 653/643/542/431 y 6432/5432/5321/4321) [gtstriada]
- «No-tríadas y tríadas sintéticas (Valdez)» — P. Valdez, *Triadic Concepts for Guitar* (triadas no-triadicas y sinteticas, superposicion triadica) [gtstriada]
- «Superposición y notas satélite» — S. Abadie, *Armonia aplicada a la guitarra 1* (armonizacion de la escala con triadas abiertas y notas satelite) [gtstriada]

### Tríadas en el bajo por posición de mano (Guin)  `(bjtri)`

**Libros/fuentes citados en esta sección:**
- Bass Tips: Triads, Open Strings, and Melodic Bass Playing (Bass Musician Magazine)
- K. Guin — Bass Tips: Triads, Open Strings, and Melodic Bass Playing

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Cómo lo practica Guin (el artículo)» — K. Guin, *Bass Tips: Triads, Open Strings, and Melodic Bass Playing* (Bass Musician Magazine (bassmusicianmagazine.com)) [triadasbajo]
- «Encierro sobre la nota más aguda» — K. Guin, *Bass Tips: Triads, Open Strings, and Melodic Bass Playing* (Bass Musician Magazine (bassmusicianmagazine.com)) [triadasbajo]

### Tríadas superpuestas  `(tsu)`

**Libros/fuentes citados en esta sección:**
- G. Campbell — Triad Pairs for Jazz
- G. Campbell — Triad Pairs for Jazz (Alfred, 2001)
- Inside Improvisation 7: Hexatonics
- Intervallic Improvisation
- Triad Pairs for Jazz
- W. Weiskopf — Intervallic Improvisation

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Qué hay en el libro» — G. Campbell, *Triad Pairs for Jazz (Alfred, 2001)* (contenido general del metodo) [pardostriadas]
- «Cómo practicarlas (orden de Campbell)» — G. Campbell, *Triad Pairs for Jazz (Alfred, 2001)* (orden de practica propuesto por el autor) [pardostriadas]
- «Cómo estudiarlo» — G. Campbell, *Triad Pairs for Jazz* (contenido general del metodo) [pardostriadas]
- «En el piano» — G. Campbell, *Triad Pairs for Jazz* (contenido general del metodo) [pardostriadas]
- «Cuidado» — G. Campbell, *Triad Pairs for Jazz* (contenido general del metodo) [pardostriadas]
- «Línea generada» — G. Campbell, *Triad Pairs for Jazz* (contenido general del metodo) [pardostriadas]
- «(coincide con patrón dinámico)» — W. Weiskopf, *Intervallic Improvisation* («Triad pairs and tritone substitutions», p. 19 PDF (impresa p. 19), ej. 14b: sobre G7 (camino a DoΔ7) toca el par del sustituto Db7 (Si y Reb, en vez de Fa y Sol) — mismo mecanismo verificado acá con el par IV-V de la tonalidad del sustituto, calculado en cualquier tonalidad) [pardostriadas, sustitucion]

### Two-fives con voicings: sustitución por áreas (guitarra)  `(gtsub)`

**Libros/fuentes citados en esta sección:**
- R. Ozán — Armonía funcional aplicada a la guitarra

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «La regla general» — R. Ozán, *Armonía funcional aplicada a la guitarra* (cap. VIII, pp. 92-93) [sustitucion]
- «Por qué se omite la raíz» — R. Ozán, *Armonía funcional aplicada a la guitarra* (cap. VIII, pp. 92-93) [sustitucion]

### Una escala-acorde, doce tonalidades: el estudio técnico  `(lfbsc)`

**Libros/fuentes citados en esta sección:**
- C. Lefkowitz-Brown — Scales for Jazz Improvisation

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Una escala-acorde, doce tonalidades: el estudio técnico» — C. Lefkowitz-Brown, *Scales for Jazz Improvisation* (tabla de contenidos p. 1 (18 escalas-acorde, pp. 14-444) y Master List en las 12 tonalidades (pp. 2-13), verificado contra el PDF) [patronesjazz]

### Una estructura, muchos acordes  `(bto)`

**Libros/fuentes citados en esta sección:**
- Rick Beato — The Beato Book 4.0

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Una estructura, muchos acordes · doce tonos con tríadas» — Rick Beato, *The Beato Book 4.0* (cap. 4) [pardostriadas]

### Voces internas  `(inv)`

**Libros/fuentes citados en esta sección:**
- D. Terefenko — Jazz Theory: From Basic to Advanced Study
- H. Hill — «251 Drill with Inner Voice Movement» (pianogroove.com)
- H. Hill — «Add Inner Voices To Your Voicings» (pianogroove.com)
- H. Hill — «What is Inner Voice Movement?» (pianogroove.com, seminario)
- H. Hill — pianogroove.com (seccion de piano gospel)
- Jazz Theory
- Piano With Jonny — «Create Inner Voice Movement for Jazz Piano» / «10 Voice Leading Techniques» (pianowithjonny.com)
- R. Felts — Techniques of Rearmonization
- T. Greene — «Solo Guitar Strategies and Concepts» / «Voice-Leading» (tedgreene.com)

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Guitarra: el orden de Ted Greene» — T. Greene, *«Solo Guitar Strategies and Concepts» / «Voice-Leading» (tedgreene.com)* (articulo web) [vocesinternas]
- «Dónde usarlas» — H. Hill, *«What is Inner Voice Movement?» (pianogroove.com, seminario)* (cuando la melodia/armonia esta estatica) [vocesinternas]
- «De una a tres voces» — H. Hill, *«Add Inner Voices To Your Voicings» (pianogroove.com)* (inner voice movement con 1, 2 o 3 voces sobre mayores/menores/dominantes) [vocesinternas]
- «El principio del mínimo movimiento» — D. Terefenko, *Jazz Theory: From Basic to Advanced Study* (pp. 89-92 (voice leading: la ruta mas corta posible, retener notas en comun)) [vocesinternas]
- «Primero las voces de afuera» — D. Terefenko, *Jazz Theory: From Basic to Advanced Study* (pp. 89-92 (outer-voice counterpoint, movimiento contrario y oblicuo)) [vocesinternas]
- «Cómo se usa» — H. Hill, *«251 Drill with Inner Voice Movement» (pianogroove.com)* (inner voice movement sobre el Imaj7 en un II-V-I extendido) [vocesinternas]
- «De himno a gospel» — H. Hill, *pianogroove.com (seccion de piano gospel)* (adaptacion del inner voice movement al estilo gospel) [vocesinternas]
- «Errores comunes» — Piano With Jonny, *«Create Inner Voice Movement for Jazz Piano» / «10 Voice Leading Techniques» (pianowithjonny.com)* (pedal, choques de voces y otros errores al agregar voces internas) [vocesinternas]
- «(coincide con patrón dinámico)» — R. Felts, *Techniques of Rearmonization* (cap. 11 «Line Clichés», p. 104 PDF (impresa p. 105) — línea cromática contra un acorde menor estático) [vocesinternas]

### Volumen e intensidad no son lo mismo  `(koevol)`

**Libros/fuentes citados en esta sección:**
- Ch. Koechlin — Traité de l'orchestration, Vol. I

**Citas puntuales (ejercicio/card → autor, libro, ubicación, conceptos):**
- «Volumen e intensidad no son lo mismo» — Ch. Koechlin, *Traité de l'orchestration, Vol. I* (cap. II «L'Équilibre des Sonorités», «Volume et Intensité», p. 230 PDF (impresa p. 220); «Valeurs inégales; gradation des sonorités», p. 290 PDF (impresa p. 280)) [volintens]

---

## 4. Bibliografía completa (todas las fuentes citadas en la app, sin duplicados)

- — — «Elementos técnicos de tango» (apunte)
- 101 Bass Tips
- 101 Montunos
- 51 Exercises
- 8 Concert Etudes
- A Practical Method of Playing Changes
- A rã
- A Realistic Philosophy of Music Education
- A. Blatter — Instrumentation and Orchestration
- A. Colli — apunte teórico «Relativos en sentido ampliado»
- A. Colli — apuntes de la cátedra de Recursos Compositivos (UNLP)
- A. Colli — El motivo rítmico en la música latinoamericana (2º Congreso Internacional de Música Popular, FBA-UNLP, 2018)
- A. Colli (UNLP) — apuntes de catedra (cromatismo melodico)
- A. Colli (UNLP) — Clase 4 · La idea de clave — Milonga
- A. Colli (UNLP) — investigación propia
- A. Cortot — Rational Principles of Pianoforte Technique (1928)
- A. E. Heacox y J. Wagner / P. L. Alexander — Project Lessons in Orchestration / Professional Orchestration
- Á. Garay — Aproximación en el piano: gato, chacarera, zamba, canción del litoral, huayno (ISM-UNL)
- A. Jaffe — Jazz Harmony
- A. Kingstone — The Barry Harris Harmonic Method for Guitar
- A. LaVerne — Handbook of Chord Substitutions
- A.L. Rodriguez — Lenguaje Musical III (UNLP, apunte de catedra)
- A.L. Rodriguez — Lenguaje Musical III (UNLP), clase «El motivo y su desarrollo»
- Acompañamientos
- Acompañamientos para piano en la música popular
- Acorde en el Bajo
- Acordes de Séptima
- Acordes para contrabaixo
- apunte de cátedra (Armonía / Recursos Compositivos, UNLP)
- Armonía
- Armonía aplicada a la guitarra 1
- Armonía funcional aplicada a la guitarra
- Armonía II
- Arranging for Large Jazz Ensemble
- Arranjo
- Arranjo, método prático
- B. Dobbins — Jazz Arranging and Composing: A Linear Approach
- B. Kane — Constructing Melodic Jazz Improvisation
- B. Ligon — Comprehensive Technique for Jazz Musicians
- B. Ligon — Connecting Chords with Linear Harmony
- B. Ligon — Jazz Theory Resources
- B. Nettles & R. Graf — The Chord Scale Theory & Jazz Harmony
- B. Pilkington — Counterpoint in Jazz Arranging
- Bach to the Beach! (Premier Guitar)
- Bajo Eléctrico, Formación Básica III
- Bass Tips: Triads, Open Strings, and Melodic Bass Playing (Bass Musician Magazine)
- Bass: escalas y arpegios
- Bebop Bible
- Bebop Cookbook
- Bebop Scales
- Brazilian Piano Styles
- C. Alexander — Advanced Jazz Improvisation (MasterClass workbook)
- C. Campos — Salsa and Afro-Cuban Montunos for Piano
- C. Chaves Hernández — Uso y características de la armonización en spread para grupos de 5 vientos a big-band (tesis, Universidad INCCA de Colombia, 2010)
- C. Christiansen — Essential Jazz Lines in the Style of Charlie Parker — Guitar Edition
- C. Czerny — The School of Velocity, Op. 299
- C. Davey y F. Poloney — Learn Boogie-Woogie Piano
- C. Del Puerto y S. Vergara — The True Cuban Bass
- C. Donnelly — «Jazz Counterpoint – Improvising Melody & Bass at the Piano» (articulo web)
- C. Gabis — Armonía funcional
- C. Gabis — Las escalas pentatónicas y sus escalas afines
- C. García — El piano en el tango
- C. L. Hanon — El pianista virtuoso en 60 ejercicios
- C. Lefkowitz-Brown — Pentatonic Patterns for Jazz Improvisation
- C. Lefkowitz-Brown — Scales for Jazz Improvisation
- C. Lefkowitz-Brown (inspiración, no transcripción) — 50 Major II-V-I Phrases
- C. Lefkowitz-Brown (inspiración, no transcripción) — Approach Note & Enclosure Phrase Workouts · 15 Approach Note and Enclosure Exercises
- C. Metcalf — Jazz Harmony From The Bottom Up
- Cátedra de Lenguaje Musical III — Música Popular (FBA-UNLP) — «Bajos Cromáticos» (consigna de cátedra)
- Catedra de Lenguaje Musical III — Musica Popular (FBA-UNLP) — «Patrones ritmicos de acompanamiento para candombe» (apunte)
- Catedra de Lenguaje Musical III — Musica Popular (FBA-UNLP) — ejercicio «Contracanto pasivo en Luna Tucumana»
- Catedra de Lenguaje Musical III (UNLP) — «Mirada 2» (apunte de catedra)
- Catedra de Lenguaje Musical III (UNLP) — apunte de catedra — Soli a 2 voces
- Catedra de Lenguaje Musical III (UNLP) — apunte de catedra — Soli a 3 voces
- Cátedra de Recursos Compositivos (UNLP) — apunte de cátedra
- Ch. Koechlin — Traité de l'orchestration, Vol. I
- Chopbuilder: The Ultimate Guitar Workout
- Chromatic Transposition of ii-V-I Bebop Lines
- Classic Funk and R&amp;B Grooves for Bass
- Clínica de Jazz Manouche: improvisando en el acorde mayor
- Comprehensive Technique for Jazz Musicians
- Connecting Chords with Linear Harmony
- Constructing Melodic Jazz Improvisation
- Conversaciones en clave
- Creative Improvisation: Jazz, Contemporary Music and Beyond
- Curso de Tango
- D. "Pipi" Piazzolla — La batería en el tango moderno
- D. Baker — How to Play Bebop, Vol. 1
- D. Baker — How to Play Bebop, Vol. 2
- D. Baker — How to Play Bebop, Vol. 3
- D. Baker — Jazz Improvisation: A Comprehensive Method for All Musicians
- D. Baker — The Jazz Style of Charlie Parker
- D. Baker — The Jazz Style of John Coltrane
- D. Baker (inspiración, no transcripción) — A Creative Approach to Practicing Jazz
- D. Baker (inspiración, no transcripción) — Arranging & Composing for the Small Ensemble
- D. Baker / J.-K. Chang / W. Escoffery — How to Play Bebop / Chromatic Transposition of ii-V-I Bebop Lines / A Practical Method of Playing Changes
- D. Baker / L. Wise / J. Riposo — How to Play Bebop / Bebop Bible / Bebop Scales
- D. Cope — Techniques of the Contemporary Composer
- D. Fascio — «Matrix Key» (Abstract Harmony, 2020)
- D. Fascio — Armonía contemporánea en el jazz y otras músicas
- D. Fascio — Libro de práctica de Armonía contemporánea
- D. Gazmuri — Método de Bajo eléctrico (Nivel Básico y Intermedio)
- D. Johansen — apunte EMC, «Unidad 5: Soli a 4 voces»
- D. Marchand — Salsa Piano: Methode d'accompagnement (14 grands standards)
- D. Mercado — El piano en el tango
- D. Niedt — Tips on Playing Bach's Bourree, BWV 996
- D. Terefenko — Jazz Theory: From Basic to Advanced Study
- D. Terefenko / C. Donnelly — Jazz Theory: From Basic to Advanced Study / «Jazz Counterpoint – Improvising Melody & Bass at the Piano»
- De Bajo Candombe
- E. De Cosmo — The Path to Jazz Improvisation
- E. De Cosmo — The Path To Jazz Improvisation
- E. Friedland — Hal Leonard Bass Method, Complete Edition
- E. Friedland — Slap Bass: The Ultimate Guide
- E. Herrera — Teoría Musical y Armonía Moderna, Vol. II
- E. von Dohnányi — Essential Finger Exercises
- El pianista virtuoso
- El piano en el tango
- El piano en el Tango
- El violín en el tango
- Escuela de Música Popular de Avellaneda (EMPA) — Bajo Eléctrico, Formación Básica III
- Essential Finger Exercises
- Estudios técnicos
- Exercises in Elementary Counterpoint
- Expansive Pentatonic
- F. Arreseygor, V. Wagner, K. Alvarez, R. Palma y N. Ciocchini — La textura en la cancion popular latinoamericana (libro de catedra, UNLP, 2024)
- F. Galliano — «Notes on the method of Barry Harris» (articulo online + hilo de jazzguitar.be)
- F. Gambale — Chopbuilder: The Ultimate Guitar Workout
- F. Sor / D. Aguado / A. Segovia / F. Tárrega / A. Carlevaro / F. Gambale / S. Antik y D. Marchesin — recogidos en J.J. Bustos / Chopbuilder: The Ultimate Guitar Workout / Clinica de Jazz Manouche
- Flamenco al Piano 1: Soleá
- Flamenco al Piano 2: Tangos
- Flamenco al Piano 5: Seguiriya
- G. Assis-Brasil — The Guitarist's Guide to Counterpoint
- G. C. Krick (sobre M. Carcassi) — «The Carcassi Guitar Method», The Etude, vol. LIX n.º 9 (1941)
- G. Campbell — Connecting Jazz Theory
- G. Campbell — Expansions
- G. Campbell — Triad Pairs for Jazz
- G. Campbell — Triad Pairs for Jazz (Alfred, 2001)
- G. Lindsay — Jazz Arranging Techniques: From Quartet to Big Band
- G. Moody — Handbook of Harmony Substitutions and Passing Chords
- G. Paulucci — El piano en la musica argentina: Zamba (El Cirko, 2021)
- G. Russell — The Lydian Chromatic Concept of Tonal Organization, Vol. 1
- G. Soria — Acompanamientos para piano en la musica popular, parte II
- G. Soria — Acompanamientos parte IV / Piano Armonico II
- G. Soria — Armonia II (clase 7) / Piano Armonico II (clases 5 y 6)
- G. Soria — Piano Armonico II
- G. Willis — 101 Bass Tips
- Guitar Etudes
- guitar9.com — «Diatonic Harmony, part 2» (articulo web)
- H. Berlioz y R. Strauss — Treatise on Instrumentation
- H. Galper — Forward Motion
- H. Hill — «251 Drill with Inner Voice Movement» (pianogroove.com)
- H. Hill — «Add Inner Voices To Your Voicings» (pianogroove.com)
- H. Hill — «What is Inner Voice Movement?» (pianogroove.com, seminario)
- H. Hill — pianogroove.com (seccion de piano gospel)
- H. L. Clarke — Technical Studies for the Cornet (1912)
- H. Martin — «The Evolution of Improvisation in Early Jazz Piano Pedagogy», Music Theory Online 31.3 (2025)
- H. Rees / F. Galliano / Chris Parks / M. Tovar / M. Davalos — El metodo del semitono de Barry Harris (varios articulos y apuntes web: «Barry Harris Workshop Video», «Notes on the method of Barry Harris», «Half-Step Rules», «Lineas basado en la metodologia de Barry Harris», «Genesis musical de Barry Harris»)
- Harmonia e Arranjo
- Harmonia, método prático
- Herramientas fundamentales del tango
- Hnos. Ábalos — 1er Álbum para piano
- Holberg Suite
- How to Play Bebop
- I. Guest — Arranjo, método prático Vol. 1
- I. Guest — Arranjo, metodo pratico Vol. 1 y 2
- I. Guest — Arranjo, método prático Vol. 2
- I. Guest — Arranjo, método prático Vol. 3
- I. Guest — Harmonia, método prático Vol. 1
- I. Guest — Harmonia, metodo pratico Vol. 2
- I. Guest — Harmonia, método prático Vol. 2
- I. Guest — Harmonia, método prático Vol. 3
- ILMT (apunte teorico 2024) — Introduccion al Lenguaje Musical Tonal
- ILMT (catedra, Castro, Pissinis, Stoppani y Mesa) — Introduccion al Lenguaje Musical Tonal (apunte, 2024)
- ILMT (catedra) / J. Bergonzi — Introduccion al Lenguaje Musical Tonal (apunte 2024) / Inside Improvisation vol. 2
- Improvisación en 3 pasos
- Improvisación en Saxo
- Improvisational Patterns: The Bebop Era
- Improvising with the Diminished Scale
- Inside Improvisation
- Inside Improvisation 7: Hexatonics
- Inside Improvisation Series, Vol. 7: Hexatonics
- Intervallic Improvisation
- J. B. Arban — Complete Conservatory Method for Trumpet
- J. Bergonzi — Inside Improvisation Series, Vol. 7: Hexatonics
- J. Bergonzi (inspiración, no transcripción) — Inside Improvisation Series, Vol. 3: Jazz Line
- J. Bergonzi (inspiración, no transcripción) — Inside Improvisation Series, Vol. 4: Ritmos Melódicos
- J. Bergonzi (inspiración, no transcripción) — Inside Improvisation Series, Vol. 5: Thesaurus of Intervallic Melodies
- J. Bergonzi (inspiración, no transcripción) — Inside Improvisation Series, Vol. 6: Desarrollo del Lenguaje del Jazz
- J. Bergonzi (paráfrasis, no transcripción) — Inside Improvisation Series, Vol. 6: Desarrollo del Lenguaje del Jazz
- J. Brent — Modalogy
- J. Brent (pról. R. Rawlins) — Modalogy: Scales, Modes & Chords
- J. Brent y A. Barkley — Modalogy
- J. Brent y A. Barkley — Modalogy: Scales, Modes & Chords
- J. Coker — Elements of the Jazz Language for the Developing Improvisor
- J. Coker — How To Practice Jazz
- J. Coker, J. Casale, G. Campbell y J. Greene — Patterns for Jazz (Studio P/R, 1970)
- J. des Prés — Classic Funk and R&B Grooves for Bass
- J. Diorio (inspiración, no transcripción) — 21st Century Intervallic Designs
- J. Dorsey — Método para saxofón: una escuela de ejecución rítmica moderna
- J. Graciano — Método de guitarra tango
- J. Graciano / M. Botto — Metodo de guitarra tango / Como tocar tango en guitarra
- J. Mehegan (inspiración, no transcripción) — Jazz Improvisation 1: Tonal and Rhythmic Principles
- J. Mehegan (inspiración, no transcripción) — Jazz Improvisation 2: Jazz Rhythm and the Improvised Line
- J. Mehegan (inspiración, no transcripción) — Jazz Improvisation 3: Swing and Early Progressive Piano Style
- J. Pischna / F. Liszt / C.L. Hanon / J. Brahms / C. Czerny / R. Joseffy / M. Moszkowski / T. Kullak — Technical Studies / Estudios tecnicos / El pianista virtuoso / 51 Exercises / Op. 599-636-299-740 / School of Advanced Piano Playing / School of Double Notes / School of Octave-Playing
- J. Polanuer — Improvisación en Saxo
- J. Reilly — The Harmony of Bill Evans
- J. Santos Neto — Brazilian Piano Styles
- Jaco Pastorius / J. Jemmott — Modern Electric Bass
- Jazz Arranging and Composing: A Linear Approach
- Jazz Composition: Theory and Practice
- Jazz Exercises, Minuets, Etudes and Pieces for the Young Pianist
- Jazz Improvisation 2: Bebop
- Jazz Improvisation Using Simple Melodic Embellishment
- Jazz Improvisation: A Comprehensive Method for All Musicians
- Jazz Improvisation: The Goal-Note Method
- Jazz Theory
- Jazz Theory Resources
- K. Guin — Bass Tips: Triads, Open Strings, and Melodic Bass Playing
- K. Kennan — Counterpoint (4ª ed.)
- K. Pullig y D. Lowell (vía C. Chaves Hernández) — Arranging for Large Jazz Ensemble, Berklee Press 2001
- K. Wyatt — Musicians Institute: Harmony and Theory
- L. Bustos — Mis apuntes de guitarra
- L. Dunlap — The II-V-I Progression
- L. Fernandez Marin — Flamenco al Piano 1: Solea (Oscar Herrero Ediciones, 2015)
- L. Fernandez Marin — Flamenco al Piano 1: Solea / Flamenco al Piano 2: Tangos (Oscar Herrero Ediciones, 2015)
- La armonía en el tango. Un estudio desde el análisis armónico
- La batería en el tango moderno
- La textura en la canción popular latinoamericana
- Learn Boogie-Woogie Piano: The Artistry of Albert Ammons, Pete Johnson and Meade Lux Lewis
- M. Arriazu — (libro de armonía, cap. 5)
- M. Arriazu — Curso de Rearmonización
- M. Arriazu — libro de Armonía
- M. Carcassi — Méthode complète pour la guitare, Op. 59
- M. del C. Aguilar — Folklore para armar (1991)
- M. Goodrick — The Advancing Guitarist
- M. Levine — El libro del jazz piano
- M. Levine — How To Voice Standards at the Piano – The Menu
- M. Levine — The Drop 2 Book
- M. Levine — The Jazz Piano Book
- M. Levine — The Jazz Theory Book
- M. Marshall — Bach to the Beach!
- M. Moguilevsky y F. Codino — Lenguaje Musical IV (UNLP), «Procedimientos compositivos»
- M. Pagliaro — The Musical Instrument Desk Reference
- M. Rodriguez — De Bajo Candombe
- M. Titlebaum — Jazz Improvisation Using Simple Melodic Embellishment
- M. Videla — Método completo para flauta dulce contralto, Tomo 1
- Manual de arpegios
- Mastering Pentatonic Tension &amp; Release
- Mastering the Dominant Bebop Scale
- Método de Bajo eléctrico
- Método de guitarra tango
- Método para saxofón
- Método progresivo de piano tango
- Mikrokosmos
- Modalogy
- Modalogy: Scales, Modes & Chords — The Primordial Building Blocks of Music
- Modern Electric Bass
- Modern Jazz Voicings
- Music Theory Online
- N. Crespo — Triadas Abiertas 1 y 2 / Acordes de Septima (Serie 20&20)
- N. Kellman — 20 Neo Soul Improv Exercises (Jazz Piano Concepts)
- N. Olmstead — Solo Jazz Piano: The Linear Approach
- N. Rimsky-Korsakov — Principles of Orchestration
- O. De Elia y J. Trepiana / G. Soria — Metodo progresivo de piano tango Vol.1 / Acompanamientos parte III
- O. Peterson — Jazz Exercises, Minuets, Etudes and Pieces for the Young Pianist
- O. Peterson — Oscar Peterson Complete Jazz for the Young Pianist
- Oscar Peterson Complete Jazz for the Young Pianist
- P. Bellora — «Armonización con tríadas» (pedrobellora.com.ar)
- P. Bellora — «Drops con inversiones» (pedrobellora.com.ar)
- P. Bellora — «Inversions vs Drops» (pedrobellora.com.ar)
- P. Bellora y chordmelodyguitar.blogspot.com — «Drops con inversiones» / «Gráficas drop 2 y drop 3»
- P. Fain — Herramientas fundamentales del tango
- P. Goetschius — Exercises in Elementary Counterpoint (Schirmer, 1910; archive.org)
- P. Martin Vidal y C. Púa Reyes — La armonía en el tango. Un estudio desde el análisis armónico
- P. Schlesinger — Improvisacion en 3 pasos
- P. Schlesinger — Improvisación en 3 pasos
- P. Valdez — Triadic Concepts for Guitar
- Patterns for Jazz
- Pentatonic Etudes on Jazz Standards
- Pentatonic Patterns for Jazz Improvisation
- Piano Armónico II
- Piano With Jonny — «Create Inner Voice Movement for Jazz Piano» / «10 Voice Leading Techniques» (pianowithjonny.com)
- práctica habitual del piano solo
- práctica habitual del piano solo y del chord melody
- Principles of Orchestration
- Professional Orchestration: A Practical Handbook — From Piano to Strings
- Project Lessons in Orchestration
- R. Alchourrón — Composición y arreglos de música popular
- R. Appleman y J. Viola — Chord Studies for Electric Bass
- R. Beato — The Beato Book (edición guitarra)
- R. E. Blanco — Ejercicios de timba para la mano izquierda
- R. E. Blanco — Ejercicios de Timba para la Mano Izquierda: un acercamiento al piano cubano moderno
- R. Felts — Techniques of Rearmonization
- R. Gallo — El violín en el tango
- R. Mauleón — 101 Montunos
- R. Mauleón — Salsa Guidebook for Piano and Ensemble
- R. Miller — Modal Jazz Composition and Harmony, Vol. 1
- R. Miller — Modal Jazz Composition and Harmony, Vol. 2
- R. Ozán — Armonía funcional aplicada a la guitarra
- R. Peckham — The Berklee Jazz Guitar Chord Dictionary
- R. Ricker — Escalas pentatónicas para improvisación de jazz
- R. Ruggieri — Ten Approaches to (Jazz) Improvisation
- R. Schneider — How to Improvise in Modern Music
- R. Schneider — Modern Harmony Step by Step
- R. T. Dean — Creative Improvisation: Jazz, Contemporary Music and Beyond
- Rational Principles of Pianoforte Technique
- Rick Beato — The Beato Book 4.0
- Rythmes Espagnols pour Piano
- S. Abadie — Armonia aplicada a la guitarra 1
- S. Adler — The Study of Orchestration
- S. Antik y D. Marchesin — Clínica de Jazz Manouche: improvisando en el acorde mayor
- S. Berg — Essentials of Jazz Theory, Book 3
- S. Berg — Jazz Improvisation: The Goal-Note Method
- S. Nestico — The Complete Arranger
- S. Pereira — Acorde en el Bajo
- S. Pereira — Acordes para contrabaixo
- Salsa and Afro-Cuban Montunos for Piano
- Salsa Guidebook for Piano and Ensemble
- Salsa Piano
- School of Advanced Piano Playing
- School of Double Notes
- School of Octave-Playing
- Simplified Sight-Reading for Bass
- Slap Bass: The Ultimate Guide
- Solo Jazz Piano: The Linear Approach
- Sonho de um carnaval
- Superposición de Tríadas
- T. Greene — «Solo Guitar Strategies and Concepts» / «Voice-Leading» (tedgreene.com)
- T. Pease — Jazz Composition: Theory and Practice
- Technical Studies
- Techniques of the Contemporary Composer
- Ten Approaches to (Jazz) Improvisation
- Teoría de la armonía
- Teoría Musical del Flamenco: ritmo, armonía, melodía y forma
- Teoría Musical y Armonía Moderna
- The Drop 2 Book
- The Guitarist's Guide to Counterpoint (Premier Guitar)
- The Harmony of Bill Evans
- The Jazz Piano Book
- The Jazz Theory Book
- The Meaning of Music
- The Musical Instrument Desk Reference
- The Study of Orchestration
- The True Cuban Bass
- transcripción de R. Clavell — clínica de Barry Harris en Buenos Aires (2017)
- Tratado de armonía
- Treatise on Instrumentation
- Triad Pairs for Jazz
- Tríadas Abiertas 1 y 2
- Triadic Concepts for Guitar
- Uso y características de la armonización en spread para grupos de 5 vientos a big-band
- V. Persichetti — Armonía del siglo XX
- Varios (Wikipedia, teoria.com) — Bourrée en Mi menor, BWV 996
- W. Leavitt — A Modern Method for Guitar, Vol. 1
- W. Malosetti — Guitarra Jazz
- W. Piston — Orchestration
- W. Weiskopf — Intervallic Improvisation
- W. Weiskopf y R. Ricker — The Augmented Scale in Jazz
- Yu. I. Markin — Школа джазовой импровизации
- Сборник упражнений по мелодической фигурации джаза
- Школа джазовой импровизации

---

## 5. Índice plano de todas las secciones (id + título)

- `que` — Mapa
- `vx` — Voicings y escalas: explorador
- `sal` — Salsa y timba: clave, montuno y tumbao
- `rsr` — Serie de rearmonización y voicings (hojas)
- `ims` — Serie de improvisación (hojas)
- `ten` — Tensiones: posiciones A y B (Soria)
- `cmp` — Comping y bajo en dos (Soria)
- `cua` — Armonía cuartal (Soria)
- `bpp` — Block chord paso a paso (Soria)
- `izq` — Recursos de mano izquierda (Soria)
- `tgo` — Piano tango: los recursos (De Elia–Trepiana)
- `clv` — Clave contra instrumentos (Campos, Marchand)
- `cdb` — Candombe: patrones de piano
- `osc` — Oscar Peterson: ejercicios
- `neo` — Neo soul (Kellman)
- `ext` — Arpegios extendidos
- `piv` — Nota pivote
- `ec` — Estructuras constantes
- `dcont` — Dominantes contiguos y progresiones patrón
- `dgint` — Líneas por salto fijo: diseños interválicos
- `bgsin` — Diseños melódicos por combinación de intervalos
- `bgmot` — Secuenciar un motivo a través del modo
- `bgson` — Catálogo de matices: cómo tocar lo que tocás
- `bgst` — Empezar por una nota ajena: acercamiento cromático doble
- `bgcbl` — Cruzar el compás sin cortar la dirección
- `bgsos` — Escala ajena: el color por sustitución
- `mehl1` — Niveles de tiempo y superposición rítmica
- `mehl2` — Síncopa simple, compuesta y múltiple
- `mehw` — Décimas de escala-tono: el sistema de bajo swing
- `mehp60` — Las sesenta tríadas: un acorde por cada combinación
- `mehpkc` — El centro tonal temporario de cada acorde
- `mehtat` — Bajo caminante hacia el acorde pivote: tres caminos
- `mehpow` — Fragmentación armónica: cáscaras hacia el acorde pivote
- `mehsil` — Agrupamientos irregulares: igualar la fuerza de los cinco dedos
- `mehshe` — Acordes en bloque: la melodía en octavas + tres voces internas
- `lfbsc` — Una escala-acorde, doce tonalidades: el estudio técnico
- `lfban` — Encierros y notas de aproximación: frases por calidad y largo
- `lfbph` — Cinco acercamientos a un mismo II–V–I mayor
- `bkpksub` — Sustituir el II–V7 entero: tritono y 3ª menor
- `bkpkrit` — Cinco patrones rítmicos característicos de Parker
- `bkcopref` — Coltrane: tonalidades, métrica y el arranque del blues
- `bk3niv` — Tres niveles de especificidad para improvisar sobre los cambios
- `cokhtp` — Armar la rutina diaria: las 18 actividades de Coker
- `galfm` — El pickup hacia la nota meta
- `ritcon` — Corridas de notas consecutivas
- `ritmet` — Métrica cruzada: hemiolas y polirritmos de compás
- `par` — Cuartas y pares de tríadas
- `gts` — Tríadas de guitarra por set de cuerdas
- `gtgt` — Guide-tone chords y tríadas sobre el bajo (guitarra)
- `gtarea` — Armonización por tríadas de área (guitarra)
- `gtdrp` — Drop 2, drop 3 e inversiones en el diapasón (guitarra)
- `gtdom` — Dominantes y sensibles secundarios en el diapasón (guitarra)
- `gtsub` — Two-fives con voicings: sustitución por áreas (guitarra)
- `gtbhd` — Barry Harris en el diapasón: drop voicings de las 4 estructuras (guitarra)
- `gtmonk` — Monk Moves: pasos cromáticos entre terceras (guitarra)
- `gtmodos` — Modos de la escala mayor: acorde y diapasón (guitarra)
- `gtbbp` — Bebop en una cuerda y «3 a la ♭9» (guitarra)
- `gtbassline` — Líneas de bajo para comping: acercamiento diatónico y cromático (guitarra)
- `gtcomp` — Comping percusivo: patrones «finger click» (guitarra)
- `gtcpt` — Contrapunto en la guitarra: solo (con los dedos) y a dos guitarras
- `wnd` — Instrumentos melódicos: trompeta y saxo
- `sxi` — Inflexión y efectos en el saxo
- `bjo` — Bajo: técnica específica
- `bjoac` — Bajo: arpegios de acorde y tensiones (Appleman/Viola)
- `bjotap` — Tapping a dos manos: martillo y ligado (bajo, EMPA)
- `bjtri` — Tríadas en el bajo por posición de mano (Guin)
- `bajcrom` — Bajos cromáticos: armonizar con bajo ascendente/descendente
- `orn3` — Ornamentación en 3 pasos (Schlesinger)
- `mot` — Motivo y su desarrollo
- `nge` — Notas guía, enlaces y spread
- `sol` — Solis: arreglo en bloque a 2 y 3 voces
- `arrp` — Forma y plan de un arreglo
- `arrb` — Escribir para la base: cifrado y batería
- `arrm` — Análisis melódico: función de cada nota
- `pnocrd` — Del piano a las cuerdas: figuración pianística
- `orq` — Instrumentos de la orquesta: clasificación y transposición
- `aprx` — Aproximación armónica en bloque
- `nomec` — Técnicas no-mecánicas en bloque: cuartas, cluster, TES
- `rmod` — Rearmonización modal
- `dimp` — Acordes disminuidos: el sistema de preparación
- `men14` — El tono menor: 14 acordes y su preparación
- `func` — Análisis funcional: Tónica, Subdominante, Dominante
- `dimesc` — La escala diminuta: un disminuido, cuatro puertas
- `decept` — Resoluciones decepcionantes y final armónico extendido
- `nordb` — Modos folclóricos: nordestino, blues, y un acorde por modo
- `cuetec` — Cuerdas: técnica de arco, pizzicato y efectos
- `armon` — Armónicos naturales y artificiales
- `metsor` — Metales: sordinas y otros recursos de color
- `balan` — Balance orquestal: cuánto pesa cada instrumento
- `salaorq` — La sala y el tamaño de la orquesta
- `direc` — Dirección orquestal: la técnica de la batuta
- `carld` — El carácter expresivo de los instrumentos de lengüeta doble
- `claracus` — Por qué el clarinete sube una 12ª (y no una octava)
- `armiv` — Armonía por intervalos: cuartas, segundas y clusters
- `armtg` — Armonía del tango: progresiones, intercambio modal y acordes alterados
- `ritmtg` — El lenguaje rítmico del tango: marcatos, síncopas y 3-3-2
- `vioeftg` — Efectos de percusión del violín en el tango
- `frastg` — Fraseo del tango: cerrado, abierto y extendido
- `batertg` — La batería en el tango moderno: del octeto electrónico al ride de jazz
- `acbajo` — Acordes en el contrabajo: dobles, omisiones y afinaciones alternativas
- `analreilly` — Análisis armónico a la manera de Jack Reilly: frase, región y dominante secundaria
- `timb` — Timbales: afinación, enlaces y el problema de los acordes
- `percot` — Las demás percusiones: de altura fija y de altura indefinida
- `valv` — Metales naturales y con válvulas: cómo se completa la serie armónica
- `fammet` — La familia de los metales: de la trompeta a la tuba
- `acusv` — Por qué cada viento "rompe" distinto: tubo abierto vs. cerrado, cónico vs. cilíndrico
- `lenged` — La lengüeta doble: cómo se hace, y qué significan sus variantes
- `lut` — Cómo amplifica el cuerpo del violín: puente, alma, efes y arco
- `ritmgt` — Ritmos de acompañamiento en la guitarra de tango
- `bordgt` — Bordoneos y rellenos en la guitarra de tango
- `girosgt` — Giros armónicos de la guitarra de tango
- `bajoacgt` — Bajo caminante combinado con acordes en la guitarra de tango
- `armmeld` — Armonizar una melodía: paralelismo diatónico, cromático y tonicización
- `bkar` — Bitonalidad: qué tríada o acorde va arriba de cada acorde
- `pstex` — Reducir la textura a sus líneas funcionales
- `bllin` — Orquestar una línea: protagonista o acompañamiento
- `koevol` — Volumen e intensidad no son lo mismo
- `lndapr` — La regla de la 9ª♭, límites graves y aproximación disminuida
- `alcmult` — Arreglo comodín: escribir para un número variable de instrumentos
- `dosvocd` — Escribir para dos voces: armonización, homofonía y contrapunto
- `basejd` — Cómo anotar la base en un arreglo de jazz: piano, bajo y batería
- `tresvd` — Escribir para tres voces: tríada, cuartal o cluster
- `motrit` — El motivo rítmico: contrapunto rítmico y variación
- `hextri` — Hexatónicas: pares de tríadas sin notas en común
- `bakdram` — Recursos dramáticos para improvisar
- `baktens` — Psicología de la tensión en la improvisación
- `bakav` — Conceptos avanzados para el improvisador moderno
- `frascic` — Frasear sobre una base cíclica: cuándo empezar y terminar
- `tetra` — Modos a partir de combinar dos tetracordios
- `celtem` — Células temáticas: 13 maneras de desarrollar una idea
- `pregresp` — Pregunta, respuesta y enunciado
- `formasolo` — Planificar la forma de un solo
- `cadmod` — Cadencias modales: qué acorde tira hacia la tónica
- `circroto` — El círculo roto: por qué la armonía menor no cierra
- `realirreal` — Acordes y tonalidades reales e irreales
- `modcrom` — Los doce modos cromáticos
- `pentraiz` — Tendencias de raíz en la pentatónica mayor
- `pentmenor` — Las tres cadencias desde la pentatónica menor
- `deanjazz` — Cuatro recursos para improvisar sobre jazz
- `deantec` — Tres técnicas generales de improvisación
- `cubocrom` — El cubo cromático: 8 escalas de 3 alteraciones
- `markinlm` — Frases preparadas y leitmotivs desplazados
- `deanrit` — Cuatro recursos rítmicos
- `deanresp` — Copiar, complementar, contrastar
- `deantimbre` — Cuando el ritmo se vuelve altura
- `modquart` — Acordes cuartales
- `cuainv` — Inversiones de acordes cuartales (Pease)
- `modgloss` — Glosario de términos propios
- `modtetra` — Armar escalas con tetracordes
- `deangrupo` — Grupo, dirección y partituras-marco
- `modarbol` — El árbol de escalas por simetría radial
- `dorcent` — Alteraciones dorio-céntricas
- `ciclomenor` — El ciclo de las 4 escalas menores
- `menorpor` — Por qué existen la armónica y la melódica
- `seriearm` — La serie armónica y los acordes perfectos
- `diapason` — Diapasón: dónde está cada nota de la escala
- `espart` — Espejo perfecto de partituras
- `batest` — Batería: patrones básicos por estilo
- `txt` — Construir el acompañamiento: bajo y plano intermedio
- `im` — Intercambio modal
- `metgr` — El color de cada grado: catálogo de acordes posibles (III a VII)
- `crk` — El mapa de las tonalidades cercanas
- `rusly` — Los siete modos de la escala lidia madre
- `rusgrav` — El orden de gravedad tonal y las siete escalas principales
- `rmsis` — Los cuatro grupos armónicos, y los tres modales
- `rmnom` — Acordes no modales: el sus que viene de una cadencia que no se resolvió
- `rmcont` — Contorno armónico: reposo, transición y el punto de clímax
- `rmpent` — Construir una pentatónica: borrar el tritono, o combinar dos tricordios
- `dcpook` — POOK: el orden politonal de las tonalidades
- `wrik` — La escala aumentada: tres entradas simétricas
- `turn` — Ligon: la escalera de los turnarounds
- `endtag` — Ligon: finales y extensiones de tag
- `domext` — Guest: dominantes extendidos
- `esa` — Escala para cada acorde
- `bh` — Barry Harris
- `bhm` — Harris: escala y acorde
- `bto` — Una estructura, muchos acordes
- `bbp` — Bebop: escalas y lenguaje
- `fas` — Fascio: II–V–I y bloques
- `fvo` — Fascio: voicings
- `frm` — Fascio: rearmonización
- `mtx` — Matrix Key
- `gen` — Géneros en el piano
- `cme` — Chord melody en el piano
- `tec` — Técnica: piano y guitarra
- `lib` — Biblioteca: estudios completos
- `gx` — Más géneros (blues, rock, samba, candombe…)
- `tan` — Tango: piano y guitarra
- `brp` — Piano brasileño: historia y la célula del garfo
- `fk` — Folklore en el piano (todas las especies)
- `mez` — Género + melodía
- `fmz` — Formas completas
- `ras` — Rasguidos de guitarra
- `fla` — Flamenco al piano: compás, modo y cadencia
- `bgw` — Boogie-woogie: bajo y mano derecha
- `gnm` — El método de la nota meta (Shelton Berg)
- `rfo` — Rearmonizar en el folklore
- `mm` — Menor melódica: sustitutos del V7
- `rmy` — Rearmonizá tu melodía
- `mmx` — Arriazu: otras escalas y grados
- `ar2` — Arriazu, clase 2: dominantes ocultos de la menor melódica
- `aje` — Reales, extensiones y ajenos · melodía y acorde
- `apx` — Aproximaciones
- `sus` — Técnicas de sustitución
- `lvr` — Rearmonizar según la melodía
- `sla` — Acordes con barra
- `ust` — Estructuras superiores
- `tsu` — Tríadas superpuestas
- `eje` — Ejercicios de escala y acordes
- `inv` — Voces internas
- `cte` — Contrapunto con la escala
- `cla` — Tratados clásicos
- `enc` — Escalas encadenadas
- `cpt` — Contrapunto
- `pnocpt` — Contrapunto improvisado al piano: bajo y melodía en las dos manos (Olmstead)
- `kic` — Contrapunto invertible: la tabla de inversión
- `jba` — El sistema de corchetes y flechas
- `fns` — Escalas de cuatro notas
- `d2` — Drop 2 y bloque
- `mnu` — El menú de voicings
- `cif` — Detective de cifrados
- `moo` — Armonizar sobre el bajo
- `cad` — Cadencias
- `fun` — Movimiento de fundamentales
- `phm` — Modelos de frase
- `tpe` — Sistema pentatónico
- `pvc` — Disposición en el piano
- `iiv` — Patrones sobre II–V–I
- `outl` — Ligon: los tres outlines melódicos básicos
- `odev` — Ligon: dispositivos para adornar los outlines
- `trsp` — Ligon: superposición de tríadas
- `linimp` — Ligon: líneas implícitas de la armonía
- `hexopc` — Ligon: opciones hexatónicas
- `dig` — Coker: patrones digitales en las 12 tonalidades
- `bln` — Ligon: diez patrones básicos para líneas de bajo
- `pen` — Pentatónicas
- `spi` — Recursos spinetteanos
- `rel` — Relativos ampliados
- `mel` — Melodía y acorde
- `prg` — Armar una progresión
- `oid` — Ejercicios de oído
- `rec` — Otros recursos
- `fnt` — Biblioteca de fuentes
- `tecpia` — Técnica básica de piano (Hanon)
- `tecgui` — Técnica básica de guitarra (Leavitt)
- `tecbaj` — Técnica básica de bajo (Hal Leonard Bass Method)
- `tectrp` — Técnica básica de trompeta (Arban)
- `tecflt` — Técnica básica de flauta dulce contralto (Videla)
- `tecpia2` — Técnica de piano: velocidad y agilidad (Czerny)
- `tecgui2` — Técnica de guitarra: mano derecha e izquierda clásicas (Carcassi)
- `tectrp2` — Técnica de trompeta: resistencia y flexibilidad (Clarke)
