import { Router, Request, Response } from 'express';
import { 
  getAvailableSlots, 
  createConsultationEvent, 
  listUpcomingConsultations,
  cancelConsultation,
  rescheduleConsultation,
  CONSULTATION_PACKAGES,
  ConsultationBooking
} from '../services/google-calendar';
import Stripe from 'stripe';
import { rateLimitMiddleware } from "../redis-rate-limiter";
import { requireAuth, getUserId } from '../services/unified-auth';
import { storage } from '../storage';
import { db } from '../db';
import { larryConsultations } from '@shared/schema';
import { eq } from 'drizzle-orm';

const router = Router();

async function requireAdmin(req: Request, res: Response): Promise<boolean> {
  const user = (req as any).user;
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return false;
  }
  const userId = user?.sub || user?.claims?.sub;
  if (!userId) {
    res.status(401).json({ error: 'Authentication required' });
    return false;
  }
  const dbUser = await storage.getUser(userId);
  if (!dbUser?.isAdmin) {
    res.status(403).json({ error: 'Admin access required' });
    return false;
  }
  return true;
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2025-04-30.basil',
});

router.get('/packages', (_req: Request, res: Response) => {
  res.json({
    success: true,
    packages: CONSULTATION_PACKAGES
  });
});

router.get('/availability/:date', async (req: Request, res: Response) => {
  try {
    const { date } = req.params;
    
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD' });
      return;
    }
    
    const slots = await getAvailableSlots(date);
    res.json({ success: true, slots });
  } catch (error) {
    console.error('Calendar availability error:', error);
    res.status(500).json({ error: 'Failed to fetch availability' });
  }
});

router.post('/book', requireAuth, rateLimitMiddleware(10, 60000, "gcal-book"), async (req: Request, res: Response) => {
  try {
    const { paymentIntentId, ...rest } = req.body;
    const booking: ConsultationBooking = rest;
    const callerId = getUserId(req);

    if (!booking.packageType || !CONSULTATION_PACKAGES[booking.packageType]) {
      res.status(400).json({ error: 'Invalid package type' });
      return;
    }

    if (!booking.clientName || !booking.clientEmail || !booking.startTime) {
      res.status(400).json({ error: 'Missing required fields: clientName, clientEmail, startTime' });
      return;
    }

    // Verify payment before creating any calendar event
    if (!paymentIntentId) {
      res.status(402).json({ error: 'Payment required: paymentIntentId must be provided' });
      return;
    }

    let paymentIntent: Stripe.PaymentIntent;
    try {
      paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    } catch {
      res.status(402).json({ error: 'Invalid payment: could not retrieve payment record' });
      return;
    }

    if (paymentIntent.status !== 'succeeded') {
      res.status(402).json({ error: 'Payment not completed. Please complete checkout first.' });
      return;
    }

    const pkg = CONSULTATION_PACKAGES[booking.packageType];

    // Verify the payment was for the correct package type, amount, currency, and client identity
    if (paymentIntent.metadata?.packageType !== booking.packageType) {
      res.status(402).json({ error: 'Payment does not match the requested consultation package' });
      return;
    }
    if (paymentIntent.amount !== pkg.price || paymentIntent.currency !== 'usd') {
      res.status(402).json({ error: 'Payment amount does not match package price' });
      return;
    }
    // Bind PI to the booking identity — prevents a leaked PI from being used by a different email
    if (
      paymentIntent.metadata?.clientEmail &&
      paymentIntent.metadata.clientEmail.toLowerCase() !== booking.clientEmail.toLowerCase()
    ) {
      res.status(402).json({ error: 'Payment identity does not match the booking email' });
      return;
    }

    const startDate = new Date(booking.startTime);
    const endDate = new Date(startDate.getTime() + pkg.duration * 60 * 1000);
    booking.endTime = endDate.toISOString();

    // Atomically reserve the payment intent in the DB BEFORE creating the calendar event.
    // The unique constraint on stripePaymentId prevents concurrent replays at the DB level.
    let consultationRecord: typeof larryConsultations.$inferSelect;
    try {
      const [inserted] = await db.insert(larryConsultations).values({
        clientName: booking.clientName,
        clientEmail: booking.clientEmail,
        clientUserId: callerId ?? undefined,
        consultationType: booking.packageType,
        duration: pkg.duration,
        price: String(pkg.price / 100),
        larryShare: String(Math.round(pkg.price / 2) / 100),
        nickShare: String(Math.round(pkg.price / 2) / 100),
        scheduledAt: startDate,
        status: 'scheduled',
        paid: true,
        paymentDate: new Date(),
        stripePaymentId: paymentIntentId,
      }).returning();
      consultationRecord = inserted;
    } catch (insertErr: unknown) {
      // Unique constraint violation (Postgres code 23505) means this payment was already used
      const isUniqueViolation =
        typeof insertErr === 'object' &&
        insertErr !== null &&
        'code' in insertErr &&
        (insertErr as { code: unknown }).code === '23505';
      if (isUniqueViolation) {
        res.status(409).json({ error: 'This payment has already been used to book a consultation' });
      } else {
        console.error('[GCal] Failed to reserve booking record:', insertErr);
        res.status(500).json({ error: 'Failed to reserve booking — please try again' });
      }
      return;
    }

    // Create the calendar event now that payment is durably reserved
    let event: Awaited<ReturnType<typeof createConsultationEvent>>;
    try {
      event = await createConsultationEvent(booking);
    } catch (calErr) {
      // Compensate: mark the DB record as failed so the payment intent slot is freed
      // (the unique constraint still blocks replay; an admin must manually rebook)
      await db.delete(larryConsultations)
        .where(eq(larryConsultations.id, consultationRecord.id))
        .catch((e) => console.error('[GCal] Compensating delete failed:', e));
      console.error('[GCal] Calendar event creation failed:', calErr);
      res.status(500).json({ error: 'Failed to create calendar event — please contact support' });
      return;
    }

    res.json({
      success: true,
      event: {
        id: event.id,
        link: event.htmlLink,
        meetLink: event.conferenceData?.entryPoints?.[0]?.uri,
        start: event.start?.dateTime,
        end: event.end?.dateTime,
      },
      package: pkg
    });
  } catch (error) {
    console.error('Booking error:', error);
    res.status(500).json({ error: 'Failed to create booking' });
  }
});

router.post('/create-payment-intent', rateLimitMiddleware(10, 60000, "gcal-payment"), async (req: Request, res: Response) => {
  try {
    const { packageType, clientEmail, clientName } = req.body;
    
    if (!packageType || !CONSULTATION_PACKAGES[packageType as keyof typeof CONSULTATION_PACKAGES]) {
      res.status(400).json({ error: 'Invalid package type' });
      return;
    }
    
    const pkg = CONSULTATION_PACKAGES[packageType as keyof typeof CONSULTATION_PACKAGES];
    
    const paymentIntent = await stripe.paymentIntents.create({
      amount: pkg.price,
      currency: 'usd',
      metadata: {
        packageType,
        clientEmail,
        clientName,
        productName: `WashBizHub Consultation - ${pkg.name}`,
      },
      receipt_email: clientEmail,
      description: `${pkg.name} Consultation with Larry Larsen - ${pkg.description}`,
    });
    
    res.json({
      success: true,
      clientSecret: paymentIntent.client_secret,
      package: pkg
    });
  } catch (error) {
    console.error('Payment intent error:', error);
    res.status(500).json({ error: 'Failed to create payment intent' });
  }
});

router.get('/upcoming', requireAuth, async (req: Request, res: Response) => {
  try {
    const isAdmin = await requireAdmin(req, res);
    if (!isAdmin) return;

    const events = await listUpcomingConsultations(20);
    res.json({
      success: true,
      consultations: events.map(e => ({
        id: e.id,
        summary: e.summary,
        start: e.start?.dateTime,
        end: e.end?.dateTime,
        meetLink: e.conferenceData?.entryPoints?.[0]?.uri,
        attendees: e.attendees?.map(a => a.email),
      }))
    });
  } catch (error) {
    console.error('List consultations error:', error);
    res.status(500).json({ error: 'Failed to list consultations' });
  }
});

router.delete('/cancel/:eventId', requireAuth, rateLimitMiddleware(10, 60000, "gcal-cancel"), async (req: Request, res: Response) => {
  try {
    const isAdmin = await requireAdmin(req, res);
    if (!isAdmin) return;

    const { eventId } = req.params;
    await cancelConsultation(eventId);
    res.json({ success: true, message: 'Consultation cancelled' });
  } catch (error) {
    console.error('Cancel error:', error);
    res.status(500).json({ error: 'Failed to cancel consultation' });
  }
});

router.patch('/reschedule/:eventId', requireAuth, rateLimitMiddleware(10, 60000, "gcal-resched"), async (req: Request, res: Response) => {
  try {
    const isAdmin = await requireAdmin(req, res);
    if (!isAdmin) return;

    const { eventId } = req.params;
    const { newStartTime, duration } = req.body;
    
    if (!newStartTime) {
      res.status(400).json({ error: 'newStartTime is required' });
      return;
    }
    
    const startDate = new Date(newStartTime);
    const endDate = new Date(startDate.getTime() + (duration || 60) * 60 * 1000);
    
    const event = await rescheduleConsultation(eventId, startDate.toISOString(), endDate.toISOString());
    
    res.json({
      success: true,
      event: {
        id: event.id,
        start: event.start?.dateTime,
        end: event.end?.dateTime,
      }
    });
  } catch (error) {
    console.error('Reschedule error:', error);
    res.status(500).json({ error: 'Failed to reschedule consultation' });
  }
});

export default router;
