// All numbers in this catalog are Duskbound balance, not original gem-level values.
const skills=[
 ['bolt','Winter Orb','❄','#a7dfff','spell projectile cold area channel hit','Парящая сфера стреляет холодом и замедляет.'],
 ['orbit','Blade Vortex','◈','#79dbdd','spell physical area duration hit','Вращающиеся клинки поражают при контакте.'],
 ['nova','Righteous Fire','✺','#ffad64','fire area dot','Постоянная огненная аура; расходует 0,25% жизни/с.'],
 ['lightning','Kinetic Fusillade','ϟ','#d9b5ff','attack physical projectile area hit','Кинетический веер снарядов с небольшими взрывами.'],
 ['minion','Raise Spectre','♙','#a4e8ce','minion projectile physical hit','Призраки следуют за героем и стреляют самостоятельно.'],
 ['knives','Ethereal Knives','⌁','#d3e8df','spell physical projectile hit','Веер из пяти физических клинков.'],
 ['brand','Penance Brand','♧','#eee1ad','spell lightning area duration brand hit','Бренд прикрепляется к врагу, накапливает энергию и взрывается.'],
 ['cyclone','Cyclone of Tumult','⟳','#a9d9cf','attack physical melee area channel hit','Частые круговые удары вокруг движущегося героя.'],
 ['trap','Fire Trap','♨','#fa975f','spell fire area trap duration hit dot','Ловушка срабатывает рядом с врагом, оставляя горящую землю.'],
 ['slam','Earthshatter','⛰','#d8b387','attack physical melee area slam hit','Задержанный удар по земле и пять последующих шипов.'],
 ['spirits','Summon Raging Spirit','♙','#ffba78','minion fire melee duration hit','Временные огненные духи преследуют врагов и кусают.'],
 ['drain','Essence Drain','●','#a995da','spell chaos projectile duration hit dot','Хаос-снаряд накладывает непередаваемый урон со временем.'],
 ['flicker','Flicker Strike','↯','#f1afb6','attack physical melee hit','Телепортация к ближайшей доступной цели и удар.'],
 ['arc','Arc','ϟ','#c5b9ff','spell lightning chain hit','Молния перескакивает между разными целями.'],
 ['spark','Spark','✧','#e4e28d','spell lightning projectile duration hit','Искры летят в разные стороны и отражаются от препятствий.'],
 ['fireball','Fireball','☄','#ff9367','spell fire projectile area hit','Огненный шар взрывается при столкновении.'],
 ['iceNova','Ice Nova','❅','#a4e2ff','spell cold area hit','Кольцо холода вокруг героя поражает и охлаждает.'],
 ['strike','Lightning Strike','⚡','#e8d895','attack lightning melee projectile hit','Ближний удар выпускает три молнии веером.'],
 ['toxic','Toxic Rain','☂','#a1c778','attack chaos projectile area duration dot','Залп спор создаёт несколько областей хаос-урона со временем.'],
 ['bladefall','Bladefall','⋮','#b5d6c6','spell physical area duration hit','Пять последовательных залпов клинков падают на землю.'],
 ['frostBomb','Frost Bomb','❆','#a4daee','spell cold area duration hit','Кристалл ослабляет холодное сопротивление и регенерацию; через 1 с взрывается.'],
 ['flameWall','Flame Wall','♨','#fa854f','spell fire area duration dot','Проходимая огненная стена; союзные снаряды получают 8 fire damage один раз за стену.'],
 ['stormOrb','Orb of Storms','ϟ','#c8b0ff','spell lightning area duration chain hit','Стационарная сфера выпускает цепные молнии; собственное заклинание рядом вызывает дополнительный разряд.'],
 ['ballLightning','Ball Lightning','◎','#e3ceff','spell lightning projectile area duration chain hit','Медленная сфера поражает молниями, без контактного попадания; залп делит задержку поражения одной цели.'],
 ['comet','Comet','☄','#b4eaff','spell cold area hit','Предупреждение 0,75 с, затем падение льда и холодный взрыв.'],
 ['iceStrike','Ice Strike','❄','#9fe0f4','attack cold melee area hit','Серия 30/30/54; третий удар шире и медленнее. Любое оружие — локальная адаптация.'],
];
export const ACTIVE_SKILLS=Object.freeze(Object.fromEntries(skills.map(([id,name,icon,color,tags,description])=>[id,Object.freeze({id,name,icon,color,tags:Object.freeze(tags.split(' ')),description:'Адаптация Duskbound: '+description,type:'weapon',max:6})])));
const tag=(id,t)=>ACTIVE_SKILLS[id]?.tags.includes(t);
const hit=id=>tag(id,'hit'),spell=id=>tag(id,'spell')&&hit(id)&&!tag(id,'minion'),attack=id=>tag(id,'attack')&&hit(id),projectile=id=>tag(id,'projectile')&&hit(id);
const supports=[
 ['infused','Infused Channelling','◎','+15% урона/ранг; после 0,5 с стояния на 10%/ранг короче перезарядка.',id=>tag(id,'channel')],
 ['burning','Burning Damage','♨','+30% огненного DoT/ранг.',id=>tag(id,'fire')&&tag(id,'dot')],
 ['volley','Greater Volley','⋙','+2 снаряда/ранг; на 15% меньше урона снаряда/ранг.',id=>tag(id,'projectile')],
 ['unleash','Greater Unleash','◈','Blade Vortex: +1 клинок/ранг; другие заклинания повторяются, на 20% меньше урона повторов.',id=>spell(id)&&!tag(id,'channel')&&!tag(id,'brand')&&!tag(id,'trap')&&id!=='stormOrb'],
 ['minion_damage','Minion Damage','♙','+30% урона приспешников/ранг.',id=>tag(id,'minion')],
 ['pierce','Pierce','➶','+1 пробиваемая цель/ранг.',id=>projectile(id)&&id!=='ballLightning'],
 ['area','Increased Area of Effect','⊙','+20% радиуса/ранг.',id=>tag(id,'area')],
 ['critical','Increased Critical Damage','✦','10% базовый шанс крита; +0,4 множителя/ранг.',hit],
 ['added_fire','Added Fire Damage','♨','Добавляет 20% исходного урона попадания огнём/ранг.',id=>hit(id)&&!tag(id,'minion')],
 ['added_lightning','Added Lightning Damage','ϟ','Добавляет 20% исходного урона попадания молнией/ранг.',id=>hit(id)&&!tag(id,'minion')],
 ['cold_pen','Cold Penetration','❄','Попадания игнорируют 10% сопротивления холоду/ранг.',id=>hit(id)&&tag(id,'cold')],
 ['fire_pen','Fire Penetration','♨','Попадания игнорируют 10% сопротивления огню/ранг.',id=>hit(id)&&tag(id,'fire')],
 ['lightning_pen','Lightning Penetration','ϟ','Попадания игнорируют 10% сопротивления молнии/ранг.',id=>hit(id)&&tag(id,'lightning')],
 ['chain','Chain','⌁','+1 цепь/ранг; на 10% меньше урона попадания/ранг.',id=>projectile(id)||tag(id,'chain')],
 ['returning','Returning Projectiles','↩','Снаряды возвращаются один раз; на 20% меньше урона.',id=>projectile(id)&&id!=='spark'&&id!=='ballLightning'],
 ['echo','Spell Echo','◎','+1 повтор заклинания (Blade Vortex: +1 клинок); на 10% меньше урона; +10% скорости/ранг.',id=>spell(id)&&!tag(id,'channel')&&!tag(id,'trap')&&!tag(id,'brand')&&id!=='stormOrb'],
 ['faster_attacks','Faster Attacks','»','+15% скорости атак/ранг.',id=>tag(id,'attack')],
 ['faster_casting','Faster Casting','⌛','+15% скорости сотворения/ранг.',id=>spell(id)&&!tag(id,'dot')],
 ['multistrike','Multistrike','⋙','+2 повторных ближних удара; на 20% меньше урона.',id=>attack(id)&&tag(id,'melee')&&!tag(id,'channel')&&!tag(id,'slam')],
 ['controlled','Controlled Destruction','◆','На 20% больше урона попадания/ранг; на 80% меньше шанса крита.',spell],
 ['elemental_focus','Elemental Focus','◇','На 20% больше стихийного урона попадания/ранг; не накладывает стихийные состояния.',id=>hit(id)&&!tag(id,'minion')&&['fire','cold','lightning'].some(t=>tag(id,t))],
 ['concentrated','Concentrated Effect','⊗','На 20% больше урона области/ранг; радиус на 25% меньше.',id=>tag(id,'area')],
];
export const SUPPORT_GEMS=Object.freeze(Object.fromEntries(supports.map(([id,name,icon,description,accept])=>[id,Object.freeze({id,name,icon,description:'Наш баланс: '+description,type:'support',max:3,color:'#c5b9ff',tags:Object.freeze(['support']),compatible:Object.freeze(Object.keys(ACTIVE_SKILLS).filter(accept))})])));
export const compatibleSupports=id=>Object.values(SUPPORT_GEMS).filter(s=>s.compatible.includes(id));
export function applyGemSupports(run,id,values){
 const def=ACTIVE_SKILLS[id];if(!def)return values;
 const links=run.links[id]||{},rank=s=>SUPPORT_GEMS[s]?.compatible.includes(id)?Math.max(0,Math.min(3,links[s]||0)):0;
 const hit=def.tags.includes('hit'),initialDamage=values.damage;let hitMultiplier=1;
 values.dotDamage=(values.nativeDotDamage??values.damage)*(id==='flameWall'?1:.7);
 values.area*=1+.2*rank('area');if(rank('concentrated')){values.area*=.75;values.damage*=1+.2*rank('concentrated');}
 values.projectiles+=2*rank('volley');values.damage*=.85**rank('volley');values.pierce+=rank('pierce');
 values.chain=(values.chain||0)+rank('chain');hitMultiplier*=.9**rank('chain');
 if(rank('returning')){values.canReturn=true;hitMultiplier*=.8;}
 if(rank('critical')){values.critChance=Math.max(.1,values.critChance);values.critMultiplier+=.4*rank('critical');}
 if(rank('controlled')){hitMultiplier*=1+.2*rank('controlled');values.critChance*=.2;}
 if(rank('elemental_focus')){hitMultiplier*=1+.2*rank('elemental_focus');values.noElementalAilments=true;}
 values.cooldown/=1+.15*rank('faster_attacks')+.15*rank('faster_casting')+.1*rank('echo');
 values.repeats=rank('echo')?1:rank('multistrike')?2:rank('unleash')&&id!=='orbit'?Math.min(3,rank('unleash')):0;
 values.repeatMultiplier=rank('multistrike')||rank('unleash')?.8:.9;
 if(rank('echo'))hitMultiplier*=.9;if(rank('multistrike'))hitMultiplier*=.8;
 values.damage*=1+.15*rank('infused');if(run._stationary>=.5)values.cooldown*=Math.max(.7,1-.1*rank('infused'));
 if(def.tags.includes('minion'))values.damage*=1+.3*rank('minion_damage');
 values.dotMultiplier=def.tags.includes('fire')?1+.3*rank('burning'):1;
 if(id==='nova')values.damage*=values.dotMultiplier;
 if(hit){values.damage*=hitMultiplier;values.components||={[values.damageType]:values.damage};const sum=Object.values(values.components).reduce((a,b)=>a+b,0);const scale=sum?values.damage/sum:0;for(const t of Object.keys(values.components))values.components[t]*=scale;
  const base=values.damage;for(const [s,type]of [['added_fire','fire'],['added_lightning','lightning']])if(rank(s))values.components[type]=(values.components[type]||0)+(values.supportDamageByType?.[type]??base)*.2*rank(s)*(values.supportDamageByType?values.damage/Math.max(.001,initialDamage):1);
  values.damage=Object.values(values.components).reduce((a,b)=>a+b,0);
 }
 if(rank('concentrated'))values.dotDamage*=1+.2*rank('concentrated');values.dotDamage*=values.dotMultiplier;
 values.penetration={cold:.1*rank('cold_pen'),fire:.1*rank('fire_pen'),lightning:.1*rank('lightning_pen')};
 if(id==='orbit'){values.projectiles+=rank('unleash')+(rank('echo')?1:0);values.repeats=0;}
 values.projectiles=Math.min(30,Math.max(0,values.projectiles));values.cooldown=Math.max(.06,values.cooldown);
 return values;
}
