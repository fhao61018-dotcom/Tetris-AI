export const LINE_SCORE = [0, 100, 300, 500, 800];

export function calculateLineScore(lines, level) {
  return LINE_SCORE[lines] * level;
}
