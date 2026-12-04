import type { NodePath } from "@babel/core";
import { INPUT_TYPE_VALUES, XARGS } from "./constants";

const ALLOWED_XARGS: string[] = Object.values(XARGS).map(n => `"${n}"`);

export const ERROR_MESSAGES = {
  BASE_COMPONENT_ALREADY_DEFINED: "Base component already defined.",
  FOUND_JSX_IN_INVALID_LOCATION: "Found JSX in invalid location.",
  CLASS_METHOD_MUST_BE_PROPERTY_JSX:
    "Function returning JSX in a class must be assigned to property 'jsx'",
  CAPITALISED_COMPONENT_NAME: "Component name must be capitalized.",
  USE_HTML_ATTRIBUTE_NAME: (name: string, htmlName: string) =>
    `Use the HTML attribute name \`${htmlName}\`, not \`${name}\`.`,
  // TODO: remove
  CANNOT_USE_IF_ON_ROOT_ELEMENT: "Cannot use `if` directive on root element.",
  DIRECTIVE_NOT_ALLOWED_ON_NESTED_ELEMENT: (directive: string) => {
    return `The \`${directive}\` directive may not be used on nested elements.`;
  },
  DIRECTIVE_NOT_ALLOWED_ON_REPEATED_ELEMENT: (directive: string) => {
    return `The \`${directive}\` directive may not be used on repeated elements.`;
  },
  IF_NOT_ALLOWED_ON_REPEATED_ELEMENT:
    "The `if` directive may not be used on repeated elements. Pass an empty array " +
    "instead, e.g. `models={show ? items : []}`, or put `if` on a wrapper element.",
  DIRECTIVE_ALREADY_DEFINED: (directive: string) => {
    return `The \`${directive}\` directive has already been defined on this node.`;
  },
  DIRECTIVE_REQUIRES_QUALIFIER: (directive: string) => {
    return `The \`${directive}\` directive must have a qualifier.`;
  },
  DIRECTIVE_DISALLOWS_QUALIFIER: (directive: string) => {
    return `The \`${directive}\` directive may not have a qualifier.`;
  },
  DIRECTIVE_MAY_NOT_ACCESS_SCOPE_VAR: (directive: string, name: string) => {
    return `The \`${directive}\` directive may not access scoped variable \`${name}\`.`;
  },
  DIRECTIVE_REQUIRES_QUALIFIER_OR_VALUE: (directive: string) => {
    return `The \`${directive}\` directive requires a qualifier or value, not both.`;
  },
  DIRECTIVE_EITHER_VALUE_REQUIRED: (directive: string) => {
    return `The \`${directive}\` directive requires a value.`;
  },
  DIRECTIVE_VALUE_REQUIRED: (type: string, directive: string) => {
    return `The \`${directive}\` directive requires a value of type \`${type}\`.`;
  },
  DIRECTIVE_NO_VALUE_ALLOWED: (directive: string) => {
    return `The \`${directive}\` directive does not allow a value.`;
  },
  DIRECTIVE_MUST_BE_ON_ROOT_ELEMENT: (directive: string) => {
    return `The \`${directive}\` directive may only be used on the root element.`;
  },
  EVENT_HANDLER_IS_FUNCTION:
    "Event handler must be a call, not a function, e.g. `on:click={hub.save()}` not `on:click={() => hub.save()}`, as the expression is run when the event fires.",
  EVENT_HANDLER_NOT_CALLED:
    "Event handler must be a call, e.g. `on:click={hub.save()}` not `on:click={hub.save}`, as the expression is run when the event fires.",
  EVENT_USED_WITHOUT_BIND:
    "The `bind-on` directive must be used with the `bind` directive.",
  EVENT_DIRECTIVE_DEPRECATED: (event: string) =>
    `The \`event\` directive is deprecated and will be removed. Use \`bind-on:${event}\` instead.`,
  FLAG_REQUIRED: (flag: string) => {
    return `Flag \`${flag}\` must be set to true in the config for this feature.`;
  },
  INVALID_TAG_FORMAT: `Invalid tag format, must be one of:
    <div ...>               // A normal element
    <Foo ...>               // A nested component
    <Foo.repeat ...>        // A repeated component
    <stub.foo ...>         // A nested stub
    <stub.foo.repeat ...>   // A repeated stub
  `,
  INVALID_BIND_AS_FIELD: (field: string) =>
    `\`${field}\` is not a valid value. Must be one of : ${Object.keys(INPUT_TYPE_VALUES).join(", ")}.
    As other inputs may not bind to the value you think.`,
  ON_EVENT_DEPRECATED: (attribute: string, event: string) =>
    `\`${attribute}={...}\` is deprecated and will become a compile error. Use \`on:${event}={...}\` instead.`,
  NESTED_COMPONENT_MUST_BE_CAPTIALIZED: "Nested component must be capitalized.",
  PLACEHOLDER_MAY_NOT_BE_LITERAL_OBJECT:
    "Literal objects in placeholders not allowed as they will become constants.",
  JSX_ELEMENTS_NOT_ALLOWED_IN_EXPRESSIONS: "JSX elements are not allowed in expressions.",
  UNSUPPORTED_ATTRIBUTE_VALUE: "Attribute value must be a string or expression.",
  VISIBILITY_TOGGLE_DISPLAY_ALREADY_DEFINED:
    "Can only define one visibility toggle on element.",
  STUB_ALREADY_DEFINED: "Stub already defined on element.",
  NESTED_COMPONENT_NOT_ALLOWED_ON_ROOT: "Nested components not allowed as root element.",
  NESTED_COMPONENT_WITH_CHILDREN: "Nested components may not have child nodes.",
  NESTED_COMPONENT_WITH_ATTRIBUTES: "Nested components do not allow regular attributes.",
  REFS_MUST_BE_UNIQUE_WITHIN_EACH_COMPONENT: "Refs must be unique within each component.",
  PARTS_MUST_BE_UNIQUE_WITHIN_EACH_COMPONENT:
    "Parts must be unique within each component.",
  REPEAT_WITHOUT_MODELS: "Repeated component must specifiy `models` directive.",
  REPEAT_ONLY_ON_NESTED_CLASS: "Repeat only allowed on nested component elements.",
  REPEAT_DIRECTIVE_WITH_SIBLINGS:
    "Repeat may not have sibling elements if `allowRepeaterSiblings` flag is false.",
  TOGGLE_TARGETS_WITHOUT_TOGGLE_TRIGGERS: "Toggle targets must have toggle triggers.",
  UNSUPPORTED_NAMESPACE: "Unsupported namespace, may only use 'stub'.",
  XARGS_MUST_BE_OBJECT: "Extra args must be a destructured object.",
  ILLEGAL_XARG: (name: string) =>
    `Illegal parameter in extra args: "${name}". You are only allowed ${ALLOWED_XARGS.join(", ")}.`
};

export function error(path: NodePath<any>, errorMessage: string) {
  throw path.buildCodeFrameError(errorMessage);
}

export function warn(path: NodePath<any>, message: string) {
  console.warn(path.buildCodeFrameError(`Wallace: ${message}`).message);
}

export function ensure(condition: boolean, path: NodePath<any>, errorMessage: string) {
  if (!condition) {
    error(path, errorMessage);
  }
}
