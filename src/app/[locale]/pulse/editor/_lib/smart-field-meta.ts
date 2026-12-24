import { type PathSegment } from "../_lib/bundle-diff"
import { isPlainObject, parseDestination } from "../_lib/config-adapters"
import { FIELD_LABELS_EN, type EditorUiLocale } from "../_lib/editor-i18n"
import type {
  DestinationValue,
  PermissionEntry,
  PermissionType,
} from "../_lib/types"

const FIELD_LABELS: Record<string, string> = {
  enable: "Включён",
  aliases: "Алиасы команды",
  range: "Дальность",
  destination: "Место вывода",
  sound: "Звук",
  cooldown: "Задержка между использованиями",
  ticker: "Обновлять по таймеру",
  filter_by_server: "Фильтровать по серверу",
  suggest_offline_players: "Подсказывать оффлайн-игроков",
  suggest_invisible_players: "Подсказывать невидимых игроков",
  show_connection_attempts: "Показывать попытки входа",
  check_group_weight: "Учитывать вес группы",
  check_duplicate: "Проверять дубликаты",
  time_limits: "Ограничения времени",
  reason_times: "Время по причинам",
  should_check_sneaking: "Только при приседании",
  should_check_invisibility: "Проверять невидимость",
  hide_name_when_invisible: "Скрывать ник невидимых",
  hide_name_when_sneaking: "Скрывать ник при приседании",
  hide_invisible: "Скрывать невидимых",
  hide_invisible_player_head: "Скрывать голову невидимых",
  hide_spectator: "Скрывать наблюдателей",
  hide_different_world: "Скрывать в другом мире",
  hide_when_sneaking: "Скрывать при приседании",
  disable_see_through_when_sneaking: "Отключать видимость сквозь стены при приседании",
  visible_to_self: "Показывать себе",
  scale_with_player: "Масштаб по размеру игрока",
  billboard: "Поворот к камере",
  offset_x: "Смещение по X",
  offset_y: "Смещение по высоте",
  offset_z: "Смещение по Z",
  disallowed_input: "Запрещённый ввод",
  allowed_input: "Разрешённый ввод",
  handicap_chars: "Дополнительные символы",
  hint_buffer_length: "Длина буфера переноса",
  word_break_hint: "Символ переноса слова",
  name_pattern: "Шаблон ника",
  everyone_tag: "Тег для всех",
  refresh: "Обновление кэша",
  delay: "Задержка",
  radius: "Радиус",
  random: "Случайный порядок",
  priority: "Приоритет",
  trigger: "Триггер",
  ignore: "Игнорировать",
  cancel: "Отменять стандартное событие",
  cancel_default_death_screen: "Скрыть ванильный экран смерти",
  max_length: "Макс. длина строки",
  read_speed: "Скорость чтения",
  elevation: "Высота над головой",
  animation_time: "Скорость анимации",
  life_time: "Время жизни",
  max_count: "Макс. строк одновременно",
  distance: "Дистанция видимости",
  min_distance: "Мин. дистанция",
  max_distance: "Макс. дистанция",
  name_distance: "Дистанция видимости ника",
  scale: "Масштаб",
  violation_limit: "Лимит нарушений",
  violation_reset_time: "Сброс нарушений",
  max_repeated_symbols: "Макс. повторов букв",
  max_repeated_words: "Макс. повторов слов",
  trim_to_single: "Сокращать до 1 символа",
  same_message: "Запретить дубликаты",
  interval: "Интервал",
  end_dot: "Точка в конце",
  non_dot_symbols: "Символы без точки в конце",
  first_letter_uppercase: "Заглавная первая буква",
  track_playtime: "Учитывать время игры",
  use_playtime_tracking: "Учитывать наигранное время",
  allow_object: "Разрешить теги объектов",
  player_head_tag: "Тег головы игрока",
  sprite_tag: "Тег спрайтов",
  texture_tag: "Тег текстур",
  need_extra_space: "Дополнительный пробел",
  convert_legacy_color: "Конвертировать старые & цвета",
  adventure_tags: "Теги MiniMessage",
  first_time: "Первый вход",
  format_first_time: "Сообщение при первом входе",
  history_length: "Размер истории",
  timeout: "Таймаут",
  per_page: "Строк на странице",
  enable_gui: "Открывать графическое меню",
  player_collisions: "Коллизия между игроками",
  name_visible: "Показывать ник над головой",
  spectator_list_order: "Сортировка наблюдателей",
  always_send_silent_packet: "Всегда отправлять тихий пакет",
  use_vanilla_message_sender: "Использовать ванильную отправку",
  use_packet_login_listener: "Пакетный перехват входа",
  unregister_command_on_reload: "Перерегистрировать команды при перезагрузке",
  vanilla_commands_to_remove: "Скрываемые ванильные команды",
  clear_message_filter: "Фильтр очистки сообщений",
  avatar_api_url: "URL сервиса аватаров",
  body_api_url: "URL сервиса скинов",
  always_have_true: "Всегда считать право выданным",
  tab_sort: "Сортировка в TAB по группам",
  group_order: "Порядок групп",
  show_fake_join: "Фейковый вход при выходе из ваниша",
  show_fake_quit: "Фейковый выход при входе в ваниш",
  proxy_sync: "Синхронизация через прокси",
  load_profile_property: "Загружать текстуры профиля",
  load_mojang_skin: "Загружать скины с Mojang",
  disable_flectonepulse_ban: "Отключить встроенный /ban",
  disable_flectonepulse_mute: "Отключить встроенный /mute",
  disable_flectonepulse_warn: "Отключить встроенный /warn",
  disable_flectonepulse_kick: "Отключить встроенный /kick",
  disable_flectonepulse_maintenance: "Отключить встроенные техработы",
  disable_flectonepulse_status: "Отключить встроенный статус",
  disable_flectonepulse_scoreboard: "Отключить встроенный скорборд",
  disable_flectonepulse_header: "Отключить встроенный Header TAB",
  disable_flectonepulse_footer: "Отключить встроенный Footer TAB",
  disable_flectonepulse_playerlistname: "Отключить встроенный формат игрока TAB",
  bidi: "BiDi (направление текста)",
  arabic_shaping: "Арабское начертание",
  numerals: "Арабские цифры",
  word_breaking: "Перенос слов",
  thai: "Тайский",
  khmer: "Кхмерский",
  lao: "Лаосский",
  tibetan: "Тибетский",
  break_character: "Символ переноса",
  normalization: "Нормализация Unicode",
  form: "Форма нормализации",
  mode: "Режим",
  type: "Тип",
  host: "Хост",
  port: "Порт",
  name: "Название",
  user: "Пользователь",
  password: "Пароль",
  token: "Токен",
  auth_key: "Ключ API",
  folder_id: "ID каталога",
  mineskin_api_key: "Ключ MineSkin API",
  by_player: "По языку клиента игрока",
  prefix: "Префикс",
  velocity: "Velocity",
  bungeecord: "BungeeCord",
  redis: "Redis",
  clusters: "Кластеры",
  ssl: "Использовать SSL",
  timezone: "Часовой пояс",
  metrics: "Метрики bStats",
  console: "Консоль",
  player_chat: "Чат игроков",
  system_chat: "Системные сообщения",
  action_bar: "Action Bar",
  tab_header: "Header TAB",
  tab_footer: "Footer TAB",
  inventory_title: "Заголовок инвентаря",
  entity_name: "Имя сущности",
  modern: "Современный режим",
  classic: "Классический режим",
  null_receiver: "Если никто не услышал",
  pool_settings: "Пул соединений БД",
  keep_alive: "Поддержание потоков",
  shutdown_timeout: "Таймаут завершения",
  max_pool_size: "Макс. потоков",
  min_idle: "Мин. свободных",
  connection_timeout: "Таймаут подключения",
  max_lifetime: "Макс. время жизни",
  keepalive_time: "Интервал проверки",
  allow_core_thread_timeout: "Останавливать простаивающие потоки",
  execute_in_main_thread: "Выполнять в основном потоке",
  min_pool_size: "Мин. потоков",
  work_queue: "Тип очереди",
  expire_after_write: "Сбрасывать кэш от записи (иначе от чтения)",
  invalidate_on_reload: "Сбрасывать при перезагрузке",
  max_size: "Макс. размер",
  duration: "Длительность",
  time_unit: "Единица времени",
  auto_add: "Автодобавление",
  auto_add_duration: "Время автодобавления",
  filter: "Фильтр",
  filter_ignores: "Исключения фильтра",
  players: "Игроки",
  max: "Максимум",
  online: "Онлайн",
  version: "Версия",
  protocol: "Протокол",
  motd: "Описание сервера (MOTD)",
  icon: "Иконка",
  control: "Управление",
  first: "Первый вход",
  normal: "Обычный",
  row: "Строк",
  columns: "Колонок",
  max_row: "Макс. строк",
  max_column: "Макс. колонок",
  size: "Размер",
  padding: "Отступ",
  button_width: "Ширина кнопки",
  sub_command_gui: "Подкоманда меню",
  sub_command_move: "Подкоманда хода",
  sub_command_other: "Подкоманда для другого",
  sub_command_player: "Подкоманда игрока",
  sub_command_vote: "Подкоманда голосования",
  cooldown_bypass: "Обход задержки",
  use: "Использование",
  other: "Для других игроков",
  see: "Просмотр",
  join: "Вход при техработах",
  create: "Создание",
  bypass: "Обход ограничений",
  colors: "Цвета",
  format: "Основной формат",
  format_true: "Успешно / Включено",
  format_false: "Неудачно / Выключено",
  format_restrict: "При нарушении",
  format_see: "Уведомление модераторам",
  format_player: "Игроку",
  format_console: "В консоль",
  format_entity: "Сущность",
  format_draw: "Ничья",
  format_win: "Победа",
  format_lose: "Поражение",
  format_move: "Ход",
  format_start: "Начало",
  format_end: "Окончание",
  format_log: "Запись в лог",
  default_symbol: "Символ по умолчанию",
  placeholder: "Кнопка удаления",
  action: "Кнопка действия",
  display: "Отображаемое имя",
  entity: "Сущность",
  unknown: "Неизвестный",
  invisible: "Невидимый",
  start: "Начало",
  end: "Конец",
  samples: "Подсказка онлайна",
  full: "Сервер заполнен",
  description: "Описание",
  warn: "Предупреждения",
  info: "Информация",
  lower_weight_group: "Группа выше по весу",
  empty: "Список пуст",
  null_page: "Страница не найдена",
  line: "Строка списка",
  line_not_active: "Неактивная строка",
  player: "Игрок",
  null_id: "ID не найден",
  not_banned: "Игрок не забанен",
  not_muted: "Игрок не в муте",
  not_warned: "Нет предупреждений",
  already_muted: "Уже в муте",
  null_type: "Неизвестный тип",
  removed: "Удалено",
  enabled: "Включено",
  disabled: "Выключено",
  offline: "Оффлайн",
  head: "Орёл",
  tail: "Решка",
  draw: "Шанс ничьей",
  good: "Порог удачи",
  rock: "Камень",
  paper: "Бумага",
  scissors: "Ножницы",
  default_mine: "Мин по умолчанию",
  last_id: "Последний ID",
  null_helper: "Хелперы не в сети",
  null_color: "Цвет не найден",
  null_mail: "Писем нет",
  null_message: "Сообщение не найдено",
  null_or_error: "Не найдено или ошибка",
  null_nickname: "Недопустимый ник",
  default_nickname: "Ник по умолчанию",
  he: "Он",
  you: "Вы",
  online_player: "Игрок в сети",
  command: "Команды",
  fields: "Маппинг полей API",
  url: "URL сервиса",
  status: "Статус",
  country: "Страна",
  region_name: "Регион",
  city: "Город",
  offset: "Смещение часового пояса",
  mobile: "Мобильная сеть",
  hosting: "Хостинг / VPN",
  activities: "Активности",
  animals: "Животные",
  arrows: "Стрелки",
  body: "Тело",
  clothes: "Одежда",
  environment: "Природа",
  faces: "Лица",
  food: "Еда",
  greenery: "Растения",
  hands: "Жесты",
  misc: "Разное",
  numbers: "Цифры",
  people: "Люди",
  shapes: "Фигуры",
  things: "Предметы",
  transport: "Транспорт",
  global: "Всем",
  local: "Игроку",
  default: "По умолчанию",
  server: "Сообщение в чат",
  person: "Экран игрока",
  connection_attempt: "Попытка входа",
  already_banned: "Уже забанен",
  null_player: "Игрок не найден",
  null_time: "Некорректное время",
  sender: "Отправителю",
  receiver: "Получателю",
  myself: "Самому себе",
  suffix: "Суффикс",
  header: "Header",
  footer: "Footer",
  values: "Значения",
  types: "Варианты",
  answers: "Ответы",
  reasons: "Причины",
  background: "Фон",
  enabled_material: "Предмет (включено)",
  disabled_material: "Предмет (выключено)",
  material: "Предмет",
  space: "Отступ между строками",
  length: "Длина",
  min: "Минимум",
  emit: "Режим отправки",
  service: "Сервис",
  key: "Ключ",
  categories: "Категории",
  actions: "Действия",
  names: "Имена",
  symbols: "Символы",
  symbol: "Символ",
  strategies: "Стратегии",
  languages: "Языки",
  language: "Язык",
  parameters: "Параметры",
  query: "Запрос",
  whitelist: "Белый список",
  proxy: "Прокси",
  primary: "Основной",
  custom: "Свой",
  overworld: "Обычный мир",
  nether: "Незер",
  the_nether: "Незер",
  the_end: "Энд",
  world: "Обычный мир",
  world_nether: "Незер",
  world_the_end: "Энд",
  advancement: "Достижения",
  boss_bar: "Боссбар",
  playerlistname: "Список игроков (TAB)",
  scoreboard: "Скорборд",
  team: "Команда",
  title: "Заголовок (Title)",
  editor: "Веб-редактор",
  https: "HTTPS",
  bypass_send: "Обход при отправке",
  bypass_view: "Обход при просмотре",
  group: "Группа",
  display_see: "Отображение ника",
  null_poll: "Голосование не найдено",
  expired: "Время истекло",
  already: "Уже выполнено",
  vote_true: "Голос засчитан",
  vote_false: "Голос снят",
  answer_template: "Шаблон ответа",
  null_atlas: "Атлас не найден",
  download_error: "Ошибка загрузки",
  atlas_downloading: "Загрузка атласа",
  line_element: "Элемент списка",
  null_category: "Категория не найдена",
  null_game: "Игра не найдена",
  wrong_move: "Недопустимый ход",
  wrong_game: "Неверная игра",
  wrong_by_player: "Не твой ход",
  wrong_parameters: "Неверные параметры",
  already_in_game: "Уже в игре",
  flag_enabled: "Флаг установлен",
  flag_disabled: "Флаг снят",
  seed: "Сид",
  current_move: "Текущий ход",
  last_move: "Последний ход",
  field: "Поле",
  format_current: "Текущий онлайн",
  format_first: "Первый вход",
  format_last: "Последний вход",
  format_total: "Всего в сети",
  already_true: "Уже включено",
  already_false: "Уже выключено",
  server_description: "Описание сервера",
  server_version: "Версия сервера",
  already_add: "Уже в списке",
  already_off: "Уже выключено",
  already_on: "Уже включено",
  already_remove: "Уже удалено",
  format_add: "Игрок добавлен",
  format_off: "Список выключен",
  format_on: "Список включён",
  format_remove: "Игрок удалён",
  prefix_true: "Префикс в эфире",
  prefix_false: "Префикс вне эфира",
  url_template: "Шаблон ссылки",
  dump_error: "Ошибка дампа",
  database_error: "Ошибка базы данных",
  editor_error: "Ошибка редактора",
  editor_trial_exhausted: "Лимит пробного редактора",
  editor_invalid_token: "Неверный токен редактора",
  null_editor_code: "Не указан код редактора",
  null_editor_backup: "Бэкап редактора не найден",
  null_file: "Файл не найден",
  file_exist: "Файл уже существует",
  format_starting: "Запуск",
  format_dump: "Дамп создан",
  format_editor: "Ссылка на редактор",
  format_editor_trial: "Остаток пробного режима",
  format_editor_apply: "Изменения применены",
  format_editor_undo: "Откат редактора",
  format_export: "Экспорт выполнен",
  format_import: "Импорт выполнен",
  format_database_export: "Экспорт БД",
  format_database_import: "Импорт БД",
  blank: "Пустая клетка",
  first_remove: "Удаление первого",
  first_win: "Победа первого",
  second: "Второй игрок",
  second_remove: "Удаление второго",
  second_win: "Победа второго",
  cell: "Клетка",
  flag: "Флаг",
  mine: "Мина",
  run: "Идёт",
  not: "Не в эфире",
}

export const CACHE_TYPE_LABELS: Record<string, string> = {
  ANIMATION: "Анимации",
  ARGUMENT: "Аргументы команд",
  COOLDOWN: "Задержки команд",
  DIALOG_CLICK: "Клики диалогов",
  OFFLINE_PLAYERS: "Оффлайн-игроки",
  MESSAGE_CONTEXT: "Контекст сообщений",
  UNIFORM_MESSAGE: "Унификация текста",
  MODERATION: "Модерация (баны/муты)",
  EXTERNAL_MODERATION: "Внешняя модерация",
  ICU_MESSAGE: "Обработка ICU",
  IMAGE_PIXELS: "Пиксели изображений",
  LEGACY_COLOR_MESSAGE: "Старые & цвета",
  MENTION_MESSAGE: "Упоминания",
  SWEAR_MESSAGE: "Фильтр мата",
  REPLACEMENT_MESSAGE: "Замены в тексте",
  REPLACEMENT_IMAGE: "Замены картинок",
  TRANSLATE_MESSAGE: "Переводы сообщений",
  PROFILE_PROPERTY: "Текстуры профилей",
  PLAYTIME: "Время в игре",
  PLAYER_COLOR: "Цвета игроков",
  PLAYER_SETTING: "Настройки игроков",
  PLAYER_IGNORE: "Списки игнора",
}

export const ENUM_SELECT_OPTIONS: Record<string, Array<{ value: string; label: string }>> = {
  "cfg:database.type": [
    { value: "H2", label: "H2 (встроенная, рекомендуется)" },
    { value: "SQLITE", label: "SQLite (локальный файл)" },
    { value: "MYSQL", label: "MySQL (внешний сервер)" },
    { value: "MARIADB", label: "MariaDB (внешний сервер)" },
    { value: "POSTGRESQL", label: "PostgreSQL (внешний сервер)" },
  ],
  "cfg:executor.work_queue": [
    { value: "SYNCHRONOUS", label: "SYNCHRONOUS" },
    { value: "LINKED_BLOCKING", label: "LINKED_BLOCKING" },
  ],
  "int:icu.form": [
    { value: "NFC", label: "NFC (стандартная)" },
    { value: "NFD", label: "NFD" },
    { value: "NFKC", label: "NFKC" },
    { value: "NFKD", label: "NFKD" },
  ],
  "*.time_unit": [
    { value: "MILLISECONDS", label: "Миллисекунды" },
    { value: "SECONDS", label: "Секунды" },
    { value: "MINUTES", label: "Минуты" },
    { value: "HOURS", label: "Часы" },
    { value: "DAYS", label: "Дни" },
  ],
  "fmt:padding.type": [
    { value: "LEFT", label: "Слева (LEFT)" },
    { value: "RIGHT", label: "Справа (RIGHT)" },
    { value: "CENTER", label: "По центру (CENTER)" },
    { value: "CENTER_LEFT", label: "Центр-лево (CENTER_LEFT)" },
    { value: "CENTER_RIGHT", label: "Центр-право (CENTER_RIGHT)" },
  ],
  "fmt:newbie.mode": [
    { value: "PLAYED_TIME", label: "Время в игре (PLAYED_TIME)" },
    { value: "SINCE_JOIN", label: "С первого входа (SINCE_JOIN)" },
  ],
  "fmt:world.mode": [
    { value: "TYPE", label: "По типу измерения (TYPE)" },
    { value: "NAME", label: "По названию мира (NAME)" },
  ],
  "cmd:translateto.service": [
    { value: "GOOGLE", label: "Google Translate" },
    { value: "DEEPL", label: "DeepL" },
    { value: "YANDEX", label: "Яндекс Переводчик" },
  ],
}

export interface SliderSpec {
  min: number
  max: number
  step: number
  suffix?: string
  formatHumanTicks?: boolean
}

export const SLIDER_SPECS: Record<string, SliderSpec> = {
  "msg:afk.delay": {
    min: 20,
    max: 72000,
    step: 200,
    formatHumanTicks: true,
  },
  "msg:afk.radius": { min: 0.5, max: 50, step: 0.5, suffix: " блоков" },
  max_length: { min: 10, max: 120, step: 2, suffix: " симв." },
  read_speed: { min: 10, max: 300, step: 5, suffix: " слов/мин" },
  elevation: { min: 0, max: 4, step: 0.2, suffix: " блоков" },
  animation_time: { min: 1, max: 25, step: 1, formatHumanTicks: true },
  life_time: { min: 0, max: 400, step: 10, formatHumanTicks: true },
  max_count: { min: 1, max: 10, step: 1 },
  distance: { min: 5, max: 100, step: 5, suffix: " блоков" },
  scale: { min: 0.5, max: 2.5, step: 0.05, suffix: "x" },
  max_repeated_symbols: { min: 1, max: 15, step: 1 },
  max_repeated_words: { min: 1, max: 10, step: 1 },
  violation_limit: { min: 1, max: 20, step: 1 },
  radius: { min: 1, max: 200, step: 1, suffix: " блоков" },
  delay: { min: 0, max: 1200, step: 20, formatHumanTicks: true },
  trigger: { min: 0.1, max: 1, step: 0.05 },
}

function formatModuleLocalizationLabel(
  moduleId: string,
  segments: PathSegment[],
  locale: EditorUiLocale = "ru"
): string {
  const isEn = locale === "en"
  const joined = segments.map(String).join(".")

  if (moduleId === "msg:afk") {
    const map: Record<string, string> = isEn
      ? {
          suffix: "Name suffix",
          "format_true.global": "Went AFK, everyone sees",
          "format_true.local": "Went AFK, self only",
          "format_false.global": "Returned, everyone sees",
          "format_false.local": "Returned, self only",
        }
      : {
          suffix: "Суффикс у ника",
          "format_true.global": "Отошёл, видят все",
          "format_true.local": "Отошёл, самому игроку",
          "format_false.global": "Вернулся, видят все",
          "format_false.local": "Вернулся, самому игроку",
        }
    if (map[joined]) return map[joined]
  }

  if (moduleId === "msg:join") {
    if (joined === "format") return isEn ? "Regular join" : "Обычный вход"
    if (joined === "format_first_time") return isEn ? "First time join" : "Первый вход на сервер"
  }

  if (moduleId === "cmd:spy") {
    const map: Record<string, string> = isEn
      ? {
          format_true: "Spy enabled",
          format_false: "Spy disabled",
          format_log: "Spy log entry",
        }
      : {
          format_true: "Слежка включена",
          format_false: "Слежка выключена",
          format_log: "Запись в лог",
        }
    if (map[joined]) return map[joined]
  }

  if (moduleId === "msg:brand" && segments[0] === "values" && typeof segments[1] === "number") {
    return isEn ? `F3 brand line, frame ${segments[1] + 1}` : `Строка в F3, кадр ${segments[1] + 1}`
  }

  if (moduleId === "msg:nameplate" && segments[0] === "values" && typeof segments[1] === "number") {
    return isEn ? `Nameplate line #${segments[1] + 1}` : `Строка над головой #${segments[1] + 1}`
  }

  if (moduleId === "msg:vanilla" && segments[0] === "types" && typeof segments[1] === "string") {
    const rawKey = segments[1]
    if (rawKey.startsWith("death.")) return `${isEn ? "Death" : "Смерть"}: ${rawKey.slice(6)}`
    if (rawKey.startsWith("advancements.")) return `${isEn ? "Advancement" : "Достижение"}: ${rawKey.slice(13)}`
    if (rawKey.startsWith("chat.type.")) return `${isEn ? "Chat" : "Чат"}: ${rawKey.slice(10)}`
    if (rawKey.startsWith("commands.")) return `${isEn ? "Command" : "Команда"}: ${rawKey.slice(9)}`
    return rawKey
  }

  if (moduleId === "fmt:mention" && joined === "person") {
    return isEn ? "Mentioned player notification" : "Уведомление упомянутому игроку"
  }

  if (moduleId === "cmd:try") {
    if (joined === "format_true") return isEn ? "Successful attempt" : "Удачная попытка"
    if (joined === "format_false") return isEn ? "Failed attempt" : "Неудачная попытка"
  }

  if (moduleId === "cmd:tictactoe" && joined === "symbol.first") {
    return isEn ? "First player symbol" : "Символ первого игрока"
  }

  if (moduleId === "cmd:flectonepulse") {
    if (joined === "format_true") return isEn ? "Reload succeeded" : "Успешная перезагрузка"
    if (joined === "format_false") return isEn ? "Reload failed" : "Ошибка перезагрузки"
  }

  if (segments.length === 0) return isEn ? "Main format" : "Основной формат"
  return segments
    .map((s) => (typeof s === "number" ? `#${s + 1}` : humanizeKey(s, locale)))
    .join(" / ")
}

export const FIXED_DESTINATION_TYPES = new Set(["BRAND"])

export const COLLECTION_MAP_KEYS = new Set(["types"])

export const SQL_SERVER_ONLY_FIELDS = new Set([
  "host",
  "port",
  "user",
  "password",
  "parameters",
])

export const FIELD_UX_PRIORITY: Record<string, number> = {
  aliases: 10,
  trigger: 11,
  type: 12,
  motd: 15,
  range: 20,
  destination: 21,
  players: 22,
  delay: 25,
  radius: 26,
  max_length: 27,
  read_speed: 28,
  priority: 29,
  per_page: 30,
  history_length: 31,
  icon: 32,
  version: 35,
  random: 40,
  cancel: 41,
  time_limits: 70,
  reason_times: 71,
  refresh: 85,
}

export const DEFAULT_SIGN_SAMPLE_RU =
  "<bold><color:#1D3557>FlectonePulse</bold>\nМагазин спавна\n<color:#007700>Открыто 24/7"

export const DEFAULT_SIGN_SAMPLE_EN =
  "<bold><color:#1D3557>FlectonePulse</bold>\nSpawn Shop\n<color:#007700>Open 24/7"

export const DEFAULT_BOOK_SAMPLE_RU =
  "<gradient:#5e4fa2:#f79459>Привет из книги!</gradient>\n<dark_gray>Поддержка MiniMessage"

export const DEFAULT_BOOK_SAMPLE_EN =
  "<gradient:#5e4fa2:#f79459>Hello from a book!</gradient>\n<dark_gray>MiniMessage supported"

export const EXTENSIBLE_CONFIG_MAP_KEYS = new Set([
  "time_limits",
  "reason_times",
  "reasons",
  "symbols",
  "replacements",
  "values",
  "actions",
  "categories",
])

export function localizeSliderSuffix(suffix: string | undefined, locale: EditorUiLocale): string {
  if (!suffix) return ""
  if (locale !== "en") return suffix
  if (suffix === " блоков") return " blocks"
  if (suffix === " симв.") return " chars"
  if (suffix === " слов/мин") return " wpm"
  return suffix
}

export function humanizeKey(key: string, locale: EditorUiLocale = "ru"): string {
  const leaf = key.split(".").pop() ?? key
  const clean = leaf.replace(/\[\d+\]/g, "")
  if (locale === "en") {
    if (FIELD_LABELS_EN[clean]) return FIELD_LABELS_EN[clean]
  } else if (FIELD_LABELS[clean]) {
    return FIELD_LABELS[clean]
  }
  return clean
    .replaceAll("_", " ")
    .replace(/^\w/, (c) => c.toUpperCase())
}

export interface FlatLocItem {
  id: string
  label: string
  segments: PathSegment[]
  value: string
}

export function flattenLocalizationStrings(
  node: unknown,
  moduleId: string,
  segments: PathSegment[] = [],
  locale: EditorUiLocale = "ru"
): FlatLocItem[] {
  const out: FlatLocItem[] = []
  if (typeof node === "string") {
    const id = segments.map(String).join(" / ") || "format"
    const label = formatModuleLocalizationLabel(moduleId, segments, locale)
    out.push({ id, label, segments, value: node })
    return out
  }
  if (Array.isArray(node)) {
    node.forEach((item, idx) => {
      out.push(...flattenLocalizationStrings(item, moduleId, [...segments, idx], locale))
    })
    return out
  }
  if (isPlainObject(node)) {
    for (const [k, v] of Object.entries(node)) {
      out.push(...flattenLocalizationStrings(v, moduleId, [...segments, k], locale))
    }
  }
  return out
}

export interface FlatPermItem {
  segments: string[]
  label: string
  entry: PermissionEntry
}

export function flattenPermissions(
  node: unknown,
  segments: string[] = [],
  locale: EditorUiLocale = "ru"
): FlatPermItem[] {
  const out: FlatPermItem[] = []
  if (!isPlainObject(node)) return out
  if (typeof node.name === "string" && typeof node.type === "string") {
    out.push({
      segments,
      label:
        segments.length > 0
          ? segments.map((s) => humanizeKey(s, locale)).join(" / ")
          : locale === "en"
            ? "Module access"
            : "Доступ к модулю",
      entry: {
        name: node.name,
        type: node.type as PermissionType,
      },
    })
  }
  for (const [k, v] of Object.entries(node)) {
    if (k === "name" || k === "type") continue
    if (isPlainObject(v)) {
      out.push(...flattenPermissions(v, [...segments, k], locale))
    }
  }
  return out
}

export function findDestinationDeep(node: unknown, depth = 0): DestinationValue | null {
  if (depth > 4 || !isPlainObject(node)) return null
  if (
    "destination" in node &&
    isPlainObject(node.destination) &&
    !FIXED_DESTINATION_TYPES.has(String(node.destination.type ?? ""))
  ) {
    return parseDestination(node.destination)
  }
  for (const v of Object.values(node)) {
    if (isPlainObject(v)) {
      const found = findDestinationDeep(v, depth + 1)
      if (found) return found
    }
  }
  return null
}
