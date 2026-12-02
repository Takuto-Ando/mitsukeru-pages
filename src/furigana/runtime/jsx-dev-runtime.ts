import { jsxDEV as reactJsxDEV } from "react/jsx-dev-runtime";
import { localizeElement } from "./children";

export { Fragment, type JSX } from "react/jsx-dev-runtime";

export const jsxDEV: typeof reactJsxDEV = (type, props, key, staticChildren, ...rest) => {
  const [element, localized] = localizeElement(type, props);
  return reactJsxDEV(element, localized, key, element === type && staticChildren, ...rest);
};
