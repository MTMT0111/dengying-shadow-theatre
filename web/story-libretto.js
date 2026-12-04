// Classical text is quoted as consecutive lines. New dialogue and physical bits are
// written for this adaptation. These public editions document the wording:
// https://tsg.gdsspt.edu.cn/info/1036/1429.htm (诗经 · 鹿鸣、采薇、击鼓、木瓜、子衿)
// https://zx.ankang.gov.cn/Content-2421908.html (诗经 · 子衿、采薇、鹿鸣)
// https://www.yueju.net/news/473.html (梁祝的同窗、送别与化蝶)
// https://www.beijing.gov.cn/renwen/sy/whkb/201907/t20190710_1866551.html (武家坡的返乡、试探与相认)
// https://www.mct.gov.cn/ggfw/zyjzzt/yanchu/yanchuwqhg/202411/t20241107_956108.html (金山留许、水斗、断桥)
// The additional poems all predate the traditional setting of the lovers' tale.
// For the five new Shi Jing excerpts see the college library and Ankang editions above.
// https://www.shidianguji.com/book/RZ0472A/chapter/1lpjqus5jz955 (北大《儒藏》· 淇奥)
// https://yllhj.beijing.gov.cn/ztxx/bjhx/bzhz/201906/t20190606_759358.shtml (汉乐府·江南)
// https://www.shidianguji.com/zh/mingju/7621894376674951177 (少司命，四部丛刊景江南图书馆藏明覆宋本)
// https://jw.beijing.gov.cn/language/ywsh/201612/t20161219_1056515.html (风、雅、颂)
export const poems = [
  {source: '先秦佚名 ·《诗经·郑风·子衿》', first: '青青子衿', last: '悠悠我心',
   options: ['在水一方', '悠悠我心', '鼓瑟吹笙'],
   hint: '你的衣领是青的。下一句，我说的是自己的心。', reply: '梁兄，先生叫我释这个“悠”字，我可不敢说实话。'},
  {source: '先秦佚名 ·《诗经·小雅·鹿鸣》', first: '我有嘉宾', last: '鼓瑟吹笙',
   options: ['杨柳依依', '与子偕老', '鼓瑟吹笙'],
   hint: '嘉宾既至，主人要奏乐。听，堂内是什么声？', reply: '哪来的嘉宾？这书案对面的位子，早给你留了。'},
  {source: '先秦佚名 ·《诗经·小雅·采薇》', first: '昔我往矣', last: '杨柳依依',
   options: ['杨柳依依', '悠悠我心', '白露为霜'],
   hint: '先别说归来时的雨雪。你瞧，我们来时路旁长着什么？', reply: '当初一道去求学，柳叶还小。才一转眼，就送我回家了。'},
  {source: '先秦佚名 ·《诗经·卫风·木瓜》', first: '投我以木桃', last: '报之以琼瑶',
   options: ['鼓瑟吹笙', '报之以琼瑶', '在河之洲'],
   hint: '你送我木桃，我该拿什么珍重的东西来回赠？', reply: '换你一卷旧书罢。哪天来祝家庄，再亲手还我。'},
  {source: '先秦佚名 ·《诗经·邶风·击鼓》', first: '执子之手', last: '与子偕老',
   options: ['白露为霜', '杨柳依依', '与子偕老'],
   hint: '那年我们把两手一握，相约要一道走到什么时候？', reply: '梁兄，这一回，咱们不用在长亭道别了。'},
  {source: '先秦佚名 · 卫风《淇奥》', first: '如切如磋', last: '如琢如磨',
   options: ['如琢如磨', '与子偕老', '在水一方'],
   hint: '上句切磋骨牙，下句琢磨玉石。也是说你我问学。', reply: '你替我磨墨，我替你改字。同窗的工夫就在这里。'},
  {source: '汉乐府 ·《江南》', first: '江南可采莲', last: '莲叶何田田',
   options: ['杨柳依依', '莲叶何田田', '鱼戏莲叶东'],
   hint: '先望见连成片的叶子，鱼还没有游到跟前。', reply: '汉人的采莲歌真好唱。“田田”二字，像叶子一层挨着一层。'},
  {source: '先秦佚名 · 周南《关雎》', first: '关关雎鸠', last: '在河之洲',
   options: ['在河之洲', '白露为霜', '悠悠我心'],
   hint: '听见鸟鸣，再找鸟歇脚的地方。小洲在哪里？', reply: '梁兄，你总先认出书里的鸟，却听不出眼前人的话。'},
  {source: '先秦佚名 · 周南《桃夭》', first: '桃之夭夭', last: '灼灼其华',
   options: ['白露为霜', '在河之洲', '灼灼其华'],
   hint: '“华”是花。看桃枝上哪一处最亮？', reply: '《桃夭》唱的是新嫁。你替我簪了花，却还叫我贤弟。'},
  {source: '先秦佚名 · 秦风《蒹葭》', first: '蒹葭苍苍', last: '白露为霜',
   options: ['白露为霜', '鼓瑟吹笙', '与子偕老'],
   hint: '芦苇上凝着一层清冷的白色，是露遇寒而成。', reply: '从前隔水找人，如今你走在岸上，倒只顾替我看路。'},
  {source: '屈原 ·《九歌·少司命》', first: '悲莫悲兮生别离', last: '乐莫乐兮新相知',
   options: ['莲叶何田田', '乐莫乐兮新相知', '悠悠我心'],
   hint: '有别离之悲，也有初识之乐。“兮”字处，稍停一口气。', reply: '今儿才懂，楚辞一声“兮”里，能把说不出口的话留住。'},
  {source: '先秦佚名 · 郑风《野有蔓草》', first: '有美一人', last: '清扬婉兮',
   options: ['杨柳依依', '与子同袍', '清扬婉兮'],
   hint: '这诗写草野相逢，眼里所见，是那人的眉目。', reply: '书里说草野偶逢。我最珍重的，也是头一回看见你。'}
];

const option = (label,to,set) => ({label,to,set});
const line = (who,text,options,effect) => ({who,text,options,effect});
const verse = (index,to) => ({kind:'verse',index,to});
const actionLine = (who,text,to) => ({kind:'walk',who,text,to});

export const libretti = {
  liangzhu: [
    {
      start: line('祝英台', '梁兄，明儿我便要辞别书院。陪我对几句诗，好么？',
        [option('英台请出上句', 'collar', {invite: 'playful'}), option('把书收起，凭记性来', 'collar', {invite: 'memory'})]),
      collar: verse(0, 'desk'),
      desk: actionLine('梁山伯', s=>s.invite==='memory'?'教我猜中了。且看看你案上压着什么？':'你不说，我也不追问。过去瞧瞧书案吧。', 'grind'),
      guest: verse(1, 'guestTalk'),
      goodbye: line('梁山伯', '这张书案我替你看着。明早山门前，我送你一程。',
        [option('合上书卷', '@end')], 'closebook'),
      grind: verse(5, 'lotus'),
      lotus: verse(6, 'guest'),
      bird: verse(7, 'goodbye'),
      guestTalk: line('祝英台', '《鹿鸣》是宴客的雅乐。乡里的歌称风，宗庙祭歌称颂。咱们今日拿雅乐待同窗。',
        [option('翻到雎鸠的一页', 'bird')])
    },
    {
      start: line('祝英台', '梁兄，你还记得初来路上的那排柳树么？',
        [option('好，陪你走一程', 'willow')]),
      willow: actionLine('祝英台', '就在前头。咱们一边走，一边对。', 'farewell'),
      farewell: verse(2, 'flowers'),
      token: line('梁山伯', '把这枝新柳收着吧。今日你赠我什么？',
        [option('接她的上句', 'peach')]),
      peach: verse(3, 'chuci'),
      lend: line('梁山伯', '这卷书，我一定亲自去还。',
        [option('把书收进袖中', '@end')], 'closebook'),
      flowers: verse(8, 'reeds'),
      reeds: verse(9, 'token'),
      chuci: verse(10, 'lend')
    },
    {
      start: line('场记', '山伯访祝家庄时，英台已许他人。山伯病逝，英台到墓前还书。',
        [option('听她翻到旧页', 'memory')]),
      memory: line('祝英台', '梁兄，末一页还空着呢。你若听得见，再应我一声。',
        [option('听英台再读一首', 'grass')]),
      vow: verse(4, 'flower'),
      flower: actionLine('祝英台', '书搁在花间罢，你看，是两只蝴蝶。', 'wings'),
      wings: line('梁山伯', '你飞慢些，这次换我跟着你。',
        [option('与英台并翅', 'sky')], 'butterflies'),
      sky: line('祝英台', '不必回头，我在你身边。',
        [option('随双蝶飞过花径', '@end')], 'butterflies'),
      grass: verse(11, 'vow')
    }
  ],
  wjiapo: [
    {
      start: line('王宝钏', '平贵从军西去，一别十八年。前些日子托雁捎书，也不知他收到了没有。',
        [option('先拾起落下的家书', 'scrap')]),
      ask: line('行路人', '大嫂，请借问，薛平贵的寒窑往哪里走？',
        [option('他是我丈夫，你认得他？', 'letter', {stance: 'hope'}), option('你先说，问他做什么？', 'guard', {stance: 'guard'})]),
      letter: line('行路人', '我从西凉来。他说长安有人等。你那封书，是拿什么写的？',
        [option('到坡口瞧瞧', 'prints')]),
      guard: line('行路人', '我替故人捎句话。十八年过去了，他怕你早忘了他。',
        [option('先弄清他的来路', 'prints')]),
      answer: line('王宝钏', s=>s.stance==='hope'?'血书是我写的。若你真的认识平贵，请说他身在何处！':'我自己守的窑、自己等的人，何须向陌生人交代。',
        [option('提篮回窑', 'retreat')]),
      retreat: actionLine('王宝钏', '他嘴上说替人传话，却只管打听我。我得回窑去。', '@end'),
      scrap: line('王宝钏', '昨夜一阵风，把旧信带进了荠菜丛。折痕里还有那年灶边的灰。',
        [option('折好，放进袖里', 'ask')]),
      prints: line('王宝钏', '马蹄沾着沙，辔绳也磨白了。西来的路走不得假，他又为何不报姓名？',
        [option('回去当面问他', 'answer')])
    },
    {
      start: line('薛平贵', '宝钏，门外是薛平贵。我在西凉接到你的血书，赶了三关才回来。',
        [option('先说清方才为何试我', 'apology', {proof: 'apology'}), option('门不开。说一件窑里的旧事', 'stitch', {proof: 'stitch'})]),
      apology: line('薛平贵', '十八年认不清面貌，我偏还要试你的心。那问路人就是我，是我轻慢了你。',
        [option('再问临行的一夜', 'night')]),
      stitch: line('薛平贵', '窑顶漏雨，你拿针替我缝好军衣，自己的袖口却还开着线。',
        [option('把窑门留一道缝', 'night')]),
      night: line('王宝钏', s=>s.proof==='apology'?'你敢认这桩错，我便再听一句。出门那晚，我把什么留在你袖里？':'旧事说得上。临行夜里，我还缝了一样东西在你袖里。拿来我看。',
        [option('找出旧针线', 'needle')]),
      sleeve: actionLine('薛平贵', '缝在袖里的，是你舍不得扔的蓝布。你把两边的断口凑一凑。', 'identify'),
      identify: line('王宝钏', s=>s.proof==='apology'?'两针一长一短，是我的针脚。平贵，你抬起头，让我好好看看！':'两针一长一短，是我的针脚。你真是平贵！先前假装不识我，又是为何？',
        [option('让他说完', 'own')]),
      own: line('薛平贵', '原是我心虚。让你等了十八年，倒拿话来试你。宝钏，我给你赔礼。',
        [option('收起旧袖，开门', '@end')], 'bow'),
      needle: line('王宝钏', '这一块补丁是我当年裁剩的。若对得上军衣上的断边，我便认。',
        [option('带去比一比', 'sleeve')])
    },
    {
      start: line('王宝钏', '人我认下了。十八年的日子，却不能只凭一声“回来了”就揭过去。',
        [option('先把这些年讲给我听', 'account', {home: 'account'}), option('坐下吧，灶上还热着', 'warm', {home: 'warm'})]),
      account: line('薛平贵', '当年从军，流落西凉。后来有了安身之处，却叫你独守长安。这一桩桩，我都该亲口说。',
        [option('听他从临行夜说起', 'hearth')]),
      warm: line('薛平贵', '这只粗碗，还放在灶边！让我生火吧。这回你坐，我来。',
        [option('把碗递给他', 'hearth')]),
      hearth: actionLine('王宝钏', s=>s.home==='warm'?'盛两碗水。明日的柴，我们一道去拾。':'把灯移近些。我肯听，你也要听我说。', 'setTable'),
      home: line('王宝钏', s=>s.home==='warm'?'平贵，水还烫。你看，这两只碗，隔了十八年，又放到一处了。':'那封书到了，你也回了。今夜窑门开着，往后有话，咱们当面说。',
        [option('在窑中团聚', '@end')], 'home'),
      setTable: line('薛平贵', '你还留着两只碗。我来添水，你把这些年的委屈，一件件说给我听。',
        [option('把另一只碗递给他', 'home')])
    }
  ],
  baishe: [
    {
      start: line('法海', '许仙，我是金山寺法海。你妻白素贞本是蛇仙，今日我来收她。',
        [option('去找白素贞', 'call')], 'threat'),
      call: line('白素贞', '官人，他的金钵一照，我便现形。不要站在钵口！',
        [option('她救过我的命', 'life', {pledge: 'life'}), option('她是我明媒正娶的妻', 'wife', {pledge: 'wife'})]),
      life: line('许仙', '我许仙这条命，是娘子盗来仙草救的。她何曾害过我？',
        [option('站到钵光前', 'curtain')]),
      wife: line('许仙', '我认得我妻子的心。禅师，你不能替我分辨恩爱。',
        [option('赶到钵光前', 'curtain')]),
      curtain: actionLine('白素贞', '钵口朝我转过来了。官人，到岸边那盏石灯旁！', 'silk'),
      stop: line('法海', '你执意相护，贫僧只好先将你留住。',
        [option('迎住钵光', '@end')], 'threat'),
      silk: line('许仙', '柳根上挂着娘子的白绫，银线正朝石灯那边发亮。她留下了出路。',
        [option('取下白绫', 'stop')])
    },
    {
      start: line('法海', '三道钵光横在岸上。许仙，你再往前一步，她便无处藏身。',
        [option('听听娘子的办法', 'warn')], 'threat'),
      warn: line('白素贞', '官人，看脚下。金光一收，就有一步路可走。',
        [option('去揭石灯上的镇纸', 'seal')]),
      cross: {kind: 'barrier', to: 'relief'},
      relief: line('白素贞', '你过来了！钵光跟着你转，照不到我了。',
        [option('伸手扶她', 'hand', {shelter: 'hand'}), option('以身挡住钵口', 'shield', {shelter: 'shield'})]),
      hand: line('许仙', '把手给我。我握着，就不会把你丢下。',
        [option('携手退至旧桥', '@end')], 'hands'),
      shield: line('许仙', '钵光落在我背上便罢。娘子，向旧桥去！',
        [option('护她退至旧桥', '@end')], 'shield'),
      seal: line('白素贞', '金钵借灯结阵。揭下镇纸，灯影一暗，三重钵光便各有空隙。',
        [option('揭下镇纸', 'cross')])
    },
    {
      start: line('法海', '前头便是断桥。你可还要随她去？',
        [option('我自愿同她回家', 'stand', {promise: 'home'}), option('请先听她自己开口', 'speak', {promise: 'listen'})], 'threat'),
      stand: line('许仙', '从前我怕过她，伤过她。这步桥，我愿陪她自己走。',
        [option('回身迎她', 'bridge')]),
      speak: line('白素贞', '法师，现形的是我，救人的也是我。官人留还是走，让他自己说。',
        [option('我和娘子同行', 'bridge')]),
      bridge: actionLine('许仙', '到我身边来。断桥这端，是咱们回去的路。', 'latch'),
      clear: line('白素贞', s=>s.shelter==='hand'?'握紧。方才你在雨里抓住我的手，到这里也没松。':'你衣背都湿透了。过了这头，我替你晾干它。',
        [option('两人一道走过', 'after')], 'hands'),
      after: line('场记', '夫妻越过断桥，法海收钵止步。这一程，两人平安过了。',
        [option('合上此折', '@end')], 'home'),
      latch: line('许仙', '绫头系在桥栏，这端我拉住。娘子，你扶着它过来。',
        [option('一起收绫', 'clear')])
    }
  ]
};

// A station lives on the set. The player seeks it, then acts within reach.
// The same text can be resumed without taking another object or replaying a choice.
const station=(x,prop,objective,verb,extras={})=>({x,prop,objective,verb,...extras});
export const stations={
  liangzhu:[
    {start:station(790,'mate','去书窗下找祝英台','对谈'),desk:station(1195,'book','找书案，取走两人的课卷','取课卷',{take:'课卷'}),
     lotus:station(860,'mate','将课卷送还英台，接江南歌','交课卷',{give:'课卷'}),bird:station(1430,'flowers','在窗边听一对鸟鸣','听鸟鸣')},
    {start:station(845,'mate','去山门口与英台同行','对谈'),willow:station(1230,'willow','同去柳下，折一枝送别','折柳',{take:'柳枝',escort:true}),
     flowers:station(920,'blossom','寻路旁桃花，听英台问诗','赏花'),reeds:station(1380,'reeds','去芦苇边，辨清秋露','看芦苇'),
     token:station(800,'mate','把新柳亲手赠给英台','赠柳',{give:'柳枝',take:'诗卷'}),chuci:station(1280,'book','翻开分别时的卷尾','读卷尾')},
    {start:station(790,'blossom','到花径尽头，寻墓前遗卷','拾遗卷',{give:'诗卷',take:'遗卷'}),grass:station(1160,'mate','将遗卷送到英台手中','还遗卷',{give:'遗卷'}),
     flower:station(1410,'blossom','携手把书搁在花间','放书',{escort:true})}
  ],
  wjiapo:[
    {start:station(822,'basket','帮王宝钏到坡田收荠菜','收荠菜',{take:'菜篮'}),scrap:station(1230,'letter','在荠菜田边找旧家书','拾家书',{take:'旧家书'}),
     ask:station(945,'mate','提篮去坡口问陌生来客','问来路'),prints:station(1345,'tracks','到拴马桩旁查西来的蹄印','看蹄印'),
     answer:station(1000,'mate','带着家书追问来客','询问信使'),retreat:station(1440,'basket','收好菜篮，退回寒窑','收篮',{give:'菜篮'})},
    {start:station(1060,'mate','隔着窑门听来客自报名姓','隔门听'),night:station(1370,'door','到窑门边，追问临行的旧事','隔门问'),
     needle:station(815,'needle','到针线包找留下的补衣蓝布','取蓝布',{take:'蓝布'}),sleeve:station(1275,'mate','把蓝布与军衣断边相合','合断边',{give:'蓝布',take:'旧袖'}),
     identify:station(925,'sleeve','在灯下验清长短两枚针脚','验针脚'),own:station(1170,'mate','带旧袖请他讲清试探缘由','听赔礼',{give:'旧袖'})},
    {start:station(930,'mate','回到窑里，坐下把话说开','对谈'),hearth:station(1290,'hearth','去灶边取两只碗，生火添水','温碗',{take:'粗碗'}),
     setTable:station(835,'table','将热碗放上旧桌','摆碗',{give:'粗碗'}),home:station(1150,'mate','请他喝水，把这些年说完','共饮',{give:'旧家书'})}
  ],
  baishe:[
    {start:station(990,'monk','去湖堤察看挡路的持钵人','问来意'),call:station(731,'mate','在柳树下找到白素贞','找到娘子'),
     curtain:station(1190,'stela','查石灯投下的钵影','查看灯影'),silk:station(850,'silk','在柳根间寻找白绫','取白绫',{take:'白绫'}),
     stop:station(1145,'mate','把白绫交给素贞，掩护她撤开','护住娘子',{give:'白绫'})},
    {start:station(874,'monk','往雨岸去，探法海的钵阵','探阵'),warn:station(1090,'mate','靠近素贞，商量破阵','听计'),
     seal:station(547,'stela','揭下近岸石灯上的镇纸','揭镇纸',{take:'镇纸'}),relief:station(1430,'mate','穿过三重钵光，与素贞会合','接应',{give:'镇纸'})},
    {start:station(780,'monk','走到桥头回应法海','答法海'),bridge:station(1040,'mate','寻到白素贞，护送她过桥','携手',{escort:false}),
     latch:station(1480,'silk','带白素贞一起抵达桥栏系绫处','系白绫',{escort:true}),
     clear:station(1170,'mate','在断桥另一端，接住她的手','扶稳',{escort:true})}
  ]
};
