import type { Specificity } from "./model";

/**
 * Descriptive label for how specific a candidate's project description is.
 * It is not a score: no colour scale, no percentage, no MatchScore pill shape.
 * "none" is an honest declaration ("did not do this") and stays neutral.
 */
export const specificityLabels: Record<Specificity, string> = {
  concrete: "Konkretne",
  partial: "Częściowo",
  general: "Ogólne",
  none: "Nie robił(a)",
};
const marks: Record<Specificity, string> = {
  concrete: "●●●",
  partial: "●●○",
  general: "●○○",
  none: "–",
};

export function SpecificityTag({ value }: { value: Specificity }) {
  return (
    <span className="specificity-tag" data-specificity={value}>
      <span className="specificity-mark" aria-hidden="true">
        {marks[value]}
      </span>
      {specificityLabels[value]}
    </span>
  );
}
