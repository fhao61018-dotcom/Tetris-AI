import { findBestMove } from "./search.js";

self.addEventListener("message", (event) => {
  const { requestId, snapshot, nextPieceTypes, beamWidth } = event.data;

  try {
    const decision = findBestMove({
      board: snapshot.board,
      pieceType: snapshot.activePiece.type,
      activePiece: snapshot.activePiece,
      nextPieceTypes,
      beamWidth
    });
    self.postMessage({ requestId, decision });
  } catch (error) {
    self.postMessage({
      requestId,
      error: error instanceof Error ? error.message : String(error)
    });
  }
});
