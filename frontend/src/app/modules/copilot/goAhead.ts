/** A plain go-ahead ("Sure.", "Yes please", "Okay, do it"): the answer is an action, so the wait gets a brisk filler, not a ponder. */
export const isGoAhead = (line: string) =>
  line.trim().split(/\s+/).length <= 4 && /^(?:yes|yeah|yep|yup|sure|ok|okay|cool|alright|all right|go ahead|do it|please|let's go|great)\b[\s\w,.!']*$/i.test(line.trim());
