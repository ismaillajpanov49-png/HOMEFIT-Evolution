package com.homefit.evolution

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.room.*
import kotlinx.coroutines.launch

private val Ink = Color(0xFF101318)
private val Panel = Color(0xFF1B222B)
private val Accent = Color(0xFFB7F36B)
private val Muted = Color(0xFFAAB3BE)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val db = HomefitDatabase.get(applicationContext)
        setContent { HomefitApp(db) }
    }
}

@Entity(tableName = "profile")
data class UserProfile(
    @PrimaryKey val id: Int = 1,
    val sex: String = "Не указано",
    val age: Int = 30,
    val heightCm: Int = 170,
    val weightKg: Double = 70.0,
    val goal: String = "Поддержание",
    val activity: Double = 1.2
)

@Dao
interface ProfileDao {
    @Query("SELECT * FROM profile WHERE id = 1")
    suspend fun get(): UserProfile?
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun save(profile: UserProfile)
}

@Database(entities = [UserProfile::class], version = 1, exportSchema = false)
abstract class HomefitDatabase : RoomDatabase() {
    abstract fun profileDao(): ProfileDao
    companion object {
        @Volatile private var INSTANCE: HomefitDatabase? = null
        fun get(context: android.content.Context): HomefitDatabase =
            INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext, HomefitDatabase::class.java, "homefit.db"
                ).build().also { INSTANCE = it }
            }
    }
}

enum class Tab(val title: String, val icon: androidx.compose.ui.graphics.vector.ImageVector) {
    HOME("Главная", Icons.Default.Home),
    WORKOUT("Тренировки", Icons.Default.FitnessCenter),
    FOOD("Питание", Icons.Default.Restaurant),
    PROGRESS("Прогресс", Icons.Default.Insights),
    LEARN("Знания", Icons.Default.MenuBook)
}

@Composable
fun HomefitApp(db: HomefitDatabase) {
    var selected by remember { mutableStateOf(Tab.HOME) }
    var profile by remember { mutableStateOf(UserProfile()) }
    var profileLoaded by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()

    LaunchedEffect(Unit) {
        profile = db.profileDao().get() ?: UserProfile().also { db.profileDao().save(it) }
        profileLoaded = true
    }

    MaterialTheme(
        colorScheme = darkColorScheme(
            primary = Accent, onPrimary = Ink, background = Ink, surface = Panel,
            onBackground = Color.White, onSurface = Color.White, secondary = Muted
        )
    ) {
        Scaffold(
            containerColor = Ink,
            bottomBar = {
                NavigationBar(containerColor = Panel) {
                    Tab.entries.forEach { tab ->
                        NavigationBarItem(
                            selected = selected == tab,
                            onClick = { selected = tab },
                            icon = { Icon(tab.icon, contentDescription = tab.title) },
                            label = { Text(tab.title) },
                            colors = NavigationBarItemDefaults.colors(
                                selectedIconColor = Accent,
                                selectedTextColor = Accent,
                                indicatorColor = Color(0xFF34402B),
                                unselectedIconColor = Muted,
                                unselectedTextColor = Muted
                            )
                        )
                    }
                }
            }
        ) { padding ->
            if (!profileLoaded) {
                Box(Modifier.fillMaxSize().padding(padding), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator(color = Accent)
                }
            } else {
                when (selected) {
                    Tab.HOME -> HomeScreen(profile, onProfile = { selected = Tab.PROGRESS })
                    Tab.WORKOUT -> WorkoutScreen()
                    Tab.FOOD -> NutritionScreen(profile)
                    Tab.PROGRESS -> ProfileScreen(profile) { updated ->
                        profile = updated
                        scope.launch { db.profileDao().save(updated) }
                    }
                    Tab.LEARN -> KnowledgeScreen()
                }
            }
        }
    }
}

@Composable
fun Page(title: String, subtitle: String? = null, content: @Composable ColumnScope.() -> Unit) {
    LazyColumn(
        modifier = Modifier.fillMaxSize().background(Ink).padding(horizontal = 18.dp),
        contentPadding = PaddingValues(top = 28.dp, bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Text(title, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
            if (subtitle != null) Text(subtitle, color = Muted, style = MaterialTheme.typography.bodyMedium)
            Spacer(Modifier.height(4.dp))
        }
        item { Column(verticalArrangement = Arrangement.spacedBy(14.dp), content = content) }
    }
}

@Composable
fun CardBlock(title: String, body: @Composable ColumnScope.() -> Unit) {
    Card(colors = CardDefaults.cardColors(containerColor = Panel), shape = RoundedCornerShape(20.dp)) {
        Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text(title, fontWeight = FontWeight.SemiBold, color = Accent)
            body()
        }
    }
}

@Composable
fun HomeScreen(profile: UserProfile, onProfile: () -> Unit) {
    val bmr = mifflin(profile)
    val maintenance = bmr * profile.activity
    val target = when (profile.goal) {
        "Похудение" -> maintenance - 300
        "Набор" -> maintenance + 200
        else -> maintenance
    }
    Page("HOMEFIT", "Твой домашний план начинается здесь") {
        CardBlock("ПЛАН НА СЕГОДНЯ") {
            Text("Добро пожаловать!", style = MaterialTheme.typography.titleLarge)
            Text("Следуй плану, записывай результаты и повышай нагрузку постепенно.", color = Muted)
            Button(onClick = onProfile, colors = ButtonDefaults.buttonColors(containerColor = Accent, contentColor = Ink)) {
                Text("Настроить профиль")
            }
        }
        CardBlock("ОРИЕНТИР ПО ПИТАНИЮ") {
            Text("${target.toInt()} ккал", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
            Text("Предварительная суточная цель. Уточняется после заполнения профиля.", color = Muted)
        }
        CardBlock("ПРИНЦИП ПРОГРЕССА") {
            Text("Сначала техника и контроль движения. Затем постепенно увеличивай повторы, сопротивление или время под нагрузкой.")
        }
    }
}

@Composable
fun WorkoutScreen() {
    val exercises = listOf(
        "Приседание" to "Квадрицепсы · ягодичные · мышцы корпуса",
        "Отжимание от пола" to "Грудные · трицепсы · передние дельты",
        "Тяга ленты к поясу сидя" to "Широчайшие · ромбовидные · бицепсы",
        "Ягодичный мост" to "Ягодичные · задняя поверхность бедра",
        "Жим ленты от груди стоя" to "Грудные · трицепсы · передние дельты",
        "Разведение ленты на заднюю дельту" to "Задние дельты · мышцы верхней части спины"
    )
    Page("Тренировки", "Домашние упражнения без тренажёров") {
        CardBlock("ДОСТУПНЫЕ ЛЕНТЫ") {
            Text("Жёлтая 5–15 · Красная 15–35 · Чёрная 20–55 lbs")
            Text("Фиолетовая 35–85 · Зелёная 50–125 · Синяя 65–175 lbs")
            Text("Сопротивление зависит от растяжения и длины рабочего участка.", color = Muted)
        }
        CardBlock("СТАРТОВАЯ БИБЛИОТЕКА") {
            exercises.forEach { (name, muscles) ->
                Column {
                    Text(name, fontWeight = FontWeight.SemiBold)
                    Text(muscles, color = Muted, style = MaterialTheme.typography.bodySmall)
                }
                HorizontalDivider(color = Color(0xFF343D48))
            }
        }
        CardBlock("ПРАВИЛО БЕЗОПАСНОСТИ") {
            Text("Перед каждым подходом проверяй ленту на повреждения и надёжность фиксации. Не направляй натянутую ленту в сторону лица.")
        }
    }
}

@Composable
fun NutritionScreen(profile: UserProfile) {
    val bmr = mifflin(profile)
    val calories = (bmr * profile.activity).toInt()
    val protein = (profile.weightKg * 1.6).toInt()
    val fat = (profile.weightKg * 0.8).toInt()
    val carbs = ((calories - protein * 4 - fat * 9) / 4).coerceAtLeast(0)
    Page("Питание", "Расчётные ориентиры · можно будет настроить вручную") {
        CardBlock("СУТОЧНЫЙ ОРИЕНТИР") {
            Text("$calories ккал", style = MaterialTheme.typography.headlineLarge, fontWeight = FontWeight.Bold)
            Text("Белки $protein г · Жиры $fat г · Углеводы $carbs г", color = Muted)
            Text("Это стартовая оценка, а не медицинское назначение. Цель и динамика веса должны учитываться при настройке.", color = Muted)
        }
        CardBlock("ДНЕВНИК") {
            Text("В следующих итерациях здесь появятся добавление продуктов, приёмы пищи, клетчатка, микронутриенты и добавки.")
        }
    }
}

@Composable
fun ProfileScreen(profile: UserProfile, onSave: (UserProfile) -> Unit) {
    var sex by remember(profile) { mutableStateOf(profile.sex) }
    var age by remember(profile) { mutableStateOf(profile.age.toString()) }
    var height by remember(profile) { mutableStateOf(profile.heightCm.toString()) }
    var weight by remember(profile) { mutableStateOf(profile.weightKg.toString()) }
    var goal by remember(profile) { mutableStateOf(profile.goal) }
    var activity by remember(profile) { mutableFloatStateOf(profile.activity.toFloat()) }
    Page("Профиль", "Данные сохраняются на устройстве") {
        CardBlock("ЛИЧНЫЕ ДАННЫЕ") {
            Text("Пол")
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("Мужской", "Женский").forEach { value ->
                    FilterChip(selected = sex == value, onClick = { sex = value }, label = { Text(value) })
                }
            }
            OutlinedTextField(age, { age = it.filter(Char::isDigit) }, label = { Text("Возраст") }, singleLine = true)
            OutlinedTextField(height, { height = it.filter(Char::isDigit) }, label = { Text("Рост, см") }, singleLine = true)
            OutlinedTextField(weight, { weight = it.replace(',', '.').filter { c -> c.isDigit() || c == '.' } }, label = { Text("Вес, кг") }, singleLine = true)
            Text("Цель")
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                listOf("Похудение", "Поддержание", "Набор").forEach { value ->
                    FilterChip(selected = goal == value, onClick = { goal = value }, label = { Text(value) })
                }
            }
            Text("Уровень активности: ${activityLabel(activity)}")
            Slider(value = activity, onValueChange = { activity = it }, valueRange = 1.2f..1.9f)
            Button(
                onClick = {
                    onSave(profile.copy(
                        sex = sex, age = age.toIntOrNull() ?: 30,
                        heightCm = height.toIntOrNull() ?: 170,
                        weightKg = weight.toDoubleOrNull() ?: 70.0,
                        goal = goal, activity = activity.toDouble()
                    ))
                },
                colors = ButtonDefaults.buttonColors(containerColor = Accent, contentColor = Ink)
            ) { Text("Сохранить профиль") }
        }
        CardBlock("ИНВЕНТАРЬ") {
            Text("Выбор шести лент будет доступен в отдельной настройке инвентаря следующей версии.")
        }
        CardBlock("РАСЧЁТ") {
            Text("Формула Миффлина — Сан Жеора: ${mifflin(profile).toInt()} ккал базового обмена по сохранённым данным.")
        }
    }
}

@Composable
fun KnowledgeScreen() {
    val topics = listOf(
        "Энергобаланс" to "Изменение массы тела связано с долгосрочным балансом поступающей и расходуемой энергии.",
        "Прогрессия" to "Увеличивай нагрузку постепенно, сохраняя контролируемую технику.",
        "Восстановление" to "Сон, отдых и достаточное питание поддерживают адаптацию к тренировкам.",
        "Плато веса" to "Оценивай тенденцию за несколько недель, а не отдельные взвешивания."
    )
    Page("База знаний", "Короткие материалы для устойчивого прогресса") {
        topics.forEach { (title, body) -> CardBlock(title) { Text(body) } }
    }
}

fun mifflin(p: UserProfile): Double {
    val base = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age
    return base + if (p.sex == "Мужской") 5 else -161
}

fun activityLabel(value: Float): String = when {
    value < 1.3f -> "Минимальная"
    value < 1.45f -> "Низкая"
    value < 1.6f -> "Средняя"
    value < 1.8f -> "Высокая"
    else -> "Очень высокая"
}
