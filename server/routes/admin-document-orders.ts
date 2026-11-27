/**
 * Admin queue for hand-touched document orders. Founder workspace.
 *
 *   GET   /api/admin/document-orders            — list orders, filterable
 *   PATCH /api/admin/document-orders/:id        — update status / notes / assignee
 *   POST  /api/admin/document-orders/:id/deliver — finalize: attach PDF URL,
 *                                                  set delivered, fire email
 *
 * All routes are gated by requireAdmin. PDF storage URL is supplied by the
 * caller — admin uploads the PDF wherever (object storage, Google Drive, etc.)
 * and pastes the final URL into the deliver call.
 */
import { Router } from "express";
import { z } from "zod";
import { and, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { db } from "../db";
import { documentOrders, DOCUMENT_ORDER_STATUSES } from "@shared/schema";
import { requireAdmin } from "../services/unified-auth";
import { sendOrderReadyEmail } from "../fulfillment/document-orders";

const router = Router();

router.get("/api/admin/document-orders", requireAdmin, async (req, res) => {
  try {
    const status = req.query.status ? String(req.query.status) : null;
    const productType = req.query.productType ? String(req.query.productType) : null;

    const whereParts: any[] = [];
    if (status) whereParts.push(sql`${documentOrders.status} = ${status}`);
    if (productType) whereParts.push(sql`${documentOrders.productType} = ${productType}`);

    const rows = await db
      .select()
      .from(documentOrders)
      .where(whereParts.length ? sql`${sql.join(whereParts, sql` AND `)}` : sql`TRUE`)
      .orderBy(desc(documentOrders.createdAt))
      .limit(200);

    res.json({ orders: rows });
  } catch (err: any) {
    console.error("[admin/document-orders] list:", err?.message || err);
    res.status(500).json({ error: "Could not load orders" });
  }
});

const patchSchema = z.object({
  status: z.enum(DOCUMENT_ORDER_STATUSES).optional(),
  assignedReviewer: z.string().max(100).nullable().optional(),
  reviewerNotes: z.string().max(10000).nullable().optional(),
  intakeNotes: z.string().max(10000).nullable().optional(),
  // Founder edits the auto-drafted cover letter pre-sign. Stored separately
  // from the rendered PDF; the deliver flow can re-render before signing if
  // this differs from what the original draft PDF contains.
  coverLetterDraft: z.string().max(20000).nullable().optional(),
});

router.patch("/api/admin/document-orders/:id", requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: "Invalid id" });
    }
    const parsed = patchSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid body" });
    }

    const updates: any = {};
    if (parsed.data.status) updates.status = parsed.data.status;
    if (parsed.data.assignedReviewer !== undefined)
      updates.assignedReviewer = parsed.data.assignedReviewer;
    if (parsed.data.reviewerNotes !== undefined) updates.reviewerNotes = parsed.data.reviewerNotes;
    if (parsed.data.intakeNotes !== undefined) updates.intakeNotes = parsed.data.intakeNotes;
    if (parsed.data.coverLetterDraft !== undefined)
      updates.coverLetterDraft = parsed.data.coverLetterDraft;

    if (!Object.keys(updates).length) {
      return res.status(400).json({ error: "Nothing to update" });
    }

    await db.update(documentOrders).set(updates).where(eq(documentOrders.id, id));

    res.json({ ok: true });
  } catch (err: any) {
    console.error("[admin/document-orders] patch:", err?.message || err);
    res.status(500).json({ error: "Update failed" });
  }
});

const deliverSchema = z.object({
  finalPdfUrl: z.string().url(),
  reviewerNotes: z.string().max(10000).optional(),
});

router.post("/api/admin/document-orders/:id/deliver", requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: "Invalid id" });
    }
    const parsed = deliverSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid body" });
    }

    // Atomic transition: only flip to delivered from a non-terminal status.
    // Includes `draft_ready` (Approve & Sign happy path) and `draft_failed`
    // (manual upload fallback after a generator crash). Concurrent/retried
    // calls return rowcount=0 so only the winner sends the ready email.
    const flipped = await db
      .update(documentOrders)
      .set({
        status: "delivered",
        finalPdfUrl: parsed.data.finalPdfUrl,
        reviewerNotes: parsed.data.reviewerNotes ?? null,
        deliveredAt: new Date(),
      })
      .where(
        and(
          eq(documentOrders.id, id),
          inArray(documentOrders.status, [
            "paid",
            "drafting",
            "draft_ready",
            "draft_failed",
            "in_review",
            "ready",
          ]),
        ),
      )
      .returning({
        id: documentOrders.id,
        productType: documentOrders.productType,
        email: documentOrders.email,
        address: documentOrders.address,
        accessToken: documentOrders.accessToken,
        amount: documentOrders.amount,
      });

    if (flipped.length === 0) {
      // Either not found or already delivered (or in pending). Distinguish.
      const [row] = await db
        .select({ status: documentOrders.status })
        .from(documentOrders)
        .where(eq(documentOrders.id, id))
        .limit(1);
      if (!row) return res.status(404).json({ error: "Order not found" });
      return res
        .status(400)
        .json({ error: `Cannot deliver from status='${row.status}'` });
    }

    const winner = flipped[0];
    await sendOrderReadyEmail({
      productType: winner.productType,
      email: winner.email,
      address: winner.address,
      accessToken: winner.accessToken,
      amount: winner.amount,
    });

    res.json({ ok: true });
  } catch (err: any) {
    console.error("[admin/document-orders] deliver:", err?.message || err);
    res.status(500).json({ error: "Deliver failed" });
  }
});

// Re-queue a failed or stale draft for regeneration. Resets the draft fields
// and flips status back to `paid`, which is the trigger condition the
// fulfillment hook (T006 — wired once the LP/PB generators land in T004/T005)
// watches for. Until the generators exist this endpoint just resets state;
// admin can then upload manually via the existing /deliver path. The draft
// attempt counter increments so we can spot infinite-loop bugs in the future
// generator.
router.post(
  "/api/admin/document-orders/:id/regenerate-draft",
  requireAdmin,
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) {
        return res.status(400).json({ error: "Invalid id" });
      }

      // Only allow regeneration from a state where a draft could plausibly
      // exist or have been attempted. Refuse delivered (terminal) and
      // pending (no payment yet).
      const reset = await db
        .update(documentOrders)
        .set({
          status: "paid",
          draftPdfUrl: null,
          draftError: null,
          draftFailedAt: null,
          draftGeneratedAt: null,
          draftAttempts: sql`${documentOrders.draftAttempts} + 1`,
        })
        .where(
          and(
            eq(documentOrders.id, id),
            inArray(documentOrders.status, [
              "paid",
              "drafting",
              "draft_ready",
              "draft_failed",
              "in_review",
              "ready",
            ]),
          ),
        )
        .returning({ id: documentOrders.id });

      if (reset.length === 0) {
        const [row] = await db
          .select({ status: documentOrders.status })
          .from(documentOrders)
          .where(eq(documentOrders.id, id))
          .limit(1);
        if (!row) return res.status(404).json({ error: "Order not found" });
        return res
          .status(400)
          .json({ error: `Cannot regenerate from status='${row.status}'` });
      }

      // Fire the Landlord Prospectus generator (fire-and-forget) for the
      // landlord tiers. It claims the row via its paid→drafting CAS, so the
      // status flip above is the trigger. Project Binder has no generator —
      // admin reuploads manually via /deliver. Generator handles instant vs
      // founder (draft) branching off the row's productType.
      void (async () => {
        try {
          const [row] = await db
            .select({ productType: documentOrders.productType })
            .from(documentOrders)
            .where(eq(documentOrders.id, id))
            .limit(1);
          if (
            row?.productType === "landlord_prospectus" ||
            row?.productType === "landlord_prospectus_founder"
          ) {
            const { generateLandlordProspectusForOrder } = await import(
              "../landlord-prospectus/generator"
            );
            await generateLandlordProspectusForOrder(id);
          }
        } catch (genErr: any) {
          console.error(
            "[admin/document-orders] regenerate dispatch failed:",
            genErr?.message || genErr,
          );
        }
      })();

      res.json({ ok: true, requeued: true });
    } catch (err: any) {
      console.error("[admin/document-orders] regenerate-draft:", err?.message || err);
      res.status(500).json({ error: "Regenerate failed" });
    }
  },
);

export default router;
