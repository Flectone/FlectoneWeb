export type FontId =
  | "small"
  | "inverse"
  | "circled"
  | "negative_circled"
  | "squared"
  | "negative_squared"
  | "regional_indicator"
  | "outlined"
  | "fullwidth"
  | "mathematical"
  | "mathematical_bold"
  | "mathematical_italic"
  | "mathematical_bold_italic"
  | "mathematical_monospace"
  | "mathematical_double_struck"
  | "mathematical_script"
  | "mathematical_bold_script"
  | "mathematical_bold_fraktur"
  | "brackets"
  | "combining"
  | "superscript"
  | "subscript"
  | "scribble"
  | "big_scribble"

type MappingValue = string | string[]

interface RawFontDefinition {
  id: FontId
  reverseDirection?: boolean
  mappings: Record<string, MappingValue>
}

export interface FontDefinition {
  id: FontId
  reverseDirection: boolean
  encodeMap: Map<string, string>
}

interface SymbolEntry {
  source: string
  lower: string
  small: string
}

const SMALL_LATIN_ENTRIES: SymbolEntry[] = [
  { source: "A", lower: "a", small: "\u1D00" },
  { source: "B", lower: "b", small: "\u0299" },
  { source: "C", lower: "c", small: "\u1D04" },
  { source: "D", lower: "d", small: "\u1D05" },
  { source: "E", lower: "e", small: "\u1D07" },
  { source: "F", lower: "f", small: "\uA730" },
  { source: "G", lower: "g", small: "\u0262" },
  { source: "H", lower: "h", small: "\u029C" },
  { source: "I", lower: "i", small: "\u026A" },
  { source: "J", lower: "j", small: "\u1D0A" },
  { source: "K", lower: "k", small: "\u1D0B" },
  { source: "L", lower: "l", small: "\u029F" },
  { source: "M", lower: "m", small: "\u1D0D" },
  { source: "N", lower: "n", small: "\u0274" },
  { source: "O", lower: "o", small: "\u1D0F" },
  { source: "P", lower: "p", small: "\u1D18" },
  { source: "Q", lower: "q", small: "\u01EB" },
  { source: "R", lower: "r", small: "\u0280" },
  { source: "S", lower: "s", small: "s" },
  { source: "T", lower: "t", small: "\u1D1B" },
  { source: "U", lower: "u", small: "\u1D1C" },
  { source: "V", lower: "v", small: "\u1D20" },
  { source: "W", lower: "w", small: "\u1D21" },
  { source: "X", lower: "x", small: "x" },
  { source: "Y", lower: "y", small: "\u028F" },
  { source: "Z", lower: "z", small: "\u1D22" },
  { source: "Æ", lower: "æ", small: "\u1D01" },
  { source: "Œ", lower: "œ", small: "\u0276" },
  { source: "Ł", lower: "ł", small: "\u1D0C" },
  { source: "ẞ", lower: "ß", small: "ss" },
  { source: "Ø", lower: "ø", small: "ø" },
  { source: "Đ", lower: "đ", small: "đ" },
  { source: "İ", lower: "ı", small: "\u026A" },
]

const SMALL_CYRILLIC_ENTRIES: SymbolEntry[] = [
  { source: "А", lower: "а", small: "\u1D00" },
  { source: "Б", lower: "б", small: "б" },
  { source: "В", lower: "в", small: "\u0299" },
  { source: "Г", lower: "г", small: "г" },
  { source: "Д", lower: "д", small: "д" },
  { source: "Е", lower: "е", small: "\u1D07" },
  { source: "Ё", lower: "ё", small: "\u1D07" },
  { source: "Ж", lower: "ж", small: "ж" },
  { source: "З", lower: "з", small: "з" },
  { source: "И", lower: "и", small: "и" },
  { source: "Й", lower: "й", small: "й" },
  { source: "К", lower: "к", small: "\u1D0B" },
  { source: "Л", lower: "л", small: "л" },
  { source: "М", lower: "м", small: "\u1D0D" },
  { source: "Н", lower: "н", small: "\u029C" },
  { source: "О", lower: "о", small: "\u1D0F" },
  { source: "П", lower: "п", small: "п" },
  { source: "Р", lower: "р", small: "\u1D18" },
  { source: "С", lower: "с", small: "\u1D04" },
  { source: "Т", lower: "т", small: "т" },
  { source: "У", lower: "у", small: "у" },
  { source: "Ф", lower: "ф", small: "\u0239" },
  { source: "Х", lower: "х", small: "x" },
  { source: "Ц", lower: "ц", small: "ц" },
  { source: "Ч", lower: "ч", small: "ч" },
  { source: "Ш", lower: "ш", small: "ш" },
  { source: "Щ", lower: "щ", small: "щ" },
  { source: "Ъ", lower: "ъ", small: "ъ" },
  { source: "Ы", lower: "ы", small: "ы" },
  { source: "Ь", lower: "ь", small: "ь" },
  { source: "Э", lower: "э", small: "э" },
  { source: "Ю", lower: "ю", small: "ю" },
  { source: "Я", lower: "я", small: "я" },
  { source: "І", lower: "і", small: "\u026A" },
  { source: "Ї", lower: "ї", small: "ї" },
  { source: "Є", lower: "є", small: "є" },
  { source: "Ґ", lower: "ґ", small: "ґ" },
  { source: "Ў", lower: "ў", small: "ў" },
  { source: "Ә", lower: "ә", small: "ә" },
  { source: "Ғ", lower: "ғ", small: "ғ" },
  { source: "Қ", lower: "қ", small: "қ" },
  { source: "Ң", lower: "ң", small: "ң" },
  { source: "Ө", lower: "ө", small: "ө" },
  { source: "Ұ", lower: "ұ", small: "ұ" },
  { source: "Ү", lower: "ү", small: "ү" },
  { source: "Һ", lower: "һ", small: "\u029C" },
  { source: "Ј", lower: "ј", small: "\u1D0A" },
  { source: "Ѕ", lower: "ѕ", small: "s" },
  { source: "Ђ", lower: "ђ", small: "ђ" },
  { source: "Љ", lower: "љ", small: "љ" },
  { source: "Њ", lower: "њ", small: "њ" },
  { source: "Ћ", lower: "ћ", small: "ћ" },
  { source: "Џ", lower: "џ", small: "џ" },
  { source: "Ѓ", lower: "ѓ", small: "ѓ" },
  { source: "Ќ", lower: "ќ", small: "ќ" },
]

const SMALL_GREEK_ENTRIES: SymbolEntry[] = [
  { source: "Α", lower: "α", small: "\u1D00" },
  { source: "Β", lower: "β", small: "\u0299" },
  { source: "Γ", lower: "γ", small: "\u1D26" },
  { source: "Δ", lower: "δ", small: "δ" },
  { source: "Ε", lower: "ε", small: "\u1D07" },
  { source: "Ζ", lower: "ζ", small: "\u1D22" },
  { source: "Η", lower: "η", small: "\u029C" },
  { source: "Θ", lower: "θ", small: "θ" },
  { source: "Ι", lower: "ι", small: "\u026A" },
  { source: "Κ", lower: "κ", small: "\u1D0B" },
  { source: "Λ", lower: "λ", small: "\u1D27" },
  { source: "Μ", lower: "μ", small: "\u1D0D" },
  { source: "Ν", lower: "ν", small: "\u0274" },
  { source: "Ξ", lower: "ξ", small: "ξ" },
  { source: "Ο", lower: "ο", small: "\u1D0F" },
  { source: "Π", lower: "π", small: "\u1D28" },
  { source: "Ρ", lower: "ρ", small: "\u1D29" },
  { source: "Σ", lower: "σ", small: "σ" },
  { source: "Σ", lower: "ς", small: "ς" },
  { source: "Τ", lower: "τ", small: "\u1D1B" },
  { source: "Υ", lower: "υ", small: "\u028F" },
  { source: "Φ", lower: "φ", small: "φ" },
  { source: "Χ", lower: "χ", small: "x" },
  { source: "Ψ", lower: "ψ", small: "\u1D2A" },
  { source: "Ω", lower: "ω", small: "ω" },
]

const SMALL_ENCODE_MAP = new Map<string, string>()
for (const entry of [
  ...SMALL_LATIN_ENTRIES,
  ...SMALL_CYRILLIC_ENTRIES,
  ...SMALL_GREEK_ENTRIES,
]) {
  if (!SMALL_ENCODE_MAP.has(entry.lower)) {
    SMALL_ENCODE_MAP.set(entry.lower, entry.small)
  }
  if (!SMALL_ENCODE_MAP.has(entry.source)) {
    SMALL_ENCODE_MAP.set(entry.source, entry.small)
  }
}

const RAW_FONT_DEFINITIONS: RawFontDefinition[] = [
  {
    id: "inverse",
    reverseDirection: true,
    mappings: {
      "0..": "0ƖՇƐ߈ϛ9ㄥ86",
      "A..": "ⱯᗺƆᗡƎℲ⅁HIſꞰꞀWNOԀῸᴚS⟘∩ɅMᚷ⅄Z",
      "a..": "ɐqɔpǝɟɓɥᴉſʞꞁɯuodbɹsʇnʌʍxʎz",
      "!,.?": "¡'˙¿",
      "А..": "Ɐ9ᗺ㇘▽Ǝ",
      "З..": "ƐИŅꞰՄ",
      "М..": "WHOUԀƆ⟘ɦФᚷ",
      "а..": "ɐgʚյɓǝжεиņʞvɯноudɔ⊥ʎɸхከ",
      "ь..": "ꟼєꙔʁ",
      ЁёЖЦЧчШшЩщЪъЫыЬЭЮЯ: [
        "Ǝ",
        "ǝ",
        ")|(",
        "'|Ꞁ",
        "Һ",
        "һ",
        "|ꞀꞀ",
        "ʍ",
        "'|ꞀꞀ",
        "╹ʍ",
        "ᶐ",
        "ꟼ.",
        "ןԛ",
        "ןԛ",
        "q",
        "Є",
        "О┫",
        "ʁ",
      ],
    },
  },
  {
    id: "circled",
    mappings: {
      "1..9": "①..",
      "0": "⓪",
      "A..Z": "Ⓐ..",
      "a..z": "ⓐ..",
      "+-=*/": "⊕⊝⊜⊛⊘",
    },
  },
  {
    id: "negative_circled",
    mappings: {
      "A..Z": "🅐..",
      "a..z": "🅐..",
      "1..9": "➊..",
      "0": "⓿",
      "А..": [
        "⦗𝖠⦘",
        "⦗𑨔⦘",
        "⦗Ᏼ⦘",
        "⦗Ꮁ⦘",
        "⦗𑯶⦘",
        "⦗Ꭼ⦘",
        "⦗ꑕ⦘",
        "⦗𞓐⦘",
        "⦗Ͷ⦘",
        "⦗ᜤ⦘",
        "⦗Ꮶ⦘",
        "⦗Ꮑ⦘",
        "⦗Ⲙ⦘",
        "⦗𝖧⦘",
        "⦗০⦘",
        "⦗ꛛ⦘",
        "⦗Ꮲ⦘",
        "⦗Ꮯ⦘",
        "⦗𝖳⦘",
        "⦗Ꭹ⦘",
        "⦗𐌘⦘",
        "⦗᙭⦘",
        "⦗Ⱟ⦘",
        "⦗𐖑⦘",
        "⦗Ⱎ⦘",
        "⦗Ⱎ̩⦘",
        "⦗Ꙏ⦘",
        "⦗Ꮟ⃒⦘",
        "⦗Ꮟ⦘",
        "⦗ꎆ⦘",
        "⦗𞄆⦘",
        "⦗ꋪ⦘",
      ],
      "а..": [
        "⦗а⦘",
        "⦗б⦘",
        "⦗в⦘",
        "⦗г⦘",
        "⦗д⦘",
        "⦗е⦘",
        "⦗ж⦘",
        "⦗з⦘",
        "⦗и⦘",
        "⦗й⦘",
        "⦗к⦘",
        "⦗л⦘",
        "⦗м⦘",
        "⦗н⦘",
        "⦗о⦘",
        "⦗п⦘",
        "⦗р⦘",
        "⦗с⦘",
        "⦗т⦘",
        "⦗у⦘",
        "⦗ф⦘",
        "⦗х⦘",
        "⦗ц⦘",
        "⦗ч⦘",
        "⦗ш⦘",
        "⦗щ⦘",
        "⦗ъ⦘",
        "⦗ы⦘",
        "⦗ь⦘",
        "⦗э⦘",
        "⦗ю⦘",
        "⦗я⦘",
      ],
      Ёё: ["⦗𞡍⦘", "⦗ё⦘"],
    },
  },
  {
    id: "squared",
    mappings: {
      "A..Z": "🄰..",
      "a..z": "🄰..",
      "А..": [
        "⦏𝖠⦐",
        "⦏𑨔⦐",
        "⦏Ᏼ⦐",
        "⦏Ꮁ⦐",
        "⦏𑯶⦐",
        "⦏Ꭼ⦐",
        "⦏ꑕ⦐",
        "⦏𞓐⦐",
        "⦏Ͷ⦐",
        "⦏ᜤ⦐",
        "⦏Ꮶ⦐",
        "⦏Ꮑ⦐",
        "⦏Ⲙ⦐",
        "⦏𝖧⦐",
        "⦏০⦐",
        "⦏ꛛ⦐",
        "⦏Ꮲ⦐",
        "⦏Ꮯ⦐",
        "⦏𝖳⦐",
        "⦏Ꭹ⦐",
        "⦏𐌘⦐",
        "⦏᙭⦐",
        "⦏Ⱟ⦐",
        "⦏𐖑⦐",
        "⦏Ⱎ⦐",
        "⦏Ⱎ̩⦐",
        "⦏Ꙏ⦐",
        "⦏Ꮟ⃒⦐",
        "⦏Ꮟ⦐",
        "⦏ꎆ⦐",
        "⦏𞄆⦐",
        "⦏ꋪ⦐",
      ],
      "а..": [
        "⦏ꭤ⦐",
        "⦏ธ⦐",
        "⦏ᏼ⦐",
        "⦏ꮁ⦐",
        "⦏ᲁ⦐",
        "⦏𝖾⦐",
        "⦏𐌟⦐",
        "⦏ᴈ⦐",
        "⦏𐔍⦐",
        "⦏𖭭⦐",
        "⦏ꮶ⦐",
        "⦏ᴫ⦐",
        "⦏ꮇ⦐",
        "⦏ꮋ⦐",
        "⦏ᲂ⦐",
        "⦏ᴨ⦐",
        "⦏ꮲ⦐",
        "⦏ᲃ⦐",
        "⦏ꭲ⦐",
        "⦏𝗒⦐",
        "⦏ϕ⦐",
        "⦏𝗑⦐",
        "⦏ⱟ⦐",
        "⦏𐔼⦐",
        "⦏ꟺ⦐",
        "⦏ꟺ̩⦐",
        "⦏ꙏ⦐",
        "⦏ꮟ𐔎⦐",
        "⦏ꮟ⦐",
        "⦏⋼⦐",
        "⦏𖭧⦐",
        "⦏ᴙ⦐",
      ],
      Ёё: ["⦏𞡍⦐", "⦏ᥱ⦐"],
    },
  },
  {
    id: "negative_squared",
    mappings: {
      "A..Z": "🅰..",
      "a..z": "🅰..",
    },
  },
  {
    id: "regional_indicator",
    mappings: {
      "A..Z": "🇦..",
      "a..z": "🇦..",
    },
  },
  {
    id: "outlined",
    mappings: {
      "0..9": "\u{1CCF0}..",
      "A..Z": "\u{1CCD6}..",
      "a..z": "\u{1CCD6}..",
    },
  },
  {
    id: "fullwidth",
    mappings: {
      "!..~": "！..",
      "А..": [
        "𝖠\u202F",
        "𑨔\u202F",
        "Ᏼ\u202F",
        "Ꮁ\u202F",
        "𑯶\u202F",
        "Ꭼ\u202F",
        "ꑕ\u202F",
        "꣓\u202F",
        "Ͷ\u202F",
        "ᜤ\u202F",
        "Ꮶ\u202F",
        "Ꮑ\u202F",
        "Ⲙ\u202F",
        "𝖧\u202F",
        "০\u202F",
        "ꛛ\u202F",
        "Ꮲ\u202F",
        "Ꮯ\u202F",
        "𝖳\u202F",
        "Ꭹ\u202F",
        "𐌘\u202F",
        "᙭\u202F",
        "Ⱟ\u202F",
        "𐖑\u202F",
        "Ⱎ\u202F",
        "Ⱎ̩\u202F",
        "Ꙏ\u202F",
        "Ꮟ⃒\u202F",
        "Ꮟ\u202F",
        "ꎆ\u202F",
        "𞄆\u202F",
        "ꋪ\u202F",
      ],
      "а..": [
        "ꭤ\u202F",
        "ธ\u202F",
        "ᏼ\u202F",
        "ꮁ\u202F",
        "ᲁ\u202F",
        "𝖾\u202F",
        "𐌟\u202F",
        "ᴈ\u202F",
        "𐔍\u202F",
        "𖭭\u202F",
        "ꮶ\u202F",
        "ᴫ\u202F",
        "ꮇ\u202F",
        "ꮋ\u202F",
        "ᲂ\u202F",
        "ᴨ\u202F",
        "ꮲ\u202F",
        "ᲃ\u202F",
        "ꭲ\u202F",
        "𝗒\u202F",
        "ϕ\u202F",
        "𝗑\u202F",
        "ⱟ\u202F",
        "𐔼\u202F",
        "ꟺ\u202F",
        "ꟺ̩\u202F",
        "ꙏ\u202F",
        "ꮟ𐔎\u202F",
        "ꮟ\u202F",
        "⋼\u202F",
        "𖭧\u202F",
        "ᴙ\u202F",
      ],
      "Ёё ": ["𞡍\u202F", "ᥱ\u202F", " \u202F"],
    },
  },
  {
    id: "mathematical",
    mappings: {
      "A..Z": "𝖠..",
      "a..z": "𝖺..",
      "0..9": "𝟢..",
      ".,+-=()*/\\": "𑚷᳜˖˗꞊❲❳⨯⟋⟍",
      "А..Ш": "𝖠𑨔ᏴᎱ𑯶Ꭼꑕ𞓐ͶᜤᏦᏁⲘ𝖧০ꛛᏢᏟ𝖳Ꭹ𐌘᙭Ⱟ𐖑Ⱎ",
      "Ь..": "Ꮟꎆ𞄆ꋪ",
      "а..ш": "ꭤธᏼꮁᲁ𝖾𐌟ᴈ𐔍𖭭ꮶᴫꮇꮋᲂᴨꮲᲃꭲ𝗒ϕ𝗑ⱟ𐔼ꟺ",
      "ь..": "ꮟ⋼𖭧ᴙ",
      ЁёЩщЪъЫы: ["𞡍", "𝖾", "Ⱎ̩", "ꟺ̩", "Ꙏ", "ꙏ", "Ꮟ⃒", "ꮟ𐔎"],
    },
  },
  {
    id: "mathematical_bold",
    mappings: {
      "A..Z": "𝗔..",
      "a..z": "𝗮..",
      "0..9": "𝟬..",
    },
  },
  {
    id: "mathematical_italic",
    mappings: {
      "A..Z": "𝘈..",
      "a..z": "𝘢..",
      "0..9": "𝟢..",
    },
  },
  {
    id: "mathematical_bold_italic",
    mappings: {
      "A..Z": "𝘼..",
      "a..z": "𝙖..",
      "0..9": "𝟢..",
    },
  },
  {
    id: "mathematical_monospace",
    mappings: {
      "A..Z": "𝙰..",
      "a..z": "𝚊..",
      "0..9": "𝟶..",
    },
  },
  {
    id: "mathematical_double_struck",
    mappings: {
      "A..": "𝔸𝔹ℂ𝔻𝔼𝔽𝔾ℍ𝕀𝕁𝕂𝕃𝕄ℕ𝕆ℙℚℝ𝕊𝕋𝕌𝕍𝕎𝕏𝕐ℤ",
      "a..z": "𝕒..",
      "0..9": "𝟘..",
    },
  },
  {
    id: "mathematical_script",
    mappings: {
      "A..": "𝒜𝐵𝒞𝒟𝐸𝐹𝒢𝐻𝐼𝒥𝒦𝐿𝑀𝒩𝒪𝒫𝒬𝑅𝒮𝒯𝒰𝒱𝒲𝒳𝒴𝒵",
      "a..": "𝒶𝒷𝒸𝒹𝑒𝒻𝑔𝒽𝒾𝒿𝓀𝓁𝓂𝓃𝑜𝓅𝓆𝓇𝓈𝓉𝓊𝓋𝓌𝓍𝓎𝓏",
      "0..9": "𝟢..",
      "А..Ъ": "𝒜ꯢℬᜎ𝒟ℰ⯰ࡤ𝒰𝒰𝒦ᣬℳℋ𝒪𝛱𝒫𝒞ℱ𖩾ዋ𝒳ꪕꕎ୴𖪞♑",
      "а..ъ": "𝒶𐴳ϐꦴℊℯ∗𖹱𝓊𝓊𐵔႔ⰼ𑣅ℴ𝓃𝓅𝒸𝓂𝒴ቇ𝓍𝓎𐨜𝓌𐒁𐔊",
      "Ь..Я": "𝒷ᱨꡟମ",
      "ь..я": "𝓈𖹲ꩯ𞤹",
      ЁёЫы: ["ℰ", "ℯ", "𝒷𝘭", "𝓈𝜾"],
    },
  },
  {
    id: "mathematical_bold_script",
    mappings: {
      "A..Z": "𝓐..",
      "a..z": "𝓪..",
      "0..9": "𝟢..",
    },
  },
  {
    id: "mathematical_bold_fraktur",
    mappings: {
      "A..Z": "𝕬..",
      "a..z": "𝖆..",
      "0..9": "𝟢..",
    },
  },
  {
    id: "brackets",
    mappings: {
      "1..9": "⑴..",
      "A..Z": "🄐..",
      "a..z": "⒜..",
      "А..": [
        "❲𝖠❳",
        "❲𑨔❳",
        "❲Ᏼ❳",
        "❲Ꮁ❳",
        "❲𑯶❳",
        "❲Ꭼ❳",
        "❲ꑕ❳",
        "❲𞓐❳",
        "❲Ͷ❳",
        "❲ᜤ❳",
        "❲Ꮶ❳",
        "❲Ꮑ❳",
        "❲Ⲙ❳",
        "❲𝖧❳",
        "❲০❳",
        "❲ꛛ❳",
        "❲Ꮲ❳",
        "❲Ꮯ❳",
        "❲𝖳❳",
        "❲Ꭹ❳",
        "❲𐌘❳",
        "❲᙭❳",
        "❲Ⱟ❳",
        "❲𐖑❳",
        "❲Ⱎ❳",
        "❲Ⱎ̩❳",
        "❲Ꙏ❳",
        "❲Ꮟ⃒❳",
        "❲Ꮟ❳",
        "❲ꎆ❳",
        "❲𞄆❳",
        "❲ꋪ❳",
      ],
      "а..": [
        "❲ꭤ❳",
        "❲ธ❳",
        "❲ᏼ❳",
        "❲ꮁ❳",
        "❲ᲁ❳",
        "❲𝖾❳",
        "❲𐌟❳",
        "❲ᴈ❳",
        "❲𐔍❳",
        "❲𖭭❳",
        "❲ꮶ❳",
        "❲ᴫ❳",
        "❲ꮇ❳",
        "❲ꮋ❳",
        "❲ᲂ❳",
        "❲ᴨ❳",
        "❲ꮲ❳",
        "❲ᲃ❳",
        "❲ꭲ❳",
        "❲𝗒❳",
        "❲ϕ❳",
        "❲𝗑❳",
        "❲ⱟ❳",
        "❲𐔼❳",
        "❲ꟺ❳",
        "❲ꟺ̩❳",
        "❲ꙏ❳",
        "❲ꮟ𐔎❳",
        "❲ꮟ❳",
        "❲⋼❳",
        "❲𖭧❳",
        "❲ᴙ❳",
      ],
      Ёё: ["❲𞡍❳", "❲𝖾❳"],
    },
  },
  {
    id: "combining",
    mappings: {
      "A..": "ꦶⷡͨ🯃ᩘ",
      F: "഻ᯱ",
      "G..": "ᷛⷩᷝ᩸ⷦᷞᷟᷡͦⷬͣᷢᷤⷮͧͮᷱͯٚᷦ",
      "a..": "ⷶᷨͨͩⷷᷫᷚͪͥؗᷜᷝͫᷠͦᷮ🯬ͬᷤͭၴࠝꙻͯꙷᷦ",
      "0..": "⁰¹²³⁴⁵⁶⁷⁸⁹",
      "\"%'()*+,-./:<=>?\\^_`|~≈": "ꥐٰ᷁᫁᫂̇᫈ˈ𑁂ᨗ́݃᷾𑁃͐̉̀߮𛲆𜽆഻̃͌",
      "А..": "ⷶⷺⷡⷢⷣⷷⷤⷥꙵꙵⷦⷧⷨⷩⷪⷫⷬͨⷮꙷꚞⷯⷰⷱⷲⷳꙸꙹꙺ𜼪ⷻ꣭",
      "а..": "ⷶⷺⷡⷢⷣⷷⷤⷥꙵꙵⷦⷧⷨⷩⷪⷫⷬͨⷮꙷꚞⷯⷰⷱⷲⷳꙸꙹꙺ𜼪ⷻ꣭",
      Ёё: "ⷷⷷ",
    },
  },
  {
    id: "superscript",
    mappings: {
      "A..": "ᴬᴮᶜᴰᴱꟳᴳᴴᴵᴶᴷᴸᴹᴺᴼᴾꟴᴿˢᵀᵁⱽᵂˣʸᶻ",
      "a..": "ᵃᵇᶜᵈᵉᶠᵍʰ𞁌ʲᵏˡᵐ𞀽ᵒᵖ𐞥ʳˢᵗᵘᵛʷˣʸᶻ",
      "0..": "⁰¹²³⁴⁵⁶⁷⁸⁹",
      "+,-.=()_": "⁺𝃚⁻ꥇ⁼⁽⁾𛲖",
      "А..": "𞀰𞀱𞀲𞀳𞀴𞀵𞀶𞀷𞀸𞀸𞀹𞀺𞀻ᴴ𞀼𞀽𞀾𞀿𞁀𞁁𞁂𞁃𞁄𞁅𞁆𞁆ꚜ𞁇ᵇ𞁈𞁉",
      "а..": "𞀰𞀱𞀲𞀳𞀴𞀵𞀶𞀷𞀸𞀸𞀹𞀺𞀻ᴴ𞀼𞀽𞀾𞀿𞁀𞁁𞁂𞁃𞁄𞁅𞁆𞁆ꚜ𞁇ᵇ𞁈𞁉",
      ЁёЯяЩщ: ["𞀵", "𞀵", "ᖦꞋ", "ᖦꞋ", "𞁆𑇈", "𞁆𑇈"],
    },
  },
  {
    id: "subscript",
    mappings: {
      "A..": "ₐ𞁓𞁞",
      D: "ⵏ𛱉",
      "E..": "ₑ⫭𞺇ₕᵢⱼ𞁚ₗₘ𞁝𞁜𖽿ꝗᵣₛₜᵤᵥ𞁤𞁡𞁟ⴭ",
      "a..": "ₐ𞁥𞁞",
      "d..": ["𑃂╷", "ₑ", "𖽹⹀"],
      "g..": "࣓ₕᵢⱼₖₗₘₙₒₚ𖽼ᵣₛₜᵤᵥꫬₓ𞁟ⴭ",
      "0..": "₀₁₂₃₄₅₆₇₈₉",
      "!+,-.=?()*/|\\[]": "﹗₊̩₋̣₌﹖₍₎𝅃🮣╷🮢﹝﹞",
      "А..": "𞁑𞁒𞁓𞁔𞁕𞁖𞁗𞁘𞁙𞁙𞁚𞁛ₘￃ𞁜𞁝ₚ𞁞ￓ𞁟𞁠𞁡𞁢𞁣𞁤",
      "а..": "𞁑𞁒𞁓𞁔𞁕𞁖𞁗𞁘𞁙𞁙𞁚𞁛ₘￃ𞁜𞁝ₚ𞁞ￓ𞁟𞁠𞁡𞁢𞁣𞁤",
      "Щ..": ["𞁤̩", "𞁥", "𞁦", "╷̹", "ꪴ", "ￂﾱ", "ႇￜ"],
      "щ..": ["𞁤̩", "𞁥", "𞁦", "╷̹", "ꪴ", "ￂﾱ", "ႇￜ"],
      Ёё: "𞁖𞁖",
    },
  },
  {
    id: "scribble",
    mappings: {
      "A..": "ᗩᗷᑢᗫᘿᖴᏩᕼᓰℐᏦᒪℳℕℴᕵℚᖇᏕτᑘᐺᘺ᙭ᖻℤ",
      "a..": "αϬᏨȡℯƒℊℎᎥℑҡℓᗰℵℴᕵᕴℜᏕᖶ∪Ꮙѡ᙭௶Ꮓ",
      "А..Е": "ꯋㄪ㞧广𝒟正",
      "З..Ш": "𛂘ㄩ𛀶ᢈㄫ从𛂜ㄖꔫㆡ㔾爪⊁ꧨꉧꪕꪗꡪ",
      "Ъ..": "ꘋ矴ꭏᱨ𑿁𞗡",
      "а..": "ᱧꯢ𝔅ꦴᱲᱱꑅള᱅᱅𐵔ꮑꤵ𑫞𝖔ꪦꩭꮳꯞꭚⰗℵꪙꪋយꔐ♑ୋꭏ᱃𞄆𞤇",
      ЁёЖЩ: ["正", "ᱱ", "❵ӏ❴", "ꡪ,"],
    },
  },
  {
    id: "big_scribble",
    mappings: {
      "A..": "卂乃匚ᗪ乇千Ꮆ卄丨ﾌҜㄥ爪几ㄖ卩Ɋ尺丂ㄒㄩᐯ山乂ㄚ乙",
      "a..": "卂乃匚ᗪ乇千Ꮆ卄丨ﾌҜㄥ爪几ㄖ卩Ɋ尺丂ㄒㄩᐯ山乂ㄚ乙",
      "0..": "⼝⺅⼰⼹ㄐㄎꡥ㇇⽇꡴",
      "!\"%'()*+,-./<=>?[\\]^_`{|}~": "！＂％഻𛰧𛰨〤十⸴𞴆᩿𜰺〈ニ〉？［𜰹］＾̀͟｛𜰴｝〜",
      "А..Ш": "𘮮ㄪ乃ㄏᇁᄐ氺彐ꤣ𛂫ꡡᄉᄊꔠᄆㄇㄕᄃꡕㄚ中ㄨ௶ㄐꡆ",
      "а..ш": "𘮮ㄪ乃ㄏᇁᄐ氺彐ꤣ𛂫ꡡᄉᄊꔠᄆㄇㄕᄃꡕㄚ中ㄨ௶ㄐꡆ",
      "Э..": "ヨꡅ牙",
      "э..": "ヨꡅ牙",
      ЁёЩщЪъЫыЬь: ["ᄐ", "ᄐ", "ꡆ̩", "ꡆ̩", "ꫂߏ", "ꫂߏ", "矴", "矴", "꠸ߏ", "꠸ߏ"],
    },
  },
]

interface ParsedRange {
  kind: "range" | "sequence"
  start?: number
  end?: number
  items?: string[]
}

function parseRange(value: MappingValue): ParsedRange {
  if (Array.isArray(value)) {
    return { kind: "sequence", items: value }
  }

  if (value.includes("..")) {
    const [left, right] = value.split("..")
    const start = left.codePointAt(0)!
    const end = right ? right.codePointAt(0)! : undefined
    return { kind: "range", start, end }
  }

  return { kind: "sequence", items: [...value] }
}

function expandMapping(
  key: string,
  value: MappingValue,
  encodeMap: Map<string, string>
) {
  const keyChars = [...key]
  if (keyChars.length === 1 && typeof value === "string") {
    encodeMap.set(key, value)
    return
  }

  const left = parseRange(key)
  const right = parseRange(value)

  const leftList: string[] = []
  const rightList: string[] = []

  if (left.kind === "sequence") {
    leftList.push(...left.items!)
  } else if (left.end !== undefined) {
    for (let cp = left.start!; cp <= left.end; cp++) {
      leftList.push(String.fromCodePoint(cp))
    }
  }

  if (right.kind === "sequence") {
    rightList.push(...right.items!)
  } else if (right.end !== undefined) {
    for (let cp = right.start!; cp <= right.end; cp++) {
      rightList.push(String.fromCodePoint(cp))
    }
  }

  if (left.kind === "range" && left.end === undefined) {
    for (let i = 0; i < rightList.length; i++) {
      leftList.push(String.fromCodePoint(left.start! + i))
    }
  }

  if (right.kind === "range" && right.end === undefined) {
    for (let i = 0; i < leftList.length; i++) {
      rightList.push(String.fromCodePoint(right.start! + i))
    }
  }

  const count = Math.min(leftList.length, rightList.length)
  for (let i = 0; i < count; i++) {
    encodeMap.set(leftList[i], rightList[i])
  }
}

function buildFontDefinition(raw: RawFontDefinition): FontDefinition {
  const encodeMap = new Map<string, string>()
  for (const [key, value] of Object.entries(raw.mappings)) {
    expandMapping(key, value, encodeMap)
  }

  return {
    id: raw.id,
    reverseDirection: raw.reverseDirection ?? false,
    encodeMap,
  }
}

const SMALL_FONT_DEF: FontDefinition = {
  id: "small",
  reverseDirection: false,
  encodeMap: SMALL_ENCODE_MAP,
}

export const FONTS: FontDefinition[] = [
  SMALL_FONT_DEF,
  ...RAW_FONT_DEFINITIONS.map(buildFontDefinition),
]

const FONT_BY_ID = new Map<FontId, FontDefinition>(
  FONTS.map((font) => [font.id, font])
)

const COMBINING_MARKS_REGEX = /^[\u0300-\u036F]+$/
const FORMATTING_TOKEN_REGEX =
  /([&§]x(?:[&§][0-9a-fA-F]){6}|[&§]#[0-9a-fA-F]{6}|[&§][0-9a-fk-orA-FK-OR]|<\/?[a-zA-Z][^>]*>|%[a-zA-Z0-9_.-]+%)/g

function encodeSmallChar(char: string): string {
  const direct = SMALL_ENCODE_MAP.get(char)
  if (direct !== undefined) return direct

  const decomposed = char.normalize("NFD")
  if (decomposed.length > 1) {
    const base = decomposed[0]
    const marks = decomposed.slice(1)
    const mappedBase = SMALL_ENCODE_MAP.get(base)
    if (mappedBase !== undefined && COMBINING_MARKS_REGEX.test(marks)) {
      return mappedBase + marks
    }
  }

  return char
}

function encodeSmallSegment(text: string): string {
  let result = ""
  for (const char of text) {
    result += encodeSmallChar(char)
  }
  return result
}

function encodeMappedLine(
  line: string,
  font: FontDefinition,
  keepEdgeSpaces: boolean
): string {
  if (font.reverseDirection && keepEdgeSpaces) {
    const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(line)
    if (match) {
      const [, leading, core, trailing] = match
      const parts: string[] = []
      for (const char of core) {
        parts.push(font.encodeMap.get(char) ?? char)
      }
      parts.reverse()
      return `${leading}${parts.join("")}${trailing}`
    }
  }

  const parts: string[] = []
  for (const char of line) {
    parts.push(font.encodeMap.get(char) ?? char)
  }
  if (font.reverseDirection) {
    parts.reverse()
  }
  return parts.join("")
}

function transformSegment(
  segment: string,
  font: FontDefinition,
  keepEdgeSpaces: boolean
): string {
  if (font.id === "small") {
    return encodeSmallSegment(segment)
  }

  return segment
    .split("\n")
    .map((line) => encodeMappedLine(line, font, keepEdgeSpaces))
    .join("\n")
}

export interface ConvertOptions {
  fontId: FontId
  preserveTags: boolean
}

export function convertFontText(text: string, options: ConvertOptions): string {
  if (!text) return ""

  const font = FONT_BY_ID.get(options.fontId) ?? SMALL_FONT_DEF

  if (!options.preserveTags) {
    return transformSegment(text, font, false)
  }

  const parts = text.split(FORMATTING_TOKEN_REGEX)
  const hasTags = parts.length > 1

  return parts
    .map((part, index) =>
      index % 2 === 1 ? part : transformSegment(part, font, hasTags)
    )
    .join("")
}
