Esta lección cubre la parte de **electrónica analógica** de la subárea Circuitos eléctricos y electrónica: los dispositivos semiconductores (diodos y transistores), el amplificador operacional y la conversión entre señales analógicas y digitales. La bibliografía de referencia es Boylestad y Nashelsky (2018), *Electrónica: teoría de circuitos y dispositivos electrónicos*, y Vázquez del Real (2016), *Circuitos electrónicos analógicos*.

## 1. Componentes pasivos y activos

| Tipo | Componente | Función |
|---|---|---|
| Pasivo | Resistencia | Limita el paso de corriente |
| Pasivo | Capacitor | Almacena carga en un campo eléctrico |
| Pasivo | Inductor | Almacena energía en un campo magnético |
| Activo | Diodo | Deja pasar la corriente en un solo sentido |
| Activo | Transistor | Amplifica señales o funciona como interruptor |
| Activo | Amplificador operacional | Amplifica la diferencia entre dos voltajes |

Los componentes **pasivos** no pueden amplificar; los **activos** sí controlan el flujo de energía y necesitan polarización.

## 2. Diodos

El diodo conduce en **polarización directa** y bloquea en **inversa**. El diodo de silicio tiene una caída de aproximadamente **0.7 V** al conducir (germanio, 0.3 V; un LED, entre 1.8 y 3.3 V según el color).

- **Rectificador de media onda:** un diodo; solo pasa un semiciclo. Salida pico ≈ Vp − 0.7 V.
- **Rectificador de onda completa en puente:** cuatro diodos; en cada semiciclo conducen dos, por lo que la salida pico ≈ Vp − 1.4 V.
- **Filtrado:** un capacitor en la salida del rectificador reduce el **rizado**.
- **Diodo Zener:** trabaja en polarización inversa dentro de su región de ruptura y mantiene un voltaje casi constante, por lo que sirve como **regulador**.
- **Diodo de protección (flyback):** se coloca en antiparalelo con cargas inductivas, como motores o relés, para absorber el pico de voltaje al desconectarlas.

**Ejemplo:** un transformador entrega 12 V pico a un puente rectificador de silicio. La salida pico es 12 − 1.4 = **10.6 V**.

## 3. Transistores BJT y MOSFET

**BJT (bipolar):** terminales base, colector y emisor. Es un dispositivo controlado por **corriente**.

| Región | Condición | Uso |
|---|---|---|
| Corte | Unión base-emisor sin polarizar | Interruptor abierto |
| Activa | BE directa, BC inversa | Amplificador, IC = β · IB |
| Saturación | Ambas uniones en directa | Interruptor cerrado |

Relaciones: **IC = β · IB** e **IE = IC + IB = (β + 1) · IB**.

**Ejemplo:** un BJT con β = 100 e IB = 20 µA en región activa tiene IC = 2 mA e IE = 2.02 mA.

**MOSFET:** terminales compuerta, drenaje y fuente. Es un dispositivo controlado por **voltaje**: la compuerta casi no consume corriente. En un NMOS de enriquecimiento con voltaje de umbral Vth:

| Región | Condición |
|---|---|
| Corte | VGS < Vth |
| Triodo (óhmica) | VGS > Vth y VDS < VGS − Vth |
| Saturación | VGS > Vth y VDS ≥ VGS − Vth |

Como **interruptor** se usa en corte y triodo; como **amplificador**, en saturación. Ojo: la "saturación" del MOSFET no equivale a la del BJT.

**Ejemplo:** un NMOS con Vth = 2 V, VGS = 5 V y VDS = 1 V. Como VGS − Vth = 3 V y VDS = 1 V < 3 V, opera en **triodo**.

## 4. Amplificadores operacionales

Un op-amp **ideal** tiene ganancia infinita, impedancia de entrada infinita e impedancia de salida cero. Con **realimentación negativa** se cumplen dos reglas que resuelven casi cualquier problema:

1. **Cortocircuito virtual:** V+ = V−.
2. **Corriente de entrada nula:** no entra corriente por las terminales + y −.

| Configuración | Ganancia o salida |
|---|---|
| Inversor | Av = −Rf / Rin |
| No inversor | Av = 1 + Rf / Rg |
| Seguidor (buffer) | Av = 1 |
| Sumador inversor | Vout = −(Rf/R1 · V1 + Rf/R2 · V2) |
| Comparador (sin realimentación) | Saturación positiva o negativa |

**Ejemplo:** un inversor con Rf = 100 kΩ y Rin = 10 kΩ tiene Av = −10. Con Vin = 0.5 V, Vout = **−5 V**.

El **seguidor** no amplifica, pero aísla una fuente débil de la carga gracias a su alta impedancia de entrada.

## 5. Señales analógicas y digitales

| Característica | Analógica | Digital |
|---|---|---|
| Valores posibles | Infinitos (continuo) | Finitos (normalmente dos niveles) |
| Ruido | Afecta directamente la información | Alta tolerancia por los niveles definidos |
| Almacenamiento | Se degrada al copiarse | Se copia sin pérdida |
| Ejemplo | Voltaje de un sensor de temperatura | Salida de una compuerta lógica |

## 6. Convertidores ADC y DAC

Un **ADC** (convertidor analógico-digital) transforma un voltaje en un número binario en dos pasos: **muestreo** (tomar valores cada cierto tiempo) y **cuantización** (redondear cada valor a uno de 2ⁿ niveles). Un **DAC** hace el proceso inverso.

**Resolución** de un convertidor de n bits con voltaje de referencia Vref:

**Resolución (1 LSB) = Vref / 2ⁿ**

El valor digital que entrega un ADC es aproximadamente **D = Vin · 2ⁿ / Vref**, y el voltaje que entrega un DAC es **Vout = Vref · D / 2ⁿ**. El **error de cuantización** máximo es de ±½ LSB.

**Ejemplo:** un ADC de 12 bits con Vref = 3.3 V tiene una resolución de 3.3 / 4096 ≈ **0.8 mV**.

**Ejemplo:** el ADC de 10 bits de un Arduino Uno, con referencia de 5 V, lee el valor 512. El voltaje de entrada es 512 · 5 / 1024 = **2.5 V**.

**Teorema de Nyquist:** para reconstruir una señal sin **aliasing**, la frecuencia de muestreo debe ser al menos el doble de la frecuencia máxima de la señal: **fs ≥ 2 · fmax**. Por eso se coloca un filtro pasa-bajas (antialiasing) antes del ADC.

**Ejemplo:** una señal de audio con componentes de hasta 3 kHz necesita muestrearse al menos a **6 kHz**.

Tipos de ADC más comunes:

| Tipo | Característica | Uso típico |
|---|---|---|
| Aproximaciones sucesivas (SAR) | n ciclos de reloj por conversión; buen equilibrio | Microcontroladores |
| Flash (paralelo) | 2ⁿ − 1 comparadores; el más rápido y el más costoso | Osciloscopios, video |
| Sigma-delta | Muy alta resolución, más lento | Audio, básculas |
| Doble rampa | Lento pero muy preciso y robusto al ruido | Multímetros |

Los DAC más usados son la **red R-2R**, que solo necesita dos valores de resistencia, y la **salida PWM filtrada**, común en microcontroladores sin DAC dedicado.

## Claves para el examen

1. Diodo de silicio: 0.7 V; puente rectificador: dos caídas (1.4 V).
2. Distingue BJT (controlado por corriente, IC = β · IB) de MOSFET (controlado por voltaje) y memoriza sus regiones.
3. En op-amps con realimentación negativa aplica cortocircuito virtual y corriente de entrada nula.
4. Resolución de un convertidor: Vref / 2ⁿ.
5. Nyquist: muestrea al menos al doble de la frecuencia máxima.
