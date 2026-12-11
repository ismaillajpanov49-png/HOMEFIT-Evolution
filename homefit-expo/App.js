import React, {useEffect,useMemo,useState} from 'react';
import {View,Text,TextInput,Pressable,ScrollView,StyleSheet,Alert,StatusBar,Animated,Easing} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const C={bg:'#090f12',panel:'#111c20',panel2:'#19282c',green:'#b8f36b',text:'#f4f7f5',muted:'#91a3a2',line:'#26383b',cyan:'#66d9c4',amber:'#f4c66a'};
const tabs=['Главная','Тренировки','Питание','Прогресс','Профиль','Знания'];
const bands=['Жёлтая 5–15 lbs','Красная 15–35 lbs','Чёрная 20–55 lbs','Фиолетовая 35–85 lbs','Зелёная 50–125 lbs','Синяя 65–175 lbs'];
const groups=[
 {title:'СОБСТВЕННЫЙ ВЕС',items:[
 ['Приседания','Ноги · ягодицы','3 × 12–15'],['Выпады назад','Ноги · ягодицы','3 × 10 на ногу'],['Отжимания классические','Грудь · трицепс','3 × 6–12'],['Отжимания с колен','Грудь · трицепс','3 × 8–12'],['Отжимания узким хватом','Трицепс · грудь','3 × 6–10'],['Ягодичный мост','Ягодицы','3 × 15–20'],['Подъём таза на одной ноге','Ягодицы','3 × 10 на ногу'],['Планка на локтях','Кор','3 × 20–45 сек'],['Боковая планка','Косые мышцы живота','2 × 20 сек на сторону'],['Скручивания','Пресс','3 × 12–15'],['Подъём колен лёжа','Нижняя часть пресса','3 × 12'],['Супермен','Поясница · спина','3 × 12'],['Подъём на носки','Икры','3 × 20'],['Берпи без прыжка','Всё тело · кардио','3 × 8–10']]},
 {title:'С СОПРОТИВЛЕНИЕМ РЕЗИНОК',items:[
 ['Приседания с лентой','Ноги · ягодицы','3 × 10–15'],['Румынская тяга с лентой','Бёдра · ягодицы','3 × 12'],['Тяга ленты к поясу','Спина · бицепс','3 × 10–12'],['Тяга ленты одной рукой','Широчайшие мышцы спины','3 × 10'],['Жим от груди с лентой','Грудь · трицепс','3 × 10–12'],['Жим над головой','Плечи · трицепс','2 × 10–12'],['Разведение рук в стороны','Средняя дельта','3 × 12'],['Сгибание рук на бицепс','Бицепс','3 × 12'],['Разгибание рук на трицепс','Трицепс','3 × 12'],['Разведение ленты перед собой','Задняя дельта · спина','3 × 15'],['Отведение ноги назад','Ягодицы','3 × 12 на ногу'],['Pallof press','Кор · стабилизация','3 × 10 на сторону']]}
];
const lessons=['Сначала освой технику, затем увеличивай сопротивление.','Для прогресса добавляй повторения, подходы или более сильную ленту постепенно.','Оценивай динамику веса по среднему за неделю, а не по одному измерению.','Сон, отдых и дни восстановления — часть тренировочного плана.'];
const n=v=>Number(String(v??'').replace(',','.'))||0;
function MotionDemo({name}){
 const value=React.useRef(new Animated.Value(0)).current;
 useEffect(()=>{const loop=Animated.loop(Animated.sequence([
  Animated.timing(value,{toValue:1,duration:850,easing:Easing.inOut(Easing.ease),useNativeDriver:true}),
  Animated.timing(value,{toValue:0,duration:850,easing:Easing.inOut(Easing.ease),useNativeDriver:true})
 ]));loop.start();return()=>loop.stop();},[value]);
 const push=/отжим|жим/i.test(name), plank=/планк|pallof/i.test(name), bridge=/мост|отведени/i.test(name);
 const translateY=value.interpolate({inputRange:[0,1],outputRange:[0,push?9:plank?3:14]});
 const rotate=value.interpolate({inputRange:[0,1],outputRange:['0deg',push?'8deg':plank?'1deg':'-5deg']});
 return <View style={s.demo}><Text style={s.demoTitle}>АНИМАЦИЯ ДВИЖЕНИЯ</Text>
  <View style={s.figureStage}><Animated.View style={[s.figure,{transform:[{translateY},{rotate}]}]}>
   <View style={s.head}/><View style={s.torso}/>
   <View style={[s.limb,s.armLeft]}/><View style={[s.limb,s.armRight]}/>
   <View style={[s.limb,s.legLeft]}/><View style={[s.limb,s.legRight]}/>
  </Animated.View></View>
  <Text style={s.demoHint}>{push?'Плавно опускайся и выжимай корпус вверх.':plank?'Удерживай корпус ровно, не прогибай поясницу.':bridge?'Поднимай таз, напрягая ягодицы, затем опускай.':'Опускайся подконтрольно и возвращайся в исходное положение.'}</Text>
  <Text style={s.demoSub}>Повторяй движение медленно, без рывков. Анимация схематическая.</Text>
 </View>;
}
export default function App(){
 const [tab,setTab]=useState('Главная');
 const [profile,setProfile]=useState({sex:'Мужчина',age:'30',height:'175',weight:'80',goal:'Похудение',activity:'1.4'});
 const [manualTarget,setManualTarget]=useState('');const [openExercise,setOpenExercise]=useState(null);
 const [food,setFood]=useState({name:'',kcal:'',protein:'',fat:'',carbs:''});
 const [diary,setDiary]=useState([]),[done,setDone]=useState([]),[weights,setWeights]=useState([]),[weightInput,setWeightInput]=useState('80'),[loaded,setLoaded]=useState(false);
 useEffect(()=>{(async()=>{try{const raw=await AsyncStorage.getItem('homefit-v3');if(raw){const d=JSON.parse(raw);setProfile(d.profile||profile);setDiary(d.diary||[]);setDone(d.done||[]);setWeights(d.weights||[]);setManualTarget(d.manualTarget||'');}}catch(e){}setLoaded(true)})()},[]);
 useEffect(()=>{if(loaded)AsyncStorage.setItem('homefit-v3',JSON.stringify({profile,diary,done,weights,manualTarget})).catch(()=>{});},[profile,diary,done,weights,manualTarget,loaded]);
 const target=useMemo(()=>Math.round((10*n(profile.weight)+6.25*n(profile.height)-5*n(profile.age)+(profile.sex==='Мужчина'?5:-161))*n(profile.activity)+(profile.goal==='Похудение'?-350:profile.goal==='Набор массы'?250:0)),[profile]);
 const dailyTarget=n(manualTarget)>0?n(manualTarget):target;
 const eaten=diary.reduce((a,x)=>a+n(x.kcal),0),macros=diary.reduce((a,x)=>({p:a.p+n(x.protein),f:a.f+n(x.fat),c:a.c+n(x.carbs)}),{p:0,f:0,c:0});
 const card=(title,child)=><View style={s.card}><Text style={s.cardTitle}>{title}</Text>{child}</View>;
 const btn=(label,fn,active=false)=><Pressable onPress={fn} style={({pressed})=>[s.button,active&&s.active,pressed&&{opacity:.7}]}><Text style={[s.buttonText,active&&{color:C.bg}]}>{label}</Text></Pressable>;
 const field=(label,value,onChange,kb='default')=><View style={{flex:1,minWidth:85}}><Text style={s.label}>{label}</Text><TextInput value={value} onChangeText={onChange} keyboardType={kb} placeholderTextColor={C.muted} style={s.input}/></View>;
 const home=()=> <><View style={s.hero}><View style={s.heroTop}><Text style={s.eyebrow}>ТВОЙ ПЛАН · СЕГОДНЯ</Text><View style={s.liveDot}/></View><Text style={s.heroTitle}>Стань сильнее.</Text><Text style={s.heroSub}>Один последовательный шаг за другим.</Text><View style={s.heroMetric}><Text style={s.heroKcal}>{dailyTarget.toLocaleString('ru-RU')}</Text><Text style={s.heroUnit}>ККАЛ / ДЕНЬ</Text></View><View style={s.bar}><View style={[s.fill,{width:Math.min(100,eaten/Math.max(1,dailyTarget)*100)+'%'}]}/></View><View style={s.spaceBetween}><Text style={s.muted}>Потреблено {eaten} ккал</Text><Text style={s.metricStrong}>{Math.max(0,dailyTarget-eaten)} осталось</Text></View></View><View style={s.sectionRow}><Text style={s.section}>СЕГОДНЯ В ЦИФРАХ</Text><Text style={s.sectionMeta}>LIVE SUMMARY</Text></View><View style={s.statsRow}><View style={s.statCard}><Text style={s.statIcon}>◉</Text><Text style={s.statValue}>{done.length}</Text><Text style={s.statLabel}>упражнений</Text></View><View style={s.statCard}><Text style={s.statIcon}>⌁</Text><Text style={s.statValue}>{Math.round(macros.p)} г</Text><Text style={s.statLabel}>белка</Text></View><View style={s.statCard}><Text style={s.statIcon}>↗</Text><Text style={s.statValue}>{profile.weight} кг</Text><Text style={s.statLabel}>текущий вес</Text></View></View>{card('ТРЕНИРОВКА',<><Text style={s.featureTitle}>Тренируйся с тем, что есть.</Text><Text style={s.body}>Собственный вес и силовые резинки. Программа без тренажёров и турника.</Text>{btn('ОТКРЫТЬ БИБЛИОТЕКУ  →',()=>setTab('Тренировки'),true)}</>)}{card('ПИТАНИЕ',<><View style={s.spaceBetween}><Text style={s.featureTitle}>Баланс макронутриентов</Text><Text style={s.sectionMeta}>ЗА ДЕНЬ</Text></View><View style={s.macroRow}><Text style={s.macroLabel}>БЕЛКИ</Text><Text style={s.macroValue}>{Math.round(macros.p)} г</Text></View><View style={s.macroRow}><Text style={s.macroLabel}>ЖИРЫ</Text><Text style={s.macroValue}>{Math.round(macros.f)} г</Text></View><View style={s.macroRow}><Text style={s.macroLabel}>УГЛЕВОДЫ</Text><Text style={s.macroValue}>{Math.round(macros.c)} г</Text></View>{btn('ОТКРЫТЬ ДНЕВНИК  →',()=>setTab('Питание'))}</>)}</>;
 const workouts=()=> <>{card('БИБЛИОТЕКА УПРАЖНЕНИЙ',<><Text style={s.body}>Выбирай упражнения по типу нагрузки. Отмечай выполненные — отметки сохраняются.</Text><Text style={s.muted}>Собственный вес: {groups[0].items.length} · С резинками: {groups[1].items.length}</Text></>)}{groups.map((g,gi)=><View key={g.title}><Text style={s.section}>{g.title}</Text>{g.items.map((e,i)=>{const id=gi*100+i;return <View key={id} style={s.exerciseWrap}><View style={s.exercise}><Pressable onPress={()=>setOpenExercise(openExercise===id?null:id)} style={{flex:1}}><Text style={s.exerciseName}>{e[0]}</Text><Text style={s.muted}>{e[1]} · {e[2]}</Text><Text style={s.tapHint}>{openExercise===id?'Скрыть анимацию':'▶ Показать анимацию и технику'}</Text></Pressable>{btn(done.includes(id)?'✓':'Отметить',()=>setDone(d=>d.includes(id)?d.filter(x=>x!==id):[...d,id]),done.includes(id))}</View>{openExercise===id&&<MotionDemo name={e[0]}/>}</View>})}</View>)}{card('МОИ РЕЗИНКИ',bands.map(x=><Text key={x} style={s.list}>• {x}</Text>))}{btn('Сбросить отметки',()=>setDone([]))}</>;
 const nutrition=()=> <>{card('ДНЕВНИК ПИТАНИЯ',<><Text style={s.big}>{eaten} / {dailyTarget} ккал</Text><View style={s.bar}><View style={[s.fill,{width:Math.min(100,eaten/Math.max(1,dailyTarget)*100)+'%'}]}/></View><Text style={s.muted}>Б {Math.round(macros.p)} г · Ж {Math.round(macros.f)} г · У {Math.round(macros.c)} г</Text></>)}{card('ДОБАВИТЬ ПРОДУКТ',<><TextInput style={s.input} placeholder="Название продукта" placeholderTextColor={C.muted} value={food.name} onChangeText={v=>setFood({...food,name:v})}/><View style={s.row}>{field('Ккал',food.kcal,v=>setFood({...food,kcal:v}),'numeric')}{field('Белки, г',food.protein,v=>setFood({...food,protein:v}),'numeric')}</View><View style={s.row}>{field('Жиры, г',food.fat,v=>setFood({...food,fat:v}),'numeric')}{field('Углеводы, г',food.carbs,v=>setFood({...food,carbs:v}),'numeric')}</View>{btn('Добавить в дневник',()=>{if(!food.name.trim()||!food.kcal){Alert.alert('Заполни название и калории');return;}setDiary(d=>[{...food,id:Date.now()},...d]);setFood({name:'',kcal:'',protein:'',fat:'',carbs:''});},true)}</>)}{diary.map(x=>card(x.name,<><Text style={s.muted}>{x.kcal} ккал · Б {x.protein||0} · Ж {x.fat||0} · У {x.carbs||0}</Text>{btn('Удалить',()=>setDiary(d=>d.filter(y=>y.id!==x.id)))}</>))}</>;
 const profilePage=()=> <>{card('МОИ ДАННЫЕ',<><Text style={s.label}>Пол</Text><View style={s.row}>{btn('Мужчина',()=>setProfile({...profile,sex:'Мужчина'}),profile.sex==='Мужчина')}{btn('Женщина',()=>setProfile({...profile,sex:'Женщина'}),profile.sex==='Женщина')}</View><View style={s.row}>{field('Возраст',profile.age,v=>setProfile({...profile,age:v}),'numeric')}{field('Рост, см',profile.height,v=>setProfile({...profile,height:v}),'numeric')}{field('Вес, кг',profile.weight,v=>setProfile({...profile,weight:v}),'numeric')}</View><Text style={s.label}>Цель</Text><View style={s.row}>{['Похудение','Поддержание','Набор массы'].map(x=>btn(x,()=>setProfile({...profile,goal:x}),profile.goal===x))}</View><Text style={s.label}>Активность</Text><View style={s.row}>{[['Низкая','1.2'],['Средняя','1.4'],['Высокая','1.6']].map(([x,v])=>btn(x,()=>setProfile({...profile,activity:v}),profile.activity===v))}</View></>)}{card('КАЛОРИЙНОСТЬ',<><Text style={s.big}>{dailyTarget} ккал / день</Text><Text style={s.muted}>Автоматический ориентир: {target} ккал. Можно задать собственную дневную цель.</Text><Text style={s.label}>Моя норма, ккал в день</Text><TextInput style={s.input} value={manualTarget} onChangeText={setManualTarget} keyboardType="numeric" placeholder="Например, 2200" placeholderTextColor={C.muted}/>{btn('Вернуть автоматический расчёт',()=>setManualTarget(''))}</> )}{card('МОИ РЕЗИНКИ',bands.map(x=><Text key={x} style={s.list}>• {x}</Text>))}</>;
 const progress=()=> <>{card('ДИНАМИКА ВЕСА',<><View style={s.row}>{field('Вес сегодня, кг',weightInput,setWeightInput,'numeric')}{btn('Сохранить',()=>{if(n(weightInput)>0){setWeights(w=>[{id:Date.now(),value:n(weightInput),date:new Date().toLocaleDateString()},...w]);setProfile({...profile,weight:weightInput});}},true)}</View>{weights.map(w=><Text style={s.list} key={w.id}>{w.date} — {w.value} кг</Text>)}</>)}{card('ТРЕНИРОВКИ',<><Text style={s.big}>{done.length}</Text><Text style={s.muted}>Упражнений отмечено</Text></>)}</>;
 const knowledge=()=> <>{lessons.map((x,i)=>card('СОВЕТ '+(i+1),<Text style={s.body}>{x}</Text>))}{card('ВАЖНО',<Text style={s.muted}>Калории и нормы — ориентиры, а не медицинские назначения.</Text>)}</>;
 const pages={'Главная':home,'Тренировки':workouts,'Питание':nutrition,'Прогресс':progress,'Профиль':profilePage,'Знания':knowledge};
 return <View style={s.root}><StatusBar barStyle="light-content" backgroundColor={C.bg} translucent={false}/><View style={s.header}><View style={s.brandLine}><View style={s.brandMark}><Text style={s.brandMarkText}>H</Text></View><View><Text style={s.brand}>HOMEFIT <Text style={{color:C.green}}>EVOLUTION</Text></Text><Text style={s.tagline}>PERFORMANCE & WELLNESS</Text></View></View></View><ScrollView key={tab} style={s.scroller} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">{tab!=='Главная'&&<Text style={s.heading}>{tab.toUpperCase()}</Text>}{pages[tab]()}</ScrollView><ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.navScroll} contentContainerStyle={s.nav}>{tabs.map((x,i)=><Pressable key={x} onPress={()=>setTab(x)} style={[s.navItem,tab===x&&s.navActive]}><Text style={[s.navGlyph,tab===x&&{color:C.green}]}>{['⌂','◈','◉','⌁','◎','✧'][i]}</Text><Text numberOfLines={1} style={[s.navText,tab===x&&{color:C.green}]}>{x}</Text></Pressable>)}</ScrollView></View>;
}
const s=StyleSheet.create({
 root:{flex:1,backgroundColor:C.bg,paddingTop:StatusBar.currentHeight||0},
 header:{paddingHorizontal:18,paddingTop:12,paddingBottom:13,borderBottomWidth:1,borderColor:C.line,backgroundColor:C.bg},
 brandLine:{flexDirection:'row',alignItems:'center',gap:10},
 brandMark:{width:34,height:34,borderRadius:11,backgroundColor:C.green,alignItems:'center',justifyContent:'center'},
 brandMarkText:{fontSize:21,fontWeight:'900',color:C.bg},
 brand:{fontSize:17,fontWeight:'900',color:C.text,letterSpacing:1.1},
 tagline:{fontSize:9,color:C.muted,marginTop:3,letterSpacing:1.7,fontWeight:'800'},
 scroller:{flex:1},content:{padding:16,paddingBottom:24},
 heading:{fontSize:11,color:C.green,fontWeight:'900',letterSpacing:2,marginBottom:14,marginTop:3},
 hero:{backgroundColor:'#142329',borderRadius:22,padding:19,marginBottom:16,borderWidth:1,borderColor:'#294147',overflow:'hidden'},
 heroTop:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
 eyebrow:{fontSize:10,color:C.cyan,fontWeight:'900',letterSpacing:1.8},
 liveDot:{width:8,height:8,borderRadius:4,backgroundColor:C.green},
 heroTitle:{fontSize:27,fontWeight:'900',color:C.text,marginTop:17,letterSpacing:-.6},
 heroSub:{fontSize:12,color:C.muted,marginTop:3},
 heroMetric:{flexDirection:'row',alignItems:'baseline',gap:9,marginTop:20},
 heroKcal:{fontSize:38,fontWeight:'900',color:C.green,letterSpacing:-1},
 heroUnit:{fontSize:10,color:C.muted,fontWeight:'900',letterSpacing:1.5},
 spaceBetween:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
 metricStrong:{fontSize:11,color:C.text,fontWeight:'800'},
 sectionRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:8},
 section:{color:C.green,fontSize:10,fontWeight:'900',letterSpacing:1.5,marginTop:8,marginBottom:8},
 sectionMeta:{fontSize:9,color:C.muted,fontWeight:'800',letterSpacing:1},
 statsRow:{flexDirection:'row',gap:8,marginBottom:12},
 statCard:{flex:1,backgroundColor:C.panel,borderRadius:15,padding:12,borderWidth:1,borderColor:C.line,minHeight:91},
 statIcon:{fontSize:16,color:C.cyan,fontWeight:'900'},
 statValue:{fontSize:17,color:C.text,fontWeight:'900',marginTop:7},
 statLabel:{fontSize:10,color:C.muted,marginTop:2},
 card:{backgroundColor:C.panel,borderRadius:17,padding:15,marginBottom:11,borderWidth:1,borderColor:C.line},
 cardTitle:{fontSize:10,fontWeight:'900',color:C.cyan,marginBottom:10,letterSpacing:1.4},
 featureTitle:{fontSize:16,fontWeight:'900',color:C.text,marginBottom:6},
 big:{fontSize:25,fontWeight:'900',color:C.green,marginBottom:4},
 muted:{color:C.muted,fontSize:12,lineHeight:18},
 body:{fontSize:13,color:C.text,lineHeight:20},
 label:{color:C.muted,fontSize:11,marginTop:8,marginBottom:5,fontWeight:'700'},
 input:{backgroundColor:C.panel2,borderWidth:1,borderColor:C.line,borderRadius:11,paddingHorizontal:12,paddingVertical:9,color:C.text,marginBottom:8,minHeight:43,fontSize:14},
 row:{flexDirection:'row',gap:7,alignItems:'center',marginVertical:4,flexWrap:'wrap'},
 button:{backgroundColor:C.panel2,borderColor:C.line,borderWidth:1,borderRadius:11,paddingVertical:11,paddingHorizontal:12,marginTop:8,alignItems:'center',justifyContent:'center',minWidth:72},
 active:{backgroundColor:C.green,borderColor:C.green},
 buttonText:{color:C.text,fontSize:10,fontWeight:'900',letterSpacing:.5},
 bar:{height:7,backgroundColor:'#263a3e',borderRadius:8,overflow:'hidden',marginVertical:11},
 fill:{height:7,backgroundColor:C.green,borderRadius:8},
 macroRow:{flexDirection:'row',justifyContent:'space-between',paddingVertical:8,borderBottomWidth:1,borderBottomColor:C.line},
 macroLabel:{fontSize:10,color:C.muted,fontWeight:'900',letterSpacing:1},
 macroValue:{fontSize:12,color:C.text,fontWeight:'900'},
 list:{color:C.text,fontSize:13,paddingVertical:4},
 exerciseWrap:{marginBottom:8},
 exercise:{flexDirection:'row',alignItems:'center',gap:8,backgroundColor:C.panel,borderWidth:1,borderColor:C.line,borderRadius:14,padding:12,marginBottom:7},
 exerciseName:{color:C.text,fontSize:14,fontWeight:'800',marginBottom:4},
 tapHint:{color:C.cyan,fontSize:10,marginTop:6,fontWeight:'900',letterSpacing:.3},
 demo:{backgroundColor:'#142329',borderWidth:1,borderColor:'#294147',borderRadius:14,padding:13,marginBottom:8},
 demoTitle:{color:C.cyan,fontSize:10,fontWeight:'900',letterSpacing:1.2},
 figureStage:{height:105,alignItems:'center',justifyContent:'center',overflow:'hidden'},
 figure:{width:42,height:82,alignItems:'center',justifyContent:'flex-start'},
 head:{width:18,height:18,borderRadius:9,backgroundColor:C.green,marginBottom:3},
 torso:{width:8,height:29,borderRadius:4,backgroundColor:C.green},
 limb:{position:'absolute',width:5,height:30,borderRadius:3,backgroundColor:C.green},
 armLeft:{top:23,left:3,transform:[{rotate:'35deg'}]},
 armRight:{top:23,right:3,transform:[{rotate:'-35deg'}]},
 legLeft:{top:49,left:10,transform:[{rotate:'18deg'}]},
 legRight:{top:49,right:10,transform:[{rotate:'-18deg'}]},
 demoHint:{color:C.text,fontSize:12,lineHeight:18},
 demoSub:{color:C.muted,fontSize:10,marginTop:5},
 navScroll:{flexGrow:0,borderTopWidth:1,borderColor:C.line,backgroundColor:C.panel},
 nav:{paddingHorizontal:7,paddingTop:7,paddingBottom:25,alignItems:'center',gap:4},
 navItem:{width:67,minHeight:49,alignItems:'center',justifyContent:'center',borderRadius:11,paddingVertical:4},
 navActive:{backgroundColor:C.panel2,borderWidth:1,borderColor:'#36534e'},
 navGlyph:{fontSize:16,color:C.muted,marginBottom:2},
 navText:{color:C.muted,fontSize:9,fontWeight:'800'}
});
