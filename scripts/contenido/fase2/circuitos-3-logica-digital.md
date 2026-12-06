La **electrónica digital** trabaja con señales de dos niveles: **0 lógico** (bajo) y **1 lógico** (alto). Es la base de computadoras, microcontroladores y sistemas embebidos. Esta lección va de la representación de números a los circuitos con memoria: álgebra de Boole, compuertas, mapas de Karnaugh, circuitos combinacionales y secuenciales. La bibliografía de referencia es Tocci, Widmer y Moss (2007), *Sistemas digitales. Principios y aplicaciones*.

## 1. Sistemas numéricos

| Sistema | Base | Símbolos |
|---|---|---|
| Binario | 2 | 0, 1 |
| Octal | 8 | 0 a 7 |
| Decimal | 10 | 0 a 9 |
| Hexadecimal | 16 | 0 a 9 y A a F |

- **Binario a decimal:** suma las potencias de 2 donde hay un 1. 1101 = 8 + 4 + 0 + 1 = **13**.
- **Decimal a binario:** divide entre 2 sucesivamente y lee los residuos de abajo hacia arriba. 13 → 6 r1, 3 r0, 1 r1, 0 r1 → **1101**.
- **Binario a hexadecimal:** agrupa de 4 en 4 bits desde la derecha. 1010 1111 = **AF**. Para octal, agrupa de 3 en 3.
- **BCD:** cada dígito decimal se codifica con 4 bits (59 = 0101 1001). No es lo mismo que el binario puro.

### Números con signo

- **Signo-magnitud:** el bit más significativo es el signo. Tiene dos ceros (+0 y −0).
- **Complemento a uno:** se invierten todos los bits.
- **Complemento a dos:** se invierten los bits y se suma 1. Es el que usan las computadoras: la resta se convierte en suma y solo hay un cero.

**Ejemplo:** −5 en complemento a dos con 8 bits. 5 = 00000101, invertido = 11111010, más 1 = **11111011**.

Rango con n bits en complemento a dos: de **−2ⁿ⁻¹** a **2ⁿ⁻¹ − 1**. Con 8 bits, de −128 a +127.

## 2. Compuertas lógicas

| Compuerta | Expresión | Salida = 1 cuando |
|---|---|---|
| AND | A · B | Todas las entradas valen 1 |
| OR | A + B | Al menos una entrada vale 1 |
| NOT | A' | La entrada vale 0 |
| NAND | (A · B)' | No todas las entradas valen 1 |
| NOR | (A + B)' | Todas las entradas valen 0 |
| XOR | A ⊕ B | Las entradas son distintas |
| XNOR | (A ⊕ B)' | Las entradas son iguales |

**NAND y NOR son universales:** con cualquiera de ellas, por sí sola, se construye cualquier función lógica. Por ejemplo, un NOT se obtiene uniendo las dos entradas de una NAND.

Una tabla de verdad de n variables tiene **2ⁿ combinaciones**: 8 filas con 3 variables, 16 con 4.

## 3. Álgebra de Boole

| Ley | Expresión |
|---|---|
| Identidad | A + 0 = A ; A · 1 = A |
| Elemento nulo | A + 1 = 1 ; A · 0 = 0 |
| Idempotencia | A + A = A ; A · A = A |
| Complemento | A + A' = 1 ; A · A' = 0 |
| Doble negación | (A')' = A |
| Distributiva | A · (B + C) = A·B + A·C |
| Absorción | A + A·B = A ; A · (A + B) = A |
| De Morgan | (A + B)' = A' · B' ; (A · B)' = A' + B' |

Una identidad útil más: **X + X'·Y = X + Y**.

**Ejemplo:** F = A·B + A·B' = A · (B + B') = A · 1 = **A**.

**Ejemplo:** F = A'·B + A·B + A·B'. Agrupa los dos primeros términos: B · (A' + A) = B. Queda F = B + A·B', y con X + X'·Y = X + Y se obtiene **F = A + B**.

## 4. Formas canónicas y mapas de Karnaugh

- **Suma de productos (SOP):** suma de **minitérminos**, los productos donde la función vale 1.
- **Producto de sumas (POS):** producto de **maxitérminos**, las sumas donde la función vale 0.

El **mapa de Karnaugh** simplifica de forma visual funciones de 3 o 4 variables. Reglas:

1. Agrupa unos adyacentes en bloques de 1, 2, 4 u 8 celdas.
2. Haz los grupos lo más grandes posible; cada grupo elimina las variables que cambian dentro de él.
3. Los bordes del mapa son adyacentes entre sí (el mapa es circular).
4. Las condiciones *no importa* (X) se usan solo si ayudan a agrandar un grupo.
5. Para obtener la forma POS se agrupan ceros en lugar de unos.

**Ejemplo:** F(A, B, C) = Σm(0, 1, 4, 5). Los minitérminos 000, 001, 100 y 101 forman un grupo de 4 donde B siempre vale 0, así que **F = B'**.

## 5. Circuitos combinacionales

Su salida depende **solo** de las entradas actuales: no tienen memoria.

- **Semisumador:** suma 2 bits. S = A ⊕ B ; C = A · B.
- **Sumador completo:** suma 2 bits más un acarreo. S = A ⊕ B ⊕ Cin ; Cout = A·B + Cin·(A ⊕ B).
- **Multiplexor (MUX):** elige una de 2ⁿ entradas con n líneas de selección. Un MUX 4 a 1 necesita 2 líneas.
- **Demultiplexor:** envía una entrada a una de varias salidas.
- **Decodificador:** activa una sola salida según el código de entrada; un decodificador 3 a 8 tiene 3 entradas y 8 salidas.
- **Codificador:** hace lo contrario al decodificador.
- **Comparador:** indica si A es mayor, igual o menor que B.

**Ejemplo:** un sumador completo con A = 1, B = 1 y Cin = 1 da S = 1 y Cout = 1, porque 1 + 1 + 1 = 3 = 11 en binario.

## 6. Circuitos secuenciales

Su salida depende de las entradas **y del estado anterior**: tienen memoria y usan una señal de **reloj**.

- **Latch SR:** el elemento de memoria más básico. En el latch con compuertas NOR, la combinación S = R = 1 no es válida.
- **Flip-flop D:** copia D en Q en el flanco del reloj. Q(t+1) = D.
- **Flip-flop T:** conmuta cuando T = 1. Q(t+1) = T ⊕ Q.
- **Flip-flop JK:** versión del SR sin estado prohibido.

| J | K | Q(t+1) |
|---|---|---|
| 0 | 0 | Q (se mantiene) |
| 0 | 1 | 0 (reset) |
| 1 | 0 | 1 (set) |
| 1 | 1 | Q' (conmuta) |

**Latch vs. flip-flop:** el latch responde al **nivel** del reloj; el flip-flop, al **flanco** (subida o bajada).

## 7. Registros y contadores

- **Registro:** conjunto de flip-flops que guarda una palabra de n bits. Los **registros de corrimiento** desplazan los bits y sirven para convertir entre serie y paralelo.
- **Contador asíncrono (de rizo):** la salida de cada flip-flop es el reloj del siguiente, y cada etapa **divide la frecuencia entre 2**. Es simple, pero acumula retardos.
- **Contador síncrono:** todas las etapas comparten el reloj, por lo que es más rápido y evita errores por retardos acumulados.
- Para contar módulo M se necesitan n flip-flops tales que **2ⁿ ≥ M**.

**Ejemplo:** un contador de 0 a 11 (módulo 12) necesita 4 flip-flops, porque 2³ = 8 < 12 ≤ 16 = 2⁴. Un contador asíncrono de 3 etapas divide la frecuencia del reloj entre 8.

## 8. Máquinas de estados finitos

- **Moore:** la salida depende **solo del estado actual**.
- **Mealy:** la salida depende del **estado actual y de las entradas**, por lo que suele necesitar menos estados y su salida reacciona a un cambio de entrada sin esperar al siguiente flanco de reloj.

Pasos de diseño: diagrama de estados → tabla de estados → asignación de códigos → tablas de excitación de los flip-flops → simplificación → circuito.

## 9. Familias lógicas

| Familia | Característica |
|---|---|
| TTL | Transistores bipolares, alimentación de 5 V, mayor consumo |
| CMOS | Consumo estático muy bajo, alta inmunidad al ruido; es la que domina hoy |

Parámetros a conocer: **retardo de propagación**, **fan-out** (cuántas entradas puede manejar una salida), **margen de ruido** y **disipación de potencia**.

## Claves para el examen

1. Practica conversiones entre binario, decimal y hexadecimal sin calculadora.
2. Memoriza De Morgan y la tabla de verdad de cada compuerta; NAND y NOR son universales.
3. En Karnaugh, busca primero los grupos más grandes y recuerda que los bordes son adyacentes.
4. Distingue **combinacional** (sin memoria) de **secuencial** (con memoria).
5. Aprende la tabla del JK, sobre todo el caso J = K = 1.
6. Calcula flip-flops con 2ⁿ ≥ número de estados.
7. Cuando dudes, arma la tabla de verdad: es lenta, pero nunca falla.
