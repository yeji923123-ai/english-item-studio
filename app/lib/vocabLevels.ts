import type { Level } from "./types";
import curriculum from "./data/curriculumWords.json";
const official = new Map<string, number>();
for (const entry of curriculum) for (const form of entry.forms) official.set(form, entry.tier);

/* Official 2022 headwords and printed variants, plus provisional familiarity and morphology heuristics. */

const ELEMENTARY = `a about above across act add afraid after afternoon again age ago agree air airport all almost along already also always am an and angry animal another answer ant any anyone anything apple are arm around arrive art as ask at aunt autumn away baby back bad bag bake ball balloon banana band bank base basket basketball bat bath bathroom be beach bean bear beautiful because become bed bedroom bee beef been before begin behind believe bell below beside best better between bicycle big bike bird birthday black blanket block blood blue board boat body bone book bookstore boot bored both bottle bottom bowl box boy brain brave bread break breakfast bridge bright bring brother brown brush bug build building burn bus busy but butter butterfly button buy by bye cake calendar call camera camp can candy cap captain car card care carrot carry case castle cat catch chair chalk chance change cheap check cheese chicken child children chocolate choose church circle city class classmate classroom clean clear clever climb clock close cloth clothes cloud cloudy club coat coffee coin cold color come comedy computer cook cookie cool copy corner correct could country course cousin cover cow crayon cream cross crown cry cucumber cup curtain cut cute dad dance danger dangerous dark date daughter day dear decide deep delicious dentist desk diary did die different difficult dinner dirty dish do doctor does dog doll dollar done door down draw dream dress drink drive drop drum dry duck during each ear early earth east easy eat egg eight eighteen eighty either elephant eleven else end engineer enjoy enough eraser evening ever every everybody everyone everything exam example excellent excited exciting excuse exercise eye face fact factory fail fall family famous fan far farm farmer fast fat father favorite feel festival few field fifteen fifty fight fill find fine finger finish fire firefighter first fish five fix flag floor flower fly fog foggy food fool foot football for forest forget fork forty four fourteen fox free fresh friend friendly frog from front fruit full fun funny future game garden gate gentleman get giant gift giraffe girl give glad glass glove glue go goal god gold good goodbye grade grandfather grandma grandmother grandpa grape grass gray great green ground group grow guess guitar guy habit had hair half hall hamburger hand handsome happen happy hard has hat hate have he head headache health healthy hear heart heat heavy hello help her here hero hers herself hi hide high hike hill him himself his history hit hobby hold holiday home homework honest honey hope horse hospital hot hour house how however hundred hungry hunt hurry hurt husband i ice idea if important in inside interest interesting internet into introduce invite is island it its itself jacket job join juice jump just keep key kick kid kill kind king kitchen knee knife knock know lady lake land large last late later laugh lazy learn leave left leg lesson let letter library lie life light like line lion lip listen little live living long look lose lot loud love low luck lucky lunch mad mail make man many map marry market math matter may maybe me meal mean meat meet meeting melon member memory middle milk million mind mine minute mirror miss mistake model mom money monkey month moon more morning most mother mountain mouse mouth move movie mr mrs ms much museum music must my myself name narrow nature near neck need never new news newspaper next nice night nine nineteen ninety no nobody noon north nose not note notebook nothing now number nurse ocean of off office often oh oil ok okay old on once one only open or orange other our ours ourselves out outside over own page paint pair pants paper parent park part party pass past pay peace pear pen pencil people pepper person pet photo piano pick picnic picture pig pink pizza place plan plane plant play player playground please pocket point police poor pool popular potato pound power practice present pretty prince princess print prize problem program pull puppy push put puzzle queen question quick quiet quiz rabbit race radio rain rainbow rainy read ready real really red remember repeat rest restaurant return rice rich ride right ring river road robot rock roof room rose round rule run sad safe sale salt same sand sandwich save say scared school science scissors score sea season seat second see sell send seven seventeen seventy shall shape share she sheep ship shirt shoe shop short should shoulder shout show shower shy sick side sign sing singer sister sit six sixteen sixty size skate ski skin skirt sky sleep slow small smart smell smile snack snake snow snowy so soccer sock sofa soft some somebody someone something sometimes son song soon sorry sound soup sour south space speak special speed spend spoon sport spring square stair stand star start station stay step stone stop store story strawberry street strong student study style subway sugar summer sun sunny supper sure surprise swim table tail take talk tall tape taste taxi tea teach teacher team teen teenager telephone tell ten tennis test textbook than thank that the their theirs them themselves then there these they thick thin thing think third thirsty thirteen thirty this those thousand three throat through throw ticket tiger time tired to today together tomato tomorrow tonight too tooth top touch tour towel tower town toy traffic train travel tree trip true try turn tv twelve twenty twice two type ugly umbrella uncle under understand until up upon us use usually vacation vegetable very video view village violin visit voice wait wake walk wall want war warm was wash watch water watermelon way we wear weather wedding week weekend welcome well were west wet what when where which white who whom whose why wide wife will win wind window windy wing winter wish with without woman wonderful wood word work world worry would wow write wrong year yellow yes yesterday yet you young your yours yourself zebra zero zoo
monday tuesday wednesday thursday friday saturday sunday january february march april june july august september october november december`;

const MIDDLE = `ability able abroad absent accept accident achieve across action active activity actor actually address adult advantage adventure advice afford against agency ah allow alone aloud although amazing among amount ancient anger announce annoy anymore anyway anywhere apart app appear area argue army arrange article artist asleep attack attend attention attitude audience author available average avoid award aware awesome background badly balance basic battle beat beauty beg beginning behave belong benefit besides beyond bill bite blind blow bomb boring borrow boss bother bow brand breath breathe brief broad budget bury business calm cancel cancer capital career careful careless cartoon cash cause celebrate cell center century ceremony certain chain challenge champion character charge chat chef chemical chest chief choice citizen clerk climate closet coach coast collect college comfortable comic common communicate community company compare competition complain complete concert condition contest continue control conversation cost costume cotton cough count couple courage create creative creature crime crowd culture curious custom customer cycle daily damage data deal death debate decision decorate degree delay deliver department depend describe desert design destroy detail develop device dialogue diet difference dig dinosaur direction director disappear discover discuss disease divide document donate double doubt download downtown drama dust duty earn earthquake effect effort elderly electric electricity elementary elevator email emergency emotion empty encourage enemy energy engine enter entrance environment equal error escape especially event exactly exhibition exist expect expensive experience experiment expert explain express fair faith false fantastic fashion fault fear fee female fence fever figure final finally fit flight float flood flow fluent focus fold follow foreign forever form forward frankly freedom freeze friendship fuel function furniture gain gap gather general generation gentle gesture global government grab graduate grammar greet guest guide gym hang harmony harvest heal helpful hire hole honor horror host hug huge human humor ill image imagine improve include increase indeed independent information injury insect instead instrument invent invention item jail jewel journey judge junior kingdom knowledge label lack language law lay lead leader leaf lend level lift limit link liquid list local lock lonely loss machine magazine magic main major male manage manner mark mask master match material maximum measure medicine mention message metal method mild military mission mix modern moment monster mostly motion motor mud nation national native natural neat necessary negative neighbor neither nervous nest net nor noise normal notice novel object offer officer online opinion opportunity order ordinary organize original otherwise pain palace pan parade particular partner passenger passion patient pattern pause perfect perform perhaps period permit personal phone physical pilot pity planet plastic pleasure plenty poem poet poison polite pollution position positive possible post poster pot pour powerful prefer prepare president press pressure prevent price pride principal private probably produce product professor project promise protect proud prove provide public publish punish purpose quality quarter quite raise rank rare rate rather reach react realize reason receive recent recipe recommend record recycle reduce refuse regular relax release remove rent repair reply report reporter respect responsible result review reward role rough route row rude rush sail satisfy scene schedule scientist scream search secret select selfish sense sentence separate serious serve service set several shadow shake shine shock shoot shopping signal silent silly similar simple since single situation skill slide smartphone smooth social society soldier solve sort source spirit spot spread stage standard state statue steal stick still stomach storm straight strange stranger stress stretch strike structure subject succeed success successful suddenly suffer suggest suit supply support suppose surface survey survive sweat sweet symbol system talent target task tear technology temperature terrible thief though thought threat tie tiny tip title tongue tool topic total tough tourist trade tradition traditional trash treasure treat trouble trust truth twin unfortunately unique universe university unless upset useful usual value various victory volunteer vote wallet waste wave weak wealth website weigh weight whatever whenever wherever whether while whoever whole wild wise wonder worth wound yard`;

const HIGH = `abandon abstract academic access accompany accomplish accurate acquire adapt adequate adjust admire admit adopt advance affect aggressive aid aim alter alternative analyze annual anxiety apparent appeal apply appreciate approach appropriate approve argument arise aspect assess assign assist assume atmosphere attach attempt attract authority automatic barrier behavior bias bond boundary capable capacity category cease circumstance claim classic collapse colleague combine comment commit compete complex component concentrate concept concern conclude conduct confident conflict confuse connect consequence consider consist constant construct consume contact contain contemporary content context contrast contribute convince cooperate core correspond crisis criteria critical crucial currency current decline define demand demonstrate deny derive deserve determine dimension discipline display distinct distinguish distribute diverse domestic dominate economic economy efficient element eliminate emerge emphasize enable encounter enhance ensure entire essential establish estimate evaluate evidence evolve examine exceed expand explore expose extend extent external facility factor feature finance flexible fundamental generate genuine grant guarantee hence highlight identify identity ignore illustrate impact imply impose impress incident income indicate individual influence initial inner insight instance institution intend intense interact interpret involve isolate issue justify maintain manipulate mature medium mental minimum minor moral motivate mutual negotiate neutral nevertheless numerous objective obtain obvious occupy occur odd ongoing operate oppose option outcome overall participate perceive perception perspective phenomenon policy potential precise predict primary principle prior priority procedure process promote proportion prospect psychology pursue range rational recognize recover reflect regard region reinforce reject relate relevant rely remain represent require research resolve resource respond restrict retain reveal sector secure seek sequence significant similarly specific stable status strategy substance sufficient sum sustain technique tend theory thus transfer transform trend ultimately undergo underlying vary version via virtual visible vital`;

const toSet = (s: string) => new Set(s.split(/\s+/).filter(Boolean));
const ELEM_SET = toSet(ELEMENTARY);
const MIDDLE_SET = new Set([...ELEM_SET, ...toSet(MIDDLE)]);
const HIGH_SET = new Set([...MIDDLE_SET, ...toSet(HIGH)]);

/** 자주 쓰는 불규칙 변화형 → 원형 */
const IRREGULAR: Record<string, string> = {
  am: "be", is: "be", are: "be", was: "be", were: "be", been: "be", being: "be",
  has: "have", had: "have", does: "do", did: "do", done: "do",
  went: "go", gone: "go", came: "come", saw: "see", seen: "see", took: "take", taken: "take",
  gave: "give", given: "give", got: "get", gotten: "get", made: "make", said: "say", told: "tell",
  thought: "think", brought: "bring", bought: "buy", caught: "catch", taught: "teach", found: "find",
  felt: "feel", kept: "keep", left: "leave", lost: "lose", met: "meet", paid: "pay", sold: "sell",
  sent: "send", spent: "spend", stood: "stand", understood: "understand", won: "win", wrote: "write",
  written: "write", ate: "eat", eaten: "eat", drank: "drink", drunk: "drink", drove: "drive",
  driven: "drive", flew: "fly", flown: "fly", grew: "grow", grown: "grow", knew: "know", known: "know",
  ran: "run", rode: "ride", ridden: "ride", rang: "ring", sang: "sing", sung: "sing", sat: "sit",
  slept: "sleep", spoke: "speak", spoken: "speak", swam: "swim", threw: "throw", thrown: "throw",
  wore: "wear", worn: "wear", woke: "wake", began: "begin", begun: "begin", broke: "break",
  broken: "break", built: "build", chose: "choose", chosen: "choose", drew: "draw", drawn: "draw",
  fell: "fall", fallen: "fall", forgot: "forget", forgotten: "forget", froze: "freeze", frozen: "freeze",
  heard: "hear", held: "hold", hid: "hide", hidden: "hide", led: "lead", lay: "lie", lain: "lie",
  meant: "mean", rose: "rise", risen: "rise", shook: "shake", shot: "shoot", stole: "steal",
  stolen: "steal", struck: "strike", tore: "tear", torn: "tear", fought: "fight", fed: "feed",
  hung: "hang", dug: "dig", bit: "bite", bitten: "bite", blew: "blow", blown: "blow", lent: "lend",
  sought: "seek", arose: "arise", arisen: "arise", children: "child", men: "man", women: "woman",
  people: "person", feet: "foot", teeth: "tooth", mice: "mouse", geese: "goose", lives: "life",
  knives: "knife", wives: "wife", leaves: "leaf", better: "good", best: "good", worse: "bad",
  worst: "bad", more: "much", most: "much", less: "little", least: "little", data: "data",
};

/** 단어의 가능한 원형 후보 생성 */
function lemmaCandidates(w: string): string[] {
  const c = new Set<string>([w]);
  if (IRREGULAR[w]) c.add(IRREGULAR[w]);
  const add = (s: string) => s.length >= 2 && c.add(s);
  const undouble = (s: string) => (/(.)\1$/.test(s) ? s.slice(0, -1) : s);

  if (w.endsWith("ies")) add(w.slice(0, -3) + "y");
  if (w.endsWith("es")) add(w.slice(0, -2));
  if (w.endsWith("s")) add(w.slice(0, -1));
  if (w.endsWith("ied")) add(w.slice(0, -3) + "y");
  if (w.endsWith("ed")) {
    add(w.slice(0, -2));
    add(w.slice(0, -1));
    add(undouble(w.slice(0, -2)));
  }
  if (w.endsWith("ing")) {
    const s = w.slice(0, -3);
    add(s);
    add(s + "e");
    add(undouble(s));
    if (s.endsWith("y")) add(s.slice(0, -1) + "ie");
  }
  if (w.endsWith("ier")) add(w.slice(0, -3) + "y");
  if (w.endsWith("iest")) add(w.slice(0, -4) + "y");
  if (w.endsWith("er")) {
    add(w.slice(0, -2));
    add(w.slice(0, -1));
    add(undouble(w.slice(0, -2)));
  }
  if (w.endsWith("est")) {
    add(w.slice(0, -3));
    add(w.slice(0, -2));
    add(undouble(w.slice(0, -3)));
  }
  if (w.endsWith("ily")) add(w.slice(0, -3) + "y");
  if (w.endsWith("ly")) {
    add(w.slice(0, -2));
    add(w.slice(0, -2) + "e");
  }
  if (w.endsWith("ness")) add(w.slice(0, -4));
  if (w.endsWith("ful")) add(w.slice(0, -3));
  if (w.startsWith("un") && w.length > 4) add(w.slice(2));
  return [...c];
}

const LEVEL_SET: Record<Level, Set<string>> = {
  elementary: ELEM_SET,
  middle: MIDDLE_SET,
  high: HIGH_SET,
};

/** 단어가 해당 학교급 수준 안에 있는지 */
export function isWithinLevel(word: string, level: Level): boolean {
  const w = word.toLowerCase().replace(/’/g,"'").replace(/^'+|'+$/g, "");
  if (!w || /\d/.test(w)) return true;
  if (w.includes("'")) return isWithinLevel(w.split("'")[0].replace(/n$/, ""),level) || isWithinLevel(w.split("'")[0],level);
  if (w.includes("-")) return w.split("-").every(p=>!p||isWithinLevel(p,level));
  // Whole official list is a familiarity reference, not a school-level guarantee.
  const candidates = new Set(lemmaCandidates(w));
  for (const x of [...candidates]) {
    for (const suffix of ['able','er','ish','less','ly','ness','or','th','y','al','ical','ual','ation','ication','ful','ist','ity','ism','ize','ise','ment','ous','ance','ant','icant','ary','ence','ent','ship','ic','ify','ion','ive','ure']) {
      if(x.endsWith(suffix)&&x.length>suffix.length+2){const base=x.slice(0,-suffix.length);candidates.add(base);candidates.add(base+'e');if(base.endsWith('i'))candidates.add(base.slice(0,-1)+'y');}
    }
    for(const prefix of ['un','in','il','im','ir','en','em','inter','mis','re','dis'])if(x.startsWith(prefix)&&x.length>prefix.length+2)candidates.add(x.slice(prefix.length));
  }
  if([...candidates].some(x=>official.has(x)||MIDDLE_SET.has(x)))return true;

  return false;
}

export interface VocabToken {
  text: string;
  /** 영어 단어 토큰 여부 */
  isWord: boolean;
  /** 학교급 수준 초과 여부 */
  flagged: boolean;
}

/** 텍스트를 토큰으로 나누고 수준 초과 단어 표시 */
export function tokenizeWithLevel(text: string, level: Level, extra: Set<string> = new Set()): VocabToken[] {
  const tokens: VocabToken[] = [];
  const re = /[A-Za-z]+(?:['’-][A-Za-z]+)*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) tokens.push({ text: text.slice(last, m.index), isWord: false, flagged: false });
    const word = m[0].replace(/’/g, "'");
    const before = text.slice(0, m.index).trimEnd();
    const sentenceStart = before === "" || /[.!?:"“\n]$/.test(before) || /(^|\n)\s*[MW]:\s*$/.test(text.slice(0, m.index));
    const isCapitalized = /^[A-Z]/.test(word);
    const lower = word.toLowerCase();
    let flagged = false;
    // 화자 표기(M:, W:), 한 글자 단어, 고유명사(문장 중간 대문자)는 제외
    if (word.length > 1 && !(isCapitalized && !sentenceStart)) {
      flagged = extra.has(lower) || !isWithinLevel(word, level);
    }
    tokens.push({ text: m[0], isWord: true, flagged });
    last = m.index + m[0].length;
  }
  if (last < text.length) tokens.push({ text: text.slice(last), isWord: false, flagged: false });
  return tokens;
}

/** 수준 초과 단어 목록 (중복 제거, 등장 순) */
export function findDifficultWords(text: string, level: Level, extra: Set<string> = new Set()): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of tokenizeWithLevel(text, level, extra)) {
    if (!t.flagged) continue;
    const key = t.text.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(key);
    }
  }
  return out;
}

