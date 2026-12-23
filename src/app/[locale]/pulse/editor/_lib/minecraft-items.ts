export interface MinecraftItemEntry {
  id: string
  shortName: string
  label: string
}

export const VERIFIED_MINECRAFT_ITEMS: MinecraftItemEntry[] = [
  { id: "minecraft:bell", shortName: "bell", label: "Колокол" },
  { id: "minecraft:paper", shortName: "paper", label: "Бумага" },
  { id: "minecraft:writable_book", shortName: "writable_book", label: "Книга с пером" },
  { id: "minecraft:written_book", shortName: "written_book", label: "Написанная книга" },
  { id: "minecraft:book", shortName: "book", label: "Книга" },
  { id: "minecraft:enchanted_book", shortName: "enchanted_book", label: "Зачарованная книга" },
  { id: "minecraft:name_tag", shortName: "name_tag", label: "Бирка" },
  { id: "minecraft:compass", shortName: "compass", label: "Компас" },
  { id: "minecraft:recovery_compass", shortName: "recovery_compass", label: "Компас возврата" },
  { id: "minecraft:clock", shortName: "clock", label: "Часы" },
  { id: "minecraft:oak_sign", shortName: "oak_sign", label: "Дубовая табличка" },
  { id: "minecraft:oak_hanging_sign", shortName: "oak_hanging_sign", label: "Подвесная табличка" },
  { id: "minecraft:oak_door", shortName: "oak_door", label: "Дубовая дверь" },
  { id: "minecraft:iron_door", shortName: "iron_door", label: "Железная дверь" },
  { id: "minecraft:spyglass", shortName: "spyglass", label: "Подзорная труба" },
  { id: "minecraft:map", shortName: "map", label: "Пустая карта" },
  { id: "minecraft:filled_map", shortName: "filled_map", label: "Карта" },
  { id: "minecraft:feather", shortName: "feather", label: "Перо" },
  { id: "minecraft:arrow", shortName: "arrow", label: "Стрела" },
  { id: "minecraft:spectral_arrow", shortName: "spectral_arrow", label: "Спектральная стрела" },
  { id: "minecraft:barrier", shortName: "barrier", label: "Барьер" },
  { id: "minecraft:painting", shortName: "painting", label: "Картина" },
  { id: "minecraft:item_frame", shortName: "item_frame", label: "Рамка" },
  { id: "minecraft:glow_item_frame", shortName: "glow_item_frame", label: "Светящаяся рамка" },

  { id: "minecraft:white_dye", shortName: "white_dye", label: "Белый краситель" },
  { id: "minecraft:light_gray_dye", shortName: "light_gray_dye", label: "Светло-серый краситель" },
  { id: "minecraft:gray_dye", shortName: "gray_dye", label: "Серый краситель" },
  { id: "minecraft:black_dye", shortName: "black_dye", label: "Чёрный краситель" },
  { id: "minecraft:brown_dye", shortName: "brown_dye", label: "Коричневый краситель" },
  { id: "minecraft:red_dye", shortName: "red_dye", label: "Красный краситель" },
  { id: "minecraft:orange_dye", shortName: "orange_dye", label: "Оранжевый краситель" },
  { id: "minecraft:yellow_dye", shortName: "yellow_dye", label: "Жёлтый краситель" },
  { id: "minecraft:lime_dye", shortName: "lime_dye", label: "Лаймовый краситель" },
  { id: "minecraft:green_dye", shortName: "green_dye", label: "Зелёный краситель" },
  { id: "minecraft:cyan_dye", shortName: "cyan_dye", label: "Бирюзовый краситель" },
  { id: "minecraft:light_blue_dye", shortName: "light_blue_dye", label: "Голубой краситель" },
  { id: "minecraft:blue_dye", shortName: "blue_dye", label: "Синий краситель" },
  { id: "minecraft:purple_dye", shortName: "purple_dye", label: "Фиолетовый краситель" },
  { id: "minecraft:magenta_dye", shortName: "magenta_dye", label: "Пурпурный краситель" },
  { id: "minecraft:pink_dye", shortName: "pink_dye", label: "Розовый краситель" },

  { id: "minecraft:diamond", shortName: "diamond", label: "Алмаз" },
  { id: "minecraft:emerald", shortName: "emerald", label: "Изумруд" },
  { id: "minecraft:nether_star", shortName: "nether_star", label: "Звезда Незера" },
  { id: "minecraft:gold_ingot", shortName: "gold_ingot", label: "Золотой слиток" },
  { id: "minecraft:iron_ingot", shortName: "iron_ingot", label: "Железный слиток" },
  { id: "minecraft:netherite_ingot", shortName: "netherite_ingot", label: "Незеритовый слиток" },
  { id: "minecraft:copper_ingot", shortName: "copper_ingot", label: "Медный слиток" },
  { id: "minecraft:amethyst_shard", shortName: "amethyst_shard", label: "Осколок аметиста" },
  { id: "minecraft:lapis_lazuli", shortName: "lapis_lazuli", label: "Лазурит" },
  { id: "minecraft:redstone", shortName: "redstone", label: "Редстоун" },
  { id: "minecraft:glowstone_dust", shortName: "glowstone_dust", label: "Светопыль" },
  { id: "minecraft:quartz", shortName: "quartz", label: "Кварц" },
  { id: "minecraft:echo_shard", shortName: "echo_shard", label: "Осколок эха" },
  { id: "minecraft:heart_of_the_sea", shortName: "heart_of_the_sea", label: "Сердце моря" },
  { id: "minecraft:totem_of_undying", shortName: "totem_of_undying", label: "Тотем бессмертия" },
  { id: "minecraft:ender_pearl", shortName: "ender_pearl", label: "Жемчуг Края" },
  { id: "minecraft:ender_eye", shortName: "ender_eye", label: "Око Края" },
  { id: "minecraft:slime_ball", shortName: "slime_ball", label: "Сгусток слизи" },
  { id: "minecraft:magma_cream", shortName: "magma_cream", label: "Сгусток магмы" },
  { id: "minecraft:blaze_powder", shortName: "blaze_powder", label: "Огненный порошок" },
  { id: "minecraft:blaze_rod", shortName: "blaze_rod", label: "Огненный стержень" },
  { id: "minecraft:breeze_rod", shortName: "breeze_rod", label: "Стержень вихря" },
  { id: "minecraft:wind_charge", shortName: "wind_charge", label: "Заряд ветра" },
  { id: "minecraft:fire_charge", shortName: "fire_charge", label: "Огненный шар" },
  { id: "minecraft:firework_rocket", shortName: "firework_rocket", label: "Фейерверк" },
  { id: "minecraft:firework_star", shortName: "firework_star", label: "Звёздочка фейерверка" },
  { id: "minecraft:experience_bottle", shortName: "experience_bottle", label: "Пузырёк опыта" },
  { id: "minecraft:dragon_breath", shortName: "dragon_breath", label: "Дыхание дракона" },
  { id: "minecraft:ghast_tear", shortName: "ghast_tear", label: "Слеза гаста" },
  { id: "minecraft:prismarine_shard", shortName: "prismarine_shard", label: "Осколок призмарина" },
  { id: "minecraft:nautilus_shell", shortName: "nautilus_shell", label: "Раковина наутилуса" },
  { id: "minecraft:goat_horn", shortName: "goat_horn", label: "Козий рог" },
  { id: "minecraft:trial_key", shortName: "trial_key", label: "Ключ испытаний" },
  { id: "minecraft:ominous_trial_key", shortName: "ominous_trial_key", label: "Зловещий ключ" },

  { id: "minecraft:diamond_sword", shortName: "diamond_sword", label: "Алмазный меч" },
  { id: "minecraft:netherite_sword", shortName: "netherite_sword", label: "Незеритовый меч" },
  { id: "minecraft:iron_sword", shortName: "iron_sword", label: "Железный меч" },
  { id: "minecraft:golden_sword", shortName: "golden_sword", label: "Золотой меч" },
  { id: "minecraft:mace", shortName: "mace", label: "Булава" },
  { id: "minecraft:trident", shortName: "trident", label: "Трезубец" },
  { id: "minecraft:bow", shortName: "bow", label: "Лук" },
  { id: "minecraft:diamond_pickaxe", shortName: "diamond_pickaxe", label: "Алмазная кирка" },
  { id: "minecraft:diamond_axe", shortName: "diamond_axe", label: "Алмазный топор" },
  { id: "minecraft:diamond_shovel", shortName: "diamond_shovel", label: "Алмазная лопата" },
  { id: "minecraft:elytra", shortName: "elytra", label: "Элитры" },
  { id: "minecraft:fishing_rod", shortName: "fishing_rod", label: "Удочка" },
  { id: "minecraft:flint_and_steel", shortName: "flint_and_steel", label: "Огниво" },
  { id: "minecraft:shears", shortName: "shears", label: "Ножницы" },
  { id: "minecraft:brush", shortName: "brush", label: "Кисть" },
  { id: "minecraft:diamond_helmet", shortName: "diamond_helmet", label: "Алмазный шлем" },
  { id: "minecraft:diamond_chestplate", shortName: "diamond_chestplate", label: "Алмазный нагрудник" },
  { id: "minecraft:golden_helmet", shortName: "golden_helmet", label: "Золотой шлем" },
  { id: "minecraft:turtle_helmet", shortName: "turtle_helmet", label: "Черепаший панцирь" },

  { id: "minecraft:apple", shortName: "apple", label: "Яблоко" },
  { id: "minecraft:golden_apple", shortName: "golden_apple", label: "Золотое яблоко" },
  { id: "minecraft:golden_carrot", shortName: "golden_carrot", label: "Золотая морковь" },
  { id: "minecraft:cake", shortName: "cake", label: "Торт" },
  { id: "minecraft:cookie", shortName: "cookie", label: "Печенье" },
  { id: "minecraft:bread", shortName: "bread", label: "Хлеб" },
  { id: "minecraft:cooked_beef", shortName: "cooked_beef", label: "Стейк" },
  { id: "minecraft:honey_bottle", shortName: "honey_bottle", label: "Бутылочка мёда" },
  { id: "minecraft:milk_bucket", shortName: "milk_bucket", label: "Ведро молока" },
  { id: "minecraft:water_bucket", shortName: "water_bucket", label: "Ведро воды" },
  { id: "minecraft:lava_bucket", shortName: "lava_bucket", label: "Ведро лавы" },
  { id: "minecraft:potion", shortName: "potion", label: "Зелье" },
  { id: "minecraft:splash_potion", shortName: "splash_potion", label: "Взрывное зелье" },

  { id: "minecraft:music_disc_cat", shortName: "music_disc_cat", label: "Пластинка Cat" },
  { id: "minecraft:music_disc_pigstep", shortName: "music_disc_pigstep", label: "Пластинка Pigstep" },
  { id: "minecraft:music_disc_otherside", shortName: "music_disc_otherside", label: "Пластинка Otherside" },
  { id: "minecraft:music_disc_creator", shortName: "music_disc_creator", label: "Пластинка Creator" },
  { id: "minecraft:lantern", shortName: "lantern", label: "Фонарь" },
  { id: "minecraft:soul_lantern", shortName: "soul_lantern", label: "Фонарь душ" },
  { id: "minecraft:candle", shortName: "candle", label: "Свеча" },
  { id: "minecraft:campfire", shortName: "campfire", label: "Костёр" },
  { id: "minecraft:soul_campfire", shortName: "soul_campfire", label: "Костёр душ" },
  { id: "minecraft:brewing_stand", shortName: "brewing_stand", label: "Зельеварка" },
  { id: "minecraft:cauldron", shortName: "cauldron", label: "Котёл" },
  { id: "minecraft:hopper", shortName: "hopper", label: "Воронка" },
  { id: "minecraft:repeater", shortName: "repeater", label: "Повторитель" },
  { id: "minecraft:comparator", shortName: "comparator", label: "Компаратор" },
  { id: "minecraft:bone", shortName: "bone", label: "Кость" },
  { id: "minecraft:snowball", shortName: "snowball", label: "Снежок" },
  { id: "minecraft:egg", shortName: "egg", label: "Яйцо" },
  { id: "minecraft:saddle", shortName: "saddle", label: "Седло" },
  { id: "minecraft:lead", shortName: "lead", label: "Поводок" },
  { id: "minecraft:bundle", shortName: "bundle", label: "Мешок" },
  { id: "minecraft:glow_ink_sac", shortName: "glow_ink_sac", label: "Светящийся чернильный мешок" },
  { id: "minecraft:ink_sac", shortName: "ink_sac", label: "Чернильный мешок" },
  { id: "minecraft:flower_banner_pattern", shortName: "flower_banner_pattern", label: "Узор флага" },
]

export function normalizeItemId(raw: string): string {
  const clean = raw
    .trim()
    .toLowerCase()
    .replace(/^minecraft:/, "")
  return clean ? `minecraft:${clean}` : "minecraft:paper"
}

export function formatItemForConfig(
  canonicalId: string,
  originalValue: string
): string {
  const shortName = canonicalId.replace(/^minecraft:/, "")
  if (
    originalValue &&
    !originalValue.includes(":") &&
    originalValue === originalValue.toUpperCase()
  ) {
    return shortName.toUpperCase()
  }
  return `minecraft:${shortName}`
}
