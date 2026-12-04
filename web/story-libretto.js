// Classical text is quoted as consecutive lines. New dialogue and physical bits are
// written for this adaptation. These public editions document the wording:
// https://tsg.gdsspt.edu.cn/info/1036/1429.htm (诗经 · 鹿鸣、采薇、击鼓、木瓜、子衿)
// https://zx.ankang.gov.cn/Content-2421908.html (诗经 · 子衿、采薇、鹿鸣)
// https://www.yueju.net/news/473.html (梁祝的同窗、送别与化蝶)
// https://www.beijing.gov.cn/renwen/sy/whkb/201907/t20190710_1866551.html (武家坡的返乡、试探与相认)
// https://www.mct.gov.cn/ggfw/zyjzzt/yanchu/yanchuwqhg/202411/t20241107_956108.html (金山留许、水斗、断桥)
export const poems=[
  {source:'先秦佚名 ·《诗经·郑风·子衿》',first:'青青子衿',last:'悠悠我心',options:['在水一方','悠悠我心','鼓瑟吹笙'],
    hint:'你的衣领是青的。下一句，我说的是自己的心。',reply:'梁兄，先生叫我释这个“悠”字，我可不敢说实话。'},
  {source:'先秦佚名 ·《诗经·小雅·鹿鸣》',first:'我有嘉宾',last:'鼓瑟吹笙',options:['杨柳依依','与子偕老','鼓瑟吹笙'],
    hint:'嘉宾既至，主人要奏乐。听，堂内是什么声？',reply:'哪来的嘉宾？这书案对面的位子，早给你留了。'},
  {source:'先秦佚名 ·《诗经·小雅·采薇》',first:'昔我往矣',last:'杨柳依依',options:['杨柳依依','悠悠我心','白露为霜'],
    hint:'先别说归来时的雨雪。你瞧，我们来时路旁长着什么？',reply:'当初一道去求学，柳叶还小。才一转眼，就送我回家了。'},
  {source:'先秦佚名 ·《诗经·卫风·木瓜》',first:'投我以木桃',last:'报之以琼瑶',options:['鼓瑟吹笙','报之以琼瑶','在河之洲'],
    hint:'你送我木桃，我该拿什么珍重的东西来回赠？',reply:'换你一卷旧书罢。哪天来祝家庄，再亲手还我。'},
  {source:'先秦佚名 ·《诗经·邶风·击鼓》',first:'执子之手',last:'与子偕老',options:['白露为霜','杨柳依依','与子偕老'],
    hint:'那年我们把两手一握，相约要一道走到什么时候？',reply:'梁兄，这一回，咱们不用在长亭道别了。'}
];
const option=(label,to,set)=>({label,to,set});
const line=(who,text,options,other={})=>({who,text,options,...other});
const next=(label,to)=>[option(label,to)];
const walk=(who,text,prop,x,to,other={})=>({who,text,prop,x,to,kind:'walk',...other});
const verse=(index,to)=>({kind:'verse',index,to});
const end='@end';
const LP='祝英台', LH='梁山伯', WP='薛平贵', WH='王宝钏', BP='白素贞',BH='许仙',F='法海';
export const libretti={
  liangzhu:[
    {
      start:line(LP,'梁兄，明儿我便要辞别书院。陪我对几句诗，好么？',[
        option('英台请出上句','collar',{invite:'playful'}),option('把书收起，凭记性来','collar',{invite:'memory'})]),
      collar:verse(0,'desk'),
      desk:walk(LH,s=>s.invite==='memory'?'教我猜中了。且看看你案上压着什么？':'你不说，我也不追问。过去瞧瞧书案吧。','book',1195,'guest'),
      guest:verse(1,'goodbye'),
      goodbye:line(LH,'这张书案我替你看着。明早山门前，我送你一程。',next('合上书卷',end),{effect:'closebook'})
    },
    {
      start:line(LP,'梁兄，你还记得初来路上的那排柳树么？',next('同她走到柳下','willow')),
      willow:walk(LP,'就在前头。咱们一边走，一边对。','willow',1280,'farewell',{together:true}),
      farewell:verse(2,'token'),
      token:line(LH,'把这枝新柳收着吧。今日你赠我什么？',next('接她的上句','peach')),
      peach:verse(3,'lend'),
      lend:line(LH,'这卷书，我一定亲自去还。',next('把书收进袖中',end),{effect:'closebook'})
    },
    {
      start:line('场记','山伯访祝家庄时，英台已许他人。山伯病逝，英台到墓前还书。',next('听她翻到旧页','memory')),
      memory:line(LP,'梁兄，末一页还空着呢。你若听得见，再应我一声。',next('在记忆中应她','vow')),
      vow:verse(4,'flower'),
      flower:walk(LP,'书搁在花间罢，你看，是两只蝴蝶。','blossom',1150,'wings',{together:true}),
      wings:line(LH,'你飞慢些，这次换我跟着你。',next('与英台并翅','sky'),{effect:'butterflies'}),
      sky:line(LP,'不必回头，我在你身边。',next('随双蝶飞过花径',end),{effect:'butterflies'})
    }
  ],
  wjiapo:[
    {
      start:line(WH,'平贵从军西去，一别十八年。前些日子托雁捎书，也不知他收到了没有。',next('抬头看来人','ask')),
      ask:line('行路人','大嫂，请借问，薛平贵的寒窑往哪里走？',[
        option('他是我丈夫，你认得他？','letter',{stance:'hope'}),option('你先说，问他做什么？','guard',{stance:'guard'})]),
      letter:line('行路人','我从西凉来。他说长安有人等。你那封书，是拿什么写的？',next('告诉他，是血书','answer')),
      guard:line('行路人','我替故人捎句话。十八年过去了，他怕你早忘了他。',next('十八年，岂是一句话','answer')),
      answer:line(WH,s=>s.stance==='hope'?'血书是我写的。若你真的认识平贵，请说他身在何处！':'我自己守的窑、自己等的人，何须向陌生人交代。',next('提篮回窑','retreat')),
      retreat:walk(WH,'他嘴上说替人传话，却只管打听我。我得回窑去。','basket',1160,end)
    },
    {
      start:line(WP,'宝钏，门外是薛平贵。我在西凉接到你的血书，赶了三关才回来。',[
        option('先说清方才为何试我','apology',{proof:'apology'}),option('门不开。说一件窑里的旧事','stitch',{proof:'stitch'})]),
      apology:line(WP,'十八年认不清面貌，我偏还要试你的心。那问路人就是我，是我轻慢了你。',next('再问临行的一夜','night')),
      stitch:line(WP,'窑顶漏雨，你拿针替我缝好军衣，自己的袖口却还开着线。',next('把窑门留一道缝','night')),
      night:line(WH,s=>s.proof==='apology'?'你敢认这桩错，我便再听一句。出门那晚，我把什么留在你袖里？':'旧事说得上。临行夜里，我还缝了一样东西在你袖里。拿来我看。',next('等他递来旧袖','sleeve')),
      sleeve:walk(WP,'那块蓝布。你怕路上失了它，打了两个反针。如今线头还在。','sleeve',1080,'identify'),
      identify:line(WH,s=>s.proof==='apology'?'两针一长一短，是我的针脚。平贵，你抬起头，让我好好看看！':'两针一长一短，是我的针脚。你真是平贵！先前假装不识我，又是为何？',next('让他说完','own')),
      own:line(WP,'原是我心虚。让你等了十八年，倒拿话来试你。宝钏，我给你赔礼。',next('收起旧袖，开门',end),{effect:'bow'})
    },
    {
      start:line(WH,'人我认下了。十八年的日子，却不能只凭一声“回来了”就揭过去。',[
        option('先把这些年讲给我听','account',{home:'account'}),option('坐下吧，灶上还热着','warm',{home:'warm'})]),
      account:line(WP,'当年从军，流落西凉。后来有了安身之处，却叫你独守长安。这一桩桩，我都该亲口说。',next('听他从临行夜说起','hearth')),
      warm:line(WP,'这只粗碗，还放在灶边！让我生火吧。这回你坐，我来。',next('把碗递给他','hearth')),
      hearth:walk(WH,s=>s.home==='warm'?'盛两碗水。明日的柴，我们一道去拾。':'把灯移近些。我肯听，你也要听我说。','hearth',1195,'home',{together:true}),
      home:line(WH,s=>s.home==='warm'?'平贵，水还烫。你看，这两只碗，隔了十八年，又放到一处了。':'那封书到了，你也回了。今夜窑门开着，往后有话，咱们当面说。',next('在窑中团聚',end),{effect:'home'})
    }
  ],
  baishe:[
    {
      start:line(F,'许仙，我是金山寺法海。你妻白素贞本是蛇仙，今日我来收她。',next('转身唤妻','call'),{effect:'threat'}),
      call:line(BP,'官人，他的金钵一照，我便现形。不要站在钵口！',[
        option('她救过我的命','life',{pledge:'life'}),option('她是我明媒正娶的妻','wife',{pledge:'wife'})]),
      life:line(BH,'我许仙这条命，是娘子盗来仙草救的。她何曾害过我？',next('站到钵光前','curtain')),
      wife:line(BH,'我认得我妻子的心。禅师，你不能替我分辨恩爱。',next('赶到钵光前','curtain')),
      curtain:walk(BP,'钵口朝我转过来了。官人，到岸边那盏石灯旁！','stela',1060,'stop'),
      stop:line(F,'你执意相护，贫僧只好先将你留住。',next('迎住钵光',end),{effect:'threat'})
    },
    {
      start:line(F,'三道钵光横在岸上。许仙，你再往前一步，她便无处藏身。',next('看钵影怎么转','warn'),{effect:'threat'}),
      warn:line(BP,'官人，看脚下。金光一收，就有一步路可走。',next('应声穿阵','cross')),
      cross:{kind:'barrier',who:BH,text:'娘子，看着我。光收时，我就过去。',to:'relief'},
      relief:line(BP,'你过来了！钵光跟着你转，照不到我了。',[
        option('伸手扶她','hand',{shelter:'hand'}),option('以身挡住钵口','shield',{shelter:'shield'})]),
      hand:line(BH,'把手给我。我握着，就不会把你丢下。',next('携手退至旧桥',end),{effect:'hands'}),
      shield:line(BH,'钵光落在我背上便罢。娘子，向旧桥去！',next('护她退至旧桥',end),{effect:'shield'})
    },
    {
      start:line(F,'前头便是断桥。你可还要随她去？',[
        option('我自愿同她回家','stand',{promise:'home'}),option('请先听她自己开口','speak',{promise:'listen'})],{effect:'threat'}),
      stand:line(BH,'从前我怕过她，伤过她。这步桥，我愿陪她自己走。',next('回身迎她','bridge')),
      speak:line(BP,'法师，现形的是我，救人的也是我。官人留还是走，让他自己说。',next('我和娘子同行','bridge')),
      bridge:walk(BH,'到我身边来。断桥这端，是咱们回去的路。','hand',1170,'clear',{together:true}),
      clear:line(BP,s=>s.shelter==='hand'?'握紧。方才你在雨里抓住我的手，到这里也没松。':'你衣背都湿透了。过了这头，我替你晾干它。',next('两人一道走过','after'),{effect:'hands'}),
      after:line('场记','夫妻越过断桥，法海收钵止步。这一程，两人平安过了。',next('合上此折',end),{effect:'home'})
    }
  ]
};
