import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared"
import { SiModrinth, SiDiscord, SiBoosty } from "react-icons/si"
import Image from "next/image"
import { i18n } from "@/i18n/i18n"
import { uiTranslations } from "fumadocs-ui/i18n"

export const translations = i18n
  .translations()
  .extend(uiTranslations())
  .add({
    ru: {
      displayName: "Русский",
      "Choose a language(language switcher)": "Выбрать язык",
      "Close Search(search dialog)(aria-label)": "Закрыть поиск",
      "Close Sidebar(sidebar)(aria-label)": "Закрыть боковую панель",
      "Close(image zoom)(aria-label)": "Закрыть",
      "Collapse Sidebar(sidebar)(aria-label)": "Свернуть боковую панель",
      "Copied Anchor Link(heading anchor)(aria-label)":
        "Ссылка на раздел скопирована",
      "Copied Text(code block)(aria-label)": "Текст скопирован",
      "Copy Anchor Link(heading anchor)(aria-label)":
        "Скопировать ссылку на раздел",
      "Copy Text(code block)(aria-label)": "Копировать код",
      "Dark(theme switcher)(aria-label)": "Тёмная тема",
      "Image Viewer(image zoom)(aria-label)": "Просмотр изображения",
      "Images(image zoom)(aria-label)": "Изображения",
      "Light(theme switcher)(aria-label)": "Светлая тема",
      "Next Page(pagination)": "Следующая страница",
      "No Headings(table of contents)": "Нет заголовков",
      "No results found(search dialog)": "Ничего не найдено",
      "On this page(table of contents)": "На этой странице",
      "Open Search(search trigger)(aria-label)": "Открыть поиск",
      "Open Sidebar(sidebar)(aria-label)": "Открыть боковую панель",
      "Previous Page(pagination)": "Предыдущая страница",
      "Search failed(search dialog)": "Ошибка поиска",
      "Search failed, showing results for {query}(search dialog)":
        "Ошибка поиска, показаны результаты для «{query}»",
      "Search(search dialog)": "Поиск",
      "Search(search trigger)": "Поиск",
      "Skip to Content(skip link)": "Перейти к содержимому",
      "System(theme switcher)(aria-label)": "Системная тема",
      "Toggle Theme(theme switcher)(aria-label)": "Переключить тему",
      "Zoom In(image zoom)(aria-label)": "Увеличить",
      "Zoom Out(image zoom)(aria-label)": "Уменьшить",
      "carousel(image zoom)(aria-roledescription)": "карусель",
      "slide(image zoom)(aria-roledescription)": "слайд",
      "{index} of {total}(image zoom)": "{index} из {total}",
    },
    en: {
      displayName: "English",
      "Search(search trigger)": "Search",
    },
  })

export function baseOptions(locale?: string): BaseLayoutProps {
  return {
    nav: {
      title: (
        <span className="flex items-center justify-center font-bold">
          <Image
            src="/assets/flectone_logo.png"
            alt="Flectone Logo"
            width={32}
            height={32}
            className="mr-1 h-6 w-6"
          />
          FlectonePulse
        </span>
      ),
      url: locale ? `/${locale}/pulse` : "/pulse",
    },
    links: [
      {
        type: "icon",
        icon: <SiBoosty />,
        text: "Boosty",
        url: "https://boosty.to/thefaser",
        secondary: true,
      },
      {
        type: "icon",
        icon: <SiModrinth />,
        text: "Modrinth",
        url: "https://modrinth.com/plugin/flectonepulse",
        secondary: true,
      },
      {
        type: "icon",
        icon: <SiDiscord />,
        text: "Discord",
        url: "https://discord.flectone.net/",
        secondary: true,
      },
    ],
    githubUrl: "https://github.com/Flectone/flectonePulse",
  }
}
