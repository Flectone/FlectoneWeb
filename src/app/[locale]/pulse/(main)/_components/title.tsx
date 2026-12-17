import parse from "html-react-parser"
import { Link } from "@/i18n/navigation"

export default function Title({
  title,
  description,
  href,
}: {
  title: string
  description?: string
  href?: string
}) {
  return (
    <div className="flex w-full flex-col gap-1">
      {href ? (
        <Link href={href} className="w-fit transition hover:opacity-80">
          <h2 className="text-2xl font-bold">{parse(String(title))}</h2>
        </Link>
      ) : (
        <h2 className="text-2xl font-bold">{parse(String(title))}</h2>
      )}
      {description && <p>{description}</p>}
    </div>
  )
}
