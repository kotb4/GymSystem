import { nowStamp } from "@/core/dates";
import { errNotFound, errValidation } from "@/core/errors";
import { requirePermission, type ServiceActor } from "@/core/permissions";
import type { Db, Row } from "@/db/engine";
import { renderQrPngBase64, sha256Hex } from "@/core/qr";
import { recordAudit } from "./audit.service";
import { getCardById } from "./cards.service";
import { assertDepartmentAccess, departmentMemberCondition } from "./department";
import { getMemberRowById } from "./members.service";
import { getMemberPortalUrl } from "./member-portal.service";
import {
  mockTransport,
  whatsappTransport,
  resolveWhatsappTransport,
  type CardDeliveryMediaPayload,
  type MessageTransport,
} from "./whatsapp-transport";

export {
  mockTransport,
  whatsappTransport,
  type CardDeliveryMediaPayload,
  type MessageTransport,
};

export type CardDeliveryStatus =
  | "pending"
  | "sent"
  | "failed"
  | "skipped_no_phone"
  | "not_configured";

export interface CardDeliveryRow extends Row {
  id: string;
  member_id: string;
  card_id: string;
  barcode_value: string;
  member_name: string | null;
  phone: string | null;
  status: CardDeliveryStatus;
  error: string | null;
  image_hash: string | null;
  dedupe_key: string;
  sent_at: string | null;
  created_by: string | null;
  created_at: string;
}

export interface PublicCardDelivery {
  id: string;
  memberId: string;
  memberName: string | null;
  cardId: string;
  barcodeValue: string;
  phone: string | null;
  status: CardDeliveryStatus;
  error: string | null;
  sentAt: string | null;
  createdAt: string;
}

const DELIVERY_SELECT =
  "SELECT * FROM card_deliveries";

function toDelivery(row: CardDeliveryRow): PublicCardDelivery {
  return {
    id: row.id,
    memberId: row.member_id,
    memberName: row.member_name,
    cardId: row.card_id,
    barcodeValue: row.barcode_value,
    phone: row.phone,
    status: row.status,
    error: row.error,
    sentAt: row.sent_at,
    createdAt: row.created_at,
  };
}

export const DEVELOPER_CREDIT_LINE = "Powered by GymGate — KOTB Digital Solutions";

async function renderDeliveryMedia(barcodeValue: string, memberName: string): Promise<CardDeliveryMediaPayload> {
  const base64 = await renderQrPngBase64(barcodeValue);
  return {
    base64,
    mime: "image/png",
    caption: `بطاقة العضوية - ${memberName}\n${barcodeValue}\n\n${DEVELOPER_CREDIT_LINE}`,
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Randomized 2-5s pacing to look human; skipped in mock mode so tests stay fast. */
async function pacingDelay(isMock: boolean): Promise<void> {
  if (isMock) return;
  const ms = 2000 + Math.floor(Math.random() * 3001);
  await sleep(ms);
}

/**
 * Queues a QR delivery for a card. Idempotent per card: the existing row is
 * (re)used — pending/sent are returned as-is; failed/skipped_no_phone/
 * not_configured are flipped back to pending with fresh member snapshots.
 * card_deliveries.dedupe_key is UNIQUE, so a second INSERT for the same card
 * is impossible; we always reuse the existing row instead.
 * `force: true` explicitly re-queues an already-sent card (flips it back to
 * pending) so the delivery can be sent again on demand.
 */
export async function queueCardDelivery(
  db: Db,
  actor: ServiceActor,
  input: { cardId: string; force?: boolean },
): Promise<PublicCardDelivery> {
  requirePermission(actor, "cards.send");
  const card = getCardById(db, input.cardId);
  if (!card) throw errNotFound("errors.cardNotFound");
  if (!card.member_id) throw errValidation("errors.cardNotAssigned");

  const member = getMemberRowById(db, card.member_id);
  if (!member) throw errNotFound("errors.memberNotFound");
  assertDepartmentAccess(actor, member.department);

  const dedupeKey = `card:${card.id}:v1`;
  return db.transaction(async () => {
    const existing = db.first<CardDeliveryRow>(
      `${DELIVERY_SELECT} WHERE dedupe_key = ? ORDER BY created_at DESC LIMIT 1`,
      [dedupeKey],
    );
    if (existing && existing.status === "pending") return toDelivery(existing);
    if (existing && existing.status === "sent" && !input.force) return toDelivery(existing);
    if (existing) {
      // Re-queue an old terminal row (failed/skipped_no_phone/not_configured):
      // reuse the id, refresh member snapshots, clear the error.
      db.run(
        "UPDATE card_deliveries SET status = 'pending', member_name = ?, phone = ?, error = NULL, image_hash = NULL, sent_at = NULL, created_at = ? WHERE id = ?",
        [member.full_name, member.phone ?? null, nowStamp(), existing.id],
      );
      recordAudit(db, actor, "CARD_DELIVERY_QUEUED", "card", card.id, {
        barcode: card.barcode_value,
        memberCode: member.member_code,
        phone: member.phone ?? null,
        requeued: existing.status,
      });
      return toDelivery(db.first<CardDeliveryRow>(`${DELIVERY_SELECT} WHERE id = ?`, [existing.id])!);
    }

    const id = crypto.randomUUID();
    db.run(
      "INSERT INTO card_deliveries (id, member_id, card_id, barcode_value, member_name, phone, status, error, image_hash, dedupe_key, sent_at, created_by, created_at)\nVALUES (?, ?, ?, ?, ?, ?, 'pending', NULL, NULL, ?, NULL, ?, ?)",
      [
        id,
        member.id,
        card.id,
        card.barcode_value,
        member.full_name,
        member.phone ?? null,
        dedupeKey,
        actor.userId,
        nowStamp(),
      ],
    );
    recordAudit(db, actor, "CARD_DELIVERY_QUEUED", "card", card.id, {
      barcode: card.barcode_value,
      memberCode: member.member_code,
      phone: member.phone ?? null,
    });
    return toDelivery(db.first<CardDeliveryRow>(`${DELIVERY_SELECT} WHERE id = ?`, [id])!);
  });
}

/**
 * Flushes the pending queue. Without a configured provider every row becomes
 * `not_configured`; without a phone `skipped_no_phone`; successful sends render
 * the QR image and hand it to the transport.
 */
export async function sendPendingCardDeliveries(
  db: Db,
  actor: ServiceActor,
  limit = 20,
  _includePortalLink = false,
): Promise<{ sent: number; failed: number; skippedNoPhone: number; notConfigured: number }> {
  requirePermission(actor, "cards.send");
  const { transport, provider } = resolveWhatsappTransport(db);
  const mock = provider === "mock";
  const scope = departmentMemberCondition(actor, "member_id");
  const pending = db
    .all<CardDeliveryRow>(
      `${DELIVERY_SELECT} WHERE status = 'pending'${scope.sql} ORDER BY created_at ASC LIMIT ?`,
      [...scope.params, Math.min(100, Math.max(1, limit))],
    )
    .map(toDelivery);

  let sent = 0;
  let failed = 0;
  let skippedNoPhone = 0;
  let notConfigured = 0;

  for (const item of pending) {
    if (!transport) {
      db.run("UPDATE card_deliveries SET status = 'not_configured', error = NULL WHERE id = ?", [item.id]);
      notConfigured++;
      continue;
    }
    if (!item.phone) {
      db.run("UPDATE card_deliveries SET status = 'skipped_no_phone', error = NULL WHERE id = ?", [item.id]);
      skippedNoPhone++;
      continue;
    }

    const media = await renderDeliveryMedia(item.barcodeValue, item.memberName ?? item.memberId);
    db.run("UPDATE card_deliveries SET image_hash = ? WHERE id = ?", [
      await sha256Hex(media.base64).catch(() => ""),
      item.id,
    ]);

    let portalLinkText = "";
    try {
      const portalInfo = getMemberPortalUrl(db, actor, item.memberId);
      if (portalInfo?.url) {
        portalLinkText = `\n\n📲 رابط بروفايلك الخاص وبطاقتك الإلكترونية:\n${portalInfo.url}`;
      }
    } catch {
      // ignore
    }

    const body = `بطاقة العضوية - ${item.memberName ?? ""}\n💳 كود العضو: ${item.barcodeValue}${portalLinkText}\n\n${DEVELOPER_CREDIT_LINE}`;
    media.caption = body;

    try {
      const result = await transport(item.phone, body, media);
      if (result.ok) {
        db.run("UPDATE card_deliveries SET status = 'sent', sent_at = ?, error = NULL WHERE id = ?", [
          nowStamp(),
          item.id,
        ]);
        recordAudit(db, actor, "CARD_DELIVERY_SENT", "card", item.cardId, {
          barcode: item.barcodeValue,
          memberId: item.memberId,
          phone: item.phone,
          provider,
        });
        sent++;
      } else {
        db.run("UPDATE card_deliveries SET status = 'failed', error = ? WHERE id = ?", [
          result.error ?? null,
          item.id,
        ]);
        recordAudit(db, actor, "CARD_DELIVERY_FAILED", "card", item.cardId, {
          barcode: item.barcodeValue,
          memberId: item.memberId,
          error: result.error,
        });
        failed++;
      }
    } catch (error) {
      db.run("UPDATE card_deliveries SET status = 'failed', error = ? WHERE id = ?", [String(error), item.id]);
      failed++;
    }
    await pacingDelay(mock);
  }

  return { sent, failed, skippedNoPhone, notConfigured };
}

export function listCardDeliveries(
  db: Db,
  actor: ServiceActor,
  query: { memberId?: string; status?: CardDeliveryStatus | "all"; limit?: number } = {},
): PublicCardDelivery[] {
  requirePermission(actor, "cards.send");
  const conditions: string[] = [];
  const params: Array<string | number> = [];
  if (query.memberId) {
    conditions.push("member_id = ?");
    params.push(query.memberId);
  }
  if (query.status && query.status !== "all") {
    conditions.push("status = ?");
    params.push(query.status);
  }
  const scope = departmentMemberCondition(actor, "member_id");
  const where =
    conditions.length > 0
      ? `WHERE ${conditions.join(" AND ")}${scope.sql}`
      : scope.sql
        ? `WHERE 1=1${scope.sql}`
        : "";
  params.push(...scope.params);
  const limit = Math.min(200, Math.max(1, query.limit ?? 50));
  return db
    .all<CardDeliveryRow>(`${DELIVERY_SELECT} ${where} ORDER BY created_at DESC LIMIT ?`, [
      ...params,
      limit,
    ])
    .map(toDelivery);
}

export function countPendingCardDeliveries(db: Db, actor: ServiceActor): number {
  requirePermission(actor, "cards.send");
  const scope = departmentMemberCondition(actor, "member_id");
  return db.count(
    `SELECT COUNT(*) FROM card_deliveries WHERE status = 'pending'${scope.sql}`,
    scope.params,
  );
}