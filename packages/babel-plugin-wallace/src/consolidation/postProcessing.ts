import * as t from "@babel/types";
import { arrayStartsWith } from "../utils";
import { ComponentDefinitionData } from "./ComponentDefinitionData";

/**
 * Sets the skipCount of each watch's shieldInfo.
 * This indicates how many watches to skip if that element is hidden.
 * Must be done after processing watches as we need to know how many watches to skip.
 */
export function postProcessing(componentDefinition: ComponentDefinitionData) {
  const { watches, parts } = componentDefinition;
  moveLateWatches(watches);
  const nestedCounts = {};
  watches.forEach((watch, index) => {
    // A nested or repeated component has no element of its own, so its address is
    // that of its next sibling element. It has no watches under it in this component.
    const { isNestedComponent, isRepeatedComponent } = watch.node;
    nestedCounts[index] =
      isNestedComponent || isRepeatedComponent
        ? 0
        : watches
            .slice(index + 1)
            .filter(
              w =>
                arrayStartsWith(watch.address, w.address) ||
                (w.late && w.node === watch.node)
            ).length;
  });
  watches.forEach((watch, index) => {
    if (watch.shieldInfo) {
      watch.shieldInfo.skipCount = nestedCounts[index];
    }
  });
  parts.forEach(part => {
    // need to find start and end, bearing in mind the part may not have a watch.
    const covered = w =>
      part.address == w.address || arrayStartsWith(part.address, w.address);
    const start = watches.findIndex(covered) || 0;
    const end = watches.filter(covered).length + start;
    part.callExpression.arguments.push(
      t.numericLiteral(start || 0),
      t.numericLiteral(end || 0)
    );
  });
}

/**
 * Moves each late watch after the watches of its node's descendants, which come
 * straight after it. This keeps it inside the range skipped by a hidden ancestor.
 */
function moveLateWatches(watches: ComponentDefinitionData["watches"]) {
  watches
    .filter(watch => watch.late)
    .forEach(watch => {
      const from = watches.indexOf(watch);
      let to = from + 1;
      while (to < watches.length && arrayStartsWith(watch.address, watches[to].address)) {
        to++;
      }
      watches.splice(from, 1);
      watches.splice(to - 1, 0, watch);
    });
}
