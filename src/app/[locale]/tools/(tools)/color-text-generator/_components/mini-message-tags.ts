export type TagSnippet =
  | {
      kind: "wrap"
      open: string
      close: string
    }
  | {
      kind: "insert"
      text: string
      select?: string
    }

export type InsertTagLabelKey =
  | "color"
  | "shadow"
  | "shadowColor"
  | "shadowNone"
  | "gradient"
  | "rainbow"
  | "transition"
  | "pride"
  | "click"
  | "clickRunCommand"
  | "clickSuggestCommand"
  | "clickOpenUrl"
  | "clickOpenFile"
  | "clickCopyToClipboard"
  | "clickChangePage"
  | "clickCustom"
  | "hover"
  | "hoverShowText"
  | "hoverShowItem"
  | "hoverShowEntity"
  | "chatInsert"
  | "key"
  | "lang"
  | "langOr"
  | "selector"
  | "score"
  | "nbt"
  | "nbtBlock"
  | "nbtEntity"
  | "nbtStorage"
  | "sprite"
  | "head"
  | "font"
  | "fontDefault"
  | "fontUniform"
  | "fontAlt"
  | "fontIllagerAlt"
  | "newline"
  | "reset"
  | "legacyColors"
  | "legacyHex"
  | "colorBlack"
  | "colorDarkBlue"
  | "colorDarkGreen"
  | "colorDarkAqua"
  | "colorDarkRed"
  | "colorDarkPurple"
  | "colorGold"
  | "colorGray"
  | "colorDarkGray"
  | "colorBlue"
  | "colorGreen"
  | "colorAqua"
  | "colorRed"
  | "colorLightPurple"
  | "colorYellow"
  | "colorWhite"

export interface InsertMenuItem {
  labelKey: InsertTagLabelKey
  hint?: string
  color?: string
  snippet: TagSnippet
}

export type InsertMenuEntry =
  | ({
      type: "item"
    } & InsertMenuItem)
  | {
      type: "sub"
      labelKey: InsertTagLabelKey
      items: InsertMenuItem[]
    }

const MINECRAFT_COLORS: Array<{
  labelKey: InsertTagLabelKey
  name: string
  legacyCode: string
  hex: string
}> = [
  { labelKey: "colorBlack", name: "black", legacyCode: "0", hex: "#000000" },
  {
    labelKey: "colorDarkBlue",
    name: "dark_blue",
    legacyCode: "1",
    hex: "#0000AA",
  },
  {
    labelKey: "colorDarkGreen",
    name: "dark_green",
    legacyCode: "2",
    hex: "#00AA00",
  },
  {
    labelKey: "colorDarkAqua",
    name: "dark_aqua",
    legacyCode: "3",
    hex: "#00AAAA",
  },
  {
    labelKey: "colorDarkRed",
    name: "dark_red",
    legacyCode: "4",
    hex: "#AA0000",
  },
  {
    labelKey: "colorDarkPurple",
    name: "dark_purple",
    legacyCode: "5",
    hex: "#AA00AA",
  },
  { labelKey: "colorGold", name: "gold", legacyCode: "6", hex: "#FFAA00" },
  { labelKey: "colorGray", name: "gray", legacyCode: "7", hex: "#AAAAAA" },
  {
    labelKey: "colorDarkGray",
    name: "dark_gray",
    legacyCode: "8",
    hex: "#555555",
  },
  { labelKey: "colorBlue", name: "blue", legacyCode: "9", hex: "#5555FF" },
  { labelKey: "colorGreen", name: "green", legacyCode: "a", hex: "#55FF55" },
  { labelKey: "colorAqua", name: "aqua", legacyCode: "b", hex: "#55FFFF" },
  { labelKey: "colorRed", name: "red", legacyCode: "c", hex: "#FF5555" },
  {
    labelKey: "colorLightPurple",
    name: "light_purple",
    legacyCode: "d",
    hex: "#FF55FF",
  },
  { labelKey: "colorYellow", name: "yellow", legacyCode: "e", hex: "#FFFF55" },
  { labelKey: "colorWhite", name: "white", legacyCode: "f", hex: "#FFFFFF" },
]

export const INSERT_TAG_GROUPS: InsertMenuEntry[][] = [
  [
    {
      type: "sub",
      labelKey: "color",
      items: [
        ...MINECRAFT_COLORS.map<InsertMenuItem>((c) => ({
          labelKey: c.labelKey,
          hint: `<${c.name}>`,
          color: c.hex,
          snippet: {
            kind: "wrap",
            open: `<${c.name}>`,
            close: `</${c.name}>`,
          },
        })),
        {
          labelKey: "legacyHex",
          hint: "<color:#...>",
          snippet: {
            kind: "wrap",
            open: "<color:#ff5555>",
            close: "</color>",
          },
        },
      ],
    },
    {
      type: "sub",
      labelKey: "shadow",
      items: [
        ...MINECRAFT_COLORS.map<InsertMenuItem>((c) => ({
          labelKey: c.labelKey,
          hint: `<shadow:${c.name}>`,
          color: c.hex,
          snippet: {
            kind: "wrap",
            open: `<shadow:${c.name}>`,
            close: "</shadow>",
          },
        })),
        {
          labelKey: "legacyHex",
          hint: "<shadow:#...>",
          snippet: {
            kind: "wrap",
            open: "<shadow:#00000080>",
            close: "</shadow>",
          },
        },
        {
          labelKey: "shadowNone",
          hint: "<!shadow>",
          snippet: {
            kind: "wrap",
            open: "<!shadow>",
            close: "</!shadow>",
          },
        },
      ],
    },
    {
      type: "item",
      labelKey: "gradient",
      hint: "<gradient>",
      snippet: {
        kind: "wrap",
        open: "<gradient:#5e4fa2:#f79459>",
        close: "</gradient>",
      },
    },
    {
      type: "item",
      labelKey: "rainbow",
      hint: "<rainbow>",
      snippet: {
        kind: "wrap",
        open: "<rainbow>",
        close: "</rainbow>",
      },
    },
    {
      type: "item",
      labelKey: "transition",
      hint: "<transition>",
      snippet: {
        kind: "wrap",
        open: "<transition:#5e4fa2:#f79459:0>",
        close: "</transition>",
      },
    },
    {
      type: "item",
      labelKey: "pride",
      hint: "<pride>",
      snippet: {
        kind: "wrap",
        open: "<pride>",
        close: "</pride>",
      },
    },
  ],
  [
    {
      type: "sub",
      labelKey: "click",
      items: [
        {
          labelKey: "clickRunCommand",
          hint: "run_command",
          snippet: {
            kind: "wrap",
            open: "<click:run_command:'/say Привет'>",
            close: "</click>",
          },
        },
        {
          labelKey: "clickSuggestCommand",
          hint: "suggest_command",
          snippet: {
            kind: "wrap",
            open: "<click:suggest_command:'/say Привет'>",
            close: "</click>",
          },
        },
        {
          labelKey: "clickOpenUrl",
          hint: "open_url",
          snippet: {
            kind: "wrap",
            open: "<click:open_url:'https://flectone.net'>",
            close: "</click>",
          },
        },
        {
          labelKey: "clickOpenFile",
          hint: "open_file",
          snippet: {
            kind: "wrap",
            open: "<click:open_file:'/path/to/file'>",
            close: "</click>",
          },
        },
        {
          labelKey: "clickCopyToClipboard",
          hint: "copy_to_clipboard",
          snippet: {
            kind: "wrap",
            open: "<click:copy_to_clipboard:'Текст'>",
            close: "</click>",
          },
        },
        {
          labelKey: "clickChangePage",
          hint: "change_page",
          snippet: {
            kind: "wrap",
            open: "<click:change_page:1>",
            close: "</click>",
          },
        },
        {
          labelKey: "clickCustom",
          hint: "custom",
          snippet: {
            kind: "wrap",
            open: "<click:custom:'minecraft:example'>",
            close: "</click>",
          },
        },
      ],
    },
    {
      type: "sub",
      labelKey: "hover",
      items: [
        {
          labelKey: "hoverShowText",
          hint: "show_text",
          snippet: {
            kind: "wrap",
            open: "<hover:show_text:'<red>Текст'>",
            close: "</hover>",
          },
        },
        {
          labelKey: "hoverShowItem",
          hint: "show_item",
          snippet: {
            kind: "wrap",
            open: "<hover:show_item:'minecraft:diamond':1>",
            close: "</hover>",
          },
        },
        {
          labelKey: "hoverShowEntity",
          hint: "show_entity",
          snippet: {
            kind: "wrap",
            open: "<hover:show_entity:'minecraft:pig':00000000-0000-0000-0000-000000000000:'Свинья'>",
            close: "</hover>",
          },
        },
      ],
    },
    {
      type: "item",
      labelKey: "chatInsert",
      hint: "<insert>",
      snippet: {
        kind: "wrap",
        open: "<insert:'Текст'>",
        close: "</insert>",
      },
    },
  ],
  [
    {
      type: "item",
      labelKey: "key",
      hint: "<key>",
      snippet: {
        kind: "insert",
        text: "<key:key.jump>",
        select: "key.jump",
      },
    },
    {
      type: "item",
      labelKey: "lang",
      hint: "<lang>",
      snippet: {
        kind: "insert",
        text: "<lang:block.minecraft.diamond_block>",
        select: "block.minecraft.diamond_block",
      },
    },
    {
      type: "item",
      labelKey: "langOr",
      hint: "<lang_or>",
      snippet: {
        kind: "insert",
        text: "<lang_or:translation.key:'Текст'>",
        select: "translation.key:'Текст'",
      },
    },
    {
      type: "item",
      labelKey: "selector",
      hint: "<selector>",
      snippet: {
        kind: "insert",
        text: "<selector:@p>",
        select: "@p",
      },
    },
    {
      type: "item",
      labelKey: "score",
      hint: "<score>",
      snippet: {
        kind: "insert",
        text: "<score:player:objective>",
        select: "player:objective",
      },
    },
    {
      type: "sub",
      labelKey: "nbt",
      items: [
        {
          labelKey: "nbtBlock",
          hint: "block",
          snippet: {
            kind: "insert",
            text: "<nbt:block:'0 0 0':path>",
            select: "'0 0 0':path",
          },
        },
        {
          labelKey: "nbtEntity",
          hint: "entity",
          snippet: {
            kind: "insert",
            text: "<nbt:entity:@p:Health>",
            select: "@p:Health",
          },
        },
        {
          labelKey: "nbtStorage",
          hint: "storage",
          snippet: {
            kind: "insert",
            text: "<nbt:storage:'minecraft:example':path>",
            select: "'minecraft:example':path",
          },
        },
      ],
    },
    {
      type: "item",
      labelKey: "sprite",
      hint: "<sprite>",
      snippet: {
        kind: "insert",
        text: "<sprite:blocks:block/diamond_block>",
        select: "blocks:block/diamond_block",
      },
    },
    {
      type: "item",
      labelKey: "head",
      hint: "<head>",
      snippet: {
        kind: "insert",
        text: "<head:Notch>",
        select: "Notch",
      },
    },
  ],
  [
    {
      type: "sub",
      labelKey: "font",
      items: [
        {
          labelKey: "fontDefault",
          hint: "default",
          snippet: {
            kind: "wrap",
            open: "<font:default>",
            close: "</font>",
          },
        },
        {
          labelKey: "fontUniform",
          hint: "uniform",
          snippet: {
            kind: "wrap",
            open: "<font:uniform>",
            close: "</font>",
          },
        },
        {
          labelKey: "fontAlt",
          hint: "alt",
          snippet: {
            kind: "wrap",
            open: "<font:alt>",
            close: "</font>",
          },
        },
        {
          labelKey: "fontIllagerAlt",
          hint: "illageralt",
          snippet: {
            kind: "wrap",
            open: "<font:illageralt>",
            close: "</font>",
          },
        },
      ],
    },
    {
      type: "item",
      labelKey: "newline",
      hint: "<newline>",
      snippet: {
        kind: "insert",
        text: "<newline>",
      },
    },
    {
      type: "item",
      labelKey: "reset",
      hint: "<reset>",
      snippet: {
        kind: "insert",
        text: "<reset>",
      },
    },
  ],
]

export const LEGACY_INSERT_TAG_GROUPS: InsertMenuEntry[][] = [
  [
    {
      type: "sub",
      labelKey: "legacyColors",
      items: MINECRAFT_COLORS.map<InsertMenuItem>((c) => ({
        labelKey: c.labelKey,
        hint: `&${c.legacyCode}`,
        color: c.hex,
        snippet: { kind: "insert", text: `&${c.legacyCode}` },
      })),
    },
    {
      type: "item",
      labelKey: "legacyHex",
      hint: "&#RRGGBB",
      snippet: {
        kind: "insert",
        text: "&#ff5555",
        select: "ff5555",
      },
    },
  ],
  [
    {
      type: "item",
      labelKey: "newline",
      hint: "\\n",
      snippet: {
        kind: "insert",
        text: "\n",
      },
    },
    {
      type: "item",
      labelKey: "reset",
      hint: "&r",
      snippet: {
        kind: "insert",
        text: "&r",
      },
    },
  ],
]
