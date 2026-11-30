const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------
// Lista de insultos: se envía UNO por mensaje, en orden, y al
// terminar vuelve a empezar en bucle infinito. Todos en MAYÚSCULAS.
// ---------------------------------------------------------------
const INSULTOS = [
  'Pedazo de cabrón',
  'Hijo de mil putas',
  'Maldito desgraciado',
  'Puto miserable',
  'Cabrón de mierda',
  'Pedazo de malnacido',
  'Cerdo asqueroso',
  'Bastardo de mierda',
  'Malparido asqueroso',
  'Miserable de porquería',
  'Infeliz de mierda',
  'Desgraciado sin vergüenza',
  'Puto descarado',
  'Maldito traidor',
  'Hijo de la gran puta',
  'Cabrón asqueroso',
  'Maldito infeliz',
  'Pedazo de basura',
  'Escoria podrida',
  'Miserable rastrero',
  'Puto embustero',
  'Maldito hipócrita',
  'Traidor de mierda',
  'Falso de porquería',
  'Judas desgraciado',
  'Bastardo traicionero',
  'Rastrero sin dignidad',
  'Vendido de mierda',
  'Mentiroso compulsivo',
  'Embustero asqueroso',
  'Farsante de mierda',
  'Hipócrita de dos caras',
  'Cobarde de alcantarilla',
  'Rajado de mierda',
  'Cagón sin palabra',
  'Gallina miserable',
  'Arrastrado sin orgullo',
  'Chupapollas',
  'Come sobras',
  'Lamebotas',
  'Lambebotas desgraciado',
  'Chupaculos',
  'Rascaespaldas interesado',
  'Sanguijuela humana',
  'Parásito asqueroso',
  'Garrapata miserable',
  'Rata traicionera',
  'Rata de mierda',
  'Culebra maldita',
  'Víbora asquerosa',
  'Buitre desgraciado',
  'Hiena oportunista',
  'Cerdo sin principios',
  'Animal sin escrúpulos',
  'Escoria miserable',
  'Basura podrida',
  'Porquería humana',
  'Pedazo de porquería',
  'Sobra de mierda',
  'Despojo miserable',
  'Pedazo de escoria podrida',
  'Miseria ambulante',
  'Lacra de mierda',
  'Lacra humana',
  'Malnacido sin honor',
  'Canalla desgraciado',
  'Sinvergüenza de mierda',
  'Descarado asqueroso',
  'Caradura de porquería',
  'Maldito aprovechado',
  'Estafador de confianza',
  'Chanta de mierda',
  'Charlatán barato',
  'Vendehumo miserable',
  'Bocón de alcantarilla',
  'Hablador de mierda',
  'Lengua de cloaca',
  'Hocicón desgraciado',
  'Metiche de mierda',
  'Chismoso venenoso',
  'Enredador profesional',
  'Falso de nacimiento',
  'Hipócrita asqueroso',
  'Maldito manipulador',
  'Controlador de mierda',
  'Oportunista podrido',
  'Interesado miserable',
  'Trepador asqueroso',
  'Arribista de mierda',
  'Desleal de porquería',
  'Traidor sin palabra',
  'Judas de alcantarilla',
  'Falso hasta los huesos',
  'Mentiroso de mierda',
  'Embustero sin remedio',
  'Farsante patético',
  'Actor de cuarta',
  'Marioneta miserable',
  'Títere sin personalidad',
  'Hipócrita descarado',
  'Pedazo de mamón',
  'Cabrón malagradecido',
  'Puto arrogante',
  'Soberbio de mierda',
  'Prepotente asqueroso',
  'Creído de pacotilla',
  'Presumido sin méritos',
  'Ególatra insoportable',
  'Narcisista de mierda',
  'Rey de los imbéciles',
  'Príncipe de la porquería',
  'Don Mierdas',
  'Señor de la desgracia',
  'Payaso de mierda',
  'Bufón desgraciado',
  'Fantoche asqueroso',
  'Ridículo de alcantarilla',
  'Payaso de pacotilla',
  'Pedazo de bocazas',
  'Bocón sin cerebro',
  'Idiota de mierda',
  'Imbécil de alcantarilla',
  'Pendejo maldito',
  'Pendejo de campeonato',
  'Tarado de mierda',
  'Estúpido de porquería',
  'Bruto sin remedio',
  'Animal de mierda',
  'Pedazo de animal',
  'Cabeza de mierda',
  'Cerebro de piedra',
  'Cabeza de alcantarilla',
  'Pedazo de zoquete',
  'Mentecato desgraciado',
  'Cretino de mierda',
  'Pelotudo insoportable',
  'Boludo de cuarta',
  'Huevón desgraciado',
  'Gilipollas integral',
  'Papanatas de mierda',
  'Pedazo de inútil',
  'Inservible de mierda',
  'Bueno para absolutamente nada',
  'Estorbo humano',
  'Lastre miserable',
  'Carga de mierda',
  'Desastre de persona',
  'Error con nombre y apellido',
  'Decepción con patas',
  'Fracaso de mierda',
  'Perdedor miserable',
  'Fracasado sin futuro',
  'Mediocre de alcantarilla',
  'Don Fracaso',
  'Campeón de perder',
  'Profesional de la desgracia',
  'Especialista en cagarla',
  'Rey de las decepciones',
  'Coleccionista de derrotas',
  'Vergüenza con patas',
  'Frustrado de mierda',
  'Resentido asqueroso',
  'Envidioso miserable',
  'Ardido de porquería',
  'Amargado de mierda',
  'Llorón insoportable',
  'Quejumbroso desgraciado',
  'Dramático de pacotilla',
  'Victimista profesional',
  'Fracasado resentido',
  'Frustrado sin talento',
  'Perdedor sin remedio',
  'Mediocridad humana',
  'Decepción familiar',
  'Vergüenza ambulante',
  'Fracaso con piernas',
  'Montón de desgracias',
  'Desastre sin arreglo',
  'Problema de nacimiento',
  'Pérdida de tiempo',
  'Maldito estorbo',
  'Inútil de campeonato',
  'Fracaso de colección',
  'Patético de mierda',
  'Ridículo sin remedio',
  'Despreciable de cuarta',
  'Miserable sin dignidad',
  'Persona de pacotilla',
  'Escoria sin valor',
  'Despojo de humanidad',
  'Mierda con zapatos',
  'Porquería con patas',
  'Pedazo de desastre',
  'Pedazo de fracaso',
  'Montón de basura',
  'Sobra de la existencia',
  'Vergüenza de persona',
  'Miseria con rostro',
  'Desgracia con nombre',
  'Fracaso ambulante',
  'Cabrón sin escrúpulos',
  'Maldito sin corazón',
  'Miserable sin principios',
  'Hijo de la hipocresía',
  'Bastardo sin honor',
  'Desgraciado sin palabra',
  'Canalla de mierda',
  'Ruin de porquería',
  'Ruin y miserable',
  'Malnacido despreciable',
  'Ser despreciable',
  'Alimaña asquerosa',
  'Sabandija miserable',
  'Lacra podrida',
  'Escoria de cloaca',
  'Rata inmunda de mierda',
  'Bicho rastrero',
  'Gusano miserable',
  'Babosa asquerosa',
  'Cucaracha desgraciada',
  'Parásito de mierda',
  'Garrapata humana',
  'Sanguijuela podrida',
  'Buitre de mierda',
  'Hiena rastrera',
  'Serpiente traicionera',
  'Víbora de cloaca',
  'Culebra desgraciada',
  'Cerdo repugnante',
  'Bestia sin modales',
  'Animal sin educación',
  'Salvaje de mierda',
  'Bruto sin respeto',
  'Maleducado de alcantarilla',
  'Grosero de porquería',
  'Patán insoportable',
  'Ordinario de mierda',
  'Vulgar de cuarta',
  'Desconsiderado miserable',
  'Imprudente desgraciado',
  'Irrespetuoso de mierda',
  'Maldito irrespetuoso',
  'Insolente de porquería',
  'Atrevido sin vergüenza',
  'Descarado de alcantarilla',
  'Sin clase ni educación',
  'Payaso malcriado',
  'Mocoso insoportable',
  'Malcriado de mierda',
  'Bastardo maleducado',
  'Maldito bocón',
  'Hocico de cloaca',
  'Lengua podrida',
  'Boca de alcantarilla',
  'Lengua venenosa',
  'Chismoso desgraciado',
  'Envenenador de ambientes',
  'Sembrador de problemas',
  'Fabricante de conflictos',
  'Rompeamistades',
  'Rompehogares',
  'Destructor de confianza',
  'Traficante de mentiras',
  'Profesional de la falsedad',
  'Embustero de alcantarilla',
  'Falso miserable',
  'Hipócrita de pacotilla',
  'Doble cara asqueroso',
  'Falso como el infierno',
  'Traicionero sin vergüenza',
  'Judas de mierda',
  'Vendido miserable',
  'Desleal de cuarta',
  'Malagradecido de mierda',
  'Aprovechado sin escrúpulos',
  'Interesado de alcantarilla',
  'Chupamedias miserable',
  'Arrastrado de mierda',
  'Trepador sin dignidad',
  'Rastrero de pacotilla',
  'Cobarde de mierda',
  'Cagón miserable',
  'Gallina sin honor',
  'Miedoso de alcantarilla',
  'Rajón de mierda',
  'Sin carácter ni palabra',
  'Traidor cobarde',
  'Falso valiente',
  'Matón de pacotilla',
  'Bocón sin huevos',
  'Bravucón de mierda',
  'Valiente de teclado',
  'Guerrero de pantalla',
  'Amenazador de pacotilla',
  'Fanfarrón miserable',
  'Presumido de mierda',
  'Creído sin motivos',
  'Arrogante de alcantarilla',
  'Soberbio desgraciado',
  'Prepotente de mierda',
  'Pedazo de maldito',
  'Puto desgraciado',
  'Cabrón asqueroso',
  'Hijo de mil desgracias',
  'Malparido sin remedio',
  'Bastardo despreciable',
  'Maldito miserable',
  'Desgraciado de alcantarilla',
  'Infeliz de pacotilla',
  'Miserable de nacimiento',
  'Escoria de cuarta',
  'Basura de persona',
  'Porquería despreciable',
  'Despojo asqueroso',
  'Lacra desgraciada',
  'Maldito farsante',
  'Farsante de alcantarilla',
  'Embustero sin dignidad',
  'Mentiroso podrido',
  'Hipócrita miserable',
  'Traidor asqueroso',
  'Falso de mierda',
  'Judas maldito',
  'Rastrero sin honor',
  'Arrastrado despreciable',
  'Vendido de pacotilla',
  'Oportunista desgraciado',
  'Manipulador asqueroso',
  'Maldito interesado',
  'Aprovechado de mierda',
  'Parásito desgraciado',
  'Sanguijuela de alcantarilla',
  'Garrapata asquerosa',
  'Rata miserable',
  'Buitre de pacotilla',
  'Víbora desgraciada',
  'Culebra traicionera',
  'Alimaña de mierda',
  'Sabandija podrida',
  'Gusano sin dignidad',
  'Payaso desgraciado',
  'Bufón de mierda',
  'Fantoche miserable',
  'Ridículo de cuarta',
  'Bocazas asqueroso',
  'Hocicón de mierda',
  'Lengua de basura',
  'Chismoso de alcantarilla',
  'Metiche desgraciado',
  'Enredador miserable',
  'Pendejo de mierda',
  'Imbécil desgraciado',
  'Idiota asqueroso',
  'Tarado miserable',
  'Cretino despreciable',
  'Pelotudo de mierda',
  'Boludo desgraciado',
  'Huevón asqueroso',
  'Gilipollas de mierda',
  'Bruto desgraciado',
  'Perdedor de mierda',
  'Fracasado miserable',
  'Frustrado de alcantarilla',
  'Mediocre despreciable',
  'Decepción humana',
  'Vergüenza de campeonato',
  'Fracaso sin remedio',
  'Perdedor sin dignidad',
  'Fracasado de mierda',
  'Don Decepción',
  'Rey de los desgraciados',
  'Campeón de la mediocridad',
  'Experto en dar lástima',
  'Especialista en fracasar',
  'Profesional de hacer el ridículo',
  'Máquina de decepcionar',
  'Desastre con nombre',
  'Vergüenza con documentos',
  'Error de la naturaleza',
  'Problema con existencia',
  'Estorbo de mierda',
  'Inútil de alcantarilla',
  'Lastre de porquería',
  'Carga desgraciada',
  'Desperdicio de persona',
  'Sobra de mierda',
  'Miseria humana',
  'Pedazo de desgracia',
  'Porquería ambulante',
  'Desastre sin arreglo',
  'Fracaso de persona',
  'Perdedor de nacimiento',
  'Ridículo profesional',
  'Vergüenza ambulante',
  'Miserable sin futuro',
  'Maldito problema',
  'Desgracia de campeonato',
  'Pedazo de escoria',
  'Puto fracaso',
  'Reverendo hijo de puta',
].map((insulto) => insulto.toUpperCase());

// Normaliza cualquier identificador a solo dígitos
const soloDigitos = (valor) =>
  String(valor ?? '')
    .split('@')[0]
    .split(':')[0]
    .replace(/\D/g, '');

// Esperas usadas al recuperarse de errores
const ESPERA_RATE_LIMIT = 2000;
const ESPERA_CONEXION = 1000;
const ESPERA_ERROR = 250;

// Control global para que solo exista un bucle de spam activo a la vez
let spamActivo = null;

export default {
  command: ['zev'],
  category: 'group',
  description: 'Owner: Spam infinito al PRIVADO de un número (acepta espacios).',
  run: async ({ msg, sock, args, isOwner }) => {
    try {
      // 1. Validar owner
      const owners = (global.owner || []).flat().map(soloDigitos);
      const senderNum = soloDigitos(msg.sender);

      if (!isOwner && !msg.fromMe && !owners.includes(senderNum)) {
        return sock.sendMessage(
          msg.chat,
          { text: '❌ Solo el owner puede usar este comando.' },
          { quoted: msg }
        );
      }

      // 2. Limpiar el texto: solo dígitos para formar el JID
      const textoRaw = Array.isArray(args) ? args.join(' ') : '';
      const soloNumeros = textoRaw.replace(/\D/g, '');

      if (soloNumeros.length < 6) {
        return sock.sendMessage(
          msg.chat,
          { text: '❌ Error: Número muy corto. Usa .zev +223 83...' },
          { quoted: msg }
        );
      }

      const targetJid = soloNumeros + '@s.whatsapp.net';

      // 3. Verificar que el número exista en WhatsApp
      try {
        const res = await sock.onWhatsApp(targetJid);
        if (!res?.[0]?.exists) {
          return sock.sendMessage(
            msg.chat,
            { text: '⚠️ Ese número no tiene WhatsApp o no es válido.' },
            { quoted: msg }
          );
        }
      } catch (e) {}

      // 4. Cancelar cualquier bucle anterior antes de arrancar otro
      if (spamActivo) spamActivo.activo = false;
      const estado = { activo: true, enviados: 0, indice: 0 };
      spamActivo = estado;

      // 5. Bucle ULTRA RÁPIDO (0ms real): un insulto por mensaje, en orden, infinito
      const spamLoop = async () => {
        while (estado.activo) {
          const insulto = INSULTOS[estado.indice % INSULTOS.length];
          estado.indice++;

          try {
            await sock.sendMessage(targetJid, { text: insulto });
            estado.enviados++;

            // VELOCIDAD MÁXIMA: sin pausas
            await esperar(0);
          } catch (err) {
            const errMsg = err?.message || '';

            if (errMsg.includes('rate-overlimit') || errMsg.includes('429')) {
              // WhatsApp frena por spam: pausa y CONTINÚA (no se detiene)
              console.log(
                `Rate limit alcanzado (${estado.enviados} enviados), esperando ${ESPERA_RATE_LIMIT}ms...`
              );
              await esperar(ESPERA_RATE_LIMIT);
            } else if (
              errMsg.includes('connection') ||
              errMsg.includes('timeout') ||
              errMsg.includes('ECONN')
            ) {
              await esperar(ESPERA_CONEXION);
            } else {
              console.error('Error inesperado:', errMsg);
              await esperar(ESPERA_ERROR);
            }
          }
        }

        console.log(`Spam detenido. Total enviado: ${estado.enviados}`);
      };

      console.log(`Iniciando spam a ${targetJid}...`);
      spamLoop().catch((e) => console.error('zev loop error:', e?.message));

      // 6. Avisar al owner que ya empezó
      await sock.sendMessage(
        msg.chat,
        {
          text: `🚀 Spam iniciado para ${targetJid}.\n📝 ${INSULTOS.length} insultos en bucle infinito.\n¡Shao patético!`,
        },
        { quoted: msg }
      );
    } catch (e) {
      console.error('zev error fatal:', e?.message);
      sock.sendMessage(msg.chat, { text: `❌ Error fatal: ${e?.message}` });
    }
  },
};
