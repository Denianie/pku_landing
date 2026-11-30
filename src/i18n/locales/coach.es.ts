/** Competitive teams and coach strings, loaded only with that section's chunk. */
const coachEs = {
  nav: 'Equipos',
  tabs: { build: 'Crear equipo', top: 'Top en solitario', buzzwole: 'Guía de Buzzwole' },
  intro: {
    note: 'Mide cuánto se parece un equipo a los que arman los profesionales y revisa todas las combinaciones válidas por rol. No predice quién gana: ninguna señal pública lo hace.',
  },
  form: {
    myLane: 'Mi línea',
    lanes: { any: 'Me da igual', top: 'Top', jungle: 'Jungla', bottom: 'Abajo' },
    mine: 'Mi Pokémon (opcional)',
    none: 'El mejor según el buscador',
    formation: 'Formación',
    formations: {
      'solo-top': 'Top solo · jungla · 3 abajo',
      'duo-top': 'Top doble · jungla · 2 abajo',
    },
    style: 'Estilo',
    styles: {
      best: 'El mejor global',
      front: 'Pelea frontal',
      dive: 'Entrar y romper',
      poke: 'Poke y distancia',
      pick: 'Aislar y rematar',
      early: 'Ventaja temprana',
      secure: 'Asegurar objetivos',
    },
    objective: 'Objetivo del 2:00',
    exclude: 'No disponibles (baneados o elegidos)',
    enemy: 'Picks del rival (opcional)',
    addExclude: 'Añadir baneado',
    addEnemy: 'Añadir pick rival',
    lock: 'Otros Pokémon fijos en mi equipo',
    addLock: 'Fijar Pokémon',
    search: 'Buscar equipos',
    searching: 'Revisando combinaciones… {n} equipos evaluados',
    again: 'Buscar de nuevo',
    remove: 'Quitar {name}',
    choose: 'Elegir…',
  },
  result: {
    title: 'Equipos propuestos',
    stats:
      '{evaluated} equipos evaluados uno a uno (de hasta {space} asignaciones por rol), en {s} s. El resto se descartó porque ni con la mejor sinergia posible superaba a los mejores.',
    empty: 'Ningún equipo cumple esas condiciones. Quita algún bloqueo o baneo.',
    why: 'Por qué',
    synergy: '{a} + {b}: los pros los juegan juntos ×{lift} ({n} partidas).',
    win: 'Cómo gana',
    weak: 'Qué le falta',
    threats: 'Cuidado con',
    alternatives: 'Si te quitan a…',
    altItem: '{out} → {in}',
    plan: 'Guion de teamfight',
    playbook: 'Plan de {name}',
    members: 'Tu equipo',
    role: 'Rol',
    lane: 'Línea',
    pctNote: 'Percentil frente a equipos pro desde junio de 2025.',
    mine: 'Tú',
  },
  missions: {
    engage: 'Abre la pelea',
    front: 'Primera línea',
    damage: 'Daño principal',
    peel: 'Protege',
    secure: 'Remata y asegura',
  },
  axes: {
    burst: 'Daño explosivo',
    sustain: 'Aguante',
    cc: 'Control',
    mobility: 'Movilidad',
    secure: 'Asegurar',
  },
  lanes: { top: 'Top', jungle: 'Jungla', bottom: 'Abajo' },
  sources: {
    kit: 'Mecánica de unite-db; el consejo es deducción',
    fact: 'Texto del movimiento (unite-db)',
    guide: 'Guía (anterior al parche del 12 nov 2026)',
    data: 'Partidas pro (Liquipedia)',
    principle: 'Principio general',
  },
  evidence: 'Ver la frase',
  book: {
    job: 'Tu trabajo',
    lane: 'En línea',
    entry: 'Cómo entras a la pelea',
    target: 'A quién',
    unite: 'Tu Unite',
    avoid: 'Evita',
    duo: 'Con tu equipo',
  },
  notes: {
    // job
    job_engage: 'Tu trabajo: decidir cuándo empieza la pelea con tu control.',
    job_front:
      'Tu trabajo: estar delante, absorber y obligar a que te respondan mientras {damage} pega.',
    job_damage:
      'Tu trabajo: hacer daño sin parar mientras sigas vivo. Tu vida vale más que una baja.',
    job_peel:
      'Tu trabajo: que {damage} sobreviva. Si {damage} muere primero, la pelea está perdida.',
    job_secure:
      'Tu trabajo: rematar a los rivales débiles y asegurar el último golpe del objetivo.',
    // lane
    lane_top_solo:
      'Top solo: hasta las 7:00 tu objetivo es no morir y no regalar experiencia. Perder algo de meta es mejor que perder la partida por un 1 contra 2.',
    lane_top_1v2:
      'Si vienen dos, retrocede hacia tu meta y farmea seguro. No persigas una baja que te deje lejos de ella.',
    lane_duo_top:
      'Top doble: cubre a tu compañero y sal de la línea solo cuando el jungla pueda aprovecharlo.',
    lane_jungle:
      'Jungla: farmea tu ruta, llega a tus picos de nivel y entra en una línea cuando tu control esté listo.',
    lane_bottom: 'Abajo: juega con tus compañeros y no pelees sin ellos.',
    lane_unlocks: 'Desbloqueas {m1} en nivel {a}, {m2} en nivel {b} y el Unite en nivel {u}.',
    lane_early_strong: 'Las guías lo consideran fuerte al principio: busca intercambios pronto.',
    lane_early_average: 'Las guías lo consideran normal al principio: elige bien cada pelea.',
    lane_early_weak:
      'Las guías lo consideran débil al principio: evita peleas y farmea hasta tu pico.',
    lane_late: 'Escala tarde: necesita recursos; si vas solo, asegura lo que puedas sin arriesgar.',
    lane_sustain: '{move} te cura o escuda: úsalo para alargar los intercambios a tu favor.',
    lane_escape: '{move} te desplaza: si lo gastas para atacar, te quedas sin forma de salir.',
    lane_no_escape:
      'Este moveset no tiene escape propio: no pases de la mitad sin visión o un aliado cerca.',
    lane_regis:
      'A las 7:00 salen los Regis arriba y abajo, y a las 8:00 Regidrago en el centro. No pelees por un Regi estando solo y en desventaja.',
    // entry
    entry_open: 'Abre con {move} ({kind}{secs}).',
    entry_open_lock:
      'Abre con {move}: control apuntado ({kind}{secs}); apúntalo al rival más peligroso.',
    entry_unstoppable: 'Usa {move} cuando lo necesites: eres imparable mientras dura.',
    entry_dash: '{move} es tu forma de llegar.',
    entry_wait_team: 'No entres solo: espera a que {front} pueda seguirte.',
    entry_after:
      'Entra después de {engage}, no antes: espera a que haya gastado o soltado su control.',
    entry_reach: 'Para llegar usa {move}.',
    entry_reach_unst:
      'Para llegar usa {move}: eres imparable durante el movimiento, así que el control rival no te corta la entrada.',
    entry_range: 'Pega desde tu distancia máxima, detrás de {front}.',
    entry_melee_damage:
      'Entra en segundo lugar, cuando el control ya haya caído sobre los rivales.',
    entry_peel: 'Quédate al lado de {damage} y guarda tus habilidades para quien salte sobre él.',
    entry_front: 'Ponte entre el rival y tu daño ({damage}): si te dejan pasar, se queda solo.',
    entry_secure:
      'No gastes tu remate al principio: guárdalo para quien quede con poca vida o para el último golpe del objetivo.',
    entry_cc: 'Guarda {move} ({kind}{secs}) para quien quiera escapar o para cortar a quien entre.',
    // target
    target_execute: '{move} hace más daño cuanto menos vida le quede al rival: busca al más débil.',
    target_lock:
      '{move} se fija en un rival ({kind}{secs}): úsalo en el más móvil o en quien más daño hace.',
    target_antiheal: '{move} reduce la curación: úsalo sobre quien cura a los demás.',
    target_dive:
      'Por movilidad y daño puedes llegar al tirador rival: búscalo cuando el resto esté ocupado.',
    target_peel: 'Tu objetivo es quien ataque a tu daño, no el más cercano.',
    target_front: 'Pega a quien tengas delante y mantén la línea; no cruces solo.',
    target_safe: 'Pega a lo más cercano que puedas golpear sin exponerte.',
    // unite
    unite_level: 'Tu Unite, {move}, se desbloquea en nivel {lv}.',
    unite_cc:
      '{move} trae control ({kind}{secs}): sirve para abrir una pelea o cortar una retirada.',
    unite_execute:
      '{move} hace más daño a rivales con poca vida: úsalo para cerrar, no para abrir.',
    unite_unstoppable:
      'Eres imparable durante {move}: úsalo cuando el rival aún tenga su control disponible.',
    unite_untargetable: '{move} te saca de los golpes un momento: también sirve para sobrevivir.',
    unite_ally: '{move} ayuda a tu equipo: úsalo cuando estén juntos y recibiendo daño.',
    unite_self: '{move} te devuelve o protege vida: guárdalo para aguantar el primer golpe fuerte.',
    // avoid
    avoid_melee_immobile:
      'No entres sin control propio o aliado: eres cuerpo a cuerpo y lento, te quedas fuera de posición.',
    avoid_squishy: 'No te quedes en primera fila: aguantas poco.',
    avoid_no_escape:
      'No tienes dash, esquiva ni imparable en este moveset: si te atrapan, no sales.',
    avoid_spend_cc: 'No gastes {move} en un objetivo cualquiera: es lo que abre la pelea.',
    avoid_early_fight: 'Evita peleas largas antes de tu pico de nivel.',
    avoid_plain: 'No persigas rivales lejos de tu equipo.',
    // duo
    duo_pros: 'Con {mate}: los pros los juegan juntos ×{lift} ({n} partidas).',
    duo_chain: '{mate} usa {move} ({kind}{secs}): sigue tú justo después.',
    // team steps
    step_open: '{who} abre con {move} ({kind}{secs}).',
    step_open_lock: '{who} abre con {move}: control apuntado ({kind}{secs}).',
    step_open_weak: '{who} inicia con {move}; el equipo no tiene un control fuerte para abrir.',
    step_open_none: 'Nadie del equipo abre bien: esperen a que el rival entre y respondan.',
    step_front:
      '{who} entra tras {engage} apoyado en {move}, que le da aguante o lo vuelve imparable.',
    step_front_plain: '{who} entra tras {engage} y se planta en primera línea.',
    step_damage_ranged: '{who} pega desde atrás de {front}, a distancia máxima.',
    step_damage_melee: '{who} entra después de {engage}, cuando el control ya cayó.',
    step_peel: '{who} guarda {move} para proteger a {damage}.',
    step_peel_body: '{who} se queda junto a {damage} para protegerlo.',
    step_secure_exec: '{who} remata con {move} al que quede con poca vida.',
    step_secure: '{who} remata y asegura el objetivo.',
    // win / weak
    win_balanced: 'Sin un punto muy dominante: gana por equilibrio y por jugar bien los objetivos.',
    win_burst: 'Ganan por explosión: buscan bajas rápidas (P{p}).',
    win_sustain: 'Ganan en peleas largas: aguantan más que el rival (P{p}).',
    win_cc: 'Ganan encadenando control (P{p}).',
    win_mobility: 'Ganan entrando y saliendo antes de que respondan (P{p}).',
    win_secure: 'Ganan asegurando objetivos y remates (P{p}).',
    weak_burst: 'Poco daño explosivo (P{p}): les costará eliminar rápido.',
    weak_sustain: 'Aguantan poco (P{p}): no alarguen las peleas.',
    weak_cc: 'Poco control (P{p}): les costará detener a un rival que escapa o entra.',
    weak_mobility: 'Poca movilidad (P{p}): no se dejen rodear.',
    weak_secure: 'Poco aseguramiento (P{p}): cuiden el último golpe del objetivo.',
    weak_damage: 'Todo el daño es de un tipo: el rival puede apilar una sola defensa.',
  },
  threat: '{name}',
  top: {
    lead: 'Con quién aguantar el top tú solo. Es una heurística a partir de estrellas de línea de Game8, estadísticas oficiales y mecánicas de unite-db: no está validada con resultados, porque ningún dato público dice en qué línea jugó cada Pokémon.',
    profiles: { hold: 'Defender y no morir', pressure: 'Ganar la línea' },
    parts: {
      line: 'Línea (Game8)',
      survive: 'Aguante propio',
      escape: 'Escape',
      disrupt: 'Control',
      early: 'Inicio',
      threat: 'Daño',
    },
    use: 'Usar en mi equipo',
    late: 'Escala tarde',
    proShare: 'Pick pro {p}',
    proNone: 'Sin partidas pro suficientes',
    bestSet: 'Moveset para el puesto: {set}',
    jungle: 'Incluir junglas',
    note: 'Se prioriza a tanques y luchadores: un tirador solo es lo que las guías desaconsejan.',
  },
  clips: {
    title: 'Míralo en un torneo',
    lead: 'Jugadas reales de torneos de 2026, en las transmisiones oficiales. Míralas en cámara lenta.',
    more: 'Más jugadas',
    moments: 'Momentos de la jugada',
    kinds: {
      engage: 'Abre la pelea',
      front: 'Primera línea',
      damage: 'Daño',
      peel: 'Protege',
      secure: 'Asegura',
      lane: 'En línea',
      mistake: 'Error a evitar',
    },
    events: {
      worlds26: 'Mundial 2026',
      naic26: 'NAIC 2026',
      euic26: 'EUIC 2026',
      puacl26: 'PUACL 2026',
      laic26: 'LAIC 2026',
      regional26: 'Playoffs regionales 2026',
      latam26: 'Liga LATAM 2026',
      europe26: 'Liga Europa 2026',
    },
    eventsShort: {
      worlds26: 'Mundial',
      naic26: 'NAIC',
      euic26: 'EUIC',
      puacl26: 'PUACL',
      laic26: 'LAIC',
      regional26: 'Regionales',
      latam26: 'LATAM',
      europe26: 'Europa',
    },
    stages: {
      final: 'final',
      semifinal: 'semifinal',
      quarterfinal: 'cuartos de final',
      top16: 'octavos de final',
      bracket: 'eliminatorias',
      group: 'fase de grupos',
      league: 'liga',
    },
    langs: {
      en: 'narración en inglés',
      es: 'narración en español',
      ja: 'narración en japonés',
      pt: 'narración en portugués',
    },
    colors: { purple: 'moradas', orange: 'naranjas' },
    game: 'partida {n}',
    find: 'Busca a {name} con las barras {color} ({team}).',
    medium:
      'El Pokémon se ve con claridad; el movimiento exacto se dedujo de la narración o del efecto.',
    replay: 'repetición',
    full: 'Ver la partida en YouTube',
    playLabel: 'Reproducir jugada de {name}: {what}',
    play: 'Seguir',
    pause: 'Pausa',
    loop: 'Repetir',
    speed: 'Velocidad',
    goTo: 'Ir a {t}: {what}',
    loading: 'Abriendo el video…',
    retrying: 'YouTube tarda. Abriéndolo otra vez…',
    retry: 'Reintentar',
    errors: {
      address:
        'YouTube no muestra esta transmisión si la página se abre con una dirección numérica. Ábrela con su nombre de dominio y se verá aquí.',
      blocked: 'YouTube no permite ver esta transmisión dentro de esta página.',
      gone: 'Este video ya no está en YouTube.',
      stuck: 'YouTube no respondió. Reintenta; si ves un botón dentro del video, púlsalo.',
    },
    watch: 'Ver jugada',
    hide: 'Ocultar jugada',
    privacy:
      'Al reproducir, tu navegador se conecta con YouTube. Antes no se carga nada de YouTube.',
    noneOf:
      'Aún no hay una jugada de torneo verificada de {name}. Así hace ese mismo trabajo {other}:',
    none: 'Aún no hay una jugada de torneo verificada de {name}.',
    patch:
      'Las jugadas son anteriores al parche del 12 de noviembre de 2026: fíjate en la idea, no en los números.',
    noLane: 'Sus jugadas verificadas son de teamfight: las transmisiones casi no enfocan el top.',
    short: 'En corto',
    readAll: 'Leer el plan completo',
    readSection: 'Leer los detalles ({n})',
  },
  guide: {
    title: 'Buzzwole: cómo sacarle provecho',
    intro:
      'Luchador cuerpo a cuerpo de agarre. No eres quien abre la pelea ni el tirador: entras en segundo lugar, agarras a una pieza importante y la mantienes en tu zona mientras tu equipo la mata.',
    legend:
      'Cada punto indica su origen: kit (texto de unite-db), guía (con fecha) o principio (mi razonamiento).',
    sections: {
      gauge: 'La barra de músculo',
      builds: 'Qué moveset elegir',
      before: 'Antes de la pelea',
      enterSuper: 'Cómo entrar con Superpower',
      enterLeech: 'Cómo entrar con Leech Life',
      fight: 'Tu rol en el teamfight',
      unite: 'El Unite',
      mistakes: 'Errores que te hacen perder',
      top: 'Buzzwole en el top',
      matchups: 'Contra quién',
    },
    short: {
      gauge: 'Llega con 6 cargas: con la barra llena, Superpower pega un 75 % más.',
      builds: 'Superpower para peleas en grupo; Leech Life para sujetar a un rival aislado.',
      before: 'Barra llena, Eject Button listo y un rival aislado ya elegido.',
      enterSuper: 'Por un lado y detrás de tu tanque: Superpower al objetivo y Smack Down a otro.',
      enterLeech: 'Levanta con Smack Down y agarra. Si tiene Eject Button, se suelta.',
      fight: 'Entras segundo: agarra a una pieza, mátenla juntos y pasa a la siguiente.',
      unite: 'Es para cerrar, no para abrir: va al rival con menos vida.',
      mistakes: 'Entrar primero, entrar solo o llegar con la barra vacía.',
      top: 'Aguanta hasta nivel 5. Si vienen dos, vuelve a tu meta.',
      matchups: 'No hay datos medidos: tómalo solo como punto de partida.',
    },
    items: {
      gauge: [
        {
          t: 'Máximo 6 cargas. Suben con los ataques básicos, Mega Punch, Lunge y Smack Down.',
          s: 'kit',
          q: 'muscle gauge increases',
        },
        {
          t: 'Tras 10 s fuera de combate pierdes 1 carga cada 5 s: cárgala poco antes de pelear.',
          s: 'kit',
          q: 'when Buzzwole has been out of combat for 10s, muscle gauge depletes by 1 increment every 5s',
        },
        {
          t: 'Superpower, Leech Life y Fell Stinger gastan toda la barra. Superpower y Fell Stinger suben un 12,5 % por carga: con 6 cargas, un 75 % más.',
          s: 'kit',
          q: 'at a rate of 12.5% per increment',
        },
        {
          t: 'Leech Life empieza con 4 golpes y suma 1 por cada 2 cargas; el primer golpe sube un 1,5 % por carga.',
          s: 'kit',
          q: 'Number of hits starts at 4 and increases by 1 per 2 increments',
        },
        {
          t: 'Superpower + (nivel 11) recorta 3 s de enfriamiento al llegar a la barra máxima.',
          s: 'kit',
          q: "Reduces the cooldown of this move by 3s when the user's muscle gauge reaches maximum",
        },
        {
          t: 'Smack Down + (nivel 13) da 2 cargas por cada rival golpeado por el estrellado.',
          s: 'kit',
          q: 'muscle gauge will now increase by 2 increments for each enemy player hit from the slam',
        },
      ],
      builds: [
        {
          t: 'Smack Down + Superpower (unite-db: Super Smack): agarre, área y golpe contundente. Objetos: Attack Weight, Weakness Policy, Focus Band; Eject Button.',
          s: 'guide',
        },
        {
          t: 'Lunge + Superpower (Super Lunge): más aguante en intercambios. Lunge baja el Ataque rival un 30 % y lo ralentiza.',
          s: 'kit',
          q: 'decreasing their Attack by 30% for 2.5s and slowing them by 30% for 1s',
        },
        {
          t: 'Smack Down + Leech Life (Smack Life): mantiene a un solo rival y te cura. Objetos: Accel Bracer, Attack Weight, Focus Band; Eject Button.',
          s: 'guide',
        },
        {
          t: 'Las guías discrepan: hotspawn (28 feb 2026) dice que Leech Life es el más elegido; unite-guide.com (sin mantenimiento, sin fecha) prefiere Superpower. Pruébalos con tu equipo.',
          s: 'guide',
        },
      ],
      before: [
        {
          t: 'Llega con la barra llena: pega a un salvaje o a la primera línea en los 10 s anteriores.',
          s: 'principle',
        },
        {
          t: 'Ten el Eject Button listo: el alcance de Buzzwole es corto y te sirve para acercarte o salir.',
          s: 'guide',
        },
        {
          t: 'No seas el primero en entrar: deja que tu iniciador gaste o force el control rival.',
          s: 'principle',
        },
        {
          t: 'Elige una pieza: un rival aislado, sin limpieza y sin Eject Button.',
          s: 'principle',
        },
      ],
      enterSuper: [
        {
          t: 'Acércate por un lado, detrás de tu tanque, y pega un básico a quien tengas delante para subir carga.',
          s: 'principle',
        },
        {
          t: 'Superpower hacia el objetivo: eres imparable durante el movimiento, así que el control rival no te corta la entrada.',
          s: 'kit',
          q: 'Buzzwole is unstoppable during this move',
        },
        {
          t: 'Si agarras a alguien, ganas un escudo de 2 s y el golpe daña también a quien esté alrededor.',
          s: 'kit',
          q: 'Buzzwole receives a shield that lasts for 2s',
        },
        {
          t: 'Con Smack Down, levanta a otro rival y vuelve a activarlo para teletransportarte a él y estamparlo.',
          s: 'kit',
          q: 'buzzwole can activate this move again to teleport to the target and slam them into the ground',
        },
        {
          t: 'Remata con 2–3 básicos (el tercero es potenciado, cura y da cargas) y, si la barra llegó al máximo, repite Superpower.',
          s: 'principle',
        },
        {
          t: 'Combo de una guía sin mantenimiento (pruébalo en práctica): Superpower con barra llena → Smack Down → básico → segundo Smack Down → básico hasta recargar.',
          s: 'guide',
        },
      ],
      enterLeech: [
        {
          t: 'Leech Life agarra al rival en la dirección designada y eres imparable mientras dura, pero tienes que apuntarlo y acertar.',
          s: 'kit',
          q: 'Grab and restrain an enemy in the designated direction, becoming unstoppable',
        },
        {
          t: 'Levanta primero con Smack Down, para que tengas tiempo de agarrarlo.',
          s: 'principle',
        },
        {
          t: 'Se corta si te quedas sin poder actuar o si el rival usa Eject Button: mira sus objetos antes.',
          s: 'kit',
          q: 'This move ends if Buzzwole becomes unable to act for any reason or if the restrained enemy escapes by using an Eject Button',
        },
        {
          t: 'Es mejor contra un rival aislado que contra un grupo: mientras sujetas a uno, el resto te golpea.',
          s: 'principle',
        },
      ],
      fight: [
        {
          t: 'Eres el segundo en entrar. Tu función es apartar a una pieza de la pelea: un tirador sin escape o quien más daño haga.',
          s: 'principle',
        },
        {
          t: 'Cuando elimines o asistas, ganas velocidad de movimiento y de ataque durante 3 s: úsalos para pasar al siguiente objetivo, no para perseguir lejos.',
          s: 'kit',
          q: 'movement speed is increased by 100% and basic attack speed increased by 50% for 3s',
        },
        {
          t: 'Si tu equipo ya tiene un iniciador y un protector, tú te quedas con la pieza aislada; si no, no abras tú: defiende tu meta.',
          s: 'principle',
        },
        {
          t: 'No te adelantes a tu línea para buscar un agarre: sin tu equipo, es un 1 contra 4.',
          s: 'principle',
        },
      ],
      unite: [
        {
          t: 'Ultra Swole Slam (nivel 9) golpea el área y después va al rival con menor porcentaje de vida de los que golpeó, con daño extra según la vida que le falte. Eres imparable.',
          s: 'kit',
          q: 'the user targets the enemy with the lowest percentage of HP remaining among those hit',
        },
        {
          t: 'Úsalo para cerrar, cuando varios estén ya con poca vida. No lo gastes para abrir.',
          s: 'principle',
        },
        {
          t: 'Contra salvajes no hace el daño extra por vida faltante, así que no cuentes con él para rematar un Regi ni el objetivo final.',
          s: 'kit',
          q: 'Missing HP damage is not dealt',
        },
      ],
      mistakes: [
        {
          t: 'Gastar la barra sin carga: pierdes hasta un 75 % del daño de Superpower.',
          s: 'principle',
        },
        {
          t: 'Dejar pasar más de 10 s sin golpear y llegar a la pelea con la barra vacía.',
          s: 'kit',
          q: 'when Buzzwole has been out of combat for 10s, muscle gauge depletes',
        },
        {
          t: 'Entrar antes que tu iniciador, o perseguir fuera de tu línea: el alcance es corto.',
          s: 'guide',
        },
        {
          t: 'Usar Leech Life sobre alguien con Eject Button o con quien te puede cortar.',
          s: 'kit',
          q: 'escapes by using an Eject Button',
        },
      ],
      top: [
        {
          t: 'Aguanta los intercambios: los básicos potenciados (cada tercero) curan y cargan la barra. Al principio usa Mega Punch y Fell Stinger.',
          s: 'kit',
          q: "restoring Buzzwole's HP and increasing muscle gauge by 1 increment",
        },
        {
          t: 'En nivel 5 eliges Superpower o Leech Life y en nivel 7 Smack Down o Lunge (niveles de unite-db). Hasta entonces no busques bajas: farmea y mantén la línea.',
          s: 'principle',
        },
        {
          t: 'Contra alguien que te gana el intercambio, Lunge le baja el Ataque un 30 % durante 2,5 s: es tu mejor herramienta para aguantar.',
          s: 'kit',
          q: 'decreasing their Attack by 30% for 2.5s',
        },
        {
          t: 'Si te atacan dos a la vez, retrocede hacia tu meta: no tienes escape propio salvo el Eject Button.',
          s: 'principle',
        },
      ],
      matchups: [
        {
          t: 'Una guía sin mantenimiento (fecha desconocida) lo pone bien contra Metagross, Mimikyu, Blaziken, Blastoise, Tyranitar, Garchomp y Urshifu.',
          s: 'guide',
        },
        {
          t: 'Y mal contra Sylveon, Delphox, Cramorant, Chandelure, Clefable y Cinderace. La nota oficial coincide en Cinderace por su alcance.',
          s: 'guide',
        },
        {
          t: 'Tómalo como punto de partida: no hay datos públicos que midan estos emparejamientos con la versión actual.',
          s: 'principle',
        },
      ],
    },
    sourcesTitle: 'Fuentes de esta guía',
    sources: [
      'Texto de movimientos y builds: unite-db (datos al 28 nov 2026).',
      'Guía de Buzzwole: unite-guide.com (sin mantenimiento, sin fecha) y hotspawn.com (28 feb 2026).',
      'Nota oficial del lanzamiento: unite.pokemon.com (sin fecha visible).',
    ],
  },
};

export default coachEs;
export type CoachMessages = typeof coachEs;
