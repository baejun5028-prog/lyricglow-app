// 목록에 없는 곡의 분위기와 소재를 가사에서 읽는다. 영어, 한국어, 일본어, 스페인어, 포르투갈어, 프랑스어
const FEEL = (() => {
  const P = '(?:가|이|은|는|을|를|에|의|도|와|과|로|으로|만|처럼|에서|에게|까지|부터|들|들이|들을|들은|야|아|여|속|속에|속에서|이야|같은|같이|보다|마저|조차|이여|아래|위에|위로|사이|사이로)?$'; // 한국어 낱말 뒤에 붙는 말
  const ko = (exact, stem) => new RegExp((exact ? `^(?:${exact})${P}` : '^$') + (stem ? `|^(?:${stem})` : ''), 'u');
  // 분위기: [한국어 낱말, 한국어 줄기, 일본어, 스페인어·포르투갈어·프랑스어]
  const MOOD = {
    neon: ['밤|오늘밤|불빛|도시|거리|새벽|한밤|빛', '반짝|빛나|빛난|네온|밤새|밤거리|야경', '夜|今夜|街|光|灯|ネオン|真夜中|輝', 'noche|noches|luz|luces|ciudad|calle|noite|luzes|cidade|rua|nuit|nuits|lumière|ville'],
    ember: ['불|불꽃|태양|열기|연기|재|지옥', '타올라|타오르|불태|뜨거|뜨겁|불타|태워', '炎|火|燃|太陽|熱|煙', 'fuego|arde|quema|calor|infierno|sol|fogo|queima|inferno|feu|brûle|soleil'],
    ice: ['겨울|눈꽃|첫눈|함박눈|얼음|바람', '차가|차갑|추워|추운|얼어|시린', '冬|雪|氷|寒|凍|冷', 'frío|fría|invierno|nieve|hielo|frio|inverno|neve|gelo|hiver|neige|froid'],
    rain: ['비|빗속|빗물|빗소리|눈물|바다|파도|강물|물결|우산', '울어|울고|우는|울지|울었|젖어|잠겨', '雨|涙|海|波|泣|傘|雫|川', 'lluvia|llorar|llora|lloro|llorando|lágrimas|mar|agua|olas|chuva|chorar|chora|lágrima|água|pluie|pleure|pleurer|larmes|mer'],
    space: ['별|별빛|달|달빛|하늘|우주|천사|날개|구름|은하수|행성', '날아|날고|날개|떠올라', '星|月|空|宇宙|天使|翼|雲|銀河|飛', 'estrella|estrellas|luna|cielo|ángel|volar|estrela|estrelas|lua|céu|anjo|voar|étoile|étoiles|lune|ciel|ange'],
    love: ['사랑|마음|입술|그대|너|키스|심장|가슴|연인|품', '사랑해|사랑하|좋아해|설레|두근|안아', '愛|恋|好き|キス|胸|抱', 'amor|amo|quiero|besos|beso|corazón|labios|querer|beijo|coração|amar|aime|amour|cœur|baiser'],
    gold: ['돈|금|왕|왕관|보석|다이아', '부자|황금|플렉스', '金|王|宝|ダイヤ', 'dinero|oro|rey|reina|diamantes|billetes|plata|dinheiro|ouro|rei|rainha|argent|roi|reine|diamant'],
    party: ['춤|파티|음악|리듬|축제|술|잔', '춤추|춤을|흔들어|신나|놀아|뛰어|마셔', '踊|パーティ|祭|リズム|音楽|騒', 'baila|bailar|bailando|baile|fiesta|perreo|perrea|ritmo|música|discoteca|dança|dançar|festa|danse|danser|fête'],
    steel: ['전쟁|승리|힘|세상|주먹|전사|총', '싸워|싸움|이겨|강해|일어나|부셔|무너', '戦|勝|強|力|銃|立ち上', 'guerra|pelear|fuerza|fuerte|ganar|pistola|soldado|lutar|luta|força|guerre|force|combat'],
    glitch: ['괴물|독|위험|악마|게임', '미쳐|미친|미쳤|나빠|나쁜|위험|돌아버', '狂|毒|怪物|悪|危険|嘘', 'loco|loca|locura|veneno|malo|mala|peligro|louco|louca|perigo|fou|folle|danger|monstre'],
    film: ['추억|기억|사진|어제|여름|가을|시절|그때|옛날|안녕|편지|이별', '그리워|그리운|잊지|잊을|잊혀|헤어|떠나|지나간|돌아가|보고싶|보고', '思い出|記憶|写真|昨日|夏|秋|忘|さよなら|別れ|懐かし', 'recuerdo|recuerdos|ayer|verano|olvidar|adiós|extraño|foto|saudade|lembrança|ontem|verão|esquecer|adeus|souvenir|souvenirs|hier|été|oublier|adieu'],
    road: ['길|차|도로|여행|기차|버스|바퀴', '달려|달리|떠나자|운전|질주', '道|車|走|旅|電車|駅', 'carretera|camino|coche|carro|correr|tren|viaje|estrada|correndo|viagem|route|voiture|courir|voyage'],
    dark: ['어둠|죽음|그림자|상처|외로움|혼자|고통|피|악몽|끝', '어두|아파|아픈|외로|외롭|무서|두려|죽을|죽어|혼자', '闇|死|影|傷|孤独|独り|一人|痛|怖|血', 'oscuridad|muerte|muerto|sombra|dolor|solo|sola|sangre|miedo|escuridão|morte|sombra|dor|sozinho|sozinha|sangue|medo|noir|mort|ombre|douleur|seul|seule|sang|peur'],
    xmas: ['크리스마스|산타|루돌프|트리', '메리|크리스마스', 'クリスマス|サンタ', 'navidad|natal|noël'],
  };
  const JA = {}, KO = {}, LA = {}, U = s => new RegExp(`^(?:${s})$`, 'u');
  for (const k in MOOD) { const [a, b, j, l] = MOOD[k]; KO[k] = ko(a, b); JA[k] = new RegExp(j, 'u'); LA[k] = U(l); }
  // 소재: 노래에 나오는 물건이나 장면 → 그 노래에 어울리는 자막 재질 (앞에 있을수록 먼저)
  const THING = {
    letter: ['page under leak', 'letter|letters|write|writing|wrote|written|mail|pen|envelope|carta|cartas|lettre', ko('편지|손편지|엽서|우표', '적어|편지'), '手紙|便箋|綴'],
    photo: ['leak vhs', 'photo|photos|photograph|photographs|picture|pictures|polaroid|camera|kodak|foto|fotos', ko('사진|카메라|필름', '찍어'), '写真|カメラ'],
    phone: ['scan dotted offset', 'phone|call|calling|called|text|texting|message|messages|dial|ring|telephone|hello|llamada|teléfono|celular|ligar|allô|téléphone', ko('전화|문자|메시지|답장|카톡|여보세요', '전화'), '電話|メール|メッセージ|既読'],
    train: ['long under sunset', 'train|trains|station|subway|railroad|platform|tren|metro|gare', ko('기차|지하철|역|막차|첫차|버스', ''), '電車|駅|列車|線路|終電'],
    plane: ['afterimage under flare', 'airplane|plane|airport|flight|passport|travel|traveling|suitcase|avión|avião|avion', ko('비행기|공항|여행|여권', '여행'), '飛行機|空港|旅'],
    drive: ['drive sunset long', 'drive|driving|car|cars|highway|ride|riding|wheel|wheels|engine|freeway|road|roads|gasoline|headlights|carro|coche|carretera|estrada|voiture|route', ko('차|도로|고속도로|운전대', '운전|달려|달리|질주'), '車|高速|ドライブ|走'],
    dance: ['disco tri solid', 'dance|dancing|dancin|dancer|disco|groove|boogie|dancefloor|baila|bailar|bailando|baile|perreo|dançar|dança|danse|danser', ko('춤|댄스|디스코', '춤추|춤을|흔들'), '踊|ダンス|ディスコ'],
    money: ['foil chrome long', 'money|cash|dollar|dollars|bands|rich|bank|gold|diamond|diamonds|dinero|billetes|dinheiro|oro|argent', ko('돈|보석|다이아|지갑', '부자|황금'), '金|宝石|ダイヤ'],
    movie: ['press flare fog', 'movie|movies|film|films|scene|scenes|actor|actress|hollywood|cinema|script|película|cine|filme|cinéma', ko('영화|주인공|장면|극장|드라마', ''), '映画|主人公|シーン|ドラマ|物語'],
    game: ['scan dotted rgb', 'game|games|player|players|level|arcade|nintendo|score|juego|jogo|jeu', ko('게임|레벨|오락실', ''), 'ゲーム|レベル'],
    music: ['tri offset vhs', 'radio|song|songs|melody|melodies|sing|singing|singin|guitar|piano|music|canción|canciones|canta|cantar|música|chanson|chanter|musique', ko('노래|멜로디|라디오|음악|기타|피아노', '노래|부르'), '歌|メロディ|ラジオ|音楽|ギター|ピアノ'],
    stage: ['press flare foil', 'stage|show|spotlight|curtain|curtains|applause|audience|famous|star|superstar|circus|clown|escenario|palco|scène', ko('무대|조명|박수|커튼|관객|삐에로|피에로', ''), 'ステージ|舞台|スポットライト|ピエロ|幕'],
    style: ['press offset foil', 'mirror|dress|dresses|model|fashion|lipstick|makeup|pretty|gucci|prada|chanel|vogue|espejo|vestido|espelho|miroir|robe', ko('거울|드레스|화장|립스틱|향수|구두', '예뻐|예쁜'), '鏡|ドレス|口紅|香水'],
    past: ['vhs leak afterimage retro', 'remember|memory|memories|yesterday|yesterdays|nostalgia|childhood|recuerdo|recuerdos|recuerda|ayer|saudade|souvenir|souvenirs|hier', ko('추억|기억|그때|옛날|시절|어제', '그리워|그리운|기억'), '思い出|記憶|昨日|あの頃|あの日|懐かし'],
    draw: ['sketch ink', 'draw|drawing|drew|paint|painting|painted|canvas|sketch|crayon|dibujar|pintar|dessine', ko('그림|물감|크레파스|도화지', '그려|그린'), '絵|描|キャンバス'],
    flower: ['leak puff', 'flower|flowers|rose|roses|garden|bloom|blooming|daisy|petals|spring|flor|flores|rosa|rosas|jardín|jardim|fleur|fleurs|printemps', ko('꽃|꽃잎|봄|봄날|정원|장미|벚꽃|나비|꽃길', '피어'), '花|桜|春|薔薇|咲'],
    fire: ['flame leak', 'fire|burn|burning|burns|flame|flames|fuego|arde|quema|fogo|feu', ko('불|불꽃|화염', '타올|타오르|불타|불태'), '炎|燃|火'],
    snow: ['crystal fog afterimage', 'snow|ice|frozen|winter|freezing|frost|nieve|hielo|invierno|neve|neige|hiver', ko('첫눈|눈꽃|겨울|얼음|함박눈', '얼어'), '雪|冬|氷|凍'],
    sea: ['water ripple', 'ocean|sea|waves|wave|beach|shore|sail|underwater|drown|drowning|mar|olas|playa|praia|ondas|océan|mer|plage', ko('바다|파도|해변|물결|파랑|섬', '헤엄'), '海|波|渚|浜|溺'],
    rainy: ['pour fog ripple', 'rain|raining|umbrella|storm|thunder|lluvia|chuva|pluie', ko('비|빗속|빗물|빗소리|우산|장마|소나기', ''), '雨|傘'],
    night: ['flare slice sunset', 'neon|midnight|city|streetlights|downtown|lights|ciudad|luces|cidade|ville', ko('불빛|도시|네온|새벽|한밤|야경|밤거리', '반짝'), '街|灯り|ネオン|真夜中|東京|シティ'],
    stars: ['stars crystal flare', 'stars|galaxy|constellation|universe|starlight|moonlight|estrellas|estrelas|étoiles|universo', ko('별|별빛|별자리|은하수|우주', ''), '星|銀河|宇宙'],
    west: ['sand ink', 'cowboy|cowboys|whiskey|truck|trucks|boots|country|saddle|horse|horses|outlaw|tennessee|texas|bourbon|dirt|caballo|rancho', ko('들판|말', ''), 'カウボーイ|荒野'],
    fight: ['flip sand chrome', 'fight|fighter|fighting|war|warrior|battle|champion|champions|army|soldier|victory|revolution|guerra|batalla|soldado|guerre', ko('전쟁|전사|승리|챔피언|싸움', '싸워|이겨'), '戦|勝利|革命|闘'],
    ghost: ['smoke drip hollow', 'ghost|ghosts|haunted|haunt|monster|monsters|demon|demons|devil|devils|vampire|zombie|grave|nightmare|blood|diablo|demonio|sangre|demônio|diable|fantôme', ko('유령|괴물|악마|악몽|귀신|피', ''), '幽霊|怪物|悪魔|悪夢|亡霊|血'],
    school: ['sketch page', 'school|class|classroom|teacher|homework|graduation|prom|college|escuela|escola|école', ko('학교|교실|선생님|졸업|숙제|교복', '졸업'), '学校|教室|先生|卒業|制服'],
    book: ['page fog', 'story|stories|book|books|page|pages|chapter|poem|poetry|headline|headlines|historia|libro|história|livro|histoire|livre', ko('이야기|책|페이지|소설|시|일기|일기장', ''), '物語|本|ページ|小説|日記'],
    crown: ['foil chrome', 'king|queen|crown|throne|kingdom|royal|royals|castle|rey|reina|corona|rei|rainha|roi|reine', ko('왕|여왕|왕관|왕자|공주|성', ''), '王|女王|王様|姫|城'],
    sweet: ['puff offset', 'sugar|candy|honey|cherry|strawberry|cake|chocolate|gum|lollipop|lemonade|sweet|azúcar|dulce|caramelo|doce|sucre', ko('사탕|초콜릿|설탕|딸기|캔디|체리|케이크', '달콤|달달'), '砂糖|飴|チョコ|苺|甘'],
    stitch: ['ink smoke', 'stitch|stitches|thread|needle|sewn|patch|scar|scars|hilo|cicatriz|cicatrices', ko('흉터|상처|바늘|실', '꿰매'), '傷|糸|針|縫'],
    phoneless: ['scan rgb dotted', 'robot|computer|digital|internet|online|screen|system|signal|electric|machine|cyber', ko('로봇|컴퓨터|신호|화면|인터넷', ''), 'ロボット|電脳|信号|画面|機械'],
    xmas: ['crystal puff foil', 'christmas|santa|jingle|mistletoe|reindeer|sleigh|noel|navidad|natal|noël', ko('크리스마스|산타|루돌프|캐럴', '크리스마스'), 'クリスマス|サンタ|トナカイ'],
    wall: ['graffiti rgb', 'street|streets|block|hood|gang|brooklyn|compton|bronx|barrio|calle|calles|rua|favela|quartier|rue', ko('거리|골목|동네', ''), '路地|ストリート|渋谷|新宿'],
  };
  const T = Object.entries(THING).map(([k, [on, la, k2, ja]]) => ({ k, on: on.split(' '), la: U(la), ko: k2, ja: new RegExp(ja, 'u') }));
  const bare = w => w.toLowerCase().replace(/[’']/g, "'").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  const hit = (la, k, j, w) => /[\u3040-\u30ff\u4e00-\u9fff]/.test(w) ? j.test(w) : /[가-힣]/.test(w) ? k.test(w) : la.test(w);
  const mood = (k, w) => !!KO[k] && hit(LA[k], KO[k], JA[k], w);
  // 제목은 크게, 가사는 나온 만큼 센다. 같은 줄이 되풀이되는 후렴도 그대로 센다
  function things(title, lines, seg) {
    const n = lines.reduce((s, l) => s + l.words.length, 0) || 1, count = {}, got = Object.create(null);
    lines.forEach(l => l.words.forEach(w => { const b = bare(w.text); if (b) count[b] = (count[b] || 0) + 1; }));
    for (const w in count) for (const t of T) if (hit(t.la, t.ko, t.ja, w)) got[t.k] = (got[t.k] || 0) + Math.min(6, 100 * count[w] / n) * (/[가-힣\u3040-\u30ff\u4e00-\u9fff]/.test(w) ? .8 : 1);
    title.split(/[([]/)[0].split(/\s+/).forEach(w => { const b = bare(w); if (b) for (const t of T) if (hit(t.la, t.ko, t.ja, b)) got[t.k] = (got[t.k] || 0) + 7; });
    return T.filter(t => got[t.k] >= 1.5).map(t => ({ k: t.k, on: t.on, n: got[t.k] })).sort((a, b) => b.n - a.n);
  }
  return { mood, things, THING: T };
})();
if (typeof module !== 'undefined') module.exports = FEEL;
