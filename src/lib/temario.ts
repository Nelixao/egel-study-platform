/**
 * Temario del EGEL Plus ICOMPU. Los temas de cada subárea salen de los
 * "Temas a dominar" del temario extendido (armado a partir de la guía del
 * sustentante de Ceneval, enero 2023); al final de cada lista se conservan
 * los temas propios de la plataforma que ese temario no cubre.
 *
 * Datos puros: se usan en el servidor (asignar preguntas a temas) y en el
 * cliente (mostrar el temario).
 */

export type TemaTemario = {
  id: string;
  nombre: string;
  subtemas: string;
  /** Ya tiene lecciones dedicadas en la plataforma */
  explicado?: boolean;
};

export type SubareaTemario = {
  id: string;
  nombre: string;
  reactivos: number;
  /** Slugs de subárea en la base de datos que alimentan esta subárea */
  slugs: string[];
  temas: TemaTemario[];
};

export type AreaTemario = {
  id: string;
  numero: number;
  nombre: string;
  reactivos: number;
  /** Slug para estiloDeArea */
  estilo: string;
  seccion: 'disciplinar' | 'lenguaje';
  subareas: SubareaTemario[];
};

export const AREAS_TEMARIO: AreaTemario[] = [
  {
    id: 'area-1',
    numero: 1,
    nombre: 'Implementación de hardware',
    reactivos: 49,
    estilo: 'hardware',
    seccion: 'disciplinar',
    subareas: [
      {
        id: '1-1',
        nombre: '1.1 Circuitos eléctricos y electrónica',
        reactivos: 11,
        slugs: ['circuitos'],
        temas: [
          { id: '1-1-1', nombre: 'Circuitos eléctricos básicos', subtemas: 'Ley de Ohm, leyes de Kirchhoff (corrientes y voltajes), resistencias en serie y paralelo, divisor de voltaje y de corriente, potencia' },
          { id: '1-1-2', nombre: 'Análisis de circuitos', subtemas: 'Nodos y mallas, teoremas de Thévenin y Norton, superposición, capacitores e inductores, respuesta transitoria RC y RL' },
          { id: '1-1-3', nombre: 'Corriente alterna', subtemas: 'Señal senoidal, frecuencia, periodo, valor RMS, impedancia, fasores' },
          { id: '1-1-4', nombre: 'Electrónica analógica', subtemas: 'Diodos (rectificador, zener), transistores BJT y MOSFET, amplificadores operacionales (inversor, no inversor, sumador, comparador), filtros' },
          { id: '1-1-5', nombre: 'Electrónica digital', subtemas: 'Sistemas numéricos, álgebra booleana, compuertas lógicas, mapas de Karnaugh, circuitos combinacionales y secuenciales (flip-flops, registros, contadores), máquinas de estados' },
          { id: '1-1-6', nombre: 'Componentes pasivos', subtemas: 'Resistencia, capacitor, inductor, código de colores' },
          { id: '1-1-7', nombre: 'Convertidores', subtemas: 'ADC y DAC, muestreo, cuantización' },
        ],
      },
      {
        id: '1-2',
        nombre: '1.2 Arquitectura de computadoras y su organización',
        reactivos: 11,
        slugs: ['arquitectura'],
        temas: [
          { id: '1-2-1', nombre: 'Componentes de la computadora', subtemas: 'CPU (unidad de control, ALU, registros), memoria, buses (datos, direcciones, control), entrada/salida' },
          { id: '1-2-2', nombre: 'Ciclo de instrucción', subtemas: 'Captura (fetch), decodificación, ejecución, contador de programa, registro de instrucciones' },
          { id: '1-2-3', nombre: 'Jerarquía de memoria', subtemas: 'Registros, caché, RAM, almacenamiento, ROM, flash, mapeo de caché, localidad' },
          { id: '1-2-4', nombre: 'Conjunto de instrucciones', subtemas: 'Formatos, modos de direccionamiento, RISC vs CISC' },
          { id: '1-2-5', nombre: 'Lenguaje ensamblador', subtemas: 'Instrucciones simples (MOV, ADD, JMP), deducir qué hace un fragmento' },
          { id: '1-2-6', nombre: 'Organización', subtemas: 'Segmentación (pipeline), interrupciones, DMA, representación de datos (complemento a dos, punto flotante, ASCII)' },
          { id: '1-2-7', nombre: 'Equipos de cómputo básicos', subtemas: 'Armado, componentes, mantenimiento y diagnóstico' },
          { id: '1-2-8', nombre: 'Sistemas numéricos', subtemas: 'Binario, octal, hexadecimal, complemento a dos, IEEE 754' },
          { id: '1-2-9', nombre: 'Paralelismo', subtemas: 'Superescalar, multihilo, multinúcleo' },
          { id: '1-2-10', nombre: 'Rendimiento', subtemas: 'Ley de Amdahl, MIPS, benchmarks, cuellos de botella' },
          { id: '1-2-11', nombre: 'Almacenamiento', subtemas: 'Discos duros, SSD, RAID' },
          { id: '1-2-12', nombre: 'Arquitecturas modernas', subtemas: 'ARM, x86, GPU, arquitecturas heterogéneas' },
        ],
      },
      {
        id: '1-3',
        nombre: '1.3 Sistemas embebidos',
        reactivos: 13,
        slugs: ['embebidos'],
        temas: [
          { id: '1-3-1', nombre: 'Microcontroladores', subtemas: 'Arquitectura (CPU, memoria, puertos, timers, ADC/DAC), programación en C para Arduino, entradas y salidas digitales/analógicas, PWM, interrupciones' },
          { id: '1-3-2', nombre: 'Sensores y actuadores', subtemas: 'Temperatura, luz, ultrasonido, acelerómetro, giroscopio, magnetómetro, GPS; motores DC, servos, paso a paso, relevadores' },
          { id: '1-3-3', nombre: 'Comunicación', subtemas: 'Serial (UART), I2C, SPI; Bluetooth, Wi-Fi, ZigBee, RFID/NFC' },
          { id: '1-3-4', nombre: 'Firmware y sistemas de tiempo real', subtemas: 'Firmware, tiempo real duro y blando, latencia' },
          { id: '1-3-5', nombre: 'FPGA y lógica programable', subtemas: 'FPGA, lógica programable (nivel conceptual)' },
          { id: '1-3-6', nombre: 'Procesamiento de señales', subtemas: 'Muestreo, teorema de Nyquist, conversión analógico-digital, filtrado digital, transformada de Fourier, visión por computadora e imágenes digitales' },
          { id: '1-3-7', nombre: 'Clasificación de sistemas', subtemas: 'Sistemas embebidos y lineales, lineal vs no lineal, invariante en el tiempo' },
          { id: '1-3-8', nombre: 'Introducción a sistemas embebidos', subtemas: 'Definición, características, ejemplos, restricciones de diseño' },
          { id: '1-3-9', nombre: 'Sistemas operativos embebidos', subtemas: 'FreeRTOS, Zephyr, planificación, tareas, semáforos' },
          { id: '1-3-10', nombre: 'Consumo de energía', subtemas: 'Modos de bajo consumo, gestión de batería, sleep modes' },
          { id: '1-3-11', nombre: 'Verificación', subtemas: 'Pruebas en hardware, simuladores, análisis de fallas' },
        ],
      },
      {
        id: '1-4',
        nombre: '1.4 Automatización y control de procesos',
        reactivos: 14,
        slugs: ['automatizacion'],
        temas: [
          { id: '1-4-1', nombre: 'Sistemas de control', subtemas: 'Lazo abierto vs lazo cerrado, retroalimentación, planta, sensor, actuador, error' },
          { id: '1-4-2', nombre: 'Modelado de sistemas', subtemas: 'Función de transferencia, transformada de Laplace, diagramas de bloques' },
          { id: '1-4-3', nombre: 'Respuesta de sistemas', subtemas: 'Primer y segundo orden, estabilidad, tiempo de establecimiento, sobreimpulso' },
          { id: '1-4-4', nombre: 'Controladores', subtemas: 'Todo o nada (on/off), proporcional, integral, derivativo, PID, efecto de cada acción' },
          { id: '1-4-5', nombre: 'Sistemas lineales e invariantes (LTI)', subtemas: 'Linealidad, invariancia en el tiempo' },
          { id: '1-4-6', nombre: 'Automatización', subtemas: 'PLC y lógica de escalera (ladder), sensores y actuadores industriales, mecatrónica, domótica' },
          { id: '1-4-7', nombre: 'Robótica básica', subtemas: 'Grados de libertad, cinemática' },
          { id: '1-4-8', nombre: 'Sistemas SCADA', subtemas: 'HMI, historiador, alarmas, arquitectura cliente-servidor' },
          { id: '1-4-9', nombre: 'Redes industriales', subtemas: 'Modbus, Profibus, Profinet, EtherNet/IP, OPC UA' },
          { id: '1-4-10', nombre: 'Seguridad funcional', subtemas: 'IEC 61508, IEC 61511, SIL, análisis de riesgos' },
          { id: '1-4-11', nombre: 'Instrumentación', subtemas: 'Lazos de control, transmisores, calibración, diagramas P&ID' },
          { id: '1-4-12', nombre: 'Industria 4.0', subtemas: 'IoT industrial, gemelos digitales, mantenimiento predictivo' },
        ],
      },
    ],
  },
  {
    id: 'area-2',
    numero: 2,
    nombre: 'Implementación de redes de computadoras',
    reactivos: 41,
    estilo: 'redes',
    seccion: 'disciplinar',
    subareas: [
      {
        id: '2-1',
        nombre: '2.1 Diseño de redes',
        reactivos: 11,
        slugs: ['diseno-redes'],
        temas: [
          { id: '2-1-1', nombre: 'Modelos OSI y TCP/IP', subtemas: 'Qué hace cada capa, protocolos y dispositivos de cada una, encapsulamiento' },
          { id: '2-1-2', nombre: 'Topologías', subtemas: 'Estrella, bus, anillo, malla, árbol, híbrida' },
          { id: '2-1-3', nombre: 'Medios de transmisión', subtemas: 'Par trenzado (UTP, categorías), fibra óptica (monomodo, multimodo), coaxial, inalámbrico' },
          { id: '2-1-4', nombre: 'Cableado estructurado', subtemas: 'Subsistemas (área de trabajo, horizontal, backbone, cuarto de telecomunicaciones), TIA/EIA-568, distancias máximas, T568A/T568B' },
          { id: '2-1-5', nombre: 'Direccionamiento IP', subtemas: 'IPv4, máscaras, subredes (subnetting), CIDR, IPv6, direcciones privadas' },
          { id: '2-1-6', nombre: 'Dispositivos de red', subtemas: 'Hub, switch, router, access point, firewall, módem, dominios de colisión y de difusión' },
          { id: '2-1-7', nombre: 'Tipos de red', subtemas: 'LAN, WAN, MAN, WLAN, VPN, factibilidad (costo, requerimientos, escalabilidad)' },
          { id: '2-1-8', nombre: 'Protocolos de enrutamiento', subtemas: 'RIP, OSPF, EIGRP, BGP, estáticos vs dinámicos' },
          { id: '2-1-9', nombre: 'Conmutación', subtemas: 'VLANs, STP, trunking, EtherChannel' },
          { id: '2-1-10', nombre: 'Diseño de redes WAN', subtemas: 'MPLS, VPN, SD-WAN, última milla' },
          { id: '2-1-11', nombre: 'Redes inalámbricas', subtemas: 'Estándares 802.11, canales, WPA2/WPA3, roaming' },
          { id: '2-1-12', nombre: 'Documentación', subtemas: 'Diagramas de red, planos, inventario, políticas' },
        ],
      },
      {
        id: '2-2',
        nombre: '2.2 Administración de redes',
        reactivos: 13,
        slugs: ['admin-redes'],
        temas: [
          { id: '2-2-1', nombre: 'Configuración de dispositivos', subtemas: 'Switches y routers, VLAN, enrutamiento estático y dinámico (RIP, OSPF), NAT, DHCP, DNS' },
          { id: '2-2-2', nombre: 'Servicios de red', subtemas: 'HTTP/HTTPS, FTP, SMTP/POP3/IMAP, SSH, Telnet, SNMP, puertos comunes' },
          { id: '2-2-3', nombre: 'Monitoreo y diagnóstico', subtemas: 'Ping, traceroute, nslookup, netstat, Wireshark, falla de capa física, enlace, red o aplicación' },
          { id: '2-2-4', nombre: 'Mantenimiento y calidad de servicio (QoS)', subtemas: 'Ancho de banda, latencia, pérdida de paquetes, respaldos, documentación' },
          { id: '2-2-5', nombre: 'Redes inalámbricas', subtemas: 'Estándares 802.11, canales, seguridad WPA2/WPA3' },
          { id: '2-2-6', nombre: 'Alta disponibilidad', subtemas: 'HSRP, VRRP, balanceo de carga, redundancia' },
          { id: '2-2-7', nombre: 'Gestión de cambios', subtemas: 'ITIL, documentación, control de versiones de configuraciones' },
          { id: '2-2-8', nombre: 'Gestión de usuarios', subtemas: 'AAA, RADIUS, TACACS+, directorio activo' },
          { id: '2-2-9', nombre: 'Virtualización de red', subtemas: 'NFV, SDN, OpenFlow, controladores SDN' },
          { id: '2-2-10', nombre: 'Redes en la nube', subtemas: 'VPC, subredes cloud, conectividad híbrida' },
          { id: '2-2-11', nombre: 'Documentación y políticas', subtemas: 'Manuales, procedimientos, SLA' },
        ],
      },
      {
        id: '2-3',
        nombre: '2.3 Seguridad y evaluación en redes',
        reactivos: 17,
        slugs: ['seguridad-redes'],
        temas: [
          { id: '2-3-1', nombre: 'Pilares de seguridad', subtemas: 'Confidencialidad, integridad, disponibilidad (tríada CIA), autenticación, no repudio' },
          { id: '2-3-2', nombre: 'Tipos de ataque', subtemas: 'Sniffing, spoofing, phishing, ingeniería social, DoS y DDoS, man-in-the-middle, inyección SQL, fuerza bruta, malware (virus, gusano, troyano, ransomware), ataques a Wi-Fi' },
          { id: '2-3-3', nombre: 'Defensas', subtemas: 'Firewalls, IDS/IPS, DMZ, VPN, segmentación con VLAN, ACL, antivirus, parches, seguridad perimetral' },
          { id: '2-3-4', nombre: 'Criptografía', subtemas: 'Simétrica (AES, DES) vs asimétrica (RSA), hash (SHA, MD5), firma digital, certificados digitales y PKI, TLS/SSL' },
          { id: '2-3-5', nombre: 'Evaluación de vulnerabilidades', subtemas: 'Escaneo de puertos (Nmap), análisis de riesgos, auditoría, pruebas de penetración' },
          { id: '2-3-6', nombre: 'Control de acceso', subtemas: 'Autenticación multifactor, contraseñas, roles y permisos' },
          { id: '2-3-7', nombre: 'Protocolos seguros', subtemas: 'HTTPS, SSH, IPsec, VPN' },
          { id: '2-3-8', nombre: 'Seguridad inalámbrica', subtemas: 'WEP, WPA, WPA2, WPA3, ataques comunes' },
          { id: '2-3-9', nombre: 'Respuesta a incidentes', subtemas: 'Plan, detección, contención, erradicación, recuperación' },
          { id: '2-3-10', nombre: 'Análisis forense', subtemas: 'Recolección de evidencia, cadena de custodia, herramientas' },
          { id: '2-3-11', nombre: 'Normativas', subtemas: 'ISO 27001, NIST, PCI-DSS, ley de protección de datos' },
        ],
      },
    ],
  },
  {
    id: 'area-3',
    numero: 3,
    nombre: 'Desarrollo de software',
    reactivos: 50,
    estilo: 'software',
    seccion: 'disciplinar',
    subareas: [
      {
        id: '3-1',
        nombre: '3.1 Ingeniería de software',
        reactivos: 16,
        slugs: ['ing-software'],
        temas: [
          { id: '3-1-1', nombre: 'Ciclo de vida y modelos de proceso', subtemas: 'Cascada, incremental, espiral, prototipos, proceso unificado' },
          { id: '3-1-2', nombre: 'Metodologías ágiles', subtemas: 'Scrum (roles, eventos, artefactos), Kanban, XP, ágil vs tradicional' },
          { id: '3-1-3', nombre: 'Requerimientos', subtemas: 'Elicitación (entrevistas, cuestionarios, observación), funcionales vs no funcionales, especificación (ERS), casos de uso, historias de usuario' },
          { id: '3-1-4', nombre: 'Análisis y diseño', subtemas: 'UML (casos de uso, clases, secuencia, actividades, estados), patrones de diseño, arquitectura (capas, MVC, cliente-servidor)' },
          { id: '3-1-5', nombre: 'Pruebas de software', subtemas: 'Unitarias, integración, sistema, aceptación, caja negra vs caja blanca, depuración' },
          { id: '3-1-6', nombre: 'Mantenimiento', subtemas: 'Correctivo, adaptativo, perfectivo, preventivo' },
          { id: '3-1-7', nombre: 'Calidad', subtemas: 'Aseguramiento de calidad, estándares (ISO/IEC, CMMI), métricas' },
          { id: '3-1-8', nombre: 'Gestión de proyectos', subtemas: 'Estimación de costos, cronograma, riesgos, estudio de factibilidad (técnica, económica, operativa)' },
          { id: '3-1-9', nombre: 'Interacción humano-computadora', subtemas: 'Usabilidad, principios de diseño de interfaces' },
          { id: '3-1-10', nombre: 'Documentación de proyectos', subtemas: 'Manuales, documentación técnica y de usuario' },
          { id: '3-1-11', nombre: 'Gestión de configuración', subtemas: 'Control de versiones (Git), ramas, merge, CI/CD' },
          { id: '3-1-12', nombre: 'Refactorización', subtemas: 'Técnicas, code smells, mejora continua' },
          { id: '3-1-13', nombre: 'DevOps', subtemas: 'CI/CD, contenedores, Docker, Kubernetes, infraestructura como código' },
        ],
      },
      {
        id: '3-2',
        nombre: '3.2 Programación y software base',
        reactivos: 13,
        slugs: ['programacion'],
        temas: [
          { id: '3-2-1', nombre: 'Fundamentos de programación', subtemas: 'Variables, tipos de datos, estructuras de control (if, for, while), funciones, recursión, manejo de archivos, leer código' },
          { id: '3-2-2', nombre: 'Paradigmas de programación', subtemas: 'Estructurado, orientado a objetos (clases, herencia, polimorfismo, encapsulamiento, abstracción), funcional, lógico' },
          { id: '3-2-3', nombre: 'Java y lenguajes de etiquetado', subtemas: 'Java, HTML, XML' },
          { id: '3-2-4', nombre: 'Desarrollo web', subtemas: 'Cliente vs servidor, HTML/CSS/JavaScript, lenguajes del lado del servidor, HTTP' },
          { id: '3-2-5', nombre: 'Compiladores e intérpretes', subtemas: 'Fases (léxico, sintáctico, semántico, generación de código), compilar vs interpretar, ensambladores' },
          { id: '3-2-6', nombre: 'Sistemas operativos', subtemas: 'Procesos e hilos, planificación de CPU (FIFO, Round Robin, SJF, prioridades), sincronización, deadlock, paginación, segmentación, memoria virtual, sistemas de archivos, E/S' },
          { id: '3-2-7', nombre: 'Aplicaciones móviles', subtemas: 'Desarrollo móvil básico' },
          { id: '3-2-8', nombre: 'Gestión de memoria en programas', subtemas: 'Stack, heap, garbage collection, punteros, memory leaks' },
          { id: '3-2-9', nombre: 'Estándares y buenas prácticas', subtemas: 'Convenciones, clean code, principios SOLID, DRY, KISS' },
          { id: '3-2-10', nombre: 'Seguridad en programación', subtemas: 'Validación de entrada, inyecciones, sanitización, OWASP' },
        ],
      },
      {
        id: '3-3',
        nombre: '3.3 Manejo de datos y algoritmos',
        reactivos: 21,
        slugs: ['datos-algoritmos'],
        temas: [
          { id: '3-3-1', nombre: 'Complejidad algorítmica', subtemas: 'Notación O grande: O(1), O(log n), O(n), O(n log n), O(n²), O(2ⁿ)', explicado: true },
          { id: '3-3-2', nombre: 'Estructuras de datos', subtemas: 'Arreglos, listas ligadas, pilas, colas, árboles (binarios, de búsqueda, AVL), grafos, tablas hash, montículos (heaps)', explicado: true },
          { id: '3-3-3', nombre: 'Algoritmos clásicos', subtemas: 'Búsqueda (lineal, binaria), ordenamiento (burbuja, selección, inserción, merge sort, quick sort), BFS, DFS, Dijkstra, recursividad, divide y vencerás, programación dinámica', explicado: true },
          { id: '3-3-4', nombre: 'Bases de datos relacionales', subtemas: 'Modelo entidad-relación, modelo relacional, normalización (1FN, 2FN, 3FN, FNBC), llaves primarias y foráneas, álgebra relacional', explicado: true },
          { id: '3-3-5', nombre: 'SQL', subtemas: 'SELECT, JOIN, GROUP BY, HAVING, subconsultas, INSERT/UPDATE/DELETE, CREATE', explicado: true },
          { id: '3-3-6', nombre: 'Modelo transaccional', subtemas: 'Propiedades ACID, concurrencia, bloqueos, recuperación', explicado: true },
          { id: '3-3-7', nombre: 'Sistemas de información', subtemas: 'Análisis y diseño de sistemas' },
          { id: '3-3-8', nombre: 'Inteligencia artificial básica', subtemas: 'Búsqueda (amplitud, profundidad, A*), representación del conocimiento (lógica, redes semánticas, reglas), sistemas expertos, aprendizaje automático' },
          { id: '3-3-9', nombre: 'Algoritmos greedy', subtemas: 'Cambio de monedas, mochila fraccional, Huffman, Prim, Kruskal' },
          { id: '3-3-10', nombre: 'NoSQL', subtemas: 'Documentales, clave-valor, grafos, columnas, casos de uso' },
          { id: '3-3-11', nombre: 'Big Data', subtemas: 'Hadoop, MapReduce, Spark, procesamiento distribuido' },
        ],
      },
    ],
  },
  {
    id: 'trans-1',
    numero: 1,
    nombre: 'Comprensión lectora',
    reactivos: 30,
    estilo: 'comprension-lectora',
    seccion: 'lenguaje',
    subareas: [
      {
        id: 'comp-lectora',
        nombre: 'Comprensión lectora',
        reactivos: 30,
        slugs: ['comp-estudio', 'comp-literario', 'comp-social'],
        temas: [
          { id: 'cl-1', nombre: 'Identificar información', subtemas: 'Información evidente y no tan evidente, datos explícitos, detalles, secuencias' },
          { id: 'cl-2', nombre: 'Interpretar', subtemas: 'Idea central, sentido de una frase, inferencias, propósito del autor' },
          { id: 'cl-3', nombre: 'Evaluar forma y contenido', subtemas: 'Qué ejemplo ilustra lo que dice el texto, por qué el autor incluyó algo, argumentos' },
          { id: 'cl-4', nombre: 'Ámbito de estudio', subtemas: 'Reseña académica, artículo de investigación (12 reactivos)' },
          { id: 'cl-5', nombre: 'Ámbito literario', subtemas: 'Cuento, ensayo literario (12 reactivos)' },
          { id: 'cl-6', nombre: 'Ámbito de participación social', subtemas: 'Convocatoria, nota informativa (6 reactivos)' },
          { id: 'cl-7', nombre: 'Estrategias de lectura', subtemas: 'Leer completo antes de las preguntas, regresar al texto, analizar la plausibilidad de las tres opciones' },
        ],
      },
    ],
  },
  {
    id: 'trans-2',
    numero: 2,
    nombre: 'Redacción indirecta',
    reactivos: 30,
    estilo: 'redaccion-indirecta',
    seccion: 'lenguaje',
    subareas: [
      {
        id: 'redac-indirecta',
        nombre: 'Redacción indirecta',
        reactivos: 30,
        slugs: ['redac-estudio', 'redac-social'],
        temas: [
          { id: 'ri-1', nombre: 'Dimensión comunicativa', subtemas: 'Registro adecuado (formal, informal, especializado), características del género, registro formal e impersonal en textos académicos' },
          { id: 'ri-2', nombre: 'Dimensión gramatical y semántica', subtemas: 'Concordancia nominal y verbal, cohesión gramatical (pronombres, conectores), léxico-semántica (sinónimos, repeticiones), coherencia textual' },
          { id: 'ri-3', nombre: 'Dimensión ortográfica', subtemas: 'Grafías, puntuación, acentuación, tilde diacrítica' },
          { id: 'ri-4', nombre: 'Ámbito de estudio', subtemas: 'Artículo de divulgación científica, protocolo de investigación, reseña (15 reactivos)' },
          { id: 'ri-5', nombre: 'Ámbito de participación social', subtemas: 'Editorial de periódico, convocatoria, carta de exposición de motivos (15 reactivos)' },
        ],
      },
    ],
  },
];

export function todasLasSubareas(): SubareaTemario[] {
  return AREAS_TEMARIO.flatMap((area) => area.subareas);
}
