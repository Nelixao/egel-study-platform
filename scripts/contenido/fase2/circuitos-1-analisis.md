En la subárea **Circuitos eléctricos y electrónica** del EGEL Plus ICOMPU (11 reactivos), la mayoría de los problemas de análisis se resuelven con pocas herramientas bien dominadas: la ley de Ohm, las leyes de Kirchhoff, los divisores, el teorema de Thévenin y la constante de tiempo de los circuitos RC y RL. Esta lección las repasa en ese orden, con ejemplos numéricos como los del examen. La bibliografía de referencia es Hayt, Kemmerly y Durbin (2019), *Análisis de circuitos en ingeniería*.

## 1. Elementos y magnitudes

Un **circuito eléctrico** es un camino cerrado por el que circula corriente. Todo circuito tiene cuatro elementos:

1. **Fuente de energía:** impulsa la corriente (batería, generador, panel solar).
2. **Conductores:** el camino por donde circula (cables, pistas de PCB).
3. **Carga:** el dispositivo que consume la energía (foco, motor, resistencia).
4. **Interruptor:** abre o cierra el circuito.

Sin un camino cerrado no hay corriente; es el error más común al depurar un circuito.

| Magnitud | Símbolo | Unidad | ¿Qué mide? |
|---|---|---|---|
| Voltaje | V | Volt (V) | Diferencia de potencial entre dos puntos |
| Corriente | I | Ampere (A) | Carga que circula por segundo |
| Resistencia | R | Ohm (Ω) | Oposición al paso de la corriente |
| Potencia | P | Watt (W) | Energía consumida o entregada por segundo |

**Analogía:** piensa en una tubería con agua. El voltaje es la presión, la corriente es el caudal, la resistencia es un estrechamiento de la tubería y la potencia es el trabajo que puede hacer el agua.

Cuida los prefijos, porque son la fuente de error más frecuente en los cálculos: **k = 10³**, **M = 10⁶**, **m = 10⁻³**, **µ = 10⁻⁶**, **n = 10⁻⁹**.

## 2. Ley de Ohm y potencia

En un resistor, el voltaje es proporcional a la corriente: **V = I · R**.

| Conoces | Quieres | Fórmula |
|---|---|---|
| I y R | V | V = I · R |
| V y R | I | I = V / R |
| V e I | R | R = V / I |

La **potencia** que disipa un elemento es **P = V · I**, que también se escribe **P = I² · R** o **P = V² / R**. Usa la forma que coincida con los datos que te dan.

**Ejemplo:** una resistencia de 100 Ω conectada a 5 V conduce I = 5 / 100 = 0.05 A = 50 mA y disipa P = 5 · 0.05 = 0.25 W. Como las resistencias comunes son de 1/4 W, esta trabajaría justo en su límite: conviene una de 1/2 W.

**Ejemplo:** un LED rojo debe encenderse con 20 mA desde una fuente de 5 V, y su caída de voltaje es de 2 V. La resistencia en serie recibe el resto del voltaje: R = (5 − 2) / 0.02 = **150 Ω**. Un error típico es dividir 2 V / 20 mA = 100 Ω, que es la resistencia equivalente del LED, no la que hay que poner.

## 3. Resistencias en serie y en paralelo

| Característica | Serie | Paralelo |
|---|---|---|
| Conexión | Una tras otra, un solo camino | Entre los mismos dos nodos |
| Corriente | La misma en todas | Se reparte entre las ramas |
| Voltaje | Se reparte | El mismo en todas |
| Resistencia equivalente | Req = R1 + R2 + ... | 1/Req = 1/R1 + 1/R2 + ... |
| Si un elemento se abre | Todo el circuito deja de conducir | Las demás ramas siguen funcionando |

Para **dos** resistencias en paralelo hay un atajo: **Req = (R1 · R2) / (R1 + R2)**. En paralelo, la resistencia equivalente es **siempre menor** que la menor de las resistencias.

**Ejemplo:** 6 Ω en paralelo con 3 Ω dan (6 · 3) / (6 + 3) = 2 Ω. Si ese bloque queda en serie con 4 Ω, la resistencia total es 2 + 4 = **6 Ω**. Sumar las tres (13 Ω) u olvidar la de 4 Ω (2 Ω) son los dos errores clásicos.

## 4. Divisores de voltaje y de corriente

**Divisor de voltaje** (resistores en serie): el voltaje en R2 es **V2 = Vfuente · R2 / (R1 + R2)**. El voltaje se reparte en proporción a cada resistencia.

**Divisor de corriente** (resistores en paralelo): la corriente por R1 es **I1 = IT · R2 / (R1 + R2)**. La corriente se reparte **al revés** que la resistencia: por la rama de menor resistencia circula más corriente.

**Ejemplo:** una corriente total de 9 A entra a R1 = 3 Ω en paralelo con R2 = 6 Ω. Por R1 circulan 9 · 6 / 9 = **6 A** y por R2 los 3 A restantes.

## 5. Leyes de Kirchhoff

Cuando hay varias fuentes o mallas, la ley de Ohm no basta.

- **Ley de corrientes (LCK):** la suma de las corrientes que **entran** a un nodo es igual a la suma de las que **salen**. Se basa en la **conservación de la carga**.
- **Ley de voltajes (LVK):** la suma algebraica de los voltajes alrededor de una **malla cerrada** es cero. Se basa en la **conservación de la energía**.

**Ejemplo:** a un nodo entran 5 mA y 3 mA, y por una rama salen 2 mA. Por la cuarta rama deben **salir** 5 + 3 − 2 = 6 mA.

**Ejemplo:** una fuente de 12 V alimenta a R1 = 2 kΩ y R2 = 4 kΩ en serie. I = 12 V / 6 kΩ = 2 mA, así que V1 = 4 V y V2 = 8 V. Comprobación con LVK: 12 − 4 − 8 = 0.

Sobre estas leyes se construyen los métodos sistemáticos:

- **Análisis nodal:** aplica LCK en cada nodo; las incógnitas son los voltajes de nodo.
- **Análisis de mallas:** aplica LVK en cada malla; las incógnitas son las corrientes de malla.

## 6. Teoremas de Thévenin y Norton

Cualquier circuito **lineal**, visto desde dos terminales, se puede reemplazar por un equivalente simple. Sirve para analizar qué le pasa a una carga sin resolver todo el circuito cada vez.

| Teorema | Equivalente | Cómo se obtiene |
|---|---|---|
| Thévenin | Fuente Vth en serie con Rth | Vth = voltaje en las terminales abiertas; Rth = resistencia vista con las fuentes independientes apagadas |
| Norton | Fuente IN en paralelo con RN | IN = corriente de cortocircuito = Vth / Rth; RN = Rth |

Para **apagar** las fuentes independientes: las de voltaje se sustituyen por un **cortocircuito** y las de corriente por un **circuito abierto**.

**Ejemplo:** una fuente de 12 V en serie con R1 = 4 kΩ, y R2 = 12 kΩ entre las terminales de salida. Vth es un divisor de voltaje: 12 · 12 / 16 = **9 V**. Al poner la fuente en corto, R1 y R2 quedan en paralelo: Rth = (4 · 12) / 16 = **3 kΩ**.

**Máxima transferencia de potencia:** una carga recibe la máxima potencia cuando **RL = Rth**.

## 7. Capacitores, inductores y circuitos RC y RL

Un **capacitor** almacena energía en un campo eléctrico:

- Carga: **Q = C · V** (C en farads).
- Energía: **E = ½ · C · V²**.
- Se combinan **al revés** que las resistencias: en **paralelo se suman** (Ceq = C1 + C2) y en **serie** se combinan como resistencias en paralelo (1/Ceq = 1/C1 + 1/C2).

**Ejemplo:** dos capacitores de 10 µF dan 5 µF en serie y 20 µF en paralelo. Uno de 100 µF cargado a 10 V almacena E = ½ · 100×10⁻⁶ · 100 = **5 mJ**.

Un **inductor** almacena energía en un campo magnético y se opone a cambios bruscos de **corriente**; el capacitor se opone a cambios bruscos de **voltaje**.

La **constante de tiempo** indica qué tan rápido responde el circuito:

| Circuito | Constante de tiempo | Respuesta al cargar |
|---|---|---|
| RC | τ = R · C | vC(t) = Vs · (1 − e^(−t/τ)) |
| RL | τ = L / R | iL(t) = (Vs/R) · (1 − e^(−t/τ)) |

- En **t = τ** se alcanza el **63.2 %** del valor final al cargar; al descargar queda el **36.8 %**.
- En **t = 5τ** se considera que llegó al régimen permanente (más del 99 %).
- En corriente directa y **estado estable**, el capacitor se comporta como **circuito abierto** y el inductor como **cortocircuito**.

**Ejemplo:** R = 10 kΩ y C = 100 µF dan τ = 10 000 · 0.0001 = 1 s. Con una fuente de 10 V, en t = 1 s el capacitor tiene 6.32 V y tarda unos 5 s en cargarse por completo.

## 8. Corriente continua y alterna

- **Corriente continua (DC):** fluye en un solo sentido y su valor es constante. Ejemplos: baterías, USB, paneles solares.
- **Corriente alterna (AC):** cambia de sentido periódicamente y se describe por su **frecuencia**. En México la red doméstica es de **127 V a 60 Hz**.

La red usa AC porque los transformadores permiten subir el voltaje para transportar energía a larga distancia con menos pérdidas y luego bajarlo para el consumo.

## 9. Código de colores de resistencias

| Color | Dígito | Multiplicador |
|---|---|---|
| Negro | 0 | ×1 |
| Café | 1 | ×10 |
| Rojo | 2 | ×100 |
| Naranja | 3 | ×1 k |
| Amarillo | 4 | ×10 k |
| Verde | 5 | ×100 k |
| Azul | 6 | ×1 M |
| Violeta | 7 | ×10 M |

**Ejemplo:** café-negro-rojo = 1, 0, ×100 = **1 kΩ**.

## Ejercicios

1. Una resistencia de 470 Ω tiene 5 V entre sus extremos. ¿Cuánta corriente circula?
2. Dos resistencias de 220 Ω y 330 Ω en serie. ¿Cuál es la resistencia equivalente?
3. Dos resistencias de 100 Ω en paralelo. ¿Cuál es la resistencia equivalente?
4. Un foco de 60 W conectado a 127 V. ¿Cuánta corriente consume?
5. Un circuito RC tiene R = 2 kΩ y C = 50 µF. ¿Cuánto tarda en cargarse prácticamente por completo?

**Respuestas:** 1) I = 5 / 470 ≈ 10.6 mA. 2) 550 Ω. 3) 50 Ω. 4) I = 60 / 127 ≈ 472 mA. 5) τ = 0.1 s, así que unos 5τ = 0.5 s.

## Claves para el examen

1. Antes de calcular, identifica qué elementos están en serie y cuáles en paralelo.
2. Usa los divisores de voltaje y de corriente para ahorrar pasos.
3. Comprueba tus resultados con LCK o LVK: si no suman cero, algo está mal.
4. Para Thévenin, apaga las fuentes: voltaje → corto, corriente → abierto.
5. Recuerda τ = RC o L/R, y los porcentajes 63.2 % y 36.8 %.
6. Los capacitores se combinan al revés que las resistencias.
