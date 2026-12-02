import { cloneElement, createElement, isValidElement } from "react";
import { Furi } from "../Furigana";
import { useUiLanguage } from "../../i18n/UiLanguage";

const textElements = new Set(
  "a b blockquote button caption dd div dt em figcaption h1 h2 h3 h4 h5 h6 i label legend li output p section small span strong summary td th time".split(
    " ",
  ),
);
const formControls = new Set(["input", "textarea", "select"]);
const kanji = /[\p{Script=Han}々]/u;
const translatable = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]|^Now Loading…$/u;
const translatedAttributes = ["aria-label", "aria-valuetext", "alt", "placeholder", "title"] as const;
type TextProps = Partial<Record<(typeof translatedAttributes)[number], string>>;

function LocalizedElement({
  tag,
  attributes,
}: {
  tag: string;
  attributes: TextProps;
}) {
  const { translate, language } = useUiLanguage();
  if (language === "ja") return createElement(tag, attributes);
  const localized = { ...attributes };
  for (const prop of translatedAttributes) {
    const text = localized[prop];
    if (typeof text === "string") localized[prop] = translate(text);
  }
  return createElement(tag, localized);
}

export function localizeElement<T, P>(type: T, props: P) {
  const annotated = annotateChildren(type, props);
  if (typeof type !== "string" || !props || typeof props !== "object")
    return [type, annotated] as const;
  const attributes = annotated as TextProps;
  if (translatedAttributes.some((prop) => {
    const value = attributes[prop];
    return typeof value === "string" && translatable.test(value);
  })) {
    return [LocalizedElement, { tag: type, attributes }] as const;
  }
  return [type, annotated] as const;
}

export function annotateChildren<T>(type: unknown, props: T): T {
  if (
    typeof type !== "string" ||
    !textElements.has(type) ||
    !props ||
    typeof props !== "object" ||
    !("children" in props) ||
    ("lang" in props &&
      typeof props.lang === "string" &&
      !/^ja(?:-|$)/i.test(props.lang))
  ) {
    return props;
  }
  const annotate = (child: unknown, position?: number) =>
    typeof child === "string" && translatable.test(child)
      ? createElement(Furi, {
          text: child,
          label: type !== "label",
          key: position,
        })
      : child;
  const children = props.children;
  if (Array.isArray(children)) {
    const label =
      type === "label"
        ? children
            .filter((child) => typeof child === "string")
            .join("")
            .trim()
        : "";
    const annotated = children.map((child, position) => {
      if (
        kanji.test(label) &&
        isValidElement<{ "aria-label"?: string; "aria-labelledby"?: string }>(
          child,
        ) &&
        typeof child.type === "string" &&
        formControls.has(child.type) &&
        !child.props["aria-label"] &&
        !child.props["aria-labelledby"]
      ) {
        return cloneElement(child, { "aria-label": label });
      }
      return annotate(child, position);
    });
    return annotated.some((child, index) => child !== children[index])
      ? { ...props, children: annotated }
      : props;
  }
  const annotated = annotate(children);
  return annotated === children ? props : { ...props, children: annotated };
}
