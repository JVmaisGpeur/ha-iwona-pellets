/* Iwona Pellets stove card - built only from the entities the integration already
 * exposes (no extra register reads). Type: custom:iwona-stove-card
 * Entities are discovered automatically from the integration; override with
 *   entities: { room_temperature: sensor.xxx, ... }  (keys = translation keys). */
const TXT = {
  fr: { stop: "Arrêt", room: "Ambiance", target: "Consigne salon", rooms: "Pièces", avg: "moy.", jacket: "selon l'habillage", air: "Air frais", boiler: "Habillage", exhaust: "Fumées",
        blow: "Soufflage Air Chaud", extract: "Extraction", start: "Marche/Arrêt",
        hours: "h de marche", ignitions: "allumages", fault: "Défaut", clear: "Effacer le défaut", askOn: "Voulez-vous mettre le poêle en marche ?", askOff: "Voulez-vous arrêter le poêle ?", yes: "OUI", no: "NON", prog: "Programme", fuel: "Combustible",
        none: "Poêle introuvable" },
  en: { stop: "Stopped", room: "Room", target: "Living room setpoint", rooms: "Rooms", avg: "avg.", jacket: "from the boiler jacket", air: "Fresh air", boiler: "Boiler", exhaust: "Exhaust",
        blow: "Blower", extract: "Extractor", start: "Start/Stop",
        hours: "h running", ignitions: "ignitions", fault: "Fault", clear: "Clear fault", askOn: "Start the stove?", askOff: "Stop the stove?", yes: "YES", no: "NO", prog: "Program", fuel: "Fuel",
        none: "Stove not found" },
  de: { stop: "Aus", room: "Raum", target: "Soll Wohnzimmer", rooms: "Räume", avg: "Mittel", jacket: "nach Kesseltemperatur", air: "Frischluft", boiler: "Kessel", exhaust: "Abgas", blow: "Gebläse", extract: "Abzug", start: "Start/Stopp", hours: "h Betrieb", ignitions: "Zündungen", fault: "Störung", clear: "Störung quittieren", askOn: "Ofen starten?", askOff: "Ofen stoppen?", yes: "JA", no: "NEIN", prog: "Programm", fuel: "Brennstoff", none: "Ofen nicht gefunden" },
  es: { stop: "Parada", room: "Ambiente", target: "Consigna salón", rooms: "Estancias", avg: "media", jacket: "según la caldera", air: "Aire fresco", boiler: "Caldera", exhaust: "Humos", blow: "Soplado", extract: "Extracción", start: "Marcha/Paro", hours: "h de uso", ignitions: "encendidos", fault: "Fallo", clear: "Borrar el fallo", askOn: "¿Encender la estufa?", askOff: "¿Apagar la estufa?", yes: "SÍ", no: "NO", prog: "Programa", fuel: "Combustible", none: "Estufa no encontrada" },
  it: { stop: "Spento", room: "Ambiente", target: "Impostata soggiorno", rooms: "Stanze", avg: "media", jacket: "secondo la caldaia", air: "Aria fresca", boiler: "Caldaia", exhaust: "Fumi", blow: "Insufflaggio", extract: "Estrazione", start: "Avvio/Arresto", hours: "h di funzionamento", ignitions: "accensioni", fault: "Guasto", clear: "Cancella il guasto", askOn: "Avviare la stufa?", askOff: "Spegnere la stufa?", yes: "SÌ", no: "NO", prog: "Programma", fuel: "Combustibile", none: "Stufa non trovata" },
  nl: { stop: "Gestopt", room: "Kamer", target: "Gewenst woonkamer", rooms: "Ruimtes", avg: "gem.", jacket: "volgens de ketel", air: "Verse lucht", boiler: "Ketel", exhaust: "Rookgas", blow: "Blazer", extract: "Afzuiging", start: "Start/Stop", hours: "u in bedrijf", ignitions: "ontstekingen", fault: "Storing", clear: "Storing wissen", askOn: "Kachel starten?", askOff: "Kachel stoppen?", yes: "JA", no: "NEE", prog: "Programma", fuel: "Brandstof", none: "Kachel niet gevonden" },
  pl: { stop: "Zatrzymany", room: "Pokój", target: "Zadana salon", rooms: "Pomieszczenia", avg: "śr.", jacket: "wg temperatury kotła", air: "Świeże powietrze", boiler: "Kocioł", exhaust: "Spaliny", blow: "Nadmuch", extract: "Wyciąg", start: "Start/Stop", hours: "h pracy", ignitions: "zapłonów", fault: "Usterka", clear: "Skasuj usterkę", askOn: "Uruchomić piec?", askOff: "Zatrzymać piec?", yes: "TAK", no: "NIE", prog: "Program", fuel: "Paliwo", none: "Nie znaleziono pieca" },
};
const ERRS = { fr: { boiler_sensor: "Sonde chaudière", feeder_sensor: "Sonde vis", exhaust_sensor: "Sonde fumées", stb_protection: "Protection STB",
  safety_input: "Entrée de sécurité", capacitive_unjamming: "Débourrage en cours", capacitive_critical: "Capteur capacitif (critique)", boiler_overheat: "Surchauffe chaudière",
  feeder_ignition: "Allumage vis", feeder_ignition_detected: "Allumage vis détecté", no_pellets: "Plus de pellets", no_wood: "Plus de bois", flame_vanished: "Flamme éteinte",
  buffer_sensor: "Sonde ballon", buffer_overheat: "Surchauffe ballon", fan_jammed: "Ventilateur bloqué", too_much_wood: "Trop de bois" },
  en: { boiler_sensor: "Boiler sensor", feeder_sensor: "Feeder sensor", exhaust_sensor: "Exhaust sensor", stb_protection: "STB protection", safety_input: "Safety input", capacitive_unjamming: "Unjamming in progress", capacitive_critical: "Capacitive sensor (critical)", boiler_overheat: "Boiler overheat", feeder_ignition: "Feeder ignition", feeder_ignition_detected: "Feeder ignition detected", no_pellets: "No pellets", no_wood: "No wood", flame_vanished: "Flame vanished", buffer_sensor: "Buffer sensor", buffer_overheat: "Buffer overheat", fan_jammed: "Fan jammed", too_much_wood: "Too much wood" },
  de: { boiler_sensor: "Kesselfühler", feeder_sensor: "Förderfühler", exhaust_sensor: "Abgasfühler", stb_protection: "STB-Schutz", safety_input: "Sicherheitseingang", capacitive_unjamming: "Entstopfen läuft", capacitive_critical: "Kapazitiver Sensor (kritisch)", boiler_overheat: "Kesselüberhitzung", feeder_ignition: "Zündung Förderschnecke", feeder_ignition_detected: "Zündung Förderschnecke erkannt", no_pellets: "Keine Pellets", no_wood: "Kein Holz", flame_vanished: "Flamme erloschen", buffer_sensor: "Pufferfühler", buffer_overheat: "Pufferüberhitzung", fan_jammed: "Lüfter blockiert", too_much_wood: "Zu viel Holz" },
  es: { boiler_sensor: "Sonda de caldera", feeder_sensor: "Sonda del alimentador", exhaust_sensor: "Sonda de humos", stb_protection: "Protección STB", safety_input: "Entrada de seguridad", capacitive_unjamming: "Desatasco en curso", capacitive_critical: "Sensor capacitivo (crítico)", boiler_overheat: "Sobrecalentamiento de la caldera", feeder_ignition: "Encendido del alimentador", feeder_ignition_detected: "Encendido del alimentador detectado", no_pellets: "Sin pellets", no_wood: "Sin leña", flame_vanished: "Llama apagada", buffer_sensor: "Sonda del depósito", buffer_overheat: "Sobrecalentamiento del depósito", fan_jammed: "Ventilador bloqueado", too_much_wood: "Demasiada leña" },
  it: { boiler_sensor: "Sonda caldaia", feeder_sensor: "Sonda alimentatore", exhaust_sensor: "Sonda fumi", stb_protection: "Protezione STB", safety_input: "Ingresso di sicurezza", capacitive_unjamming: "Sblocco in corso", capacitive_critical: "Sensore capacitivo (critico)", boiler_overheat: "Surriscaldamento caldaia", feeder_ignition: "Accensione alimentatore", feeder_ignition_detected: "Accensione alimentatore rilevata", no_pellets: "Pellet esaurito", no_wood: "Legna esaurita", flame_vanished: "Fiamma spenta", buffer_sensor: "Sonda puffer", buffer_overheat: "Surriscaldamento puffer", fan_jammed: "Ventilatore bloccato", too_much_wood: "Troppa legna" },
  nl: { boiler_sensor: "Ketelsensor", feeder_sensor: "Toevoersensor", exhaust_sensor: "Rookgassensor", stb_protection: "STB-beveiliging", safety_input: "Veiligheidsingang", capacitive_unjamming: "Ontstoppen bezig", capacitive_critical: "Capacitieve sensor (kritiek)", boiler_overheat: "Oververhitting ketel", feeder_ignition: "Ontsteking toevoer", feeder_ignition_detected: "Ontsteking toevoer gedetecteerd", no_pellets: "Geen pellets", no_wood: "Geen hout", flame_vanished: "Vlam gedoofd", buffer_sensor: "Buffersensor", buffer_overheat: "Oververhitting buffer", fan_jammed: "Ventilator geblokkeerd", too_much_wood: "Te veel hout" },
  pl: { boiler_sensor: "Czujnik kotła", feeder_sensor: "Czujnik podajnika", exhaust_sensor: "Czujnik spalin", stb_protection: "Zabezpieczenie STB", safety_input: "Wejście bezpieczeństwa", capacitive_unjamming: "Trwa odblokowywanie", capacitive_critical: "Czujnik pojemnościowy (krytyczny)", boiler_overheat: "Przegrzanie kotła", feeder_ignition: "Zapłon podajnika", feeder_ignition_detected: "Wykryto zapłon podajnika", no_pellets: "Brak pelletu", no_wood: "Brak drewna", flame_vanished: "Płomień zgasł", buffer_sensor: "Czujnik bufora", buffer_overheat: "Przegrzanie bufora", fan_jammed: "Wentylator zablokowany", too_much_wood: "Za dużo drewna" }
};
const LABELS = { fr: { pellet: "Pellet", wood: "Bois", wood_pellet: "Bois/Pellet", day: "Jour", night: "Nuit", off: "Off", prg1: "Prog 1", prg2: "Prog 2", prg3: "Prog 3" },
  de: { pellet: "Pellets", wood: "Holz", wood_pellet: "Holz/Pellets", day: "Tag", night: "Nacht", off: "Aus", prg1: "Prog 1", prg2: "Prog 2", prg3: "Prog 3" },
  es: { pellet: "Pellet", wood: "Leña", wood_pellet: "Leña/Pellet", day: "Día", night: "Noche", off: "Off", prg1: "Prog 1", prg2: "Prog 2", prg3: "Prog 3" },
  it: { pellet: "Pellet", wood: "Legna", wood_pellet: "Legna/Pellet", day: "Giorno", night: "Notte", off: "Off", prg1: "Prog 1", prg2: "Prog 2", prg3: "Prog 3" },
  nl: { pellet: "Pellets", wood: "Hout", wood_pellet: "Hout/Pellets", day: "Dag", night: "Nacht", off: "Uit", prg1: "Prog 1", prg2: "Prog 2", prg3: "Prog 3" },
  pl: { pellet: "Pellet", wood: "Drewno", wood_pellet: "Drewno/Pellet", day: "Dzień", night: "Noc", off: "Wył.", prg1: "Prog 1", prg2: "Prog 2", prg3: "Prog 3" },
  en: { pellet: "Pellet", wood: "Wood", wood_pellet: "Wood/Pellet", day: "Day", night: "Night", off: "Off", prg1: "Prog 1", prg2: "Prog 2", prg3: "Prog 3" }
};

const FIRE_FS = `precision highp float;
uniform vec2 R; uniform float T, K, W, S; uniform vec4 F[8]; uniform float FL;
const float A = 1.325;
float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
float fb(vec2 p){ float s = 0., a = .5; for(int i=0;i<4;i++){ s += a*ns(p); p = mat2(1.6,1.2,-1.2,1.6)*p + 7.3; a *= .5; } return s/.9375; }
vec3 lg(vec2 p, vec2 a, vec2 b, float r){ vec2 d = b-a, q = p-a; float L = length(d); d /= L;
  float s = dot(q,d), c = dot(q, vec2(-d.y,d.x)); float e = max(max(-s, s-L), 0.);
  float rr = r*(1.+.10*(ns(vec2(s*14.,a.x*40.))-.5)); return vec3(length(vec2(e*1.7,c)) - rr, c/rr, s); }
void wood(vec2 p, vec2 a, vec2 b, float r, float sd, float lit, inout vec3 col, inout float cov){
  vec3 l = lg(p,a,b,r); float m = smoothstep(.004,-.004,l.x); if(m <= 0.) return;
  float n = sqrt(max(0., 1.-l.y*l.y));
  float bark = fb(vec2(l.z*16.+sd, l.y*5.+sd)), gr = fb(vec2(l.z*70.+sd*3., l.y*9.));
  vec3 c = mix(vec3(.105,.070,.050), vec3(.32,.235,.17), bark*.75+gr*.3) * (.35+.65*n);
  c = mix(c, vec3(.045,.038,.035), smoothstep(.25,.75,fb(vec2(l.z*9.-sd,l.y*2.+sd)))*min(1.,K*2.2));
  c = mix(c, vec3(.40,.37,.35), smoothstep(.55,.8,gr)*smoothstep(.1,.9,l.y)*.45*min(1.,K*2.));
  vec3 o = c*(.62*(1.-.5*K) + lit*vec3(2.3,1.15,.52)*(.55+.55*max(0.,-l.y*.4+n*.6)));
  float ck = 1.-abs(2.*fb(vec2(l.z*22.+sd*5., l.y*3.2-sd))-1.); ck = smoothstep(.80,.97,ck);
  float gl = ck*(.5+.5*ns(vec2(l.z*9.+sd, T*.55))) + .55*smoothstep(.25,-1.,l.y)*fb(vec2(l.z*13., T*.25+sd));
  o += vec3(1.25,.30,.045)*gl*smoothstep(.02,.45,K)*1.15;
  col = mix(col, o, m); cov = max(cov, m); }
void main(){
  vec2 u = gl_FragCoord.xy/R, p = vec2(u.x*A, u.y);
  float fl = FL, lit = K*fl, on = smoothstep(0.,.12,F[0].w);
  float rib = .86+.14*sin(u.x*6.2832*46.);
  float side = smoothstep(.0,.05,u.x-.085)*smoothstep(.0,.05,.915-u.x);
  vec3 wall = vec3(.235,.205,.180)*mix(.62, rib, side)*(.9+.2*ns(p*vec2(30.,24.)));
  vec2 q = (p-vec2(.5*A,.30))*vec2(1.05,1.25);
  float g = exp(-dot(q,q)*5.5), g2 = exp(-dot(q,q)*1.5);
  vec3 col = wall*(.34*(1.-.5*K) + lit*(g*vec3(2.3,1.12,.50)+g2*vec3(.72,.33,.14)));
  col *= 1.-.45*smoothstep(.45,.95,u.y)*(1.-.4*K);
  float bw = mix(.035,.062,smoothstep(.13,.44,u.y)); float bx = abs(u.x-.492)-bw;
  float pot = smoothstep(.004,-.004,bx)*smoothstep(.446,.440,u.y)*step(.13,u.y)*step(.5,W);
  col = mix(col, vec3(.035,.033,.033)+lit*vec3(.20,.085,.03)*smoothstep(-.02,0.,bx)+vec3(.07)*smoothstep(.425,.44,u.y), pot);
  float tray = smoothstep(.096,.088,abs(u.x-.5)+(.165-u.y)*.25)*smoothstep(.170,.164,u.y)*step(.126,u.y)*step(W,.5);
  col = mix(col, vec3(.040,.037,.036)+lit*vec3(.13,.055,.02)+vec3(.06)*smoothstep(.154,.164,u.y), tray);
  float cov = 0.;
  if(W > .5){
    wood(p, vec2(.30,.345), vec2(.66,.300), .046, 1.7, lit, col, cov);
    wood(p, vec2(.70,.285), vec2(1.06,.365), .043, 4.1, lit, col, cov);
  }
  float sp = mix(1.,.55,S), v = 0.;
  vec2 wv = vec2(fb(vec2(p.x*4.2, p.y*3.0 - T*sp*.85)), fb(vec2(p.x*4.2+9.1, p.y*3.0 - T*sp*.85)+4.7)) - .5;
  vec2 pw = p + wv*vec2(.17,.10)*mix(1.,.6,S)*smoothstep(.0,.35,p.y-.20);
  float n1 = fb(vec2(pw.x*6.5, pw.y*3.1 - T*sp*1.25)), n2 = fb(vec2(pw.x*14.+2.3, pw.y*6.2 - T*sp*2.1));
  float n = n1*.68 + n2*.32, str = 1.-abs(2.*n1-1.);
  for(int i=0;i<8;i++){
    vec4 f = F[i]; if(f.w < .01) continue;
    float y = (p.y-f.y)/f.w, x = (pw.x - f.x*A)/f.z;
    if(y < -.5 || y > 1.6) continue;
    float yu = max(y,0.); if(W < .5 && p.y < .150) continue;
    float d = length(vec2(x*(.62+.95*yu)*(W < .5 ? 1.+.75*smoothstep(.22,0.,y) : 1.), min(y,0.)*2.6));
    float e = 1.15 - d - yu*.62 - (1.-n)*yu*mix(1.55,1.10,S) + (n-.5)*.55;
    v += pow(max(e,0.),1.35);
  }
  v = 1.32*(1.-exp(-v*1.05));
  float heat = v*(.72+.45*n2)*(.80+.35*str);
  float a = smoothstep(.01,.40,heat);
  float q1 = clamp(heat*1.28,0.,1.45);
  vec3 fire = vec3(1.62*q1, .86*q1*q1*(.66+.34*q1), .17*pow(q1,4.));
  fire *= 1.+.25*(n2-.5);
  col = col*(1.-.80*a) + fire*mix(.95,1.12,K);
  if(W > .5){ float c2 = 0.;
    wood(p, vec2(.205,.196), vec2(.60,.214), .056, 9.3, lit, col, c2);
    wood(p, vec2(.735,.214), vec2(1.125,.192), .053, 6.2, lit, col, c2);
    wood(p, vec2(.50,.262), vec2(.86,.222), .041, 2.9, lit, col, c2);
    float y = (p.y-.205);
    float tf = smoothstep(.30,.62,n2*str*1.30-max(0.,y)*mix(2.6,2.2,K))*smoothstep(-.02,.03,y)*smoothstep(.12,.25,u.x)*smoothstep(.88,.75,u.x)*K*on;
    col = col*(1.-.45*tf)+vec3(1.1,.48,.10)*tf*.9;
  } else {
    float eb = smoothstep(.088,.060,abs(u.x-.5))*smoothstep(.146,.162,u.y)*smoothstep(.184,.166,u.y);
    col += vec3(1.4,.42,.07)*eb*(.35+.9*fb(vec2(p.x*60.,T*.8)))*smoothstep(0.,.15,K)*on;
  }
  for(int i=0;i<5;i++){ float fi = float(i), ph = fract(T*(.16+.05*fi)+fi*.37), id = floor(T*(.16+.05*fi)+fi*.37);
    vec2 c = vec2((.33+.34*h2(vec2(fi,id)))*A + .05*sin(ph*9.+fi*2.), .30+ph*.62*(.5+.5*K));
    col += vec3(1.3,.62,.18)*smoothstep(.0055,.0,length(p-c))*(1.-ph)*step(.35,K)*on*(1.-S*.6); }
  float fo = smoothstep(.134,.126,u.y);
  vec3 pan = vec3(.022) + vec3(.030)*smoothstep(.100,.126,u.y) + lit*vec3(.16,.06,.02)*exp(-pow((u.x-.5)*3.2,2.))*smoothstep(.0,.13,u.y);
  float leg = smoothstep(.030,.024,abs(u.x-.262+(.126-u.y)*.28))+smoothstep(.030,.024,abs(u.x-.742-(.126-u.y)*.28));
  pan = mix(pan, vec3(.008), clamp(leg,0.,1.)*step(u.y,.088));
  col = mix(col, pan, fo);
  float inx = smoothstep(.108,.110,u.x)*smoothstep(.884,.882,u.x);
  float bar = 0., py = u.y;
  bar = max(bar, smoothstep(.0085,.0060,abs(py-.268))); bar = max(bar, smoothstep(.0085,.0060,abs(py-.213))); bar = max(bar, smoothstep(.0085,.0060,abs(py-.150)));
  float pst = max(max(smoothstep(.0085,.0065,abs(u.x-.1175)), smoothstep(.0085,.0065,abs(u.x-.394))), max(smoothstep(.0085,.0065,abs(u.x-.608)), smoothstep(.0085,.0065,abs(u.x-.8735))));
  pst *= smoothstep(.126,.130,py)*smoothstep(.286,.282,py);
  float m = max(bar*inx, pst);
  vec3 met = vec3(.30,.29,.28)*(.55+.9*smoothstep(-.006,.006,max(py-.268,max(-abs(py-.213),-abs(py-.150))))) + lit*vec3(.42,.20,.085)*exp(-pow((u.x-.5)*2.2,2.));
  col = mix(col, met, m);
  vec2 o = max(vec2(.050-u.x, .0), vec2(u.x-.950, u.y-.935)); float ed = max(o.x,o.y);
  float br = smoothstep(-.004,.004,ed);
  vec3 bd = vec3(.060,.064,.066)*(1.1-.5*(1.-u.y)) + lit*vec3(.075,.032,.012);
  col = mix(col, bd, br*.93);
  col += vec3(.030,.034,.037)*smoothstep(.35,.0,abs(u.x*.9+u.y*.45-.42))*(1.-.6*K);
  col = 1.-exp(-col*1.35);
  gl_FragColor = vec4(pow(col, vec3(.88)), 1.);
}`;

/* Fire drawn by the graphics chip on the exact place of the glass (positions measured on stove.jpg).
 * heat = light and embers (0..1), flame = height of the flames (0..1), wood = logs, else the pellet burner. */
const FIRE_STYLE = 0; // 0 = lively, 1 = calm
class IwonaFire {
  constructor(canvas) {
    this.c = canvas; this.soft = FIRE_STYLE; this.t = 20 + Math.random() * 50; this.scale = 1; this.width = 300;
    this.to = { heat: 0, flame: 0, wood: true }; this.heat = this.flame = null; this.visible = true;
    this.still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    this._tick = (ts) => this._frame(ts);
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.gl = null; this.stop(); });
    canvas.addEventListener("webglcontextrestored", () => { this._init(); this.play(); });
    this._init();
  }
  _init() {
    const gl = this.c.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
    if (!gl) return;
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, "attribute vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }"], [gl.FRAGMENT_SHADER, FIRE_FS]]) {
      const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(p, sh);
    }
    gl.bindAttribLocation(p, 0, "a"); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return; // the plain glow of the style sheet stays
    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.u = {}; for (const n of ["R", "T", "K", "W", "S", "F", "FL"]) this.u[n] = gl.getUniformLocation(p, n);
    this.gl = gl;
  }
  get ready() { return !!this.gl; }
  set(heat, flame, wood) {
    const o = this.to; if (o.heat === heat && o.flame === flame && o.wood === wood && this.heat != null) return;
    this.to = { heat, flame, wood };
    if (this.heat == null || this.still) { this.heat = heat; this.flame = flame; }
    this.play();
  }
  size(w) { if (w > 0) { this.width = w; this._size(); this.draw(0); this.play(); } }
  _size() {
    const w = Math.round(Math.max(150, Math.min(560, this.width * Math.min(2, window.devicePixelRatio || 1)) * this.scale)), h = Math.round(w / 1.325);
    if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; }
  }
  show(v) { this.visible = v; v ? this.play() : this.stop(); }
  play() {
    if (this._raf || !this.gl || this.heat == null) return;
    if (this.still) { this.draw(0); return; }
    if (!this.visible || document.hidden) return;
    this._last = 0; this._slow = [0, 0]; this._raf = requestAnimationFrame(this._tick);
  }
  stop() { cancelAnimationFrame(this._raf); this._raf = 0; }
  dispose() { this.stop(); const gl = this.gl; this.gl = null; gl?.getExtension("WEBGL_lose_context")?.loseContext(); }
  _frame(ts) {
    this._raf = 0; if (!this.gl) return;
    const ms = this._last ? ts - this._last : 33;
    if (ms >= 30) { // about 30 pictures a second are enough
      this._last = ts; this.draw(Math.min(ms, 100) / 1000);
      if (ms < 500) { this._slow[0] += ms; this._slow[1]++; }
      if (this._slow[1] >= 30) { // weak wall panels: a smaller picture, then a fixed one
        const avg = this._slow[0] / this._slow[1]; this._slow = [0, 0];
        if (avg > 60 && this.scale > 0.35) { this.scale *= 0.7; this._size(); }
        else if (avg > 120) { this.still = true; this.heat = this.to.heat; this.flame = this.to.flame; this.draw(0); return; }
      }
    }
    if (this.heat < 0.004 && this.to.heat < 0.004 && this.flame < 0.004 && this.to.flame < 0.004) return; // cold stove: nothing moves
    this._raf = requestAnimationFrame(this._tick);
  }
  /* Tongues of fire: place, base, width, height; the height follows the flames asked for and breathes */
  tongues() {
    const t = this.t * (this.soft ? 0.6 : 1), k = this.flame;
    const n = (s, f) => 0.5 + 0.25 * Math.sin(t * f + s * 5.1) + 0.25 * Math.sin(t * f * 1.73 + s * 2.3);
    const L = this.to.wood
      ? [[0.5, 0.27, 0.135, 0.56, 0], [0.37, 0.26, 0.125, 0.47, 0.05], [0.635, 0.27, 0.13, 0.5, 0.03], [0.255, 0.245, 0.1, 0.31, 0.22], [0.75, 0.255, 0.1, 0.34, 0.2], [0.44, 0.24, 0.1, 0.36, 0.1], [0.57, 0.24, 0.1, 0.38, 0.12]]
      : [[0.5, 0.175, 0.115, 0.52, 0], [0.47, 0.17, 0.08, 0.37, 0.08], [0.53, 0.17, 0.08, 0.4, 0.08]];
    const out = new Float32Array(32);
    L.forEach(([x, b, w, h, th], i) => {
      const on = Math.min(1, Math.max(0, (k - th) / 0.15));
      const H = h * (0.3 + 1.15 * k) * (0.72 + 0.5 * n(i + 1, 1.1 + 0.17 * i)) * on;
      out.set([x + 0.018 * (n(i + 9, 0.7) - 0.5), b, w * (0.75 + 0.35 * k) * (0.85 + 0.3 * n(i + 20, 0.9)), H], i * 4);
    });
    return out;
  }
  draw(dt) {
    const gl = this.gl; if (!gl || this.heat == null) return;
    const step = Math.min(1, dt * 0.9), v = this.soft ? 0.5 : 1;
    this.t += dt; this.heat += (this.to.heat - this.heat) * step; this.flame += (this.to.flame - this.flame) * step;
    const { width: w, height: h } = this.c, t = this.t;
    gl.viewport(0, 0, w, h);
    gl.uniform2f(this.u.R, w, h); gl.uniform1f(this.u.T, t); gl.uniform1f(this.u.K, this.heat);
    gl.uniform1f(this.u.W, this.to.wood ? 1 : 0); gl.uniform1f(this.u.S, this.soft);
    gl.uniform1f(this.u.FL, 0.9 + v * (0.07 * Math.sin(t * 7.3) + 0.05 * Math.sin(t * 12.7 + 1) + 0.05 * Math.sin(t * 3.1)));
    gl.uniform4fv(this.u.F, this.tongues());
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

class IwonaStoveCard extends HTMLElement {
  setConfig(config) { this._config = config || {}; if (this._root) this._render(); }
  getCardSize() { return 6; }
  static getStubConfig() { return {}; }

  set hass(hass) {
    this._hass = hass;
    if (!this._root) {
      this._root = this.attachShadow({ mode: "open" });
      this._build();
    }
    this._render();
  }

  _t(k) { const l = (this._hass.language || "en").slice(0, 2); return (TXT[l] || TXT.en)[k]; }

  _map() {
    const cfg = this._config.entities || {};
    const found = {};
    const reg = this._hass.entities || {};
    for (const [id, e] of Object.entries(reg)) {
      if (e.platform === "iwona_pellets" && e.translation_key) {
        const dom = id.split(".")[0];
        found[`${dom}:${e.translation_key}`] = id;
      }
    }
    return (dom, key) => cfg[key] || found[`${dom}:${key}`];
  }

  _st(id) { return id ? this._hass.states[id] : undefined; }
  _num(id) { const s = this._st(id); const v = s ? parseFloat(s.state) : NaN; return isNaN(v) ? null : v; }
  _call(domain, service, id, data = {}) { if (id) this._hass.callService(domain, service, { entity_id: id, ...data }); }

  _build() {
    this._root.innerHTML = `
<style>
:host { display:block; }
ha-card { background:#222; color:#f4efe9; border-radius: 24px; padding:18px; overflow:hidden; --accent:#ff7a3c; font-family: var(--paper-font-body1_-_font-family, system-ui, sans-serif); }
.state { font-size:calc(2.9*var(--u)); line-height:1.15; font-weight:600; letter-spacing:.02em; display:flex; align-items:center; gap:8px; }
.dot { width:10px; height:10px; border-radius:50%; background:#777; box-shadow:0 0 0 0 transparent; }
.on .dot { background: var(--accent); animation: pulse 2s infinite; }
.badge { font-size:calc(2.4*var(--u)); padding:3px 10px; border-radius:99px; background:#d33; display:none; }
.fault .badge { display:block; }
.photo { position:relative; margin:-18px; aspect-ratio: 1320 / 2573; overflow:hidden; --u:4px;
  background: var(--img) center / 100% 100% no-repeat; color:#2b2926; }
.abs { position:absolute; left:10%; right:10%; }
.top { top:22.6%; display:flex; justify-content:space-between; align-items:center; }
.state { font-size:calc(3.4*var(--u)); font-weight:600; display:flex; align-items:center; gap:calc(1.5*var(--u)); }
.dot { width:calc(2.4*var(--u)); height:calc(2.4*var(--u)); border-radius:50%; background:#777; }
.on .dot { background: var(--accent); animation: pulse 2s infinite; }
.info { top:27%; display:flex; justify-content:space-between; align-items:flex-start; }
.col { display:flex; flex-direction:column; gap:calc(2.6*var(--u)); width:calc(27*var(--u)); }
.col.r { align-items:flex-end; text-align:right; }
.metric .v { font-size:calc(5.6*var(--u)); font-weight:300; line-height:1; }
.metric .l { font-size:calc(2.2*var(--u)); opacity:.7; text-transform:uppercase; letter-spacing:.06em; margin-top:calc(0.6*var(--u)); }
.mid { text-align:center; }
.mid .big { font-size:calc(11*var(--u)); font-weight:200; line-height:1; }
.fan { display:flex; align-items:center; gap:calc(1.6*var(--u)); }
.col.r .fan { flex-direction:row-reverse; }
.fan .metric .l { max-width:calc(20*var(--u)); line-height:1.1; }
.fan svg { width:calc(5.5*var(--u)); height:calc(5.5*var(--u)); fill:none; stroke:#2b2926; stroke-width:1.6; opacity:.4; flex:none; }
.fan.spin svg { opacity:.9; animation: spin var(--dur,1s) linear infinite; }
.rowc { display:flex; gap:calc(1.4*var(--u)); justify-content:center; flex-wrap:nowrap; }
.sels { top:2.6%; left:auto; right:3.5%; display:flex; flex-direction:column; align-items:stretch; gap:calc(1.4*var(--u)); width:calc(24*var(--u)); }
.sels label { display:flex; flex-direction:column; gap:calc(0.4*var(--u)); font-size:calc(1.9*var(--u)); text-transform:uppercase; letter-spacing:.06em; color:#fff; text-shadow:0 1px 3px rgba(0,0,0,.75); }
.sels select { appearance:none; -webkit-appearance:none; font:inherit; font-size:calc(2.7*var(--u)); text-transform:none; letter-spacing:0; text-shadow:none; padding:calc(0.9*var(--u)) calc(5*var(--u)) calc(0.9*var(--u)) calc(2.4*var(--u));
  border-radius:99px; border:1px solid rgba(40,35,30,.35); color:#2b2926; cursor:pointer; width:100%;
  background: rgba(255,255,255,.55) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%232b2926' stroke-width='2'/%3E%3C/svg%3E") no-repeat right calc(2.2*var(--u)) center; }
.alert { position:absolute; bottom:2.2%; left:5%; right:5%; display:flex; align-items:center; justify-content:space-between; gap:calc(2*var(--u));
  padding:calc(1.6*var(--u)) calc(2.4*var(--u)) calc(1.6*var(--u)) calc(3.4*var(--u)); border-radius:99px; background:rgba(190,30,30,.94); color:#fff; font-size:calc(3*var(--u)); font-weight:600;
  box-shadow:0 2px 10px rgba(0,0,0,.45); animation: alertin .3s ease-out; }
.alert .msg { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.alert button { flex:none; font:inherit; font-size:calc(2.6*var(--u)); font-weight:600; padding:calc(1*var(--u)) calc(3*var(--u)); border-radius:99px; border:0; background:#fff; color:#a01818; cursor:pointer; }
.confirm { position:absolute; inset:0; z-index:5; display:flex; align-items:center; justify-content:center; background:rgba(0,0,0,.55); }
.dlg { width:70%; padding:calc(5*var(--u)) calc(4*var(--u)); border-radius:calc(4*var(--u)); background:#f4efe9; color:#2b2926; text-align:center; font-size:calc(3.6*var(--u)); font-weight:600; box-shadow:0 6px 24px rgba(0,0,0,.5); }
.dlg .row { display:flex; gap:calc(3*var(--u)); justify-content:center; margin-top:calc(4*var(--u)); }
.dlg button { font:inherit; font-size:calc(3.2*var(--u)); padding:calc(1.8*var(--u)) calc(6*var(--u)); border-radius:99px; border:1px solid rgba(40,35,30,.35); background:#fff; color:#2b2926; cursor:pointer; }
.dlg button.yes { background:var(--accent); border-color:var(--accent); color:#1a0d05; }
.heater { position:absolute; left:41%; width:18%; top:75.6%; height:1.7%; opacity:.35; }
.heater svg { width:100%; height:100%; overflow:visible; }
.heater path { fill:none; stroke:#6b645c; stroke-width:2.2; stroke-linecap:round; stroke-linejoin:round; vector-effect:non-scaling-stroke; }
.heater.on { opacity:1; }
.heater.on path { stroke:#ff5a1c; filter: drop-shadow(0 0 3px #ff4a10) drop-shadow(0 0 8px rgba(255,90,20,.9)); animation: hot 1.6s ease-in-out infinite alternate; }
.chip { white-space:nowrap; padding:calc(1.1*var(--u)) calc(2.4*var(--u)); border-radius:99px; border:1px solid rgba(40,35,30,.35); background:rgba(255,255,255,.5);
  color:#2b2926; font-size:calc(2.5*var(--u)); cursor:pointer; backdrop-filter: blur(4px); }
.chip.sel { background: var(--accent); border-color: var(--accent); color:#1a0d05; font-weight:600; }
.chip.big { padding:calc(2*var(--u)) calc(4.4*var(--u)); font-size:calc(3.1*var(--u)); background: rgba(25,22,20,.72); color:#f4efe9; border-color: rgba(255,255,255,.25); }
.chip.big.sel { background:#f1ebe2; color:#1a1a18; }
.target .pm { background:rgba(255,255,255,.22); border-color:rgba(255,255,255,.45); color:#fff; width:calc(8.2*var(--u)); height:calc(8.2*var(--u)); font-size:calc(4.8*var(--u)); }
.target { left:50%; right:auto; transform:translateX(-50%); padding:calc(0.8*var(--u)) calc(2*var(--u)); border-radius:99px; background:rgba(18,15,13,.86); color:#fff; white-space:nowrap; box-shadow:0 2px 10px rgba(0,0,0,.4); }
.pm { width:calc(6.5*var(--u)); height:calc(6.5*var(--u)); border-radius:50%; border:1px solid rgba(40,35,30,.4); background:rgba(255,255,255,.55);
  color:inherit; font-size:calc(3.6*var(--u)); cursor:pointer; padding:0; }
.target { top:14.6%; display:flex; justify-content:center; align-items:center; gap:calc(2.4*var(--u)); font-size:calc(3.9*var(--u)); font-weight:600; }
.pwr { position:absolute; left:8%; top:4.9%; width:calc(12*var(--u)); height:calc(12*var(--u)); border-radius:50%; padding:0; display:flex; align-items:center; justify-content:center; cursor:pointer;
  background:rgba(25,22,20,.78); color:#f4efe9; border:1px solid rgba(255,255,255,.3); box-shadow:0 2px 8px rgba(0,0,0,.4); }
.pwr svg { width:calc(6.4*var(--u)); height:calc(6.4*var(--u)); fill:none; stroke:currentColor; stroke-width:2.4; stroke-linecap:round; }
.pwr.sel { background:#f1ebe2; color:#d2410a; }
.fire { position:absolute; left:22.9%; top:56.55%; width:53.8%; height:20.85%; /* the glass of the photo, without the handle */
  clip-path: polygon(0 0,100% 0,100% 31%,98.6% 31%,98.6% 62.5%,100% 62.5%,100% 100%,0 100%);
  background: radial-gradient(ellipse at 50% 78%, rgba(255,130,40,calc(var(--k,0) * .9)), transparent 60%) #14110f; }
.fire canvas { width:100%; height:100%; display:block; }
.hot { display:flex; flex-direction:column; align-items:flex-end; gap:calc(1*var(--u)); margin-top:calc(-1*var(--u)); }
.hot select { appearance:none; -webkit-appearance:none; font:inherit; font-size:calc(2.2*var(--u)); padding:calc(0.7*var(--u)) calc(3.8*var(--u)) calc(0.7*var(--u)) calc(1.8*var(--u)); border-radius:99px; border:1px solid rgba(40,35,30,.35);
  color:#2b2926; cursor:pointer; max-width:calc(27*var(--u));
  background: rgba(255,255,255,.55) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%232b2926' stroke-width='2'/%3E%3C/svg%3E") no-repeat right calc(1.4*var(--u)) center / calc(1.6*var(--u)); }
.hot .pmrow { display:flex; align-items:center; gap:calc(1.2*var(--u)); font-size:calc(2.6*var(--u)); font-weight:600; white-space:nowrap; }
.hot .pm { width:calc(5.6*var(--u)); height:calc(5.6*var(--u)); font-size:calc(3.2*var(--u)); }
.hot .sub { font-size:calc(2*var(--u)); opacity:.7; white-space:nowrap; }
.air { position:absolute; left:34.5%; width:31%; top:83.6%; height:7.6%; display:flex; align-items:center; justify-content:center; gap:calc(1.6*var(--u));
  color:#2b2926; font-size:calc(2.5*var(--u)); font-weight:600; pointer-events:none; }
.air svg { height:78%; width:auto; flex:none; overflow:visible; }
.air path { stroke:#2a6fc0; stroke-width:1.4; stroke-linejoin:round; vector-effect:non-scaling-stroke; }
.photo[hidden], .missing[hidden] { display:none; }
.missing { padding:20px; text-align:center; opacity:.8; }
@keyframes alertin { from { transform:translateY(100%); opacity:0; } to { transform:none; opacity:1; } }
@keyframes hot { from { opacity:.75; } to { opacity:1; } }
@keyframes spin { to { transform: rotate(360deg); } }
@keyframes pulse { 0% { box-shadow:0 0 0 0 rgba(255,122,60,.7);} 70% { box-shadow:0 0 0 9px rgba(255,122,60,0);} 100% { box-shadow:0 0 0 0 rgba(255,122,60,0);} }
@media (prefers-reduced-motion: reduce) { .fan.spin svg, .on .dot, .alert, .heater.on path { animation:none; } }
</style>
<ha-card><div id="c">
<div class="missing" hidden></div>
<div class="photo" style="--img:url('/iwona_pellets/stove.jpg')">
  <div class="fire" aria-hidden="true"></div>
  ${["state", "info", "sels", "target", "air", "pwr", "heater", "confirm", "alert"].map((p) => `<div data-p="${p}"></div>`).join("")}
</div></div></ha-card>`;
    this._c = this._root.getElementById("c");
    this._photo = this._c.querySelector(".photo");
    this._parts = {};
    if (this.isConnected) this._start();
    this._c.addEventListener("change", (ev) => {
      const el = ev.target.closest("select[data-id]"); if (el) this._call("select", "select_option", el.dataset.id, { option: el.value });
      el?.blur();
    });
    this._c.addEventListener("focusout", () => setTimeout(() => this._hass && this._render(), 0));
    this._c.addEventListener("click", (ev) => {
      const el = ev.target.closest("[data-a]"); if (!el) return;
      const a = el.dataset.a, id = el.dataset.id;
      if (a === "toggle") { this._confirm = id; this._render(); }
      else if (a === "no") { this._confirm = null; this._render(); }
      else if (a === "yes") { const on = this._st(id)?.state === "on"; this._confirm = null; this._call("switch", on ? "turn_off" : "turn_on", id); this._render(); }
      else if (a === "clear") this._call("button", "press", id);
      else if (a === "step") {
        const v = parseFloat(el.dataset.v);
        this._call("number", "set_value", id, { value: Math.round(v * 10) / 10 });
      }
    });
  }

  connectedCallback() { if (this._root) { this._start(); this._render(); } }
  disconnectedCallback() {
    this._ro?.disconnect(); this._io?.disconnect(); document.removeEventListener("visibilitychange", this._vis);
    this._fire?.dispose(); this._fire = this._ro = null;
  }

  /* Width of the card (no container units: they reset the scroll position in Safari) and life of the fire */
  _start() {
    if (this._ro) return;
    const canvas = document.createElement("canvas");
    this._photo.querySelector(".fire").replaceChildren(canvas);
    this._fire = new IwonaFire(canvas);
    canvas.hidden = !this._fire.ready;
    const fit = (w) => { if (w > 0) { this._photo.style.setProperty("--u", `${w / 100}px`); this._fire?.size(w * 0.538); } };
    fit(this._photo.clientWidth);
    this._ro = new ResizeObserver(([x]) => fit(x.contentRect.width));
    this._ro.observe(this._photo);
    this._io = new IntersectionObserver((l) => this._fire?.show(l[l.length - 1].isIntersecting));
    this._io.observe(this._photo);
    this._vis = () => this._fire && (document.hidden ? this._fire.stop() : this._fire.play());
    document.addEventListener("visibilitychange", this._vis);
  }

  /* Repaints one zone, only when it changes and never under an open list */
  _paint(name, html) {
    if (this._parts[name] === html) return;
    const el = this._photo.querySelector(`[data-p="${name}"]`), on = this._root.activeElement;
    if (on?.tagName === "SELECT" && el.contains(on)) return;
    this._parts[name] = html; el.innerHTML = html;
  }

  _render() {
    const h = this._hass, m = this._map();
    const id = {
      proc: m("sensor", "process_state"), room: m("sensor", "room_temperature"),
      boiler: m("sensor", "boiler_temperature"), exh: m("sensor", "exhaust_temperature"),
      fanE: m("sensor", "exhaust_fan_power"), fanB: m("sensor", "blow_in_fan_power"),
      hours: m("sensor", "burner_hours"), ign: m("sensor", "ignition_count"),
      flame: m("binary_sensor", "flame"), prob: m("binary_sensor", "problem"),
      feeder: m("binary_sensor", "feeder"), igniter: m("binary_sensor", "ignition"),
      pump: m("binary_sensor", "heating_pump"),
      sw: m("switch", "stove"), clear: m("button", "clear_errors"),
      tRoom: m("number", "target_room_temperature_day"), tBoiler: m("number", "target_boiler_temperature"),
      prog: m("select", "program_mode"), fuel: m("select", "fuel_mode"),
      reg: m("select", "turbine_regulation"), tRooms: m("number", "rooms_target_temperature"),
      avg: m("sensor", "rooms_average_temperature"), air: m("sensor", "throttle_position"),
    };
    const proc = this._st(id.proc);
    const missing = this._c.querySelector(".missing");
    missing.hidden = !!proc; this._photo.hidden = !proc;
    if (!proc) { missing.textContent = this._t("none"); return; }
    const fmt = (s) => (h.formatEntityState ? h.formatEntityState(s) : s.state);
    const code = parseInt(proc.attributes.code ?? -1, 10);
    // flame height follows the exhaust temperature, 20 C (cold) -> 300 C (full)
    const exhT = this._num(id.exh);
    const k = exhT == null ? 0 : Math.min(1, Math.max(0, (exhT - 20) / 280));
    // stopped or on standby without a flame: only embers, as long as the exhaust is warm
    const out = (code === 0 || code === 5) && this._st(id.flame)?.state !== "on";
    const heat = out ? Math.max(0, k - 0.1) * 0.5 : k;
    const running = k > 0 || (this._st(id.sw)?.state === "on");
    const fault = this._st(id.prob)?.state === "on";
    const room = this._num(id.room), boiler = this._num(id.boiler), exh = this._num(id.exh);
    const wood = this._st(id.fuel)?.state !== "pellet" || (code >= 20 && code <= 22);
    const fe = this._num(id.fanE) || 0, fb = this._num(id.fanB) || 0;
    const tR = this._num(id.tRoom);
    const fx = (v, d = 0) => (v == null ? "–" : v.toFixed(d));
    const fanIcon = `<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="2.5"/><path d="M16 13.5C16 6 21 4 22 8s-3 6-6 5.5M18.5 16c7.5 0 9.500 5 5.500 6s-6-3-5.500-6M16 18.5C16 26 11 28 10 24s3-6 6-5.500M13.500 16C6 16 4 11 8 10s6 3 5.500 6"/></svg>`;
    const dur = (p) => (p > 0 ? Math.max(.25, 2.2 - p * .019) : 0);
    const sel = (eid, lab) => {
      const s = this._st(eid); if (!s) return "";
      const lang = (h.language || "en").slice(0, 2);
      const opts = (s.attributes.options || []).map((o) => {
        const t = (LABELS[lang] || {})[o] || (h.formatEntityState ? h.formatEntityState({ ...s, state: o }) : o);
        return `<option value="${o}" ${o === s.state ? "selected" : ""}>${t}</option>`;
      }).join("");
      return `<label>${lab}<select data-id="${eid}">${opts}</select></label>`;
    };
    // state label without the fuel in brackets: "Allumage (bois)" -> "Allumage"
    const stateText = fmt(proc).replace(/\s*\([^)]*\)/g, "");
    const errs = (this._st(id.prob)?.attributes.errors || []).filter((e) => e !== "power_loss");
    const errLang = ERRS[(h.language || "en").slice(0, 2)] || {};
    const faultText = errs.map((e) => errLang[e] || e.replace(/_/g, " ")).join(", ") || this._t("fault");
    // hot-air distribution: automatic (stove) or rooms regulation, in the blower tile
    const regS = this._st(id.reg);
    const tRm = this._num(id.tRooms), avg = this._num(id.avg);
    let hot = "";
    if (regS && regS.state !== "unavailable") {
      hot = `<div class="hot">${sel(id.reg, "").replace(/^<label>|<\/label>$/g, "")}`;
      if (regS.state === "rooms" && tRm != null) {
        hot += `<div class="pmrow"><button class="pm" data-a="step" data-id="${id.tRooms}" data-v="${tRm - 0.5}">−</button><span>${this._t("rooms")} ${fx(tRm, 1)}°</span><button class="pm" data-a="step" data-id="${id.tRooms}" data-v="${tRm + 0.5}">+</button></div>`;
        if (avg != null) hot += `<div class="sub">${this._t("avg")} ${fx(avg, 1)}°</div>`;
      } else if (regS.state !== "rooms") hot += `<div class="sub">${this._t("jacket")}</div>`;
      hot += `</div>`;
    }
    // fresh-air damper (register 31): one arrow on the ash drawer, filled from the bottom
    const airV = this._num(id.air);
    const airP = airV == null ? null : Math.min(100, Math.max(0, airV));
    const air = airP == null ? "" : `<div class="air"><svg viewBox="0 0 20 40"><defs><linearGradient id="airg" x1="0" y1="1" x2="0" y2="0"><stop offset="${airP / 100}" stop-color="#3d8ee8"/><stop offset="${airP / 100}" stop-color="rgba(255,255,255,.35)"/></linearGradient></defs><path d="M10 1L19 14H13.5V39H6.5V14H1Z" fill="url(#airg)"/></svg><span>${this._t("air")} ${Math.round(airP)} %</span></div>`;
    const sw = this._st(id.sw);
    if (this._confirm && !this._st(this._confirm)) this._confirm = null;
    this._c.parentElement.className = `${running ? "on" : ""} ${fault ? "fault" : ""}`;
    this._photo.style.setProperty("--k", heat.toFixed(3));
    this._fire?.set(heat, out ? 0 : k, wood);
    this._paint("state", `<div class="abs top"><div class="state"><span class="dot"></span>${stateText}</div></div>`);
    this._paint("info", `<div class="abs info">
    <div class="col">
      <div class="metric"><div class="v">${fx(boiler)}°</div><div class="l">${this._t("boiler")}</div></div>
      <div class="metric"><div class="v">${fx(exh)}°</div><div class="l">${this._t("exhaust")}</div></div>
    </div>
    <div class="mid"><div class="big">${fx(room, 1)}°</div><div class="metric"><div class="l">${this._t("room")}</div></div></div>
    <div class="col r">
      <div class="fan ${fb > 0 ? "spin" : ""}" style="--dur:${dur(fb)}s">${fanIcon}<div class="metric"><div class="v">${fx(fb)}%</div><div class="l">${this._t("blow")}</div></div></div>
      ${hot}
      <div class="fan ${fe > 0 ? "spin" : ""}" style="--dur:${dur(fe)}s">${fanIcon}<div class="metric"><div class="v">${fx(fe)}%</div><div class="l">${this._t("extract")}</div></div></div>
    </div>
  </div>`);
    this._paint("sels", `<div class="abs sels">${sel(id.prog, this._t("prog"))}${sel(id.fuel, this._t("fuel"))}</div>`);
    this._paint("target", tR == null ? "" : `<div class="abs target"><button class="pm" data-a="step" data-id="${id.tRoom}" data-v="${tR - 0.5}">−</button>
    <span>${this._t("target")} ${fx(tR, 1)}°</span><button class="pm" data-a="step" data-id="${id.tRoom}" data-v="${tR + 0.5}">+</button></div>`);
    this._paint("air", air);
    this._paint("pwr", sw ? `<button class="pwr ${sw.state === "on" ? "sel" : ""}" data-a="toggle" data-id="${id.sw}" title="${this._t("start")}" aria-label="${this._t("start")}"><svg viewBox="0 0 24 24"><path d="M12 3v9M6.3 6.5a8 8 0 1 0 11.4 0"/></svg></button>` : "");
    this._paint("heater", this._st(id.igniter) ? `<div class="heater ${this._st(id.igniter).state === "on" ? "on" : ""}"><svg viewBox="0 0 100 10" preserveAspectRatio="none"><path d="M0 5H8L12 0L20 10L28 0L36 10L44 0L52 10L60 0L68 10L76 0L84 10L88 5H100"/></svg></div>` : "");
    this._paint("confirm", this._confirm ? `<div class="confirm"><div class="dlg">${this._t(this._st(this._confirm).state === "on" ? "askOff" : "askOn")}<div class="row"><button data-a="no">${this._t("no")}</button><button class="yes" data-a="yes" data-id="${this._confirm}">${this._t("yes")}</button></div></div></div>` : "");
    this._paint("alert", fault ? `<div class="alert"><span class="msg">⚠ ${faultText}</span>${this._st(id.clear) ? `<button data-a="clear" data-id="${id.clear}">${this._t("clear")}</button>` : ""}</div>` : "");
  }
}
customElements.define("iwona-stove-card", IwonaStoveCard);
window.customCards = window.customCards || [];
window.customCards.push({ type: "iwona-stove-card", name: "Iwona Pellets", description: "Animated stove card" });
