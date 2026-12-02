import { jsx as reactJsx, jsxs as reactJsxs } from "react/jsx-runtime";
import { localizeElement } from "./children";

export { Fragment, type JSX } from "react/jsx-runtime";

export const jsx: typeof reactJsx = (type, props, key) => {
  const [element, localized] = localizeElement(type, props);
  return reactJsx(element, localized, key);
};
export const jsxs: typeof reactJsxs = (type, props, key) => {
  const [element, localized] = localizeElement(type, props);
  return reactJsxs(element, localized, key);
};
