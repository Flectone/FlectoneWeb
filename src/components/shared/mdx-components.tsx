import defaultMdxComponents from "fumadocs-ui/mdx"
import type { MDXComponents } from "mdx/types"
import { Step, Steps } from "fumadocs-ui/components/steps"
import Callout from "./callout"
import { Accordion, Accordions } from "fumadocs-ui/components/accordion"
import { CodeBlock, Pre } from "fumadocs-ui/components/codeblock"
import type { ImageZoomProps } from "fumadocs-ui/components/image-zoom"
import * as TabsComponents from "fumadocs-ui/components/tabs"
import DocsImageZoom from "./docs-image-zoom"

export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    ...components,
    ...TabsComponents,
    Step,
    Steps,
    Callout,
    Accordion,
    Accordions,
    pre: ({ ref: _ref, ...props }) => (
      <CodeBlock data-line-numbers {...props}>
        <Pre className={`[&_code]:bg-fd-card!`}>{props.children}</Pre>
      </CodeBlock>
    ),
    img: (props) => {
      const rest = props as ImageZoomProps
      if (!rest.src) return null

      return <DocsImageZoom {...rest} />
    },
  } satisfies MDXComponents
}

export const useMDXComponents = getMDXComponents

declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>
}
