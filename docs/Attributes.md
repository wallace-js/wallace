# Attributes

How the compiler handles plain attributes, i.e. ones which aren't directives (see
`babel-plugin-wallace/src/visitors/attribute.ts`).

## Static and dynamic values

- A **static** value (`for="x"`, or `readonly` with no value) is set with `setAttribute`
  on a JSDOM element (`TagNode.getElement` in `models/node.ts`), whose HTML becomes the
  component's template.
- A **dynamic** value (`for={x}`) becomes a watch callback which calls `setAttr` from
  `lib/utils.js`: `setAttr(element, 'for', n, 'htmlFor')` (`setAttributeCallback` in
  `utils.ts`). That sets the DOM property, `element.htmlFor = n`. Names which aren't
  valid identifiers, like `aria-label` or `data-id`, get no property name, so `setAttr`
  uses `setAttribute` instead.

## Null and undefined

If a dynamic value is `null` or `undefined`, `setAttr` removes the attribute. It also sets
the property to `""` first, because removing the attribute doesn't reset a property
such as `value` or `checked` once it has changed.

Otherwise the value would be converted by the property's setter: `maxLength = undefined`
becomes `0` (so the input accepts no typing), and `min = undefined` sets
`min="undefined"`. These are easy to hit with optional settings. Other falsy values
(`0`, `""`, `false`) are still set as they are.

It's a function rather than inline code to keep the bundle small, as there's a call for
every dynamic attribute. The watch only calls it when the value changes, except for a
select's `value` (see below).

## A select's value

A select's value can only be one of its options. If it's set before the option exists,
the browser selects the first option instead, while the model keeps the value. As
watches run in document order, a select's value would be set before a repeat inside it
adds the options, so `<select bind={x}><Option.repeat models={options} /></select>`
showed the wrong option on first render.

So the watch which sets a select's value (from `bind` or `value`) goes in the node's
`lateWatches`, not `watches` (see `watchValue` in `models/node.ts`). `postProcessing`
moves it after the watches of the select's descendants, and counts it in the select's
own `skipCount`, so it's skipped when the select is hidden. It runs on every update (it
uses no lookup), so it also selects an option which is added after the value was set.

## Attribute and property names

Some attributes have a DOM property with a different name: `for`/`htmlFor`,
`class`/`className`, `readonly`/`readOnly`, `tabindex`/`tabIndex` etc. These are listed
in `ATTRIBUTE_TO_PROPERTY` in `utils.ts`.

Users must write the HTML name. `setAttributeCallback` maps it to the property name for
dynamic values (`for` → `htmlFor`).

Any other spelling (`htmlFor`, `className`, `readOnly`, `Tabindex`) is a compile error
(see `getHtmlAttributeName`). We don't accept the DOM names as aliases, so that there is
only one way to write each attribute, as with `class` (not `className`) and the `style`
directive. Before this, each spelling silently did nothing in one of the two cases:
`htmlFor="x"` produced an `htmlfor` attribute, and `for={x}` set `element.for`.

To support another such attribute, add it to `ATTRIBUTE_TO_PROPERTY` and add tests to
`tests/functionality/22.attribute-names.spec.jsx`.
