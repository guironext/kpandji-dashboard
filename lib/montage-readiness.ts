/** Décision métier pure : les valeurs doivent provenir d'un relevé cohérent du serveur. */
export type MontageReadinessInput = {
  orderId: string;
  ordreMontageId: string;
  listVersionId: string;
  requirements: { pieceReferenceId: string; quantity: number }[];
  stocks: { pieceReferenceId: string; onHandQuantity: number }[];
  reservations: {
    pieceReferenceId: string;
    ordreMontageId: string;
    quantity: number;
  }[];
};

export type MontageReadinessIssue = {
  reason: "PIECE_ABSENTE" | "STOCK_INSUFFISANT" | "RESERVATION_INSUFFISANTE";
  pieceReferenceId: string;
  required: number;
  onHand: number;
  reservedForOrder: number;
  reservedForOthers: number;
};

export type MontageReadinessResult =
  | { ready: true; issues: [] }
  | {
      ready: false;
      reason: "DONNEES_INVALIDES" | "LISTE_ABSENTE" | "PIECES_MANQUANTES";
      issues: MontageReadinessIssue[];
    };

const nonempty = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;
const quantity = (value: unknown, positive: boolean): value is number =>
  typeof value === "number" &&
  Number.isSafeInteger(value) &&
  (positive ? value > 0 : value >= 0);

export function evaluateMontageReadiness(
  input: unknown,
): MontageReadinessResult {
  const invalid: MontageReadinessResult = {
    ready: false,
    reason: "DONNEES_INVALIDES",
    issues: [],
  };
  const missingList: MontageReadinessResult = {
    ready: false,
    reason: "LISTE_ABSENTE",
    issues: [],
  };
  if (!input || typeof input !== "object") return invalid;
  const data = input as Partial<MontageReadinessInput>;
  if (!nonempty(data.orderId) || !nonempty(data.ordreMontageId)) return invalid;
  if (
    !nonempty(data.listVersionId) ||
    !Array.isArray(data.requirements) ||
    data.requirements.length === 0
  )
    return missingList;
  if (!Array.isArray(data.stocks) || !Array.isArray(data.reservations))
    return invalid;

  const requiredIds = new Set<string>();
  for (const line of data.requirements) {
    if (
      !line ||
      !nonempty(line.pieceReferenceId) ||
      !quantity(line.quantity, true) ||
      requiredIds.has(line.pieceReferenceId)
    )
      return invalid;
    requiredIds.add(line.pieceReferenceId);
  }
  const stockByPiece = new Map<string, number>();
  for (const stock of data.stocks) {
    if (
      !stock ||
      !nonempty(stock.pieceReferenceId) ||
      !quantity(stock.onHandQuantity, false)
    )
      return invalid;
    const total =
      (stockByPiece.get(stock.pieceReferenceId) ?? 0) + stock.onHandQuantity;
    if (!Number.isSafeInteger(total)) return invalid;
    stockByPiece.set(stock.pieceReferenceId, total);
  }
  const reservationsByPiece = new Map<
    string,
    { target: number; others: number }
  >();
  for (const reservation of data.reservations) {
    if (
      !reservation ||
      !nonempty(reservation.pieceReferenceId) ||
      !nonempty(reservation.ordreMontageId) ||
      !quantity(reservation.quantity, true)
    )
      return invalid;
    const totals = reservationsByPiece.get(reservation.pieceReferenceId) ?? {
      target: 0,
      others: 0,
    };
    const field =
      reservation.ordreMontageId === data.ordreMontageId ? "target" : "others";
    totals[field] += reservation.quantity;
    if (!Number.isSafeInteger(totals[field])) return invalid;
    reservationsByPiece.set(reservation.pieceReferenceId, totals);
  }

  const issues: MontageReadinessIssue[] = [];
  for (const line of data.requirements) {
    const onHand = stockByPiece.get(line.pieceReferenceId) ?? 0;
    const { target, others } = reservationsByPiece.get(
      line.pieceReferenceId,
    ) ?? { target: 0, others: 0 };
    const base = {
      pieceReferenceId: line.pieceReferenceId,
      required: line.quantity,
      onHand,
      reservedForOrder: target,
      reservedForOthers: others,
    };
    if (!stockByPiece.has(line.pieceReferenceId))
      issues.push({ ...base, reason: "PIECE_ABSENTE" });
    else if (onHand < target + others || onHand - others < line.quantity)
      issues.push({ ...base, reason: "STOCK_INSUFFISANT" });
    else if (target < line.quantity)
      issues.push({ ...base, reason: "RESERVATION_INSUFFISANTE" });
  }
  return issues.length
    ? { ready: false, reason: "PIECES_MANQUANTES", issues }
    : { ready: true, issues: [] };
}
